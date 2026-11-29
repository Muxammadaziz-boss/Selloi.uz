import base64
import csv
from datetime import datetime
import io
import json
import os
from pathlib import Path
import re
import secrets
from typing import Any
import zlib
import httpx
from sqlalchemy import func, or_, select, text as sa_text
from sqlalchemy.ext.asyncio import AsyncSession
from openai import AsyncOpenAI
from app.core.config import settings
from app.core.logging import get_logger
from app.models import ChannelPost, ConnectedChannel, Product
from app.services.uzbek_nlp import (
    build_normalized_query_text,
    expand_search_tokens,
    normalize_for_matching,
)

logger = get_logger(__name__)


def parse_product_from_text(text: str, default_category: str = "General") -> dict | None:
    """Parse product title, price, specs, warranty from a Telegram post text."""
    if not text or len(text.strip()) < 8:
        return None
    lines = [line.strip() for line in text.strip().split("\n") if line.strip()]
    if not lines:
        return None

    # Title is usually the first non-empty line
    title = lines[0].replace("#", "").replace("*", "").replace("🔹", "").replace("🔥", "").strip()
    if len(title) > 200:
        title = title[:197] + "..."

    price = "$0"
    warranty = "Mavjud"
    specs_parts = []
    category = default_category

    # Common price patterns in Uzbek/English/Russian channels
    price_pattern = re.compile(
        r"(?:narxi?|price|baho|qiymati)?[:\s]*(\$?\s*\d[\d\s,.]*\s*(?:\$|USD|dollar|so'?m|som|UZS)?)",
        re.IGNORECASE,
    )

    for line in lines[1:]:
        lower = line.lower()
        if any(w in lower for w in ["narx", "price", "$", "so'm", "som", "usd"]):
            m = price_pattern.search(line)
            if m and any(char.isdigit() for char in m.group(1)):
                price = m.group(1).strip()
                continue
        if any(w in lower for w in ["kafolat", "warranty", "garantiya"]):
            warranty = line.split(":")[-1].strip() or line.strip()
            continue
        if any(w in lower for w in ["kategoriya", "toifa", "tur"]):
            category = line.split(":")[-1].strip() or category
            continue
        specs_parts.append(line)

    specs = " / ".join(specs_parts[:4])
    if len(specs) > 500:
        specs = specs[:497] + "..."

    return {
        "name": title,
        "price": price,
        "specs": specs,
        "warranty": warranty,
        "category": category,
    }


def chunk_text(text: str, max_chars: int = 1500, overlap: int = 200) -> list[str]:
    """Split long catalog/post text into overlapping semantic chunks."""
    text = text.strip()
    if len(text) <= max_chars:
        return [text] if text else []
    chunks = []
    start = 0
    while start < len(text):
        end = start + max_chars
        if end >= len(text):
            chunks.append(text[start:].strip())
            break
        break_pos = text.rfind("\n", start, end)
        if break_pos == -1 or break_pos < start + (max_chars // 2):
            break_pos = text.rfind(". ", start, end)
        if break_pos == -1 or break_pos < start + (max_chars // 2):
            break_pos = text.rfind(" ", start, end)
        if break_pos == -1 or break_pos <= start:
            break_pos = end
        chunk = text[start:break_pos].strip()
        if chunk:
            chunks.append(chunk)
        start = max(start + 1, break_pos - overlap)
    return chunks


_TSQUERY_LEXEME_RE = re.compile(r"[0-9a-zA-Z\u0400-\u04FF_-]+")


def build_fts_or_tsquery(tokens: list[str]) -> str:
    """Compile expanded multilingual tokens into a safe PostgreSQL OR tsquery string."""
    lexemes: list[str] = []
    seen: set[str] = set()
    for tok in tokens:
        for part in _TSQUERY_LEXEME_RE.findall(tok or ""):
            clean = part.strip("-_").lower()
            if len(clean) >= 2 and clean not in seen:
                seen.add(clean)
                lexemes.append(f"{clean}:*")
            if len(lexemes) >= 16:
                return " | ".join(lexemes)
    return " | ".join(lexemes)


def fuse_hybrid_ranks(
    vector_rows: list[Any],
    fts_rows: list[Any],
    token_scores: dict[int, int] | None = None,
    *,
    limit: int = 5,
    rrf_k: int = 60,
) -> list[Any]:
    """Merge ranked candidate lists via Reciprocal Rank Fusion + lexical overlap bonus."""
    scores: dict[int, float] = {}
    by_id: dict[int, Any] = {}

    for rank, row in enumerate(vector_rows, start=1):
        rid = getattr(row, "id", None)
        if rid is None:
            continue
        by_id[rid] = row
        scores[rid] = scores.get(rid, 0.0) + (1.4 / (rrf_k + rank))

    for rank, row in enumerate(fts_rows, start=1):
        rid = getattr(row, "id", None)
        if rid is None:
            continue
        by_id.setdefault(rid, row)
        scores[rid] = scores.get(rid, 0.0) + (1.0 / (rrf_k + rank))

    if token_scores:
        for rid, hits in token_scores.items():
            if rid in by_id and hits > 0:
                scores[rid] = scores.get(rid, 0.0) + min(float(hits), 8.0) * 0.015

    ranked_ids = sorted(scores.keys(), key=lambda rid: scores[rid], reverse=True)
    return [by_id[rid] for rid in ranked_ids[:limit]]


def _is_postgresql(db: AsyncSession) -> bool:
    try:
        bind = db.get_bind()
    except Exception:
        bind = getattr(db, "bind", None)
    return bool(bind is not None and bind.dialect.name == "postgresql")


def _pg_concat_space(*cols: Any) -> Any:
    """Build `coalesce(c1, '') || ' ' || coalesce(c2, '') ...` matching PostgreSQL GIN index expressions."""
    expr = func.coalesce(cols[0], "")
    space = sa_text("' '")
    for col in cols[1:]:
        expr = expr.op("||")(space).op("||")(func.coalesce(col, ""))
    return expr


def product_embedding_text(product: Product) -> str:
    return "\n".join(
        part
        for part in [
            f"{product.name} ({product.code})" if product.code else product.name,
            f"Kategoriya: {product.category}" if product.category else "",
            f"Xususiyatlar: {product.specs}" if product.specs else "",
            f"Narxi: {product.price}" if product.price else "",
        ]
        if part
    ).strip()


class KnowledgeService:
    def __init__(self) -> None:
        self.gemini_key = settings.gemini_api_key
        self.gemini_model = settings.gemini_model or "gemini-3.1-flash-lite"
        self.gemini_embedding_model = settings.gemini_embedding_model or "gemini-embedding-001"
        self._http_client: httpx.AsyncClient | None = None
        self.openai_client = AsyncOpenAI(
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url or None,
        ) if settings.openai_api_key else None

    def _get_http_client(self) -> httpx.AsyncClient:
        if self._http_client is None or self._http_client.is_closed:
            self._http_client = httpx.AsyncClient(
                timeout=15.0,
                limits=httpx.Limits(max_keepalive_connections=20, max_connections=50),
            )
        return self._http_client

    async def embed(self, text: str) -> list[float] | None:
        if not text.strip():
            return None

        # 1. Try Gemini if configured
        if self.gemini_key and (settings.ai_provider in ("gemini", "auto") or not self.openai_client):
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.gemini_embedding_model}:embedContent"
            headers = {"x-goog-api-key": self.gemini_key}
            body = {
                "content": {"parts": [{"text": text[:10000]}]},
                "outputDimensionality": settings.openai_embedding_dim,
            }
            try:
                client = self._get_http_client()
                resp = await client.post(url, json=body, headers=headers)
                resp.raise_for_status()
                data = resp.json()
                return data.get("embedding", {}).get("values")
            except Exception:
                logger.exception("Gemini embedding yaratishda xatolik")
                return None

        # 2. Fallback to OpenAI
        if self.openai_client:
            try:
                response = await self.openai_client.embeddings.create(
                    model=settings.openai_embedding_model,
                    input=text[:12000],
                )
                return response.data[0].embedding
            except Exception:
                logger.exception("OpenAI embedding yaratishda xatolik")
                return None

        return None

    async def describe_image(
        self,
        image_bytes: bytes,
        mime_type: str = "image/jpeg",
        *,
        organization_id: int | None = None,
        db: AsyncSession | None = None,
    ) -> str:
        org_gemini_key = None
        org_openai_key = None
        if db is not None and organization_id is not None:
            try:
                from app.models import Organization
                org = await db.get(Organization, organization_id)
                if org:
                    org_gemini_key = org.decrypted_gemini_api_key
                    org_openai_key = org.decrypted_openai_api_key
            except Exception:
                logger.exception("Organization vision key yuklashda xatolik: org_id=%s", organization_id)

        active_gemini = org_gemini_key or (
            self.gemini_key if (settings.ai_provider in ("gemini", "auto") or (not self.openai_client and not org_openai_key)) else None
        )
        active_openai_key = org_openai_key or (settings.openai_api_key if self.openai_client else None)

        vision_instruction = (
            "Sen mahsulot katalogi uchun rasmni tavsiflovchi yordamchisan. "
            "Rasmda ko'rinayotgan mahsulot turi, brendi, modeli (agar yozilgan bo'lsa), rangi va asosiy ko'rinishini "
            "qidiruv uchun qisqa va aniq o'zbek/ingliz kalit so'zlari bilan bayon qil. Narxni taxmin qilma."
        )

        # 1. Try Gemini Vision
        if active_gemini:
            encoded = base64.b64encode(image_bytes).decode("ascii")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.gemini_model}:generateContent"
            headers = {"x-goog-api-key": active_gemini}
            body = {
                "systemInstruction": {
                    "parts": [{"text": vision_instruction}]
                },
                "contents": [{
                    "role": "user",
                    "parts": [
                        {"text": "Ushbu mahsulot rasmini katalog qidiruvi uchun tavsifla."},
                        {
                            "inline_data": {
                                "mime_type": mime_type,
                                "data": encoded,
                            }
                        }
                    ]
                }],
                "generationConfig": {"temperature": 0.2}
            }
            try:
                client = self._get_http_client()
                resp = await client.post(url, json=body, headers=headers, timeout=25.0)
                resp.raise_for_status()
                data = resp.json()
                return (data["candidates"][0]["content"]["parts"][0]["text"] or "").strip()
            except Exception:
                logger.exception("Gemini rasm tavsifini olishda xatolik")
                if not active_openai_key:
                    return ""

        # 2. Fallback to OpenAI Vision
        if not active_openai_key:
            return ""
        oai_client = AsyncOpenAI(api_key=org_openai_key, base_url=settings.openai_base_url or None) if org_openai_key else self.openai_client
        if not oai_client:
            return ""
        encoded = base64.b64encode(image_bytes).decode("ascii")
        try:
            response = await oai_client.responses.create(
                model=settings.openai_model,
                instructions=vision_instruction,
                input=[{
                    "role": "user",
                    "content": [
                        {"type": "input_text", "text": "Ushbu mahsulot rasmini katalog qidiruvi uchun tavsifla."},
                        {"type": "input_image", "image_url": f"data:{mime_type};base64,{encoded}"},
                    ],
                }],
            )
            return (response.output_text or "").strip()
        except Exception:
            logger.exception("OpenAI rasm tavsifini olishda xatolik")
            return ""

    async def upsert_post(
        self,
        db: AsyncSession,
        *,
        channel_username: str,
        telegram_message_id: int,
        organization_id: int | None = None,
        text: str = "",
        posted_at: datetime | None = None,
        source_url: str | None = None,
        photo_file_id: str | None = None,
        photo_bytes: bytes | None = None,
        photo_mime_type: str = "image/jpeg",
    ) -> ChannelPost:
        channel = channel_username.lstrip("@").strip()
        query = select(ChannelPost).where(
            ChannelPost.channel_username == channel,
            ChannelPost.telegram_message_id == telegram_message_id,
        )
        if organization_id:
            query = query.where(ChannelPost.organization_id == organization_id)
        else:
            query = query.where(ChannelPost.organization_id.is_(None))

        result = await db.execute(query.order_by(ChannelPost.id.asc()).limit(1))
        post = result.scalars().first()
        if post is None:
            post = ChannelPost(
                channel_username=channel,
                telegram_message_id=telegram_message_id,
                organization_id=organization_id,
            )
            db.add(post)
        elif organization_id and post.organization_id is None:
            post.organization_id = organization_id

        image_path = None
        image_description = post.image_description if post else ""
        if photo_bytes:
            safe_channel = "".join(ch for ch in channel if ch.isalnum() or ch in "-_" ) or "channel"
            directory = Path(settings.storage_dir) / "channel_images" / safe_channel
            directory.mkdir(parents=True, exist_ok=True)
            extension = ".png" if photo_mime_type == "image/png" else ".jpg"
            target = directory / f"{telegram_message_id}{extension}"
            target.write_bytes(photo_bytes)
            image_path = str(target)
            try:
                image_description = await self.describe_image(
                    photo_bytes,
                    photo_mime_type,
                    organization_id=organization_id,
                    db=db,
                )
            except Exception:
                logger.exception("Rasm tavsifini yaratishda xatolik: msg_id=%s", telegram_message_id)
                image_description = ""

        post.text = text.strip()
        post.posted_at = posted_at or post.posted_at
        post.source_url = source_url or post.source_url
        post.photo_file_id = photo_file_id or post.photo_file_id
        post.image_path = image_path or post.image_path
        post.image_description = image_description or post.image_description
        content = "\n".join(part for part in [post.text, post.image_description] if part).strip()
        if content:
            try:
                post.embedding = await self.embed(content)
            except Exception:
                logger.exception("Embedding yaratishda xatolik: post_id=%s", telegram_message_id)
                post.embedding = None
        await db.flush()
        return post

    async def populate_product_embedding(self, product: Product) -> bool:
        """Best-effort generate vector embedding for a catalog product outside test mode."""
        if settings.is_testing or os.environ.get("PYTEST_CURRENT_TEST"):
            return False
        text_body = product_embedding_text(product)
        if not text_body:
            return False
        try:
            vec = await self.embed(text_body)
            if vec:
                product.embedding = vec
                return True
        except Exception:
            logger.debug("Product embedding generation skipped for code=%s", getattr(product, "code", None))
        return False

    async def get_index_stats(self, db: AsyncSession, organization_id: int) -> dict[str, Any]:
        """Return active Product & ChannelPost vector embedding coverage counts for a tenant."""
        from sqlalchemy import case

        prod_row = (
            await db.execute(
                select(
                    func.count(Product.id),
                    func.coalesce(func.sum(case((Product.embedding.is_not(None), 1), else_=0)), 0),
                ).where(
                    Product.organization_id == organization_id,
                    Product.is_active == True,  # noqa: E712
                )
            )
        ).first()
        post_row = (
            await db.execute(
                select(
                    func.count(ChannelPost.id),
                    func.coalesce(func.sum(case((ChannelPost.embedding.is_not(None), 1), else_=0)), 0),
                ).where(ChannelPost.organization_id == organization_id)
            )
        ).first()

        products_total = int(prod_row[0] or 0) if prod_row else 0
        products_embedded = int(prod_row[1] or 0) if prod_row else 0
        posts_total = int(post_row[0] or 0) if post_row else 0
        posts_embedded = int(post_row[1] or 0) if post_row else 0

        return {
            "products_total": products_total,
            "products_embedded": products_embedded,
            "products_pending": max(0, products_total - products_embedded),
            "posts_total": posts_total,
            "posts_embedded": posts_embedded,
            "posts_pending": max(0, posts_total - posts_embedded),
            "hybrid_search": "hnsw_fts" if _is_postgresql(db) else "lexical_fts",
        }

    async def backfill_embeddings(
        self,
        db: AsyncSession,
        organization_id: int,
        *,
        include_products: bool = True,
        include_posts: bool = True,
        batch_limit: int = 100,
    ) -> dict[str, Any]:
        """Generate missing vector embeddings for existing tenant products and channel posts."""
        capped_limit = max(1, min(int(batch_limit), 200))
        products_updated = 0
        products_failed = 0
        posts_updated = 0
        posts_failed = 0

        if include_products:
            pending_products = (
                await db.execute(
                    select(Product)
                    .where(
                        Product.organization_id == organization_id,
                        Product.is_active == True,  # noqa: E712
                        Product.embedding.is_(None),
                    )
                    .order_by(Product.id.desc())
                    .limit(capped_limit)
                )
            ).scalars().all()
            for prod in pending_products:
                text_body = product_embedding_text(prod)
                if not text_body:
                    continue
                try:
                    vec = await self.embed(text_body)
                except Exception:
                    vec = None
                if vec:
                    prod.embedding = vec
                    products_updated += 1
                else:
                    products_failed += 1

        if include_posts:
            pending_posts = (
                await db.execute(
                    select(ChannelPost)
                    .where(
                        ChannelPost.organization_id == organization_id,
                        ChannelPost.embedding.is_(None),
                    )
                    .order_by(ChannelPost.id.desc())
                    .limit(capped_limit)
                )
            ).scalars().all()
            for post in pending_posts:
                content = "\n".join(part for part in [post.text, post.image_description] if part).strip()
                if not content:
                    continue
                try:
                    vec = await self.embed(content)
                except Exception:
                    vec = None
                if vec:
                    post.embedding = vec
                    posts_updated += 1
                else:
                    posts_failed += 1

        if products_updated > 0 or posts_updated > 0:
            await db.commit()

        stats = await self.get_index_stats(db, organization_id)
        return {
            **stats,
            "ok": True,
            "products_updated": products_updated,
            "products_failed": products_failed,
            "posts_updated": posts_updated,
            "posts_failed": posts_failed,
            "updated_count": products_updated + posts_updated,
            "failed_count": products_failed + posts_failed,
        }

    async def search(self, db: AsyncSession, query: str, limit: int = 6, organization_id: int | None = None) -> list[ChannelPost]:
        vector = None
        try:
            embed_input = build_normalized_query_text(query)
            vector = await self.embed(embed_input or query)
        except Exception:
            logger.exception("Qidiruv embedding yaratishda xatolik")
            vector = None

        vector_rows: list[ChannelPost] = []
        if vector:
            distance = ChannelPost.embedding.cosine_distance(vector)
            stmt = select(ChannelPost).where(ChannelPost.embedding.is_not(None), distance < 0.62)
            if organization_id is not None:
                stmt = stmt.where(ChannelPost.organization_id == organization_id)
            stmt = stmt.order_by(distance).limit(max(limit * 3, limit))
            vector_rows = list((await db.execute(stmt)).scalars().all())

        fts_rows: list[ChannelPost] = []
        tokens = expand_search_tokens(query, max_tokens=16)
        if _is_postgresql(db) and tokens:
            tsquery_str = build_fts_or_tsquery(tokens)
            if tsquery_str:
                try:
                    fts_vec = func.to_tsvector(
                        sa_text("'simple'"),
                        _pg_concat_space(ChannelPost.text, ChannelPost.image_description),
                    )
                    tsq = func.to_tsquery(sa_text("'simple'"), tsquery_str)
                    fts_stmt = select(ChannelPost).where(fts_vec.op("@@")(tsq))
                    if organization_id is not None:
                        fts_stmt = fts_stmt.where(ChannelPost.organization_id == organization_id)
                    fts_stmt = fts_stmt.order_by(func.ts_rank_cd(fts_vec, tsq).desc()).limit(max(limit * 3, limit))
                    fts_rows = list((await db.execute(fts_stmt)).scalars().all())
                except Exception:
                    fts_rows = []

        if vector_rows or fts_rows:
            return fuse_hybrid_ranks(vector_rows, fts_rows, limit=limit)

        # Fallback for unembedded posts or when neither vector nor FTS matched
        if not tokens:
            return []

        def _escape_like(t: str) -> str:
            return t.replace("%", "\\%").replace("_", "\\_")

        conditions = [
            ChannelPost.text.ilike(f"%{_escape_like(token)}%") | ChannelPost.image_description.ilike(f"%{_escape_like(token)}%")
            for token in tokens
        ]
        stmt = select(ChannelPost).where(or_(*conditions))
        if organization_id is not None:
            stmt = stmt.where(ChannelPost.organization_id == organization_id)
        stmt = stmt.order_by(ChannelPost.posted_at.desc().nullslast()).limit(limit)
        return list((await db.execute(stmt)).scalars().all())

    async def search_products(
        self,
        db: AsyncSession,
        query: str,
        limit: int = 5,
        organization_id: int | None = None,
    ) -> list[Product]:
        """Hybrid vector + GIN FTS + Uzbek NLP ranking for active Product catalog items."""
        tokens = expand_search_tokens(query, max_tokens=16)
        if not tokens:
            return []

        is_pg = _is_postgresql(db)
        vector_rows: list[Product] = []
        fts_rows: list[Product] = []
        candidate_map: dict[int, Product] = {}

        if is_pg:
            # 1. PostgreSQL HNSW vector similarity when embedded products exist for tenant
            emb_exists_stmt = select(Product.id).where(Product.is_active == True, Product.embedding.is_not(None))  # noqa: E712
            if organization_id is not None:
                emb_exists_stmt = emb_exists_stmt.where(Product.organization_id == organization_id)
            has_embeddings = (await db.execute(emb_exists_stmt.limit(1))).scalar_one_or_none() is not None
            if has_embeddings:
                try:
                    embed_input = build_normalized_query_text(query)
                    vec = await self.embed(embed_input or query)
                except Exception:
                    vec = None
                if vec:
                    distance = Product.embedding.cosine_distance(vec)
                    vec_stmt = select(Product).where(
                        Product.is_active == True,  # noqa: E712
                        Product.embedding.is_not(None),
                        distance < 0.62,
                    )
                    if organization_id is not None:
                        vec_stmt = vec_stmt.where(Product.organization_id == organization_id)
                    vec_stmt = vec_stmt.order_by(distance).limit(max(limit * 3, 15))
                    vector_rows = list((await db.execute(vec_stmt)).scalars().all())
                    for p in vector_rows:
                        candidate_map[p.id] = p

            # 2. PostgreSQL GIN full-text index search across expanded Latin/Cyrillic/slang lexemes
            tsquery_str = build_fts_or_tsquery(tokens)
            if tsquery_str:
                try:
                    fts_vec = func.to_tsvector(
                        sa_text("'simple'"),
                        _pg_concat_space(Product.name, Product.category, Product.specs, Product.code),
                    )
                    tsq = func.to_tsquery(sa_text("'simple'"), tsquery_str)
                    fts_stmt = select(Product).where(Product.is_active == True, fts_vec.op("@@")(tsq))  # noqa: E712
                    if organization_id is not None:
                        fts_stmt = fts_stmt.where(Product.organization_id == organization_id)
                    fts_stmt = fts_stmt.order_by(func.ts_rank_cd(fts_vec, tsq).desc()).limit(max(limit * 4, 20))
                    fts_rows = list((await db.execute(fts_stmt)).scalars().all())
                    for p in fts_rows:
                        candidate_map[p.id] = p
                except Exception:
                    fts_rows = []

        # 3. Lexical / normalized fallback for SQLite or substring/partial SKUs when hybrid pool is sparse
        if len(candidate_map) < limit:
            stmt = select(Product).where(Product.is_active == True)  # noqa: E712
            if organization_id is not None:
                stmt = stmt.where(Product.organization_id == organization_id)
            rows = list((await db.execute(stmt.limit(1000))).scalars().all())
            for p in rows:
                candidate_map.setdefault(p.id, p)

        if not candidate_map:
            return []

        token_scores: dict[int, int] = {}
        for pid, prod in candidate_map.items():
            raw_haystack = f"{prod.name} {prod.category} {prod.specs} {prod.code}".lower()
            norm_haystack = normalize_for_matching(raw_haystack)
            combined_haystack = f"{raw_haystack} {norm_haystack}"
            hits = sum(1 for tok in tokens if tok in combined_haystack)
            if hits > 0:
                token_scores[pid] = hits

        if vector_rows or fts_rows:
            # Ensure lexical matches not in vector/fts also enter FTS fallback scoring if needed
            extra_rows = [
                candidate_map[pid]
                for pid, hits in sorted(token_scores.items(), key=lambda x: x[1], reverse=True)
                if hits > 0 and all(r.id != pid for r in vector_rows) and all(r.id != pid for r in fts_rows)
            ]
            return fuse_hybrid_ranks(vector_rows, [*fts_rows, *extra_rows], token_scores=token_scores, limit=limit)

        scored = [
            (hits, candidate_map[pid])
            for pid, hits in token_scores.items()
            if hits > 0
        ]
        scored.sort(key=lambda item: item[0], reverse=True)
        return [item[1] for item in scored[:limit]]

    async def sync_channel_posts(self, db: AsyncSession, channel_username: str, organization_id: int | None = None) -> int:
        """Sync posts from public Telegram channel web preview without MTProto login."""
        import re
        from html import unescape
        clean_name = channel_username.lstrip("@").strip()
        if not clean_name:
            return 0

        # Resolve organization_id if not provided. A channel username may be
        # connected by several tenants, so never pick an arbitrary row.
        if organization_id is None:
            org_rows = (
                await db.execute(
                    select(ConnectedChannel.organization_id)
                    .where(ConnectedChannel.channel_username == clean_name)
                    .distinct()
                )
            ).scalars().all()
            distinct_orgs = {row for row in org_rows}
            non_null_orgs = {row for row in distinct_orgs if row is not None}
            if len(non_null_orgs) == 1:
                organization_id = non_null_orgs.pop()
            elif not non_null_orgs and distinct_orgs == {None}:
                organization_id = None
            else:
                logger.warning(
                    "Kanal uchun organization_id noaniq yoki topilmadi: %s (orgs=%s)",
                    clean_name,
                    sorted(o for o in distinct_orgs if o is not None),
                )
                return 0
        url = f"https://t.me/s/{clean_name}"
        logger.info("Kanal postlari sinxronlanmoqda: %s", url)

        async with httpx.AsyncClient(headers={"User-Agent": "Mozilla/5.0"}, timeout=30.0) as client:
            resp = await client.get(url)
            if resp.status_code != 200:
                logger.warning("Telegram web sahifasi ochilmadi: code=%s url=%s", resp.status_code, url)
                return 0

            blocks = resp.text.split('<div class="tgme_widget_message ')
            imported = 0
            for block in blocks[1:]:
                post_m = re.search(r'data-post="([^"]+)"', block)
                if not post_m:
                    continue
                full_id = post_m.group(1)
                msg_id = int(full_id.split("/")[-1])

                text_m = re.search(r'<div class="tgme_widget_message_text[^>]*>(.*?)</div>\s*<div class="tgme_widget_message_footer', block, re.DOTALL)
                text = ""
                if text_m:
                    raw_text = text_m.group(1)
                    cleaned = re.sub(r'<br\s*/?>', '\n', raw_text)
                    cleaned = re.sub(r'<[^>]+>', '', cleaned)
                    text = unescape(cleaned).strip()

                photo_urls = re.findall(r"background-image:url\('([^']+)'\)", block)
                photo_bytes = None
                valid_photo_urls = [u for u in photo_urls if u.startswith("http://") or u.startswith("https://")]
                if valid_photo_urls:
                    try:
                        p_resp = await client.get(valid_photo_urls[-1])
                        if p_resp.status_code == 200:
                            photo_bytes = p_resp.content
                    except Exception:
                        photo_bytes = None

                date_m = re.search(r'<time datetime="([^"]+)"', block)
                posted_at = None
                if date_m:
                    try:
                        posted_at = datetime.fromisoformat(date_m.group(1))
                    except Exception:
                        posted_at = None

                if not text and not photo_bytes:
                    continue

                await self.upsert_post(
                    db,
                    channel_username=clean_name,
                    telegram_message_id=msg_id,
                    organization_id=organization_id,
                    text=text,
                    posted_at=posted_at,
                    source_url=f"https://t.me/{clean_name}/{msg_id}",
                    photo_bytes=photo_bytes,
                    photo_mime_type="image/jpeg",
                )
                imported += 1

            logger.info("Jami %s ta post sinxronlandi: kanal=%s", imported, clean_name)
            try:
                from app.services import settings_service
                await settings_service.update_channel_stats(db, clean_name, imported)
            except Exception:
                pass
            return imported

    async def sync_all_channels(self, db: AsyncSession, organization_id: int | None = None) -> dict[str, int]:
        """Sync posts from all active connected channels for the given organization."""
        from app.services import settings_service
        channels = await settings_service.list_channels(db, organization_id=organization_id)
        results: dict[str, int] = {}
        for ch in channels:
            try:
                cnt = await self.sync_channel_posts(db, ch.channel_username, organization_id=ch.organization_id or organization_id)
                results[ch.channel_username] = cnt
            except Exception:
                logger.exception("Kanalni sinxronlashda xatolik: %s", ch.channel_username)
                results[ch.channel_username] = 0
        return results

    async def extract_products_from_channel_posts(self, db: AsyncSession, organization_id: int) -> list[Product]:
        """Parse products, pricing, and specs from channel posts for a given tenant."""
        stmt = (
            select(ChannelPost)
            .where(ChannelPost.organization_id == organization_id)
            .order_by(ChannelPost.posted_at.desc().nullslast())
        )
        posts = (await db.execute(stmt)).scalars().all()
        created_products: list[Product] = []

        for post in posts:
            parsed = parse_product_from_text(post.text)
            if not parsed:
                continue
            code = f"PRD-{post.telegram_message_id}"
            existing = (await db.execute(
                select(Product).where(Product.organization_id == organization_id, Product.code == code)
            )).scalar_one_or_none()
            if existing is None:
                new_prod = Product(
                    organization_id=organization_id,
                    code=code,
                    name=parsed["name"],
                    category=parsed["category"],
                    specs=parsed["specs"],
                    price=parsed["price"],
                    stock="In Stock",
                    warranty=parsed["warranty"],
                    is_active=True,
                )
                if len(created_products) < 25:
                    await self.populate_product_embedding(new_prod)
                db.add(new_prod)
                created_products.append(new_prod)

        if created_products:
            await db.commit()
            for p in created_products:
                await db.refresh(p)
        return created_products

    async def ingest_manual_document(
        self,
        db: AsyncSession,
        *,
        organization_id: int,
        title: str,
        text: str,
        source_tag: str = "faq",
        source_url: str | None = None,
        max_chars: int = 900,
        overlap: int = 120,
    ) -> list[ChannelPost]:
        """Chunk manual FAQ / document text with semantic overlap and persist with embeddings."""
        cleaned = (text or "").strip()
        if not cleaned:
            return []
        clean_title = (title or "Qo'llanma").strip()[:160]
        clean_tag = re.sub(r"[^a-zA-Z0-9_-]+", "_", (source_tag or "faq").strip().lower()).strip("_") or "faq"
        channel_key = f"kb_{organization_id}_{clean_tag}"[:250]

        chunks = chunk_text(cleaned, max_chars=max_chars, overlap=overlap)
        base_msg_id = int(datetime.now(timezone.utc).timestamp() * 1000) * 100 + secrets.randbelow(90) + 10
        created_posts: list[ChannelPost] = []
        now = datetime.now(timezone.utc)

        for idx, chunk_body in enumerate(chunks):
            prefix = f"[{clean_title} #{idx + 1}/{len(chunks)}]\n" if len(chunks) > 1 else f"[{clean_title}]\n"
            full_text = f"{prefix}{chunk_body}"
            post = await self.upsert_post(
                db,
                organization_id=organization_id,
                channel_username=channel_key,
                telegram_message_id=base_msg_id + idx,
                text=full_text,
                posted_at=now,
                source_url=source_url,
            )
            created_posts.append(post)

        return created_posts


def _decode_bytes_with_fallback(raw_bytes: bytes) -> str:
    for enc in ("utf-8-sig", "utf-8", "cp1251", "latin-1"):
        try:
            return raw_bytes.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw_bytes.decode("utf-8", errors="replace")


def extract_text_from_pdf_bytes(raw_bytes: bytes) -> str:
    """Extract readable text from standard PDFs using pypdf if installed or zlib stream fallback."""
    try:
        import pypdf  # type: ignore

        reader = pypdf.PdfReader(io.BytesIO(raw_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        joined = "\n\n".join(p.strip() for p in pages if p and p.strip())
        if joined.strip():
            return joined.strip()
    except Exception:
        pass

    chunks: list[str] = []
    # Decompress FlateDecode / uncompressed PDF content streams and extract parenthesized text runs
    stream_re = re.compile(rb"stream\r?\n(.*?)\r?\n?endstream", re.DOTALL)
    literal_re = re.compile(rb"\(([^()\\]*(?:\\.[^()\\]*)*)\)")
    for match in stream_re.finditer(raw_bytes):
        raw_stream = match.group(1)
        data = raw_stream
        for wbits in (zlib.MAX_WBITS, -zlib.MAX_WBITS):
            try:
                data = zlib.decompress(raw_stream, wbits)
                break
            except Exception:
                continue
        for lit in literal_re.finditer(data):
            text_piece = _decode_bytes_with_fallback(lit.group(1))
            text_piece = (
                text_piece.replace(r"\n", "\n")
                .replace(r"\r", " ")
                .replace(r"\t", " ")
                .replace(r"\(", "(")
                .replace(r"\)", ")")
                .replace(r"\\", "\\")
            )
            cleaned = re.sub(r"[\x00-\x08\x0b-\x1f\x7f]+", " ", text_piece).strip()
            if len(cleaned) >= 2 and re.search(r"[A-Za-zА-Яа-яЁё0-9]", cleaned):
                chunks.append(cleaned)

    return " ".join(chunks).strip()


def parse_csv_product_rows(csv_text: str) -> list[dict[str, str]]:
    """Parse flexible UTF-8/BOM CSV text into normalized product dictionaries."""
    cleaned_csv = (csv_text or "").lstrip("\ufeff").strip()
    if not cleaned_csv:
        return []

    try:
        dialect = csv.Sniffer().sniff(cleaned_csv[:2048], delimiters=",;\t")
    except Exception:
        dialect = csv.excel

    reader = csv.DictReader(io.StringIO(cleaned_csv), dialect=dialect)
    if not reader.fieldnames:
        return []

    def _pick(row_norm: dict[str, str], keys: tuple[str, ...], default: str = "") -> str:
        for k in keys:
            val = row_norm.get(k)
            if val is not None and str(val).strip():
                return str(val).strip()
        return default

    items: list[dict[str, str]] = []
    for raw_row in reader:
        if not raw_row:
            continue
        row_norm = {
            (k or "").strip().lower(): (v or "").strip()
            for k, v in raw_row.items()
            if k is not None
        }
        name = _pick(row_norm, ("name", "nomi", "mahsulot", "product", "title", "товар", "название"))
        if not name:
            continue
        price = _pick(row_norm, ("price", "narx", "narxi", "цена", "cost"), "$0")
        category = _pick(row_norm, ("category", "kategoriya", "turkum", "категория"), "General")
        specs = _pick(row_norm, ("specs", "xususiyat", "xususiyatlar", "description", "tavsif", "описание"), "")
        stock_raw = _pick(row_norm, ("stock", "holat", "holati", "mavjud", "остаток"), "In Stock")
        warranty = _pick(row_norm, ("warranty", "kafolat", "гарантия"), "Mavjud")
        code = _pick(row_norm, ("code", "sku", "id", "kod", "артикул"), "")

        sl = stock_raw.lower()
        if "low" in sl or "kam" in sl:
            stock = "Low Stock"
        elif "pre" in sl or "buyurtma" in sl or "order" in sl:
            stock = "Pre-order"
        else:
            stock = "In Stock"

        items.append(
            {
                "code": code,
                "name": name[:255],
                "category": category[:120],
                "specs": specs[:2000],
                "price": price[:64],
                "stock": stock,
                "warranty": warranty[:120],
            }
        )
    return items


def extract_text_from_uploaded_file(filename: str, raw_bytes: bytes) -> tuple[str, list[dict[str, str]]]:
    """Extract RAG text and optional structured CSV product rows from uploaded documents."""
    ext = Path(filename or "document.txt").suffix.lower()
    csv_rows: list[dict[str, str]] = []

    if ext in (".txt", ".md", ".markdown", ".log"):
        return _decode_bytes_with_fallback(raw_bytes).strip(), csv_rows

    if ext == ".csv":
        decoded = _decode_bytes_with_fallback(raw_bytes)
        csv_rows = parse_csv_product_rows(decoded)
        if csv_rows:
            lines = [
                f"{r['name']} | Kategoriya: {r['category']} | Narxi: {r['price']} | Holat: {r['stock']} | Kafolat: {r['warranty']} | {r['specs']}".strip()
                for r in csv_rows
            ]
            return "\n".join(lines), csv_rows
        return decoded.strip(), []

    if ext == ".json":
        decoded = _decode_bytes_with_fallback(raw_bytes)
        try:
            parsed = json.loads(decoded)
            return json.dumps(parsed, ensure_ascii=False, indent=2), []
        except Exception:
            return decoded.strip(), []

    if ext == ".pdf":
        return extract_text_from_pdf_bytes(raw_bytes), []

    raise ValueError("Qo'llab-quvvatlanadigan formatlar: .txt, .md, .csv, .json, .pdf")


knowledge = KnowledgeService()


"""tenant-scoped unique constraints for channel_posts and products

Revision ID: g7h8i9j0k1l2
Revises: f6a7b8c9d0e1
Create Date: 2026-12-01 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "g7h8i9j0k1l2"
down_revision: Union[str, Sequence[str], None] = "f6a7b8c9d0e1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return

    insp = sa.inspect(bind)
    tables = set(insp.get_table_names())

    if "channel_posts" in tables:
        cp_cols = {c["name"] for c in insp.get_columns("channel_posts")}
        if "organization_id" not in cp_cols:
            op.execute(
                sa.text(
                    "ALTER TABLE channel_posts ADD COLUMN organization_id INTEGER "
                    "REFERENCES organizations(id) ON DELETE CASCADE"
                )
            )
        # NULL organization_id rows would bypass the composite unique (NULLs are
        # distinct in Postgres). Backfill them to the default organization,
        # matching saas_service.seed_plans_and_defaults legacy backfill.
        op.execute(
            sa.text(
                "UPDATE channel_posts SET organization_id = ("
                "  SELECT id FROM organizations ORDER BY id LIMIT 1"
                ") WHERE organization_id IS NULL"
            )
        )
        op.execute(sa.text("ALTER TABLE channel_posts DROP CONSTRAINT IF EXISTS uq_channel_post_id"))
        op.execute(
            sa.text(
                "ALTER TABLE channel_posts ADD CONSTRAINT uq_channel_post_tenant_msg "
                "UNIQUE (organization_id, channel_username, telegram_message_id)"
            )
        )

    if "organizations" in tables:
        org_cols = {c["name"] for c in insp.get_columns("organizations")}
        if "webhook_secret" in org_cols:
            op.execute(sa.text("ALTER TABLE organizations ALTER COLUMN webhook_secret TYPE TEXT"))

    if "products" in tables:
        prod_cols = {c["name"] for c in insp.get_columns("products")}
        if "organization_id" not in prod_cols:
            op.execute(
                sa.text(
                    "ALTER TABLE products ADD COLUMN organization_id INTEGER "
                    "REFERENCES organizations(id) ON DELETE CASCADE"
                )
            )
        # Rename duplicate product codes inside the same tenant so the new
        # constraint can be created without deleting catalog rows.
        op.execute(
            sa.text(
                "UPDATE products p SET code = p.code || '_dup' || p.id "
                "WHERE p.id NOT IN ("
                "  SELECT MIN(id) FROM products GROUP BY organization_id, code"
                ")"
            )
        )
        op.execute(sa.text("ALTER TABLE products DROP CONSTRAINT IF EXISTS uq_product_org_code"))
        op.execute(
            sa.text(
                "ALTER TABLE products ADD CONSTRAINT uq_product_org_code "
                "UNIQUE (organization_id, code)"
            )
        )


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return

    op.execute(sa.text("ALTER TABLE products DROP CONSTRAINT IF EXISTS uq_product_org_code"))
    op.execute(sa.text("ALTER TABLE channel_posts DROP CONSTRAINT IF EXISTS uq_channel_post_tenant_msg"))
    op.execute(
        sa.text(
            "ALTER TABLE channel_posts ADD CONSTRAINT uq_channel_post_id "
            "UNIQUE (channel_username, telegram_message_id)"
        )
    )

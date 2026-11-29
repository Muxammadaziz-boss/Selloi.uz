from functools import lru_cache
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

KNOWN_INSECURE_SECRETS = {
    "",
    "secret",
    "changeme",
    "super_secret_jwt_key_change_in_production_2026",
    "super_secret_admin_token_2026_xyz",
    "internal_ingest_token_secret_2026_abc",
    "webhook_secret_2026_abc123",
    "tg_secret_webhook_token_2026_xyz",
    "session_signing_secret_key_random_2026_abc",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    app_name: str = "AI Sales Assistant"
    api_host: str = "0.0.0.0"
    api_port: int = 8000

    database_url: str = "postgresql+asyncpg://sales:sales_local_dev_password@localhost:5432/aisales"
    redis_url: str = "redis://localhost:6379/0"

    telegram_bot_token: str = ""
    telegram_webhook_secret: str = ""
    telegram_public_channel: str = ""
    telegram_admin_chat_id: str = ""
    public_webhook_url: str = ""

    openai_api_key: str = ""
    openai_base_url: str = ""
    openai_model: str = "gpt-4.1-mini"
    openai_embedding_model: str = "text-embedding-3-small"
    openai_embedding_dim: int = 1536

    # Google Gemini API
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.1-flash-lite"
    gemini_embedding_model: str = "gemini-embedding-001"
    ai_provider: str = "auto"  # "gemini", "openai", or "auto"

    admin_api_token: str = ""
    internal_ingest_token: str = ""
    admin_telegram_id: int = 0  # Owner Telegram user ID: set in .env
    admin_email: str = ""  # Owner email address(es), comma-separated in .env

    # TezCheck Payment Gateway
    tezcheck_api_url: str = "https://api.tezcheck.uz/api/merchant/v1"
    tezcheck_api_key: str = ""
    tezcheck_secret_key: str = ""
    tezcheck_merchant_id: str = ""
    tezcheck_cash_desk_code: str = ""

    # Background Workers
    run_background_workers: bool = False
    worker_concurrency: int = 2
    worker_batch_size: int = 10
    worker_poll_interval_seconds: float = 1.0

    telegram_api_id: int | None = None
    telegram_api_hash: str = ""
    telegram_phone: str = ""

    # Optional SMTP Email Delivery (password reset fallback & team invites)
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    smtp_use_tls: bool = True
    smtp_use_ssl: bool = False

    storage_dir: str = "./storage"
    allowed_origins: str = "http://localhost:3000"  # Comma-separated for multiple
    trusted_proxies: str = "127.0.0.1,::1"  # Comma-separated IP addresses or CIDR blocks

    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 1440  # 24 hours

    encryption_key: str = ""  # Fernet key (32 url-safe base64-encoded bytes)

    @property
    def is_production(self) -> bool:
        return self.app_env.strip().lower() in ("production", "prod")

    @property
    def is_testing(self) -> bool:
        return self.app_env.strip().lower() in ("test", "testing")

    @property
    def base_url(self) -> str:
        return self.public_webhook_url or f"http://{self.api_host}:{self.api_port}"

    @property
    def smtp_configured(self) -> bool:
        return bool(self.smtp_host.strip())

    @model_validator(mode="after")
    def validate_security_settings(self) -> "Settings":
        if self.is_production:
            # 1. JWT Secret
            if not self.jwt_secret or len(self.jwt_secret) < 32 or self.jwt_secret in KNOWN_INSECURE_SECRETS:
                raise ValueError(
                    "Production security failure: JWT_SECRET must be configured with a strong, "
                    "non-default secret at least 32 characters long."
                )

            # 2. Telegram Webhook Secret
            if (
                not self.telegram_webhook_secret
                or len(self.telegram_webhook_secret) < 16
                or self.telegram_webhook_secret in KNOWN_INSECURE_SECRETS
            ):
                raise ValueError(
                    "Production security failure: TELEGRAM_WEBHOOK_SECRET must be configured with a strong, "
                    "non-default secret at least 16 characters long."
                )

            # 3. Admin API Token
            if (
                not self.admin_api_token
                or len(self.admin_api_token) < 16
                or self.admin_api_token in KNOWN_INSECURE_SECRETS
            ):
                raise ValueError(
                    "Production security failure: ADMIN_API_TOKEN must be configured with a strong, "
                    "non-default secret at least 16 characters long."
                )

            # 4. Database URL
            if "sales_local_dev_password" in self.database_url:
                raise ValueError(
                    "Production security failure: DATABASE_URL contains default development credentials."
                )

            # 5. Encryption Key
            if (
                not self.encryption_key
                or len(self.encryption_key) < 32
                or self.encryption_key in KNOWN_INSECURE_SECRETS
            ):
                raise ValueError(
                    "Production security failure: ENCRYPTION_KEY must be configured with a 32-byte urlsafe Fernet key."
                )

            # 6. Internal Ingest Token (mandatory in production: guards cross-tenant knowledge ingest)
            if (
                not self.internal_ingest_token
                or len(self.internal_ingest_token) < 16
                or self.internal_ingest_token in KNOWN_INSECURE_SECRETS
            ):
                raise ValueError(
                    "Production security failure: INTERNAL_INGEST_TOKEN must be configured with a strong, "
                    "non-default secret at least 16 characters long."
                )
        else:
            # Development and test convenience fallback
            if not self.jwt_secret:
                self.jwt_secret = "dev_insecure_jwt_secret_key_only_for_local_testing_32chars_long"
            if not self.encryption_key:
                self.encryption_key = "MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE="
            if not self.admin_telegram_id:
                self.admin_telegram_id = 999888777
            if not self.public_webhook_url:
                self.public_webhook_url = "https://selloi.uz"

        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

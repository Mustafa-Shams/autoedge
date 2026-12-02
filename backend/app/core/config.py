import os
import sys
from pydantic_settings import BaseSettings
from pydantic import ConfigDict, field_validator
from decimal import Decimal


_in_tests = os.getenv("AUTOEDGE_TESTING") == "1" or "pytest" in sys.modules


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=None if _in_tests else ".env", validate_assignment=True)

    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    CORS_ORIGINS: str = "http://localhost:5173"

    # Storefront settings
    SHOWROOM_TIMEZONE: str = "Asia/Karachi"
    DEMO_STARTING_BALANCE: Decimal = Decimal("50000.00")
    RESERVATION_DEPOSIT_PERCENT: int = 10
    RESERVATION_MIN_HOLD_DAYS: int = 7
    RESERVATION_MAX_HOLD_DAYS: int = 30
    CANCELLATION_FEE_PERCENT: int = 10
    # Owner decision 2026-12-01: an approved cancellation of a fully paid sale before pickup refunds 80% of the cash and
    # wallet payments to the demo wallet; the showroom keeps a 20% cancellation fee. (Replaces the earlier 20% refund.)
    SALE_CANCELLATION_REFUND_PERCENT: int = 80
    MAX_ACTIVE_RESERVATIONS_PER_CUSTOMER: int = 3
    # Demo card CVVs are derived with HMAC-SHA256 under this secret (docs/CARD_SYSTEM.md). Required for card payments:
    # missing or shorter than 32 characters means card payments fail closed. Never logged, never given a default.
    CARD_CVV_SECRET: str = ""
    MAX_ACTIVE_TEST_DRIVES_PER_CUSTOMER: int = 3
    TEST_DRIVE_REQUEST_EXPIRY_HOURS: int = 48
    TRADE_IN_OFFER_VALID_DAYS: int = 7
    # F1 password reset: link lifetimes and database-counted request limits.
    PASSWORD_RESET_TTL_MINUTES: int = 60
    PASSWORD_SETUP_TTL_HOURS: int = 72
    PASSWORD_RESET_MAX_PER_ACCOUNT_PER_HOUR: int = 3
    PASSWORD_RESET_MAX_PER_IP_PER_HOUR: int = 10

    # Email settings
    EMAIL_PROVIDER: str = "none"  # brevo | sendgrid | none
    EMAIL_API_KEY: str = ""
    EMAIL_FROM_ADDRESS: str = ""
    EMAIL_FROM_NAME: str = "AutoEdge"
    EMAIL_SUPPRESS_DOMAINS: str = "example.com,example.org,example.net,email.com,test.com,autoedge.com"

    @field_validator("EMAIL_PROVIDER", "EMAIL_API_KEY", "EMAIL_FROM_ADDRESS", "EMAIL_FROM_NAME")
    @classmethod
    def clean_email_setting(cls, value: str) -> str:
        value = value.strip()
        while len(value) >= 2 and value[0] in {"'", '"'} and value[-1] == value[0]:
            value = value[1:-1].strip()
        return value

    # Store URLs
    STORE_BASE_URL: str = "http://localhost:5174"

    # Listing photos (staff upload): signed uploads to Cloudinary. Empty = upload not configured (the endpoint answers
    # 503 "Image upload is not configured"; existing photos keep working). Never logged.
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    @field_validator("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET", "CARD_CVV_SECRET")
    @classmethod
    def clean_cloudinary_setting(cls, value: str) -> str:
        value = value.strip()
        while len(value) >= 2 and value[0] in {"'", '"'} and value[-1] == value[0]:
            value = value[1:-1].strip()
        return value

    # Image sources (local only — used by fetch_vehicle_images.py)
    PEXELS_API_KEY: str = ""
    UNSPLASH_ACCESS_KEY: str = ""


if _in_tests:
    from app.core.test_database import test_database_url

    settings = Settings(_env_file=None, DATABASE_URL=test_database_url().render_as_string(hide_password=False),
                        SECRET_KEY="local-test-only", EMAIL_PROVIDER="none",
                        CARD_CVV_SECRET="local-test-only-card-cvv-secret-not-for-production")
else:
    settings = Settings()

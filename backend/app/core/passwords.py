"""Customer password rules (F1): one function for registration, change-password and password reset."""
import re


def validate_customer_password(value: str) -> str:
    """Return the password unchanged, or raise ValueError with the first rule it breaks."""
    if value != value.strip() or len(value.encode("utf-8")) > 72:
        raise ValueError("Password must be at most 72 bytes with no surrounding spaces")
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters")
    if not re.search(r"[a-zA-Z]", value):
        raise ValueError("Password must contain at least one letter")
    if not re.search(r"\d", value):
        raise ValueError("Password must contain at least one digit")
    return value

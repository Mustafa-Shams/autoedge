"""Card payment fields and the card API shapes (docs/CARD_SYSTEM.md)."""
import re
from typing import Annotated, Optional

from pydantic import AfterValidator, BaseModel, SecretStr


def _three_digits(value: SecretStr) -> SecretStr:
    if not re.fullmatch(r"[0-9]{3}", value.get_secret_value()):
        raise ValueError("Enter the 3-digit CVV from the back of your card")
    return value


# The CVV typed by the customer: a SecretStr, so it never appears in reprs, logs or validation errors.
Cvv = Annotated[SecretStr, AfterValidator(_three_digits)]


class CardResponse(BaseModel):
    card_id: int
    number: str               # full number: the owner's own card only
    number_grouped: str
    last4: str
    holder: str
    expiry: str               # MM/YY
    status: str               # Active | Frozen
    expired: bool
    cvv: Optional[str] = None  # derived for the owner; None when card payments are unavailable
    cvv_available: bool
    locked_minutes_left: int = 0

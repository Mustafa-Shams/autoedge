"""VIN rules: the single source of truth on the server (docs/VIN_RULES.md; owner decision Option A, strict
international VIN).

- Normalise first: trim, remove spaces and dashes, upper case.
- Valid = exactly 17 characters, letters A to Z except I, O and Q, and digits 0 to 9. No check-digit test (it fails for
  many genuine non-North-American VINs).
The frontends mirror this in packages/ui-kit/utils/vin.js; both are tested against the same cases
(packages/ui-kit/utils/vin-cases.json).
"""
import re
from typing import Annotated, Optional

from pydantic import BeforeValidator
from pydantic_core import PydanticCustomError

VIN_LENGTH = 17
VIN_PATTERN = re.compile(r"[A-HJ-NPR-Z0-9]{17}")
VIN_SQL_PATTERN = "^[A-HJ-NPR-Z0-9]{17}$"   # the same rule for PostgreSQL CHECK constraints and reports
VIN_MESSAGE = "VIN must be 17 characters: letters and numbers only (no I, O or Q)."
VIN_REQUIRED_MESSAGE = "Enter the VIN. " + VIN_MESSAGE


def normalise_vin(raw: Optional[str]) -> str:
    """Trim, remove spaces and dashes, upper case. None becomes ''."""
    return re.sub(r"[\s-]+", "", raw or "").upper()


def is_valid_vin(raw: Optional[str]) -> bool:
    return bool(VIN_PATTERN.fullmatch(normalise_vin(raw)))


def validate_vin(raw: Optional[str]) -> str:
    """The normalised VIN, or ValueError with the owner's message."""
    vin = normalise_vin(raw)
    if not VIN_PATTERN.fullmatch(vin):
        raise ValueError(VIN_MESSAGE)
    return vin


def _required(value):
    if value is None or not isinstance(value, str) or not normalise_vin(value):
        raise PydanticCustomError("vin_required", VIN_REQUIRED_MESSAGE)
    vin = normalise_vin(value)
    if not VIN_PATTERN.fullmatch(vin):
        raise PydanticCustomError("vin", VIN_MESSAGE)
    return vin


def _optional(value):
    if value is None or (isinstance(value, str) and not normalise_vin(value)):
        return None                      # optional field left empty
    if not isinstance(value, str):
        raise PydanticCustomError("vin", VIN_MESSAGE)
    return _required(value)


# Request-schema field types: every API route that takes a VIN uses one of these, so the rule is enforced on the
# server for every entry route, not only in the forms. The value reaching the route is already normalised.
Vin = Annotated[str, BeforeValidator(_required)]
OptionalVin = Annotated[Optional[str], BeforeValidator(_optional)]

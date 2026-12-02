"""VIN uniqueness across the system and the "fix an old invalid VIN" rule (docs/VIN_RULES.md).

A car in the system = a listing's VIN (`vehicles.vin_number`), a current stock unit (`inventory_units`, not superseded)
or a held trade-in (`trade_acquisitions`, not returned or listed). Values are compared normalised on both sides, so an
older value stored in lower case or with spaces still counts. Garage cars (customers' own cars) are not "in the system":
a bought car shares its unit's VIN by design.
"""
from typing import Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.vin import VIN_MESSAGE, VIN_PATTERN, normalise_vin
from app.models.deal import Deal, InventoryUnit
from app.models.trade_acquisition import TradeAcquisition
from app.models.vehicle import Vehicle

DUPLICATE_MESSAGE = "This VIN is already in our system ({where}). Check the VIN, or update the existing record."
LEGACY_MESSAGE = "The saved VIN on this record is not valid. " + VIN_MESSAGE + " Correct it to save your changes."


def _norm(column):
    return func.upper(func.regexp_replace(func.coalesce(column, ""), "[[:space:]-]", "", "g"))


def find_vin_holder(db: Session, vin: str, *, exclude_vehicle: Optional[int] = None, exclude_unit: Optional[int] = None,
                    exclude_trade: Optional[int] = None) -> Optional[str]:
    """Where this (normalised) VIN already is, e.g. "stock unit #12", or None. Units of `exclude_vehicle` are its own."""
    vin = normalise_vin(vin)
    if not vin:
        return None
    listing = db.query(Vehicle.vehicle_id).filter(_norm(Vehicle.vin_number) == vin)
    if exclude_vehicle is not None:
        listing = listing.filter(Vehicle.vehicle_id != exclude_vehicle)
    if (row := listing.first()) is not None:
        return f"listing #{row.vehicle_id}"
    # A unit already collected by its buyer has left our stock: its car may come back as a trade-in.
    collected = db.query(Deal.unit_id).filter(Deal.stage == "Collected", Deal.unit_id.isnot(None))
    unit = db.query(InventoryUnit.unit_id).filter(_norm(InventoryUnit.vin) == vin, InventoryUnit.superseded_by_trade.is_(None),
                                                  InventoryUnit.unit_id.notin_(collected))
    if exclude_unit is not None:
        unit = unit.filter(InventoryUnit.unit_id != exclude_unit)
    if exclude_vehicle is not None:
        unit = unit.filter((InventoryUnit.vehicle_id != exclude_vehicle) | InventoryUnit.vehicle_id.is_(None))
    if (row := unit.first()) is not None:
        return f"stock unit #{row.unit_id}"
    held = db.query(TradeAcquisition.trade_in_id).filter(
        _norm(TradeAcquisition.vin) == vin, TradeAcquisition.returned_at.is_(None), TradeAcquisition.listing_id.is_(None))
    if exclude_trade is not None:
        held = held.filter(TradeAcquisition.trade_in_id != exclude_trade)
    if (row := held.first()) is not None:
        return f"trade-in #{row.trade_in_id}"
    return None


def ensure_vin_free(db: Session, vin: Optional[str], **exclude) -> None:
    """ValueError with the duplicate message when the VIN already belongs to another car in the system."""
    if vin and (where := find_vin_holder(db, vin, **exclude)):
        raise ValueError(DUPLICATE_MESSAGE.format(where=where))


def ensure_legacy_vin_fixed(stored: Optional[str], incoming_given: bool) -> None:
    """An older row may hold a VIN that breaks today's rule (never rewritten by the migration). Staff must correct it
    the next time they edit that row: the database check (NOT VALID) refuses any update while it stays invalid."""
    # The database check compares the stored text as it is, so a lower-case or spaced older value needs fixing too.
    if stored and stored.strip() and not VIN_PATTERN.fullmatch(stored) and not incoming_given:
        raise ValueError(LEGACY_MESSAGE)

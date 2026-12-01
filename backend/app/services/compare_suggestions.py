"""Compare suggestions: plain rules, no AI. Suggestions are only offered; the customer adds a car with one tap.

For a base car, candidates are published cars in stock, never the base car and never a car already selected. A
candidate must match at least one rule; it scores:
  same body type      +3   chip "Same body type"
  price within 25%    +3   chip "Similar price"
  same make           +2   chip "Same brand"
Ties go to the closest model year, then the closest price, then the lower id (stable order). At most 4 are returned.
"""
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.vehicle import Vehicle

PRICE_BAND = Decimal("0.25")
LIMIT = 4
RULES = (("body", 3, "Same body type"), ("price", 3, "Similar price"), ("make", 2, "Same brand"))


def _same(a, b) -> bool:
    return bool(a) and bool(b) and a.strip().lower() == b.strip().lower()


def match(base: Vehicle, car: Vehicle) -> tuple[int, list[str]]:
    """Score and reason chips of one candidate against the base car."""
    hits = {
        "body": _same(base.body_type, car.body_type),
        "price": base.price > 0 and abs(Decimal(car.price) - Decimal(base.price)) <= PRICE_BAND * Decimal(base.price),
        "make": _same(base.make, car.make),
    }
    score = sum(points for key, points, _ in RULES if hits[key])
    return score, [chip for key, _, chip in RULES if hits[key]]


def suggestions(db: Session, base: Vehicle, exclude: set[int] = frozenset(), limit: int = LIMIT):
    """[(vehicle, reasons)] best first."""
    skip = set(exclude) | {base.vehicle_id}
    candidates = db.query(Vehicle).filter(Vehicle.is_published.is_(True), Vehicle.stock_quantity > 0).all()
    ranked = []
    for car in candidates:
        if car.vehicle_id in skip:
            continue
        score, reasons = match(base, car)
        if score:
            ranked.append((-score, abs(car.year - base.year), abs(Decimal(car.price) - Decimal(base.price)),
                           car.vehicle_id, car, reasons))
    ranked.sort(key=lambda row: row[:4])
    return [(car, reasons) for *_, car, reasons in ranked[:limit]]

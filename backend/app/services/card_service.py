"""The customer's demo bank card: issue, CVV derivation, payment authorisation and lockout (docs/CARD_SYSTEM.md).

- One card per customer (unique index); 16-digit Luhn-valid numbers with the fake issuer prefix 990001.
- The CVV is HMAC-SHA256(CARD_CVV_SECRET, "<card_id>:<YYYY>-<MM>") reduced to 3 digits. It is never stored and never
  logged; it is compared in constant time. Without a usable secret (32+ characters) card payments fail closed.
- 5 wrong CVVs within 15 minutes pause card payments on that card for 15 minutes. A decline is committed before its
  error is returned, so the payment's rollback can never erase a failed attempt; the card row is locked FOR UPDATE so
  parallel attempts are counted one by one.
- Errors never say which detail was wrong.
"""
import hashlib
import hmac
import math
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.time import utcnow
from app.models.customer_card import CustomerCard

PREFIX = "990001"
VALID_YEARS = 5
MAX_FAILED = 5
WINDOW = timedelta(minutes=15)
LOCK = timedelta(minutes=15)
MIN_SECRET_LENGTH = 32

DECLINED = "Card payment declined. Check your card details and try again."
UNAVAILABLE = "Card payments are unavailable right now. Please try again later."
FROZEN = "This card is frozen. Unfreeze it on your Bank page to pay."
EXPIRED = "This card has expired."


class CardError(Exception):
    """A refused card payment. ``code``: declined | locked | frozen | expired | unavailable."""

    def __init__(self, code: str, message: str, status_code: int, minutes_left: int | None = None):
        super().__init__(message)
        self.code, self.message, self.status_code, self.minutes_left = code, message, status_code, minutes_left

    @property
    def detail(self) -> dict:
        detail = {"code": self.code, "message": self.message}
        if self.minutes_left is not None:
            detail["minutes_left"] = self.minutes_left
        return detail


# ── Numbers ───────────────────────────────────────────────────────────

def luhn_check_digit(body: str) -> str:
    total = 0
    for i, ch in enumerate(reversed(body)):
        d = int(ch)
        if i % 2 == 0:
            d = d * 2 - 9 if d * 2 > 9 else d * 2
        total += d
    return str((10 - total % 10) % 10)


def is_luhn_valid(number: str) -> bool:
    return number.isdigit() and luhn_check_digit(number[:-1]) == number[-1]


def new_card_number() -> str:
    body = PREFIX + "".join(secrets.choice("0123456789") for _ in range(9))
    return body + luhn_check_digit(body)


def grouped(number: str) -> str:
    return " ".join(number[i:i + 4] for i in range(0, 16, 4))


def masked(card: CustomerCard) -> str:
    return f"•••• {card.card_number[-4:]}"


def label(card: CustomerCard) -> str:
    """How a payment names the card: 'AutoEdge Demo Bank card •••• 1234'."""
    return f"AutoEdge Demo Bank card {masked(card)}"


def _add_months(moment: datetime, months: int) -> tuple[int, int]:
    index = moment.year * 12 + moment.month - 1 + months
    return index // 12, index % 12 + 1


def issue_card(db: Session, customer_id: int) -> CustomerCard:
    """The customer's card, created when missing (unique number, retried on a clash)."""
    existing = db.query(CustomerCard).filter_by(customer_id=customer_id).one_or_none()
    if existing:
        return existing
    year, month = _add_months(utcnow(), VALID_YEARS * 12)
    for _ in range(10):
        card = CustomerCard(customer_id=customer_id, card_number=new_card_number(), expiry_month=month,
                            expiry_year=year, status="Active", issued_at=utcnow())
        try:
            with db.begin_nested():
                db.add(card)
                db.flush()
            return card
        except IntegrityError:
            existing = db.query(CustomerCard).filter_by(customer_id=customer_id).one_or_none()
            if existing:  # created by a parallel request
                return existing
    raise RuntimeError("Could not issue a unique card number")


def ensure_card(db: Session, customer_id: int) -> CustomerCard:
    return issue_card(db, customer_id)


def last4(db: Session, customer_id: int) -> str | None:
    """Last 4 digits of the customer's card (receipts and staff views; never more)."""
    number = db.query(CustomerCard.card_number).filter_by(customer_id=customer_id).scalar()
    return number[-4:] if number else None


# ── Expiry and CVV ────────────────────────────────────────────────────

def expiry_text(card: CustomerCard) -> str:
    return f"{card.expiry_month:02d}/{card.expiry_year % 100:02d}"


def is_expired(card: CustomerCard, now: datetime | None = None) -> bool:
    now = now or utcnow()
    return (now.year, now.month) > (card.expiry_year, card.expiry_month)


def secret_ready() -> bool:
    return len(settings.CARD_CVV_SECRET or "") >= MIN_SECRET_LENGTH


def cvv_for(card: CustomerCard) -> str | None:
    """The card's CVV, or None when no usable secret is configured (never a fallback value)."""
    if not secret_ready():
        return None
    message = f"{card.card_id}:{card.expiry_year:04d}-{card.expiry_month:02d}".encode()
    digest = hmac.new(settings.CARD_CVV_SECRET.encode(), message, hashlib.sha256).hexdigest()
    return f"{int(digest, 16) % 1000:03d}"


def minutes_left(card: CustomerCard, now: datetime | None = None) -> int:
    now = now or utcnow()
    if not card.locked_until or card.locked_until <= now:
        return 0
    return max(1, math.ceil((card.locked_until - now).total_seconds() / 60))


# ── Authorisation ─────────────────────────────────────────────────────

def _decline(db: Session, card: CustomerCard, error: CardError, reason: str | None) -> CardError:
    """Record a decline (and tell the customer by notification and email), commit it, and return the error."""
    if reason:
        from app.services.customer_events import notify_event
        notify_event(db, "card_payment_declined", card.customer_id, card=masked(card), reason=reason)
    db.commit()
    return error


def authorise(db: Session, customer_id: int, cvv: str) -> CustomerCard:
    """Check the customer's card and CVV before a payment. Returns the locked card; raises CardError otherwise.

    Call it before the payment takes any other lock or writes anything: a decline commits the session.
    """
    if not secret_ready():
        raise CardError("unavailable", UNAVAILABLE, 503)
    card = ensure_card(db, customer_id)
    card = db.query(CustomerCard).filter_by(card_id=card.card_id).populate_existing().with_for_update().one()
    now = utcnow()
    if card.status == "Frozen":
        raise _decline(db, card, CardError("frozen", FROZEN, 409), "the card is frozen")
    if is_expired(card, now):
        raise _decline(db, card, CardError("expired", EXPIRED, 409), "the card has expired")
    left = minutes_left(card, now)
    if left:
        db.commit()  # nothing new to record (already locked, already told); keeps a card created just now
        raise CardError("locked", _locked_message(left), 423, left)
    if hmac.compare_digest(str(cvv).encode(), (cvv_for(card) or "").encode()):
        card.failed_cvv_count, card.failed_window_start, card.locked_until = 0, None, None
        return card
    if not card.failed_window_start or now - card.failed_window_start > WINDOW:
        card.failed_window_start, card.failed_cvv_count = now, 0
    card.failed_cvv_count += 1
    if card.failed_cvv_count >= MAX_FAILED:
        card.locked_until, card.failed_cvv_count, card.failed_window_start = now + LOCK, 0, None
        left = minutes_left(card, now)
        raise _decline(db, card, CardError("locked", _locked_message(left), 423, left),
                       f"too many attempts, so card payments are paused for {left} minutes")
    raise _decline(db, card, CardError("declined", DECLINED, 402), "the card details did not match")


def _locked_message(left: int) -> str:
    return f"Too many attempts. Card payments are paused for {left} minute{'s' if left != 1 else ''}."


def authorised(db: Session, card: CustomerCard, amount, what: str) -> None:
    """In-app note that a card payment went through (no email: the confirmation email already says so)."""
    from app.services.customer_events import money, notify_event
    notify_event(db, "card_payment_authorised", card.customer_id, card=masked(card), amount=money(amount), what=what)


# ── Freeze ────────────────────────────────────────────────────────────

def set_frozen(db: Session, customer_id: int, frozen: bool) -> CustomerCard:
    card = ensure_card(db, customer_id)
    card = db.query(CustomerCard).filter_by(card_id=card.card_id).populate_existing().with_for_update().one()
    target = "Frozen" if frozen else "Active"
    if card.status != target:
        from app.services.customer_events import notify_event
        if frozen:
            card.status = "Frozen"
            card.frozen_at = utcnow()
            notify_event(db, "card_frozen", customer_id, card=masked(card))
        else:
            card.status = "Active"
            card.frozen_at = None
            notify_event(db, "card_unfrozen", customer_id, card=masked(card))
    return card

"""Reservation service — the core DB showpiece.

Full transactional reserve/cancel/expire/convert with:
- Row locking in order: vehicle → reservation → bank_account (Article XIII)
- Idempotency keys (no double charging)
- Stock movement + bank transaction ledger entries
- FOR UPDATE SKIP LOCKED for concurrent expiry sweeps
- Notifications on all state changes
"""
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from decimal import Decimal, ROUND_HALF_UP
from typing import Optional, Tuple

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.services import card_service
from app.core.time import utcnow
from app.models.bank_account import BankAccount
from app.models.bank_transaction import BankTransaction
from app.models.customer_account import CustomerAccount
from app.models.reservation import Reservation
from app.models.stock_movement import StockMovement
from app.models.vehicle import Vehicle
from app.models.test_drive import TestDrive
from app.models.trade_in_request import TradeInRequest
from app.services import bank_service, stock_service
from app.services.deal_service import reserve_unit, release_unit
from app.services.notify_service import notify


class ReservationError(Exception):
    """Base exception for reservation errors."""
    def __init__(self, message: str, status_code: int = 400):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def hold_amounts(vehicle):
    cents = Decimal("0.01")
    deposit = (vehicle.price * settings.RESERVATION_DEPOSIT_PERCENT / 100).quantize(cents, rounding=ROUND_HALF_UP)
    refund = (deposit * (100 - Decimal(str(settings.CANCELLATION_FEE_PERCENT))) / 100).quantize(cents, rounding=ROUND_HALF_UP)
    return dict(price=str(vehicle.price), deposit=str(deposit), refund=str(refund))


def hold_quote(vehicle, customer_id, days):
    if not vehicle or not vehicle.is_published or vehicle.stock_quantity < 1:
        raise ReservationError("Vehicle unavailable", 409)
    if not settings.RESERVATION_MIN_HOLD_DAYS <= days <= settings.RESERVATION_MAX_HOLD_DAYS:
        raise ReservationError("Choose a supported hold period", 422)
    now = datetime.now(timezone.utc).replace(microsecond=0)
    terms = dict(**hold_amounts(vehicle), days=days, vehicle=vehicle.vehicle_id, buyer=customer_id,
                 expires_at=(now + timedelta(days=days)).isoformat())
    token = jwt.encode(dict(**terms, aud="hold-quote", exp=now + timedelta(minutes=10)),
                       settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return dict(**terms, token=token)


def quoted_deadline(token, vehicle, customer_id, days):
    try:
        terms = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM], audience="hold-quote")
        expected = dict(**hold_amounts(vehicle), vehicle=vehicle.vehicle_id, buyer=customer_id, days=days, aud="hold-quote")
        if any(terms.get(k) != v for k, v in expected.items()):
            raise ValueError()
        return datetime.fromisoformat(terms["expires_at"]).astimezone(timezone.utc).replace(tzinfo=None)
    except (JWTError, ValueError, KeyError) as exc:
        raise ReservationError("Hold terms changed or expired. Review the new quote before paying.", 409) from exc


def reserve(
    db: Session,
    customer_id: int,
    vehicle_id: int,
    hold_days: int,
    cvv,
    idempotency_key: str,
    quote_token: str | None = None,
) -> Reservation:
    """Reserve a car per spec 7.2.

    Full transactional flow:
    2. Replay a repeated payment (same idempotency key), then authorise the demo card with its CVV
    3. Check idempotency key
    4. BEGIN transaction:
       a. Lock vehicle (FOR UPDATE), check stock > 0
       b. Check customer limits (max active reservations, no duplicate)
       c. Calculate deposit (10% of price)
       d. Lock bank account, check balance >= deposit
       e. Insert reservation (Active)
       f. Debit bank account, insert bank_transaction
       g. Decrement stock, insert stock_movement
    5. COMMIT
    6. Create notification (after commit via caller's BackgroundTasks)
    """
    account = db.query(CustomerAccount).filter(
        CustomerAccount.customer_id == customer_id
    ).first()
    if account is None:
        raise ReservationError("Account not found", 404)

    # 2. Check idempotency first: a double click returns the existing reservation (not charged, not a new attempt)
    def replay():
        if not idempotency_key:
            return None
        existing_txn = db.query(BankTransaction).filter(
            BankTransaction.idempotency_key == idempotency_key
        ).first()
        if existing_txn and existing_txn.reservation_id:
            existing_res = db.query(Reservation).filter(
                Reservation.reservation_id == existing_txn.reservation_id
            ).first()
            if existing_res:
                if (existing_res.customer_id, existing_res.vehicle_id, existing_res.hold_days) != (customer_id, vehicle_id, hold_days):
                    raise ReservationError("Payment reference belongs to another reservation", 409)
                return existing_res
        return None

    if (existing := replay()) is not None:
        return existing

    # 3. Authorise the demo card (CVV). Before any other lock or write: a decline commits and raises CardError.
    card = card_service.authorise(db, customer_id, cvv.get_secret_value())
    # A parallel submit with the same key waited on the card lock: return what it just made.
    if (existing := replay()) is not None:
        return existing

    # Validate hold_days
    if hold_days < settings.RESERVATION_MIN_HOLD_DAYS:
        raise ReservationError(
            f"Minimum hold period is {settings.RESERVATION_MIN_HOLD_DAYS} days", 422
        )
    if hold_days > settings.RESERVATION_MAX_HOLD_DAYS:
        raise ReservationError(
            f"Maximum hold period is {settings.RESERVATION_MAX_HOLD_DAYS} days", 422
        )

    # 4. BEGIN transactional flow
    # 4a. Lock vehicle (FIRST in lock order)
    vehicle = (
        db.query(Vehicle)
        .filter(Vehicle.vehicle_id == vehicle_id, Vehicle.is_published == True)
        .with_for_update()
        .first()
    )
    if vehicle is None:
        raise ReservationError("Vehicle not found", 404)
    if vehicle.stock_quantity <= 0:
        raise ReservationError("Out of stock", 409)

    # 4b. Check customer limits
    active_count = db.query(Reservation).filter(
        Reservation.customer_id == customer_id,
        Reservation.status == "Active",
    ).count()

    if active_count >= settings.MAX_ACTIVE_RESERVATIONS_PER_CUSTOMER:
        raise ReservationError(
            f"Maximum {settings.MAX_ACTIVE_RESERVATIONS_PER_CUSTOMER} active reservations allowed",
            409,
        )

    # Check no duplicate active reservation for this vehicle
    duplicate = db.query(Reservation).filter(
        Reservation.customer_id == customer_id,
        Reservation.vehicle_id == vehicle_id,
        Reservation.status == "Active",
    ).first()
    if duplicate:
        raise ReservationError("You already have an active reservation for this vehicle", 409)

    # 4c. Calculate deposit
    deposit = Decimal(hold_amounts(vehicle)["deposit"])

    # 4d. Lock bank account (LAST in lock order)
    bank_acct = (
        db.query(BankAccount)
        .filter(BankAccount.customer_id == customer_id)
        .with_for_update()
        .first()
    )
    if bank_acct is None:
        raise ReservationError("No bank account found", 400)
    if bank_acct.balance < deposit:
        raise ReservationError("Payment declined: insufficient funds", 402)

    # 4e. Insert reservation BEFORE decrementing stock
    # (so the trigger sees the active reservation and sets status 'Reserved')
    now = utcnow()
    expires_at = quoted_deadline(quote_token, vehicle, customer_id, hold_days) if quote_token else now + timedelta(days=hold_days)
    vehicle_label = f"{vehicle.year} {vehicle.make} {vehicle.model}"

    reservation = Reservation(
        customer_id=customer_id,
        vehicle_id=vehicle_id,
        deposit_amount=deposit,
        hold_days=hold_days,
        reserved_at=now,
        expires_at=expires_at,
        status="Active",
        notes=f"Online reservation for {vehicle_label}",
    )
    db.add(reservation)
    db.flush()  # Get reservation_id
    deal = reserve_unit(db, reservation)

    # 4f. Debit bank account
    new_balance = bank_acct.balance - deposit
    bank_acct.balance = new_balance

    ref_code = bank_service._ensure_unique_ref(db)
    txn = BankTransaction(
        bank_account_id=bank_acct.bank_account_id,
        txn_type="Reservation Deposit",
        direction="Debit",
        amount=deposit,
        balance_after=new_balance,
        reference_code=ref_code,
        idempotency_key=idempotency_key,
        description=f"Reservation deposit for {vehicle_label} ({hold_days}-day hold)",
        reservation_id=reservation.reservation_id,
    )
    db.add(txn)

    # 4g. Decrement stock and write stock movement
    vehicle.stock_quantity = vehicle.stock_quantity - 1

    movement = StockMovement(
        vehicle_id=vehicle_id,
        change_qty=-1,
        reason="Reservation",
        reference_id=reservation.reservation_id,
    )
    db.add(movement)

    # 5. Notification + email (inside transaction so it's atomic)
    notify(
        db,
        customer_id=customer_id,
        notification_type="reservation_confirmed",
        title=f"Reservation Confirmed — {vehicle_label}",
        message=f"Your reservation for the {vehicle_label} has been confirmed. "
                f"Deposit of ${deposit:,.2f} was paid with your {card_service.label(card)}. "
                f"Your hold expires on {expires_at.strftime('%b %d, %Y')}.",
        link_path=f"/account/deals/{deal.deal_id}",
        vehicle_label=vehicle_label,
        deposit=f"${deposit:,.2f}",
        expires_at=expires_at.strftime("%b %d, %Y"),
        reference_code=ref_code,
        card=card_service.label(card),
    )
    card_service.authorised(db, card, deposit, f"the reservation deposit on the {vehicle_label}")

    db.flush()
    return reservation


def cancel(
    db: Session,
    customer_id: int,
    reservation_id: int,
) -> Reservation:
    """Cancel an active reservation owned by the customer."""
    return _cancel_reservation(db, reservation_id, customer_id)


def cancel_by_staff(db: Session, reservation_id: int) -> Reservation:
    """Cancel a reservation by staff (manager only)."""
    return _cancel_reservation(db, reservation_id)


def _cancel_reservation(
    db: Session, reservation_id: int, customer_id: Optional[int] = None,
) -> Reservation:
    sweep_due_reservations(db)
    query = db.query(Reservation).filter(Reservation.reservation_id == reservation_id)
    if customer_id is not None:
        query = query.filter(Reservation.customer_id == customer_id)

    vehicle_id = query.with_entities(Reservation.vehicle_id).scalar()
    if vehicle_id is None:
        raise ReservationError("Reservation not found", 404)
    vehicle = stock_service.get_vehicle_for_update(db, vehicle_id)
    reservation = query.populate_existing().with_for_update().first()
    if reservation is None:
        raise ReservationError("Reservation not found", 404)
    if reservation.status != "Active":
        raise ReservationError(
            f"Cannot cancel a reservation with status '{reservation.status}'", 409
        )
    bank_acct = (
        db.query(BankAccount)
        .filter(BankAccount.customer_id == reservation.customer_id)
        .with_for_update()
        .first()
    )

    return _close_reservation(
        db, reservation, vehicle, bank_acct, "Cancelled", "Reservation Cancelled"
    )


def expire_reservations(db: Session, *, skip_locked: bool = False) -> int:
    """Release due holds in vehicle → reservation → bank-account lock order."""
    due = db.query(Reservation).filter(
        Reservation.status == "Active", Reservation.expires_at < utcnow(),
    )
    vehicle_ids = [row.vehicle_id for row in due.with_entities(Reservation.vehicle_id).distinct()]
    if not vehicle_ids:
        return 0

    vehicles = {
        vehicle.vehicle_id: vehicle for vehicle in
        db.query(Vehicle).filter(Vehicle.vehicle_id.in_(vehicle_ids))
        .order_by(Vehicle.vehicle_id).populate_existing().with_for_update(skip_locked=skip_locked)
    }
    reservations = (
        due.filter(Reservation.vehicle_id.in_(vehicles))
        .order_by(Reservation.reservation_id)
        .populate_existing().with_for_update(skip_locked=skip_locked).all()
    )
    if not reservations:
        return 0

    banks = {
        account.customer_id: account for account in
        db.query(BankAccount)
        .filter(BankAccount.customer_id.in_({r.customer_id for r in reservations}))
        .order_by(BankAccount.bank_account_id).populate_existing().with_for_update()
    }
    for reservation in reservations:
        _close_reservation(
            db, reservation, vehicles[reservation.vehicle_id], banks.get(reservation.customer_id),
            "Expired", "Reservation Expired",
        )
    return len(reservations)


def sweep_due_reservations(db: Session) -> None:
    """Commit expiry before reading reservations or starting another write."""
    expire_reservations(db)
    db.commit()


def expire_stale(db: Session) -> int:
    """Background sweep for reservations, test drives, and trade-in offers."""
    now = utcnow()
    expired_count = expire_reservations(db, skip_locked=True)

    # ── Expire test drive requests (past 48h or past slot time) ──
    stale_test_drives = (
        db.query(TestDrive)
        .filter(
            TestDrive.status == "Requested",
            TestDrive.expires_at <= now,
        )
        .with_for_update(skip_locked=True)
        .all()
    )

    for td in stale_test_drives:
        td.status = "Expired"
        notify(
            db,
            customer_id=td.customer_id,
            notification_type="test_drive_expired",
            title="Test Drive Request Expired",
            message="Your test drive request was not confirmed in time and has expired. "
                    "You may submit a new request.",
            link_path="/account/test-drives",
            vehicle_label="your vehicle",
        )

    # ── Expire trade-in offers ──
    stale_trade_ins = (
        db.query(TradeInRequest)
        .filter(
            TradeInRequest.status == "Offer Made",
            TradeInRequest.offer_valid_until <= now,
        )
        .with_for_update(skip_locked=True)
        .all()
    )

    for ti in stale_trade_ins:
        ti.status = "Expired"
        ti.updated_at = now
        notify(
            db,
            customer_id=ti.customer_id,
            notification_type="trade_in_expired",
            title="Trade-In Offer Expired",
            message="Your trade-in offer has expired. You may submit a new request.",
            link_path="/account/trade-ins",
            vehicle_label=f"{ti.year} {ti.make} {ti.model}" if hasattr(ti, 'make') else "your vehicle",
        )

    if stale_test_drives or stale_trade_ins:
        db.flush()

    return expired_count


def convert_on_sale(
    db: Session,
    reservation_id: int,
) -> Reservation:
    """Mark a reservation as Converted when the sale is completed.

    Called from the sale completion flow. No refund, no stock change
    (stock was already decremented on reserve).
    """
    reservation = (
        db.query(Reservation)
        .filter(Reservation.reservation_id == reservation_id)
        .with_for_update()
        .first()
    )
    if reservation is None:
        raise ReservationError("Reservation not found", 404)
    if reservation.status != "Active":
        raise ReservationError(
            f"Cannot convert a reservation with status '{reservation.status}'", 409
        )

    reservation.status = "Converted"
    reservation.closed_at = utcnow()

    # Notification
    vehicle = db.query(Vehicle).filter(
        Vehicle.vehicle_id == reservation.vehicle_id
    ).first()
    vehicle_label = f"{vehicle.year} {vehicle.make} {vehicle.model}" if vehicle else "your vehicle"

    notify(
        db,
        customer_id=reservation.customer_id,
        notification_type="purchase_completed",
        title=f"Purchase Complete — {vehicle_label}",
        message=f"Congratulations! Your purchase of the {vehicle_label} is complete. "
                f"The car has been added to your garage.",
        link_path="/account/garage",
        vehicle_label=vehicle_label,
    )
    db.flush()
    return reservation


def _close_reservation(
    db: Session,
    reservation: Reservation,
    vehicle: Optional[Vehicle],
    bank_acct: Optional[BankAccount],
    new_status: str,
    stock_reason: str,
) -> Reservation:
    """Close a reservation (Cancel or Expire) with refund and stock restore.

    Refund = deposit * (100 - CANCELLATION_FEE_PERCENT) / 100.
    """
    now = utcnow()

    # Calculate refund
    fee_percent = Decimal(str(settings.CANCELLATION_FEE_PERCENT))
    refund_amount = (
        reservation.deposit_amount * (100 - fee_percent) / 100
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    fee_amount = reservation.deposit_amount - refund_amount

    if refund_amount > 0 and bank_acct is None:
        raise ReservationError("Reservation refund requires a customer bank account", 409)

    # Update reservation status
    deal = release_unit(db, reservation.reservation_id, new_status)
    reservation.status = new_status
    reservation.closed_at = now

    # Credit refund to bank account
    if bank_acct and refund_amount > 0:
        new_balance = bank_acct.balance + refund_amount
        bank_acct.balance = new_balance

        ref_code = bank_service._ensure_unique_ref(db)
        txn = BankTransaction(
            bank_account_id=bank_acct.bank_account_id,
            txn_type="Refund",
            direction="Credit",
            amount=refund_amount,
            balance_after=new_balance,
            reference_code=ref_code,
            description=(
                f"Refund for {new_status.lower()} reservation "
                f"(${refund_amount:,.2f} of ${reservation.deposit_amount:,.2f} deposit; "
                f"${fee_amount:,.2f} cancellation fee retained)"
            ),
            reservation_id=reservation.reservation_id,
        )
        db.add(txn)

    # Restore stock
    if vehicle:
        vehicle.stock_quantity = vehicle.stock_quantity + 1

        movement = StockMovement(
            vehicle_id=vehicle.vehicle_id,
            change_qty=1,
            reason=stock_reason,
            reference_id=reservation.reservation_id,
        )
        db.add(movement)

        # If stock rose from 0, notify restock requesters
        if vehicle.stock_quantity == 1:  # was 0, now 1
            stock_service._notify_restock_requesters(db, vehicle)

    # Create notification + email
    if vehicle:
        vehicle_label = f"{vehicle.year} {vehicle.make} {vehicle.model}"
    else:
        vehicle_label = "your vehicle"

    if new_status == "Cancelled":
        notify(
            db,
            customer_id=reservation.customer_id,
            notification_type="reservation_cancelled",
            title=f"Reservation Cancelled — {vehicle_label}",
            message=(
                f"Your reservation for the {vehicle_label} has been cancelled. "
                f"${refund_amount:,.2f} has been refunded to your account "
                f"(${fee_amount:,.2f} cancellation fee)."
            ),
            link_path=f"/account/deals/{deal.deal_id}",
            vehicle_label=vehicle_label,
            refund_amount=f"${refund_amount:,.2f}",
        )
    else:  # Expired
        notify(
            db,
            customer_id=reservation.customer_id,
            notification_type="reservation_expired",
            title=f"Reservation Expired — {vehicle_label}",
            message=(
                f"Your reservation for the {vehicle_label} has expired. "
                f"${refund_amount:,.2f} has been refunded to your account "
                f"(${fee_amount:,.2f} cancellation fee)."
            ),
            link_path=f"/account/deals/{deal.deal_id}",
            vehicle_label=vehicle_label,
            refund_amount=f"${refund_amount:,.2f}",
        )
    db.flush()

    return reservation


def get_receipt_data(
    db: Session,
    customer_id: int,
    reservation_id: int,
) -> Optional[dict]:
    """Get receipt data for a reservation."""
    reservation = db.query(Reservation).filter(
        Reservation.reservation_id == reservation_id,
        Reservation.customer_id == customer_id,
    ).first()
    if reservation is None:
        return None

    vehicle = db.query(Vehicle).filter(
        Vehicle.vehicle_id == reservation.vehicle_id
    ).first()

    # Get the deposit transaction
    deposit_txn = db.query(BankTransaction).filter(
        BankTransaction.reservation_id == reservation_id,
        BankTransaction.txn_type == "Reservation Deposit",
    ).first()

    # Get the refund transaction (if any)
    refund_txn = db.query(BankTransaction).filter(
        BankTransaction.reservation_id == reservation_id,
        BankTransaction.txn_type == "Refund",
    ).first()

    bank_acct = db.query(BankAccount).filter(
        BankAccount.customer_id == customer_id
    ).first()

    return {
        "reservation": reservation,
        "vehicle": vehicle,
        "deposit_transaction": deposit_txn,
        "refund_transaction": refund_txn,
        "bank_account": bank_acct,
    }

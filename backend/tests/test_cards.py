"""Demo bank card: one per customer, payments authorised by a derived CVV (docs/CARD_SYSTEM.md)."""
import hashlib
import hmac
import logging
import re
from datetime import timedelta
from types import SimpleNamespace
from decimal import Decimal

import pytest
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError

from app.core.time import utcnow
from app.models.bank_account import BankAccount
from app.models.bank_transaction import BankTransaction
from app.models.customer_card import CustomerCard
from app.models.email_outbox import EmailOutbox
from app.models.notification import Notification
from app.models.reservation import Reservation
from app.services import card_service
from test_deal_migration import local_pg  # noqa: F401  (fixture)
from test_staff_portal import API, add_vehicle, card_cvv, setup, signup, wrong_cvv  # noqa: F401

RESERVE = f"{API}/store/reservations"


def hold(client, headers, vehicle_id, cvv, key):
    return client.post(RESERVE, headers=headers, json={"vehicle_id": vehicle_id, "hold_days": 7, "cvv": cvv,
                                                      "idempotency_key": key})


def logged_cvv(log, value):
    """True when a log line carries this CVV as a CVV (a bare 3-digit number can appear in ids or times)."""
    return re.search(rf"cvv\W{{0,6}}{value}", log, re.I) is not None


def card_of(sessions, customer_id):
    with sessions() as db:
        card = db.query(CustomerCard).filter_by(customer_id=customer_id).one()
        db.expunge(card)
        return card


def notes(sessions, customer_id, kind):
    with sessions() as db:
        return db.query(Notification).filter_by(customer_id=customer_id, type=kind).count()


def emails(sessions, customer_id, kind):
    with sessions() as db:
        return [e for e in db.query(EmailOutbox).filter_by(customer_id=customer_id)
                if (e.render_context or {}).get("notification_type") == kind]


def balance(sessions, customer_id):
    with sessions() as db:
        return db.query(BankAccount).filter_by(customer_id=customer_id).one().balance


# ── Numbers, uniqueness, CVV ─────────────────────────────────────────

def test_card_numbers_are_luhn_valid_16_digits_with_the_demo_prefix():
    numbers = {card_service.new_card_number() for _ in range(2000)}
    assert len(numbers) > 1990
    for number in numbers:
        assert len(number) == 16 and number.startswith("990001") and card_service.is_luhn_valid(number)
    assert card_service.is_luhn_valid("4539578763621486") and not card_service.is_luhn_valid("4539578763621487")
    assert card_service.grouped("9900011234567890") == "9900 0112 3456 7890"


def test_every_customer_gets_exactly_one_card_and_numbers_are_unique(setup):
    client, sessions, _ = setup
    first, a = signup(client, "card-a@shop.org")
    second, _ = signup(client, "card-b@shop.org")
    card_a, card_b = card_of(sessions, first), card_of(sessions, second)
    assert card_a.card_number != card_b.card_number and card_a.status == "Active"
    assert (card_a.expiry_year, card_a.expiry_month) == (utcnow().year + 5, utcnow().month)
    # GET /store/card returns the same card every time (never a second one).
    assert client.get(f"{API}/store/card", headers=a).json()["card_id"] == card_a.card_id
    with sessions() as db:
        assert db.query(CustomerCard).filter_by(customer_id=first).count() == 1
    with sessions() as db, pytest.raises(IntegrityError):   # one card per customer (unique index)
        db.add(CustomerCard(customer_id=first, card_number=card_service.new_card_number(), expiry_month=1,
                            expiry_year=2031))
        db.flush()
    with sessions() as db, pytest.raises(IntegrityError):   # card numbers are unique (unique index)
        db.query(CustomerCard).filter_by(customer_id=second).update({"card_number": card_a.card_number})
        db.flush()


def test_cvv_is_derived_deterministically_and_never_stored(setup, monkeypatch):
    client, sessions, _ = setup
    customer_id, buyer = signup(client, "cvv@shop.org")
    card = card_of(sessions, customer_id)
    cvv = card_service.cvv_for(card)
    assert len(cvv) == 3 and cvv.isdigit() and cvv == card_service.cvv_for(card)
    assert client.get(f"{API}/store/card", headers=buyer).json()["cvv"] == cvv
    secret = card_service.settings.CARD_CVV_SECRET
    expected = hmac.new(secret.encode(), f"{card.card_id}:{card.expiry_year:04d}-{card.expiry_month:02d}".encode(),
                        hashlib.sha256).hexdigest()
    assert cvv == f"{int(expected, 16) % 1000:03d}"          # HMAC-SHA256 of card id + expiry, 3 digits
    cards = [SimpleNamespace(card_id=i, expiry_year=2031, expiry_month=5) for i in range(1, 30)]
    before = [card_service.cvv_for(c) for c in cards]
    monkeypatch.setattr(card_service.settings, "CARD_CVV_SECRET", "another-local-test-secret-of-32-characters-x")
    assert [card_service.cvv_for(c) for c in cards] != before   # a different secret gives different CVVs
    with sessions() as db:
        columns = {c["name"] for c in inspect(db.get_bind()).get_columns("customer_cards")}
    assert not any("cvv" in name and name != "failed_cvv_count" for name in columns)


# ── Paying with the card ─────────────────────────────────────────────

def test_payment_with_the_right_cvv_one_email_and_an_in_app_note(setup, caplog):
    client, sessions, _ = setup
    customer_id, buyer = signup(client, "pay@shop.org")
    with sessions.begin() as db:
        car = add_vehicle(db, stock=2)
    cvv = card_cvv(client, buyer)
    caplog.set_level(logging.DEBUG)
    response = hold(client, buyer, car, cvv, "card-pay-1")
    assert response.status_code == 201, response.text
    assert balance(sessions, customer_id) == Decimal("50000") - Decimal("1200")
    last4 = card_of(sessions, customer_id).card_number[-4:]
    # One email per payment: the reservation confirmation says it was paid by card ...
    confirmation = emails(sessions, customer_id, "reservation_confirmed")
    assert len(confirmation) == 1 and confirmation[0].render_context["card"] == f"AutoEdge Demo Bank card •••• {last4}"
    # ... and "payment authorised" is an in-app notification only.
    assert notes(sessions, customer_id, "card_payment_authorised") == 1
    assert emails(sessions, customer_id, "card_payment_authorised") == []
    # The CVV is never logged or written anywhere.
    assert not logged_cvv(caplog.text, cvv)
    with sessions() as db:
        assert not db.execute(text("SELECT count(*) FROM email_outbox WHERE render_context::text LIKE :v"),
                              {"v": f'%"cvv"%'}).scalar()
        assert not db.query(Notification).filter(Notification.message.like(f"%CVV {cvv}%")).count()


def test_double_click_is_charged_once_and_not_counted_twice(setup):
    client, sessions, _ = setup
    customer_id, buyer = signup(client, "double@shop.org")
    with sessions.begin() as db:
        car = add_vehicle(db, stock=3)
    cvv = card_cvv(client, buyer)
    first = hold(client, buyer, car, cvv, "same-click")
    second = hold(client, buyer, car, cvv, "same-click")
    assert first.status_code == second.status_code == 201
    assert first.json()["reservation_id"] == second.json()["reservation_id"]
    with sessions() as db:
        assert db.query(Reservation).filter_by(customer_id=customer_id).count() == 1
        debits = db.query(BankTransaction).filter_by(txn_type="Reservation Deposit").all()
        assert len(debits) == 1 and debits[0].balance_after == balance(sessions, customer_id)
    assert notes(sessions, customer_id, "card_payment_authorised") == 1


def test_wrong_cvv_is_declined_generically_and_five_in_15_minutes_lock_the_card(setup, caplog):
    client, sessions, _ = setup
    customer_id, buyer = signup(client, "lock@shop.org")
    with sessions.begin() as db:
        car = add_vehicle(db, stock=2)
    cvv = card_cvv(client, buyer)
    bad = wrong_cvv(cvv)
    caplog.set_level(logging.DEBUG)
    for attempt in range(4):
        declined = hold(client, buyer, car, bad, f"bad-{attempt}")
        assert declined.status_code == 402
        assert declined.json()["detail"] == {"code": "declined",
                                             "message": "Card payment declined. Check your card details and try again."}
    locked = hold(client, buyer, car, bad, "bad-4")
    assert locked.status_code == 423
    assert locked.json()["detail"] == {"code": "locked", "minutes_left": 15,
                                       "message": "Too many attempts. Card payments are paused for 15 minutes."}
    # While locked even the right CVV is refused, and nothing is charged.
    assert hold(client, buyer, car, cvv, "good-while-locked").status_code == 423
    assert balance(sessions, customer_id) == Decimal("50000")
    assert client.get(f"{API}/store/card", headers=buyer).json()["locked_minutes_left"] == 15
    # Declines were committed (the payment rollback did not erase them) and told the customer by email:
    # 4 wrong-details declines + 1 lock = 5; nothing more while locked.
    assert notes(sessions, customer_id, "card_payment_declined") == 5
    assert len(emails(sessions, customer_id, "card_payment_declined")) == 5
    assert not logged_cvv(caplog.text, bad) and not logged_cvv(caplog.text, cvv)
    # After the lock ends the right CVV works and the count is reset.
    with sessions.begin() as db:
        db.query(CustomerCard).filter_by(customer_id=customer_id).update({"locked_until": utcnow() - timedelta(seconds=1)})
    assert hold(client, buyer, car, cvv, "good-after").status_code == 201
    card = card_of(sessions, customer_id)
    assert (card.failed_cvv_count, card.locked_until) == (0, None)


def test_failures_older_than_15_minutes_do_not_count(setup):
    client, sessions, _ = setup
    customer_id, buyer = signup(client, "window@shop.org")
    with sessions.begin() as db:
        car = add_vehicle(db, stock=2)
    bad = wrong_cvv(card_cvv(client, buyer))
    with sessions.begin() as db:
        db.query(CustomerCard).filter_by(customer_id=customer_id).update(
            {"failed_cvv_count": 4, "failed_window_start": utcnow() - timedelta(minutes=16)})
    assert hold(client, buyer, car, bad, "late-1").status_code == 402     # a new window: 1 of 5, not locked
    assert card_of(sessions, customer_id).failed_cvv_count == 1


def test_frozen_and_expired_cards_refuse_payments(setup):
    client, sessions, _ = setup
    customer_id, buyer = signup(client, "frozen@shop.org")
    with sessions.begin() as db:
        car = add_vehicle(db, stock=2)
    cvv = card_cvv(client, buyer)
    for _ in range(2):  # freezing twice changes nothing the second time
        frozen = client.post(f"{API}/store/card/freeze", headers=buyer)
        assert frozen.status_code == 200 and frozen.json()["status"] == "Frozen" and frozen.json()["cvv"] is None
    assert notes(sessions, customer_id, "card_frozen") == 1 and len(emails(sessions, customer_id, "card_frozen")) == 1
    refused = hold(client, buyer, car, cvv, "frozen-1")
    assert refused.status_code == 409 and refused.json()["detail"]["code"] == "frozen"
    assert card_of(sessions, customer_id).failed_cvv_count == 0     # not counted as a wrong CVV
    assert client.post(f"{API}/store/card/unfreeze", headers=buyer).json()["status"] == "Active"
    assert notes(sessions, customer_id, "card_unfrozen") == 1 and len(emails(sessions, customer_id, "card_unfrozen")) == 1
    with sessions.begin() as db:
        db.query(CustomerCard).filter_by(customer_id=customer_id).update({"expiry_year": 2025, "expiry_month": 1})
    expired = hold(client, buyer, car, cvv, "expired-1")
    assert expired.status_code == 409 and expired.json()["detail"] == {"code": "expired", "message": "This card has expired."}
    assert client.get(f"{API}/store/card", headers=buyer).json()["expired"] is True
    assert balance(sessions, customer_id) == Decimal("50000")


def test_wallet_update_is_atomic_when_funds_are_short(setup):
    client, sessions, _ = setup
    customer_id, buyer = signup(client, "short@shop.org")
    with sessions.begin() as db:
        car = add_vehicle(db, stock=2)
        db.query(BankAccount).filter_by(customer_id=customer_id).update({"balance": 100})
    response = hold(client, buyer, car, card_cvv(client, buyer), "short-1")
    assert response.status_code == 402 and "insufficient" in str(response.json()["detail"]).lower()
    with sessions() as db:
        assert db.query(Reservation).filter_by(customer_id=customer_id).count() == 0
        assert db.query(BankTransaction).filter_by(txn_type="Reservation Deposit").count() == 0
    assert balance(sessions, customer_id) == 100
    assert notes(sessions, customer_id, "card_payment_authorised") == 0
    assert notes(sessions, customer_id, "card_payment_declined") == 0     # not a card problem


@pytest.mark.parametrize("secret", ["", "too-short-secret"])
def test_missing_secret_fails_closed(setup, monkeypatch, secret):
    client, sessions, _ = setup
    customer_id, buyer = signup(client, "nosecret@shop.org")
    with sessions.begin() as db:
        car = add_vehicle(db, stock=2)
    cvv = card_cvv(client, buyer)
    monkeypatch.setattr(card_service.settings, "CARD_CVV_SECRET", secret)
    response = hold(client, buyer, car, cvv, "no-secret")
    assert response.status_code == 503
    assert response.json()["detail"] == {"code": "unavailable",
                                         "message": "Card payments are unavailable right now. Please try again later."}
    card = client.get(f"{API}/store/card", headers=buyer).json()
    assert card["cvv"] is None and card["cvv_available"] is False
    assert balance(sessions, customer_id) == Decimal("50000")


def test_access_control_staff_see_only_the_last_4(setup):
    client, sessions, manager = setup
    customer_id, buyer = signup(client, "owner@shop.org")
    assert client.get(f"{API}/store/card").status_code == 401
    assert client.get(f"{API}/store/card", headers=manager).status_code in (401, 403)
    card = card_of(sessions, customer_id)
    detail = client.get(f"{API}/customers/{customer_id}", headers=manager)
    assert detail.status_code == 200
    body = detail.json()
    assert (body["card_last4"], body["card_status"]) == (card.card_number[-4:], "Active")
    assert card.card_number not in detail.text and "cvv" not in detail.text.lower()
    # The bank details call no longer returns a demo CVV.
    sensitive = client.get(f"{API}/store/bank/sensitive", headers=buyer).json()
    assert "demo_cvv" not in sensitive and sensitive["card_last4"] == card.card_number[-4:]
    assert client.get(f"{API}/store/bank", headers=buyer).json()["card_last4"] == card.card_number[-4:]


def test_cvv_field_rejects_anything_but_3_digits_without_echoing_it(setup):
    client, sessions, _ = setup
    _, buyer = signup(client, "format@shop.org")
    with sessions.begin() as db:
        car = add_vehicle(db, stock=2)
    for value in ("12", "1234", "abc", "12a"):
        response = hold(client, buyer, car, value, f"format-{value}")
        assert response.status_code == 422 and value not in response.text


# ── Migration backfill ───────────────────────────────────────────────

def test_migration_backfills_one_unique_card_per_customer_and_downgrades(local_pg):
    db, migrate = local_pg
    migrate("upgrade", "0017_password_reset")
    with db.begin() as conn:
        conn.exec_driver_sql("INSERT INTO customers(full_name,phone) "
                             "SELECT 'Customer ' || n, '0300' || n FROM generate_series(1, 40) n")
    migrate("upgrade", "head")
    with db.connect() as conn:
        rows = conn.execute(text("SELECT customer_id, card_number, expiry_year, status FROM customer_cards")).all()
        assert len(rows) == 40 and len({r.customer_id for r in rows}) == 40 and len({r.card_number for r in rows}) == 40
        assert all(card_service.is_luhn_valid(r.card_number) and r.card_number.startswith("990001") for r in rows)
        assert {r.status for r in rows} == {"Active"}
        assert {r.expiry_year for r in rows} == {conn.scalar(text("SELECT EXTRACT(YEAR FROM now())::int")) + 5}
    migrate("downgrade", "0017_password_reset")
    with db.connect() as conn:
        assert conn.scalar(text("SELECT to_regclass('public.customer_cards')")) is None
    migrate("upgrade", "head")
    with db.connect() as conn:
        assert conn.scalar(text("SELECT count(*) FROM customer_cards")) == 40

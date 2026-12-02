"""Concurrent double submits with the same payment key (two requests at the same moment, as a double click can send).

Like test_deal_migration.test_concurrent_purchase_of_last_unit[True] for purchases: the reservation deposit and the
service booking fee must charge once and both requests must get the same result. The second request waits on the
card lock held by the first and then finds the first one's payment (docs/CARD_SYSTEM.md, section 3.7).
Runs on a disposable local PostgreSQL database (local_pg), migrated to head.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from decimal import Decimal
from threading import Barrier
from time import sleep

from pydantic import SecretStr
from sqlalchemy import text
from sqlalchemy.orm import Session

from test_deal_migration import local_pg  # noqa: F401  (fixture)

SETUP = """
    INSERT INTO customers(full_name,phone,email) VALUES ('Racer','111111','racer@shop.org');
    INSERT INTO customer_accounts(customer_id,email,password_hash,is_active,email_verified)
        VALUES (1,'racer@shop.org','not-a-real-hash',true,false);
    INSERT INTO bank_accounts(customer_id,account_number,card_last4,balance) VALUES (1,'000000000001','0001',50000);
"""


def card_cvv(db):
    from app.services.card_service import cvv_for, ensure_card
    with Session(db) as session:
        cvv = cvv_for(ensure_card(session, 1))
        session.commit()
    return SecretStr(cvv)


def run_twice(db, pay):
    """Run `pay(session)` in two threads released together; each commits its own session. Returns both results.

    Each payment stays open for a moment before it commits, so both requests check the key before either commits:
    the second always reaches the card lock while the first still holds it (the race this test is about)."""
    barrier = Barrier(2)

    def attempt(_):
        with Session(db) as session:
            barrier.wait(timeout=10)
            result = pay(session)
            sleep(0.5)
            session.commit()
            return result

    with ThreadPoolExecutor(2) as pool:
        return list(pool.map(attempt, range(2)))


def counts(db, *queries):
    with db.connect() as conn:
        return [conn.scalar(text(q)) for q in queries]


def test_concurrent_double_submit_of_a_reservation_deposit_charges_once(local_pg):
    from app.services.reservation_service import reserve

    db, migrate = local_pg
    migrate("upgrade", "head")
    with db.begin() as conn:
        conn.exec_driver_sql(SETUP + """
            INSERT INTO vehicles(make,model,year,price,stock_quantity,is_published) VALUES ('Test','Race',2024,10000,2,true);
        """)
    cvv = card_cvv(db)

    results = run_twice(db, lambda session: reserve(session, customer_id=1, vehicle_id=1, hold_days=7, cvv=cvv,
                                                    idempotency_key="same-click-deposit").reservation_id)

    assert results[0] == results[1]
    reservations, debits, balance, stock, authorised = counts(
        db,
        "SELECT count(*) FROM reservations",
        "SELECT count(*) FROM bank_transactions WHERE txn_type='Reservation Deposit'",
        "SELECT balance FROM bank_accounts WHERE customer_id=1",
        "SELECT stock_quantity FROM vehicles WHERE vehicle_id=1",
        "SELECT count(*) FROM notifications WHERE type='card_payment_authorised'",
    )
    assert (reservations, debits, authorised) == (1, 1, 1)
    assert balance == Decimal("49000.00")          # one 10% deposit of $10,000, not two
    assert stock == 1                              # one unit held, not two
    with db.connect() as conn:                     # the ledger matches the balance
        assert conn.scalar(text("SELECT balance_after FROM bank_transactions WHERE txn_type='Reservation Deposit'")) == balance


def test_concurrent_double_submit_of_a_service_booking_fee_charges_once(local_pg):
    from app.services.service_booking_service import book_service

    db, migrate = local_pg
    migrate("upgrade", "head")
    with db.begin() as conn:
        conn.exec_driver_sql(SETUP + """
            INSERT INTO customer_vehicles(customer_id,make,model,year) VALUES (1,'Toyota','Corolla',2023);
            INSERT INTO service_types(name,base_price,booking_fee,duration_minutes,is_active) VALUES ('Oil change',50,10,60,true);
        """)
    cvv = card_cvv(db)
    day = date.today() + timedelta(days=4)
    if day.weekday() == 6:
        day += timedelta(days=1)

    results = run_twice(db, lambda session: book_service(
        session, customer_id=1, cv_id=1, service_type_id=1, technician_id=None, booking_date=day, time_slot="10:00",
        notes=None, cvv=cvv, idempotency_key="same-click-service").booking_id)

    assert results[0] == results[1]
    bookings, fees, balance, authorised = counts(
        db,
        "SELECT count(*) FROM service_bookings",
        "SELECT count(*) FROM bank_transactions WHERE txn_type='Service Booking Fee'",
        "SELECT balance FROM bank_accounts WHERE customer_id=1",
        "SELECT count(*) FROM notifications WHERE type='card_payment_authorised'",
    )
    assert (bookings, fees, authorised) == (1, 1, 1)
    assert balance == Decimal("49990.00")          # one $10 fee, not two

"""Service booking: one car cannot have two open bookings that overlap in time (the fee and payment logic is unchanged)."""
from datetime import date, timedelta

from app.models.bank_account import BankAccount
from app.models.customer_vehicle import CustomerVehicle
from app.models.service_type import ServiceType
from test_staff_portal import API, PASSWORD, card_cvv, setup, signup  # noqa: F401  (setup is a fixture)


def next_workday(days=4):
    day = date.today() + timedelta(days=days)
    return day + timedelta(days=1) if day.weekday() == 6 else day


def test_same_car_cannot_be_booked_twice_at_overlapping_times(setup):
    client, sessions, _ = setup
    owner_id, owner = signup(client)
    with sessions.begin() as db:
        cars = [CustomerVehicle(customer_id=owner_id, make="Toyota", model=m, year=2023) for m in ("Corolla", "Yaris")]
        long_job = ServiceType(name="Full service", base_price=200, booking_fee=30, duration_minutes=120)
        short_job = ServiceType(name="Oil change", base_price=50, booking_fee=10, duration_minutes=60)
        db.add_all([*cars, long_job, short_job])
        db.query(BankAccount).filter_by(customer_id=owner_id).one().balance = 1000
        db.flush()
        corolla, yaris = (c.cv_id for c in cars)
        full, oil = long_job.service_type_id, short_job.service_type_id
    day = next_workday().isoformat()
    url = f"{API}/store/service-bookings"

    cvv = card_cvv(client, owner)

    def book(cv, service, slot, key):
        return client.post(url, headers=owner, json=dict(cv_id=cv, service_type_id=service, booking_date=day,
                                                         time_slot=slot, cvv=cvv, idempotency_key=key))

    first = book(corolla, full, "10:00", "car-a-1")            # 10:00-12:00
    assert first.status_code == 201, first.text
    clash = book(corolla, oil, "11:00", "car-a-2")             # 11:00-12:00 overlaps
    assert clash.status_code == 409 and "already has a service booking at that time" in clash.json()["detail"]
    assert book(corolla, oil, "10:00", "car-a-3").status_code == 409   # same start
    assert book(corolla, oil, "12:00", "car-a-4").status_code == 201   # starts when the first ends
    assert book(yaris, oil, "10:00", "car-b-1").status_code == 201     # another car at the same time is fine
    with sessions() as db:
        assert db.query(BankAccount).filter_by(customer_id=owner_id).one().balance == 1000 - 30 - 10 - 10  # fees unchanged
    # Cancelling the first booking frees the time for this car again.
    assert client.post(f"{url}/{first.json()['booking_id']}/cancel", headers=owner).status_code == 200
    assert book(corolla, oil, "11:00", "car-a-5").status_code == 201

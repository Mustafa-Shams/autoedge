"""Every customer state change creates a catalogued notification (docs/NOTIFICATIONS_AUDIT.md).

One test per group of transitions asserts the notification exists with the right deep link and amounts. Two guards fail
when someone adds a notification type outside the catalogue, or a new status change without deciding its notification.
"""
import pathlib
import re
from datetime import date, time, timedelta
from uuid import uuid4

import pytest

from app.models.bank_account import BankAccount
from app.models.customer_vehicle import CustomerVehicle
from app.models.deal import Deal
from app.models.notification import Notification
from app.models.review import Review
from app.models.service_type import ServiceType
from app.core.showroom_time import showroom_date
from app.models.test_drive import TestDrive
from app.models.user import User
from app.services.customer_events import EVENTS
from app.services.notify_service import notify
from test_staff_portal import (  # noqa: F401  (setup is a fixture)
    API, PASSWORD, add_user, add_vehicle, card_cvv, inspect_and_receive, setup, signup,
)

BACKEND = pathlib.Path(__file__).resolve().parents[1]


def rows(sessions, customer_id, kind=None):
    with sessions() as db:
        query = db.query(Notification).filter_by(customer_id=customer_id)
        if kind:
            query = query.filter_by(type=kind)
        return [(n.type, n.title, n.message, n.link_path) for n in query.order_by(Notification.notification_id)]


def one(sessions, customer_id, kind):
    found = rows(sessions, customer_id, kind)
    assert len(found) == 1, (kind, [r[0] for r in rows(sessions, customer_id)])
    return found[0]


def wallet_purchase(client, sessions, buyer, customer_id, price="12000"):
    with sessions.begin() as db:
        vehicle_id = add_vehicle(db, stock=1, price=price)
        db.query(BankAccount).filter_by(customer_id=customer_id).one().balance = 50000
    body = dict(vehicle_id=vehicle_id, expected_price=int(price), expected_charge=int(price), cvv=card_cvv(client, buyer),
                idempotency_key=str(uuid4()))
    response = client.post(f"{API}/store/purchases", headers=buyer, json=body)
    assert response.status_code == 200, response.text
    return response.json()["sale_id"]


def receipt(client, buyer, sale_id):
    return next(r for r in client.get(f"{API}/store/purchases", headers=buyer).json() if r["sale_id"] == sale_id)


# ── Catalogue guards ─────────────────────────────────────────────────

def test_every_notification_type_in_the_code_is_catalogued():
    used = set()
    for path in (BACKEND / "app").rglob("*.py"):
        text = path.read_text(encoding="utf-8")
        used |= set(re.findall(r'notification_type="(\w+)"', text))
        used |= set(re.findall(r'notify_event\(\s*db,\s*"(\w+)"', text))
        used |= {m for pair in re.findall(r'"(\w+)" if [^"]+ else "(\w+)"', text) for m in pair if m.startswith(("review_",))}
    assert used, "scan found nothing"
    assert used <= set(EVENTS), used - set(EVENTS)
    for name, event in EVENTS.items():
        assert event.title and event.link.startswith("/"), name


def test_notify_refuses_an_uncatalogued_type(setup):
    client, sessions, _ = setup
    customer_id, _ = signup(client)
    with sessions() as db, pytest.raises(ValueError, match="customer_events.EVENTS"):
        notify(db, customer_id=customer_id, notification_type="made_up_event", title="x", message="y")


# Every literal status/stage change in the app and the notification it produces. A new status change fails this test
# until someone decides here which notification it sends (or why it is silent).
TRANSITIONS = {
    "api/routes/enquiries.py:enquiry.status=Answered": "enquiry_replied (sent with the staff reply)",
    "api/routes/store/enquiries.py:enquiry.status=Closed": "silent: the customer closed it",
    "api/routes/store/enquiries.py:enquiry.status=Open": "silent: the customer reopened it with a message",
    "api/routes/store/restock.py:request.status=Withdrawn": "silent: the customer withdrew it",
    "api/routes/store/trade_ins.py:trade.status=Declined": "silent: the customer declined the offer",
    "api/routes/store/trade_ins.py:trade_in.status=Accepted": "silent: the customer accepted the offer",
    "api/routes/store/trade_ins.py:trade_in.status=Cancelled": "silent: the customer cancelled it",
    "api/routes/store/trade_ins.py:trade_in.status=Expired": "trade_in_expired (expiry job)",
    "api/routes/trade_ins.py:trade_in.status=Offer Made": "trade_in_offer",
    "api/routes/trade_ins.py:trade_in.status=Under Review": "trade_in_under_review",
    "crud/crud_sale.py:reservation.status=Converted": "purchase_completed",
    "crud/crud_sale.py:trade_in.status=Completed": "purchase_completed (the trade-in is used in the sale)",
    "services/card_service.py:card.status=Active": "card_unfrozen",
    "services/card_service.py:card.status=Frozen": "card_frozen",
    "services/deal_service.py:deal.stage=Awaiting pickup": "purchase_completed",
    "services/deal_service.py:deal.stage=Collected": "deal_collected",
    "services/deal_service.py:deal.stage=Reserved": "reservation_confirmed",
    "services/purchase_service.py:deal.stage=Refunded": "sale_cancellation_approved",
    "services/purchase_service.py:sale.status=Cancelled": "sale_cancellation_approved",
    "services/purchase_service.py:trade.status=Cancelled": "sale_cancellation_approved (trade-in returned)",
    "services/reservation_service.py:reservation.status=Converted": "purchase_completed",
    "services/reservation_service.py:td.status=Expired": "test_drive_expired",
    "services/reservation_service.py:ti.status=Expired": "trade_in_expired",
    "services/service_booking_service.py:booking.status=Cancelled": "service_cancelled",
    "services/service_booking_service.py:booking.status=Completed": "service_completed",
    "services/service_booking_service.py:booking.status=Confirmed": "service_confirmed",
    "services/service_booking_service.py:job.status=Cancelled": "service_cancelled (the job follows its booking)",
    "services/stock_service.py:req.status=Fulfilled": "restock_available",
    "services/test_drive_service.py:td.status=Cancelled": "test_drive_cancelled / test_drive_declined",
    "services/test_drive_service.py:td.status=Scheduled": "test_drive_confirmed",
    "services/trade_acquisition.py:trade.status=Completed": "trade_in_completed",
}
# Assignments from a variable: decided in the code next to them.
VARIABLE_TRANSITIONS = {
    "api/routes/enquiries.py:enquiry.status=body.status": "enquiry_closed when staff close it",
    "crud/crud_service.py:booking.status=target": "service_in_progress",
    "services/deal_service.py:deal.stage=stage": "reservation_cancelled / reservation_expired (release_unit)",
    "services/reservation_service.py:reservation.status=new_status": "reservation_cancelled / reservation_expired",
}
NOT_CUSTOMER_FACING = ("email.", "vehicle.", "db_vehicle.")


def test_every_status_change_has_a_decided_notification():
    found = set()
    for path in (BACKEND / "app").rglob("*.py"):
        rel = path.relative_to(BACKEND / "app").as_posix()
        text = path.read_text(encoding="utf-8")
        for var, attr, value in re.findall(r'(\w+)\.(status|stage)(?:\s*,\s*[\w.]+)*\s*=\s*"([^"]+)"', text):
            found.add(f"{rel}:{var}.{attr}={value}")
        for var, attr, value in re.findall(r'(\w+)\.(status|stage)\s*=\s*([a-z_][\w.]*)\s*$', text, re.M):
            found.add(f"{rel}:{var}.{attr}={value}")
    found = {key for key in found if not key.split(":", 1)[1].startswith(NOT_CUSTOMER_FACING)}
    undecided = found - set(TRANSITIONS) - set(VARIABLE_TRANSITIONS)
    assert not undecided, f"New status change(s) without a decided notification: {sorted(undecided)}"
    for decision in {**TRANSITIONS, **VARIABLE_TRANSITIONS}.values():
        event = decision.split()[0]
        assert decision.startswith("silent:") or event in EVENTS, decision


# ── Purchases and cancellations ──────────────────────────────────────

def test_cancellation_request_and_approval_notify_with_the_80_percent_amounts(setup):
    client, sessions, manager = setup
    customer_id, buyer = signup(client)
    sale_id = wallet_purchase(client, sessions, buyer, customer_id)
    one(sessions, customer_id, "purchase_completed")
    assert client.post(f"{API}/store/purchases/{sale_id}/cancel", headers=buyer).status_code == 200
    assert client.post(f"{API}/store/purchases/{sale_id}/cancel", headers=buyer).status_code == 200  # no duplicate
    _, title, message, link = one(sessions, customer_id, "sale_cancellation_requested")
    assert title == "Cancellation request received" and link == f"/account/purchases#sale-{sale_id}"
    assert "80% of your payment, $9,600.00, returns to your demo wallet" in message
    timeline = receipt(client, buyer, sale_id)["cancellation"]
    assert timeline["status"] == "under_review"
    assert [s["state"] for s in timeline["steps"]] == ["done", "current", "todo", "todo"]

    for _ in range(2):
        assert client.post(f"{API}/sales/{sale_id}/approve-refund", headers=manager).status_code == 200
    _, title, message, link = one(sessions, customer_id, "sale_cancellation_approved")
    assert title == "Cancellation approved" and link == f"/account/purchases#sale-{sale_id}"
    assert "80% of your payment, $9,600.00, was refunded to your demo wallet" in message
    assert "20% cancellation fee of $2,400.00" in message
    timeline = receipt(client, buyer, sale_id)["cancellation"]
    assert timeline["status"] == "approved"
    assert [(s["label"], s["state"]) for s in timeline["steps"]] == [
        ("Request sent", "done"), ("Under review", "done"), ("Approved", "approved"), ("Refund issued", "done")]
    assert float(timeline["steps"][3]["amount"]) == 9600


def test_cancellation_decline_notifies_keeps_the_sale_and_allows_a_new_request(setup):
    client, sessions, manager = setup
    customer_id, buyer = signup(client)
    with sessions.begin() as db:
        _, sales = add_user(db, "sales_executive")
    sale_id = wallet_purchase(client, sessions, buyer, customer_id)
    decline = f"{API}/sales/{sale_id}/decline-refund"
    assert client.post(decline, headers=manager).status_code == 409  # nothing to decline yet
    assert client.post(f"{API}/store/purchases/{sale_id}/cancel", headers=buyer).status_code == 200
    assert client.post(decline, headers=sales).status_code == 403
    declined = client.post(decline, headers=manager, json={"reason": "The car is already prepared"})
    assert declined.status_code == 200, declined.text
    assert declined.json()["refund_requested"] is False
    _, title, message, _ = one(sessions, customer_id, "sale_cancellation_declined")
    assert title == "Cancellation declined" and "Reason: The car is already prepared." in message
    data = receipt(client, buyer, sale_id)
    assert data["stage"] == "Awaiting pickup" and data["refund_requested"] is False
    assert data["cancellation"]["status"] == "declined"
    assert [s["state"] for s in data["cancellation"]["steps"]] == ["done", "done", "declined", "skipped"]
    assert client.post(f"{API}/store/purchases/{sale_id}/cancel", headers=buyer).status_code == 200
    assert len(rows(sessions, customer_id, "sale_cancellation_requested")) == 2
    assert receipt(client, buyer, sale_id)["cancellation"]["status"] == "under_review"


def test_showroom_payment_pickup_and_handover_notify(setup):
    client, sessions, manager = setup
    customer_id, _ = signup(client)
    with sessions.begin() as db:
        car = add_vehicle(db, stock=1)
        staff = db.query(User).filter_by(role="manager").one().user_id
    sale = client.post(f"{API}/sales/", headers=manager, json={
        "vehicle_id": car, "customer_id": customer_id, "staff_id": staff, "payment_type": "Finance",
        "sale_price": 12000, "status": "Completed"}).json()["sale_id"]
    payment = {"cash_received": 3000, "external_funding": 9000, "reference": "local receipt", "trade_received": False}
    for _ in range(2):
        assert client.post(f"{API}/sales/{sale}/payment", headers=manager, json=payment).status_code == 200
    _, _, message, link = one(sessions, customer_id, "deal_payment_verified")
    assert "$12,000.00" in message and link == f"/account/purchases#sale-{sale}"
    for _ in range(2):
        assert client.post(f"{API}/sales/{sale}/pickup-deadline", headers=manager,
                           json={"deadline": "2099-12-05T18:00:00+05:00"}).status_code == 200
    assert "Dec 5, 2099, 6:00 PM (Karachi time)" in one(sessions, customer_id, "deal_pickup_scheduled")[2]
    for _ in range(2):
        assert client.post(f"{API}/sales/{sale}/handover", headers=manager, json={"vin": "JTDKN3DU0A0123456"}).status_code == 200
    _, title, message, link = one(sessions, customer_id, "deal_collected")
    assert title == "Car collected" and "JTDKN3DU0A0123456" in message and link == "/account/garage"


# ── Trade-ins ────────────────────────────────────────────────────────

def test_trade_in_steps_notify(setup):
    client, sessions, manager = setup
    customer_id, buyer = signup(client)
    trade = client.post(f"{API}/store/trade-ins", headers=buyer, json={
        "make": "Toyota", "model": "Vitz", "year": 2013, "mileage_km": 85000, "condition_rating": "Good", "vin": "JTDKN3DU0A0123478",
        "image_urls": [f"https://example.com/test-{i}.jpg" for i in range(3)]}).json()["trade_in_id"]
    assert "2013 Toyota Vitz" in one(sessions, customer_id, "trade_in_received")[2]
    for _ in range(2):
        assert client.put(f"{API}/trade-ins/{trade}", headers=manager, json={"status": "Under Review"}).status_code == 200
    one(sessions, customer_id, "trade_in_under_review")
    assert client.put(f"{API}/trade-ins/{trade}", headers=manager, json={"status": "Offer Made", "offered_value": 2000}).status_code == 200
    one(sessions, customer_id, "trade_in_offer")
    assert client.post(f"{API}/store/trade-ins/{trade}/respond", headers=buyer, json={"accept": True}).status_code == 200
    inspect_and_receive(client, manager, buyer, trade, 2000)
    assert "Nov 23, 2026, 11:00 AM (Karachi time)" in one(sessions, customer_id, "trade_in_inspection_scheduled")[2]
    assert "$2,000.00" in one(sessions, customer_id, "trade_in_terms_ready")[2]
    paid = client.post(f"{API}/trade-ins/{trade}/acquisition", headers=manager,
                       json={"action": "acquisition-payment", "amount": 2000, "reference": "DEMO-PAYOUT"})
    assert paid.status_code == 200, paid.text
    assert "$2,000.00 paid by the showroom" in one(sessions, customer_id, "trade_in_completed")[2]


# ── Enquiries, restock, reviews ──────────────────────────────────────

def test_enquiry_restock_and_review_events_notify(setup):
    client, sessions, manager = setup
    customer_id, buyer = signup(client)
    with sessions.begin() as db:
        car = add_vehicle(db, stock=0)
    enquiry = client.post(f"{API}/store/enquiries", headers=buyer, json={
        "vehicle_id": car, "subject": "Finance options", "message": "Can I pay monthly?"})
    assert enquiry.status_code == 201, enquiry.text
    eid = enquiry.json()["enquiry_id"]
    _, _, message, link = one(sessions, customer_id, "enquiry_received")
    assert "Finance options" in message and link == f"/account/enquiries/{eid}"
    assert client.post(f"{API}/enquiries/{eid}/reply", headers=manager, json={"body": "Yes, from 12 months."}).status_code in (200, 201)
    one(sessions, customer_id, "enquiry_replied")
    for _ in range(2):
        assert client.put(f"{API}/enquiries/{eid}", headers=manager, json={"status": "Closed"}).status_code == 200
    assert one(sessions, customer_id, "enquiry_closed")[3] == f"/account/enquiries/{eid}"

    assert client.post(f"{API}/store/restock-requests", headers=buyer, json={"vehicle_id": car}).status_code == 201
    assert one(sessions, customer_id, "restock_requested")[3] == f"/cars/{car}"

    with sessions.begin() as db:
        review = Review(vehicle_id=car, customer_id=customer_id, rating=4, body="Smooth and quiet ride.")
        db.add(review)
        db.flush()
        rid = review.review_id
    hide = f"{API}/reviews/{rid}/visibility"
    assert client.put(hide, headers=manager, json={"is_visible": False}).status_code == 200
    assert client.put(hide, headers=manager, json={"is_visible": False}).status_code == 200
    one(sessions, customer_id, "review_hidden")
    assert client.put(hide, headers=manager, json={"is_visible": True}).status_code == 200
    one(sessions, customer_id, "review_visible")


# ── Test drives and service ──────────────────────────────────────────

def test_staff_test_drive_changes_notify(setup):
    client, sessions, manager = setup
    customer_id, _ = signup(client)
    with sessions.begin() as db:
        car = add_vehicle(db)
        day = date.today() + timedelta(days=3)
        drives = [TestDrive(customer_id=customer_id, vehicle_id=car, scheduled_date=day, scheduled_time=time(10 + i, 0),
                            status="Scheduled") for i in range(4)]
        db.add_all(drives)
        db.flush()
        ids = [d.test_drive_id for d in drives]
    url = f"{API}/test-drives"
    assert client.put(f"{url}/{ids[0]}", headers=manager, json={"status": "Completed"}).status_code == 200
    one(sessions, customer_id, "test_drive_completed")
    assert client.put(f"{url}/{ids[1]}", headers=manager, json={"status": "No-Show"}).status_code == 200
    one(sessions, customer_id, "test_drive_missed")
    later = date.today() + timedelta(days=5)
    assert client.put(f"{url}/{ids[2]}", headers=manager, json={"scheduled_date": later.isoformat()}).status_code == 200
    assert f"{showroom_date(later)} at 12:00 PM (Karachi time)" in one(sessions, customer_id, "test_drive_rescheduled")[2]
    assert client.delete(f"{url}/{ids[3]}", headers=manager).status_code == 200
    assert one(sessions, customer_id, "test_drive_cancelled")[3] == "/account/test-drives"


def test_service_work_started_notifies(setup):
    from app.models.technician_profile import TechnicianProfile
    client, sessions, manager = setup
    owner_id, owner = signup(client)
    with sessions.begin() as db:
        tech, _ = add_user(db, "technician")
        car = CustomerVehicle(customer_id=owner_id, make="Toyota", model="Corolla", year=2023)
        service = ServiceType(name="Workshop", base_price=80, booking_fee=30, duration_minutes=60)
        db.add_all([car, service, TechnicianProfile(user_id=tech, specialty="Mechanic")])
        db.flush()
        day = date.today() + timedelta(days=4)
        if day.weekday() == 6:
            day += timedelta(days=1)
        payload = dict(cv_id=car.cv_id, service_type_id=service.service_type_id, booking_date=day.isoformat(),
                       time_slot="10:00", cvv=card_cvv(client, owner), idempotency_key="notify-service")
    booked = client.post(f"{API}/store/service-bookings", headers=owner, json=payload)
    assert booked.status_code == 201, booked.text
    one(sessions, owner_id, "service_booked")
    confirmed = client.post(f"{API}/service-bookings/{booked.json()['booking_id']}/confirm", headers=manager,
                            json={"technician_id": tech})
    one(sessions, owner_id, "service_confirmed")
    job = f"{API}/service/{confirmed.json()['service_job_id']}"
    for _ in range(2):
        assert client.put(job, headers=manager, json={"status": "In Progress"}).status_code == 200
    assert "Workshop for the 2023 Toyota Corolla" in one(sessions, owner_id, "service_in_progress")[2]
    assert client.put(job, headers=manager, json={"status": "Completed"}).status_code == 200
    one(sessions, owner_id, "service_completed")


def test_deal_link_matches_its_deal(setup):
    """Reservation notifications open the reservation's own deal page."""
    client, sessions, _ = setup
    customer_id, buyer = signup(client)
    with sessions.begin() as db:
        car = add_vehicle(db, stock=2)
        db.query(BankAccount).filter_by(customer_id=customer_id).one().balance = 50000
    reserved = client.post(f"{API}/store/reservations", headers=buyer, json={
        "vehicle_id": car, "hold_days": 7, "cvv": card_cvv(client, buyer), "idempotency_key": "notify-hold"})
    assert reserved.status_code == 201, reserved.text
    with sessions() as db:
        deal = db.query(Deal).filter_by(customer_id=customer_id).one()
    assert one(sessions, customer_id, "reservation_confirmed")[3] == f"/account/deals/{deal.deal_id}"

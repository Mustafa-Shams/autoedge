"""Phase-1 fixes: demo addresses are never emailed, customer times are on the showroom clock, staff can move a test
drive to another time."""
import asyncio
from datetime import date, datetime, time, timedelta, timezone

import httpx
import pytest

from app.core.showroom_time import SHOWROOM_TZ_LABEL, showroom_date, showroom_datetime, showroom_time
from app.models.email_outbox import EmailOutbox
from app.models.notification import Notification
from app.models.test_drive import TestDrive
from app.services import email_service
from test_staff_portal import API, add_vehicle, setup, signup  # noqa: F401  (setup is a fixture)


# ── Times in messages ────────────────────────────────────────────────

def test_formatter_labels_showroom_time():
    assert SHOWROOM_TZ_LABEL == "Karachi time"
    assert showroom_time(time(15, 30)) == "3:30 PM (Karachi time)"      # a slot is already showroom time
    assert showroom_time(time(0, 5)) == "12:05 AM (Karachi time)"
    assert showroom_time(time(12, 0)) == "12:00 PM (Karachi time)"
    assert showroom_date(date(2026, 12, 5)) == "Dec 5, 2026"
    assert showroom_datetime(date(2026, 12, 5), time(9, 0)) == "Dec 5, 2026, 9:00 AM (Karachi time)"
    assert showroom_datetime(date(2026, 12, 5)) == "Dec 5, 2026"


def test_formatter_converts_instants_near_midnight_utc():
    # Stored instants are naive UTC: 23:30 UTC on Dec 4 is 4:30 AM on Dec 5 in Karachi (UTC+5).
    late = datetime(2026, 12, 4, 23, 30)
    assert showroom_time(late) == "4:30 AM (Karachi time)"
    assert showroom_date(late) == "Dec 5, 2026"
    assert showroom_datetime(late) == "Dec 5, 2026, 4:30 AM (Karachi time)"
    assert showroom_datetime(datetime(2026, 12, 4, 19, 0)) == "Dec 5, 2026, 12:00 AM (Karachi time)"
    assert showroom_datetime(datetime(2026, 12, 4, 18, 59)) == "Dec 4, 2026, 11:59 PM (Karachi time)"
    # Aware values are converted from their own zone.
    assert showroom_datetime(datetime(2026, 12, 5, 0, 15, tzinfo=timezone.utc)) == "Dec 5, 2026, 5:15 AM (Karachi time)"
    assert showroom_datetime(datetime(2026, 12, 5, 0, 15, tzinfo=timezone(timedelta(hours=5)))) == \
        "Dec 5, 2026, 12:15 AM (Karachi time)"


# ── Demo addresses are never sent ────────────────────────────────────

@pytest.fixture
def provider(monkeypatch):
    """A configured provider that records what it was asked to send (no network)."""
    sent = []

    async def fake(to_email, *_):
        sent.append(to_email)
        return httpx.Response(201, json={"messageId": "local"})

    monkeypatch.setattr(email_service.settings, "EMAIL_PROVIDER", "brevo")
    monkeypatch.setattr(email_service.settings, "EMAIL_API_KEY", "local-test-key")
    monkeypatch.setattr(email_service.settings, "EMAIL_FROM_ADDRESS", "sender@autoedge.com")
    monkeypatch.setattr(email_service.settings, "EMAIL_SUPPRESS_DOMAINS", "")  # the reserved names need no config
    monkeypatch.setitem(email_service.PROVIDERS, "brevo", fake)
    return sent


def queue_and_send(sessions, address):
    with sessions() as db:
        row = EmailOutbox(to_email=address, subject="Hello", body_html="<p>Hello</p>", status="Queued")
        db.add(row)
        db.commit()
        result = asyncio.run(email_service.send(db, row.email_id))
        return result, row.status, row.error_message


@pytest.mark.parametrize("address", [
    "buyer@example.com", "buyer@example.org", "buyer@example.net", "Buyer@MAIL.EXAMPLE.COM",
    "buyer@shop.test", "buyer@nowhere.invalid", "buyer@host.localhost", "buyer@localhost", "buyer@company.example",
])
def test_reserved_and_demo_addresses_are_skipped_with_a_reason(setup, provider, address):
    _, sessions, _ = setup
    result, status, reason = queue_and_send(sessions, address)
    assert (status, reason) == ("Skipped", "Demo address, not sent")
    assert result.status == "Skipped" and result.provider_status is None
    assert provider == []                                            # the provider (Brevo) never saw it


@pytest.mark.parametrize("address", ["buyer@gmail.com", "owner@example-motors.com", "test@examples.com"])
def test_a_normal_address_is_still_sent(setup, provider, address):
    _, sessions, _ = setup
    result, status, reason = queue_and_send(sessions, address)
    assert (status, reason) == ("Sent", None) and result.provider_status == 201
    assert provider == [address]


def test_email_log_shows_the_reason_and_retry_does_not_send(setup, provider):
    client, sessions, manager = setup
    signup(client, "buyer@example.com")                              # the welcome email is queued for a demo address
    with sessions() as db:
        row = db.query(EmailOutbox).filter_by(to_email="buyer@example.com").first()
        asyncio.run(email_service.send(db, row.email_id))
        email_id = row.email_id
    item = next(i for i in client.get(f"{API}/email-log", headers=manager).json()["items"] if i["email_id"] == email_id)
    assert (item["status"], item["error_message"]) == ("Skipped", "Demo address, not sent")
    assert client.post(f"{API}/email-log/{email_id}/retry", headers=manager).json()["status"] == "Skipped"
    test = client.post(f"{API}/email-log/test", headers=manager, json={"to": "someone@example.org"})
    assert test.status_code == 422 and test.json()["detail"] == "Demo address, not sent"
    assert provider == []


# ── Staff move a test drive to another time ──────────────────────────

def next_weekday(days):
    day = date.today() + timedelta(days=days)
    return day + timedelta(days=1) if day.weekday() == 6 else day


def test_staff_can_change_the_time_and_the_customer_hears_in_karachi_time(setup):
    client, sessions, manager = setup
    customer_id, _ = signup(client)
    day = next_weekday(3)
    with sessions.begin() as db:
        car = add_vehicle(db)
        drives = [TestDrive(customer_id=customer_id, vehicle_id=car, scheduled_date=day, scheduled_time=time(h, 0),
                            status="Scheduled") for h in (10, 11)]
        db.add_all(drives)
        db.flush()
        first, second = (d.test_drive_id for d in drives)
    url = f"{API}/test-drives/{first}"

    moved = client.put(url, headers=manager, json={"scheduled_time": "15:00"})
    assert moved.status_code == 200, moved.text
    assert moved.json()["scheduled_time"] == "15:00:00"
    with sessions() as db:
        note = db.query(Notification).filter_by(customer_id=customer_id, type="test_drive_rescheduled").one()
        assert f"{showroom_date(day)} at 3:00 PM (Karachi time)" in note.message

    # Same time again: nothing changes and no second notification.
    assert client.put(url, headers=manager, json={"scheduled_time": "15:00"}).status_code == 200
    # The other drive's slot for the same car is taken; outside showroom hours is refused; nothing is changed.
    taken = client.put(url, headers=manager, json={"scheduled_time": "11:00"})
    assert taken.status_code == 409 and "already booked" in taken.json()["detail"]
    assert client.put(url, headers=manager, json={"scheduled_time": "20:00"}).status_code == 422
    assert client.put(url, headers=manager, json={"scheduled_time": "15:30"}).status_code == 422
    with sessions() as db:
        assert db.get(TestDrive, first).scheduled_time == time(15, 0)
        assert db.get(TestDrive, second).scheduled_time == time(11, 0)
        assert db.query(Notification).filter_by(customer_id=customer_id,
                                                type="test_drive_rescheduled").count() == 1
    # Sending no time (or an empty one) never clears it.
    assert client.put(url, headers=manager, json={"scheduled_time": None, "notes": "Bring licence"}).status_code == 200
    with sessions() as db:
        assert db.get(TestDrive, first).scheduled_time == time(15, 0)

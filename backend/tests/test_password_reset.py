"""F1: customer forgot-password, reset links, staff 'Send password reset link' and masked outbox rows."""
import hashlib
import os
from datetime import timedelta

import pytest

os.environ.setdefault("SECRET_KEY", "password-reset-test")

from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.api.deps import get_db
from app.core.config import settings
from app.core.security import hash_password
from app.core.time import utcnow
from app.db.session import engine
from app.main import app
from app.models.customer import Customer
from app.models.customer_account import CustomerAccount
from app.models.email_outbox import EmailOutbox
from app.models.notification import Notification
from app.models.password_reset_token import PasswordResetToken
from app.models.user import User
from app.services import email_service, password_reset
from app.core.security import create_access_token

API = "/api/v1"
PASSWORD = "LocalPass91"
NEW_PASSWORD = "BrandNew42"
GENERIC = {"message": password_reset.GENERIC_FORGOT_MESSAGE}
REAL_DELIVER = password_reset.deliver  # kept before the fixture swaps in a capture


@pytest.fixture
def env(monkeypatch, clean_database):
    """Test DB session, a manager, and a capture of every link email (the raw token only exists there)."""
    sessions = sessionmaker(bind=engine, autoflush=False)
    monkeypatch.setattr(settings, "EMAIL_PROVIDER", "none")
    sent = []

    async def capture(delivery):
        sent.append(delivery)

    monkeypatch.setattr(password_reset, "deliver", capture)

    def use_test_db():
        with sessions() as db:
            yield db

    app.dependency_overrides[get_db] = use_test_db
    with sessions.begin() as db:
        db.add(User(email="manager@autoedge.com", full_name="Manager Mia", role="manager",
                    password_hash=hash_password(PASSWORD)))
        db.add(User(email="tech@autoedge.com", full_name="Tech", role="technician",
                    password_hash=hash_password(PASSWORD)))
    try:
        yield TestClient(app), sessions, sent
    finally:
        app.dependency_overrides.pop(get_db)


def staff(email="manager@autoedge.com"):
    return {"Authorization": f"Bearer {create_access_token({'sub': email}, scope='staff')}"}


def signup(client, email="owner@example.com"):
    response = client.post(f"{API}/store/auth/register", json={
        "full_name": "Owen Owner", "email": email, "phone": "+923001234567",
        "password": PASSWORD, "confirm_password": PASSWORD,
    })
    assert response.status_code == 201, response.text
    return response.json()["customer"]["customer_id"], {"Authorization": f"Bearer {response.json()['access_token']}"}


def forgot(client, email, ip=None):
    headers = {"X-Forwarded-For": ip} if ip else {}
    return client.post(f"{API}/store/auth/forgot-password", json={"email": email}, headers=headers)


def reset(client, token, password=NEW_PASSWORD, confirm=None):
    return client.post(f"{API}/store/auth/reset-password", json={
        "token": token, "new_password": password, "confirm_password": confirm or password})


def login(client, email="owner@example.com", password=PASSWORD):
    return client.post(f"{API}/store/auth/login", json={"email": email, "password": password})


def test_link_is_hashed_single_use_and_signs_everyone_out(env):
    client, sessions, sent = env
    customer_id, session = signup(client)
    assert client.get(f"{API}/store/me", headers=session).status_code == 200

    response = forgot(client, " Owner@Example.com ")
    assert response.status_code == 200 and response.json() == GENERIC
    assert "token" not in response.text and "reset-password" not in response.text
    raw = sent[-1].secret
    assert len(raw) >= 43 and f"/reset-password?token={raw}" in sent[-1].html
    with sessions() as db:
        row = db.query(PasswordResetToken).one()
        assert row.token_hash == hashlib.sha256(raw.encode()).hexdigest() != raw
        assert row.purpose == "reset" and row.requested_by_user_id is None
        assert timedelta(minutes=59) < row.expires_at - row.created_at <= timedelta(minutes=60)
        email = db.query(EmailOutbox).filter_by(is_sensitive=True).one()
        assert raw not in email.body_html and email.render_context is None and email.to_email == "owner@example.com"

    assert reset(client, raw, "weakpass").status_code == 422  # same rules as registration
    done = reset(client, raw)
    assert done.status_code == 200 and "access_token" not in done.json()  # not signed in automatically
    assert client.get(f"{API}/store/me", headers=session).status_code == 401  # old session revoked
    assert login(client).status_code == 401 and login(client, password=NEW_PASSWORD).status_code == 200
    again = reset(client, raw, "Another123")
    assert again.status_code == 400 and again.json()["detail"] == password_reset.INVALID_LINK_MESSAGE
    with sessions() as db:
        assert db.query(PasswordResetToken).one().used_at is not None
        assert db.query(Notification).filter_by(customer_id=customer_id, type="password_changed").count() == 1
        changed = db.query(EmailOutbox).filter_by(customer_id=customer_id, subject="Your password was changed").one()
        assert changed.is_sensitive is False
        assert db.query(CustomerAccount).one().auth_version == 1


def test_unknown_used_and_expired_links_give_one_answer(env):
    client, sessions, sent = env
    signup(client)
    forgot(client, "owner@example.com")
    raw = sent[-1].secret
    with sessions.begin() as db:
        token = db.query(PasswordResetToken).one()
        token.created_at, token.expires_at = utcnow() - timedelta(minutes=61), utcnow() - timedelta(minutes=1)
    answers = {reset(client, raw).json()["detail"], reset(client, "not-a-real-token").json()["detail"],
               reset(client, "").json()["detail"]}
    assert answers == {password_reset.INVALID_LINK_MESSAGE}
    assert login(client).status_code == 200


def test_new_link_kills_older_ones(env):
    client, sessions, sent = env
    signup(client)
    forgot(client, "owner@example.com")
    first = sent[-1].secret
    forgot(client, "owner@example.com")
    second = sent[-1].secret
    assert reset(client, first).status_code == 400
    assert reset(client, second).status_code == 200
    with sessions() as db:
        rows = db.query(PasswordResetToken).order_by(PasswordResetToken.token_id).all()
        assert rows[0].revoked_at is not None and rows[0].used_at is None and rows[1].used_at is not None


def test_unknown_inactive_and_limited_requests_look_the_same(env):
    client, sessions, sent = env
    customer_id, _ = signup(client)
    known = forgot(client, "owner@example.com")
    unknown = forgot(client, "nobody@example.com")
    assert (known.status_code, known.json()) == (unknown.status_code, unknown.json()) == (200, GENERIC)
    assert len(sent) == 1
    with sessions.begin() as db:
        db.get(Customer, customer_id).is_active = False
    inactive = forgot(client, "owner@example.com")
    assert (inactive.status_code, inactive.json()) == (200, GENERIC) and len(sent) == 1


def test_account_limit_is_silent_and_keeps_the_newest_link_working(env):
    client, sessions, sent = env
    signup(client)
    for _ in range(settings.PASSWORD_RESET_MAX_PER_ACCOUNT_PER_HOUR):
        forgot(client, "owner@example.com")
    newest = sent[-1].secret
    limited = forgot(client, "owner@example.com")
    assert (limited.status_code, limited.json()) == (200, GENERIC)
    assert len(sent) == settings.PASSWORD_RESET_MAX_PER_ACCOUNT_PER_HOUR  # nothing new issued or emailed
    assert reset(client, newest).status_code == 200  # the owner is not locked out


def test_ip_limit_counts_public_requests_from_the_database(env):
    client, sessions, sent = env
    for i in range(settings.PASSWORD_RESET_MAX_PER_IP_PER_HOUR + 1):
        signup(client, f"user{i}@example.com")
    with sessions.begin() as db:  # pretend earlier requests from one IP (the limit is counted from this table)
        accounts = db.query(CustomerAccount).order_by(CustomerAccount.account_id).all()
        for account in accounts[:settings.PASSWORD_RESET_MAX_PER_IP_PER_HOUR]:
            db.add(PasswordResetToken(customer_account_id=account.account_id, token_hash=f"{account.account_id:064d}",
                                      created_at=utcnow(), expires_at=utcnow() + timedelta(minutes=60),
                                      request_ip="testclient"))
        last_email = accounts[-1].email
    response = forgot(client, last_email)
    assert (response.status_code, response.json()) == (200, GENERIC) and sent == []


def test_staff_send_reset_never_returns_the_link_and_is_audited(env):
    client, sessions, sent = env
    customer_id, _ = signup(client)
    response = client.post(f"{API}/customers/{customer_id}/send-password-reset", headers=staff())
    # No provider in this fixture: the answer says honestly that nothing was sent.
    assert response.status_code == 202 and response.json()["email_status"] == "Skipped"
    assert "not configured" in response.json()["message"]
    assert sent[-1].secret not in response.text
    status = client.get(f"{API}/customers/{customer_id}/password-link", headers=staff()).json()
    assert status["has_account"] and status["sent_by"] == "Manager Mia" and status["purpose"] == "reset"
    assert status["email_status"] == "Skipped"  # the staff line says "requested", not "sent"
    assert sent[-1].secret not in str(status)
    with sessions() as db:
        assert db.query(PasswordResetToken).one().requested_by_user_id is not None
    # A role without the customers module cannot use it.
    assert client.post(f"{API}/customers/{customer_id}/send-password-reset", headers=staff("tech@autoedge.com")).status_code == 403
    # No storefront account: clear message.
    with sessions.begin() as db:
        walk_in = Customer(full_name="Walk In", email="walkin@example.com", phone="03001234567")
        db.add(walk_in)
        db.flush()
        walk_in_id = walk_in.customer_id
    no_account = client.post(f"{API}/customers/{walk_in_id}/send-password-reset", headers=staff())
    assert no_account.status_code == 409 and "no storefront account" in no_account.json()["detail"]
    for _ in range(settings.PASSWORD_RESET_MAX_PER_ACCOUNT_PER_HOUR - 1):
        client.post(f"{API}/customers/{customer_id}/send-password-reset", headers=staff())
    assert client.post(f"{API}/customers/{customer_id}/send-password-reset", headers=staff()).status_code == 429


def test_email_log_masks_link_emails_and_refuses_retry(env):
    client, sessions, sent = env
    signup(client)
    forgot(client, "owner@example.com")
    with sessions.begin() as db:
        db.query(EmailOutbox).filter_by(is_sensitive=True).update({EmailOutbox.status: "Failed"})
    items = client.get(f"{API}/email-log", headers=staff()).json()["items"]
    masked = [i for i in items if i["is_sensitive"]]
    assert len(masked) == 1 and masked[0]["subject"] == "Password reset email"
    assert "body" not in str(masked[0]).lower() and sent[-1].secret not in str(items)
    retry = client.post(f"{API}/email-log/{masked[0]['email_id']}/retry", headers=staff())
    assert retry.status_code == 409 and "one-time link" in retry.json()["detail"]


def test_link_is_delivered_but_never_stored(env, monkeypatch):
    client, sessions, sent = env
    monkeypatch.setattr(password_reset, "deliver", REAL_DELIVER)
    monkeypatch.setattr(settings, "EMAIL_PROVIDER", "brevo")
    monkeypatch.setattr(settings, "EMAIL_API_KEY", "test-key")
    monkeypatch.setattr(settings, "EMAIL_FROM_ADDRESS", "noreply@autoedge.test")
    monkeypatch.setattr(settings, "EMAIL_SUPPRESS_DOMAINS", "")
    delivered = []

    class Ok:
        status_code, text, is_success = 201, "{}", True

    async def fake_brevo(to_email, to_name, subject, body_html, body_text=None):
        delivered.append((to_email, subject, body_html, body_text))
        return Ok()

    monkeypatch.setitem(email_service.PROVIDERS, "brevo", fake_brevo)
    signup(client, "owner@mailbox.org")
    forgot(client, "owner@mailbox.org")
    link_emails = [d for d in delivered if d[1] == "Reset your AutoEdge password"]
    assert len(link_emails) == 1 and "/reset-password?token=" in link_emails[0][2]
    raw = link_emails[0][2].split("token=")[1].split('"')[0]
    # The plain-text part carries the same link and is, like the HTML, never stored.
    assert f"token={raw}" in link_emails[0][3] and 'data-ae-layout="autoedge-email-v1"' in link_emails[0][2]
    with sessions() as db:
        row = db.query(EmailOutbox).filter_by(is_sensitive=True).one()
        assert row.status == "Sent" and raw not in row.body_html and raw not in str(row.render_context)
        assert db.query(PasswordResetToken).one().token_hash == hashlib.sha256(raw.encode()).hexdigest()
    # The staff line reports the delivered email as Sent.
    customer_id = client.get(f"{API}/customers/", headers=staff(), params={"search": "owner@mailbox.org"}).json()[0]["customer_id"]
    status = client.get(f"{API}/customers/{customer_id}/password-link", headers=staff()).json()
    assert status["email_status"] == "Sent" and raw not in str(status)


def test_change_password_signs_out_other_sessions_and_keeps_this_one(env):
    client, sessions, sent = env
    _, first = signup(client)
    other = {"Authorization": f"Bearer {login(client).json()['access_token']}"}
    forgot(client, "owner@example.com")
    pending = sent[-1].secret
    response = client.post(f"{API}/store/me/change-password", headers=first, json={
        "current_password": PASSWORD, "new_password": NEW_PASSWORD, "confirm_password": NEW_PASSWORD})
    assert response.status_code == 200, response.text
    fresh = {"Authorization": f"Bearer {response.json()['access_token']}"}
    assert client.get(f"{API}/store/me", headers=fresh).status_code == 200
    assert client.get(f"{API}/store/me", headers=other).status_code == 401
    assert client.get(f"{API}/store/me", headers=first).status_code == 401
    assert reset(client, pending).status_code == 400  # outstanding reset link revoked by the change
    bad = client.post(f"{API}/store/me/change-password", headers=fresh, json={
        "current_password": NEW_PASSWORD, "new_password": " Spaced123 ", "confirm_password": " Spaced123 "})
    assert bad.status_code == 422  # shared rule: no surrounding spaces


def test_staff_created_customer_sets_own_password_with_setup_link(env):
    client, sessions, sent = env
    response = client.post(f"{API}/customers/", headers=staff(), json={
        "full_name": "Staff Made", "email": "Staff.Made@example.com", "phone": "+923001234567",
        "password": PASSWORD, "confirm_password": PASSWORD,  # ignored: staff cannot set a password any more
    })
    assert response.status_code == 201, response.text
    assert sent and sent[-1].secret not in response.text
    assert "mode=setup" in sent[-1].html and "Set your password" in sent[-1].html
    assert login(client, "staff.made@example.com", PASSWORD).status_code == 401
    with sessions() as db:
        token = db.query(PasswordResetToken).one()
        assert token.purpose == "setup" and token.requested_by_user_id is not None
        assert timedelta(hours=71) < token.expires_at - token.created_at <= timedelta(hours=settings.PASSWORD_SETUP_TTL_HOURS)
    assert reset(client, sent[-1].secret).status_code == 200
    assert login(client, "staff.made@example.com", NEW_PASSWORD).status_code == 200
    # Staff edits cannot change the password either.
    customer_id = response.json()["customer_id"]
    assert client.put(f"{API}/customers/{customer_id}", headers=staff(), json={
        "new_password": "Hijack1234", "confirm_password": "Hijack1234"}).status_code == 200
    assert login(client, "staff.made@example.com", "Hijack1234").status_code == 401


def test_undelivered_link_emails_are_marked_failed_not_left_queued(env):
    client, sessions, sent = env
    signup(client)
    forgot(client, "owner@example.com")
    with sessions.begin() as db:
        row = db.query(EmailOutbox).filter_by(is_sensitive=True).one()
        assert row.status == "Skipped" and row.error_message == email_service.NOT_CONFIGURED  # no provider: not queued
        row.status = "Queued"  # as if a configured server stopped before the background task ran
        row.created_at = utcnow() - timedelta(minutes=16)
        fresh = EmailOutbox(customer_id=row.customer_id, to_email=row.to_email, subject=row.subject, body_html="x",
                            status="Queued", is_sensitive=True)
        db.add(fresh)
    with sessions.begin() as db:
        assert password_reset.fail_undelivered(db) == 1
    with sessions() as db:
        old, new = db.query(EmailOutbox).filter_by(is_sensitive=True).order_by(EmailOutbox.email_id).all()
        assert (old.status, old.error_message) == ("Failed", password_reset.UNDELIVERED_MESSAGE)
        assert new.status == "Queued"  # a fresh row is left for its own background task


def test_no_provider_never_leaves_a_queued_row(env):
    """Every path that writes the outbox (sign-up notification, forgot, staff reset, staff-created customer's
    set-password link, manager test email) logs Skipped at once when no email provider is configured."""
    client, sessions, sent = env
    customer_id, _ = signup(client)
    forgot(client, "owner@example.com")
    assert client.post(f"{API}/customers/{customer_id}/send-password-reset", headers=staff()).json()["email_status"] == "Skipped"
    assert client.post(f"{API}/customers/", headers=staff(), json={
        "full_name": "Desk Made", "email": "desk.made@example.com", "phone": "+923001234568"}).status_code == 201
    assert client.post(f"{API}/email-log/test", headers=staff(), json={"to": "owner@mailbox.org"}).status_code == 503
    with sessions() as db:
        statuses = {row.status for row in db.query(EmailOutbox)}
        assert db.query(EmailOutbox).filter_by(is_sensitive=True).count() == 3
    assert statuses == {"Skipped"}, statuses


def test_staff_reset_says_queued_when_a_provider_is_configured(env, monkeypatch):
    client, sessions, sent = env
    monkeypatch.setattr(settings, "EMAIL_PROVIDER", "brevo")
    monkeypatch.setattr(settings, "EMAIL_API_KEY", "test-key")
    monkeypatch.setattr(settings, "EMAIL_FROM_ADDRESS", "noreply@autoedge.test")
    customer_id, _ = signup(client)
    body = client.post(f"{API}/customers/{customer_id}/send-password-reset", headers=staff()).json()
    assert body == {"email_status": "Queued", "message": "Reset email queued for the customer's email address"}
    line = client.get(f"{API}/customers/{customer_id}/password-link", headers=staff()).json()
    assert line["email_status"] == "Queued"  # not delivered yet: the staff line says "requested"
    assert sent and sent[-1].secret not in str(body)

"""F1: customer password reset and first-password setup links.

Security rules (docs/DECISIONS.md, F1):
- The token is ``secrets.token_urlsafe(32)``. Only its SHA-256 hash is stored; the raw token exists only in the email.
- A link works once and expires (reset: PASSWORD_RESET_TTL_MINUTES; setup: PASSWORD_SETUP_TTL_HOURS). Issuing a new
  link revokes the account's older unused links. When a limit is hit nothing is issued, so an older link keeps working.
- Limits are counted from this table: per account (all links) and per IP (public requests).
- The forgot-password caller always gets the same answer; the same lookups run whether or not the account exists,
  and the email is sent in a background task.
- Rows are never deleted: they are the audit trail.
"""
import hashlib
import logging
import secrets
from dataclasses import dataclass
from datetime import timedelta

from fastapi import BackgroundTasks
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.core.time import utcnow
from app.models.customer_account import CustomerAccount
from app.models.email_outbox import EmailOutbox
from app.models.password_reset_token import PasswordResetToken
from app.emails.templates import password_reset_link, password_setup_link
from app.services.email_service import NOT_CONFIGURED, provider_configured
from app.services.notify_service import notify

logger = logging.getLogger(__name__)

UNDELIVERED_MESSAGE = "Not sent: the server restarted before delivery. Send a new password reset link."
GENERIC_FORGOT_MESSAGE = "If an account exists for this email, we sent a link. It works for 60 minutes."
INVALID_LINK_MESSAGE = "This link is invalid or has expired"
SENSITIVE_BODY = "<p>[Password reset email: the one-time link is not stored.]</p>"


class InvalidResetLink(Exception):
    """Unknown, used, revoked or expired token, or an inactive account (one message for all)."""


class ResetLimitReached(Exception):
    """Too many links for this account in the last hour (staff path only; the public path stays silent)."""


@dataclass
class Delivery:
    """What the background task needs to send one link email. Lives only in memory."""
    email_id: int
    html: str
    secret: str
    status: str = "Queued"  # outbox status at creation: "Skipped" when no email provider is configured
    text: str = ""  # plain-text part, also only in memory


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def unusable_password_hash() -> str:
    """A bcrypt hash of a discarded random secret: keeps password_hash NOT NULL while no password can match it."""
    return hash_password(secrets.token_urlsafe(32))


def _hour_ago():
    return utcnow() - timedelta(hours=1)


def _account_requests_last_hour(db: Session, account_id: int) -> int:
    return db.query(func.count(PasswordResetToken.token_id)).filter(
        PasswordResetToken.customer_account_id == account_id,
        PasswordResetToken.created_at >= _hour_ago(),
    ).scalar() or 0


def _ip_requests_last_hour(db: Session, ip: str | None) -> int:
    if not ip:
        return 0
    return db.query(func.count(PasswordResetToken.token_id)).filter(
        PasswordResetToken.request_ip == ip,
        PasswordResetToken.created_at >= _hour_ago(),
    ).scalar() or 0


def _issue(db: Session, account: CustomerAccount, purpose: str, *, requested_by: int | None = None,
           ip: str | None = None) -> Delivery:
    """Revoke older unused links, store the new link's hash and queue a masked outbox row."""
    now = utcnow()
    db.query(PasswordResetToken).filter(
        PasswordResetToken.customer_account_id == account.account_id,
        PasswordResetToken.used_at.is_(None), PasswordResetToken.revoked_at.is_(None),
    ).update({PasswordResetToken.revoked_at: now}, synchronize_session=False)
    raw = secrets.token_urlsafe(32)
    lifetime = timedelta(hours=settings.PASSWORD_SETUP_TTL_HOURS) if purpose == "setup" \
        else timedelta(minutes=settings.PASSWORD_RESET_TTL_MINUTES)
    db.add(PasswordResetToken(customer_account_id=account.account_id, token_hash=hash_token(raw), purpose=purpose,
                              created_at=now, expires_at=now + lifetime, requested_by_user_id=requested_by,
                              request_ip=ip))
    url = f"{settings.STORE_BASE_URL.rstrip('/')}/reset-password?token={raw}" + ("&mode=setup" if purpose == "setup" else "")
    name = account.customer.full_name if account.customer else "Customer"
    content = (password_setup_link(name, url, settings.PASSWORD_SETUP_TTL_HOURS) if purpose == "setup"
               else password_reset_link(name, url, settings.PASSWORD_RESET_TTL_MINUTES))
    configured = provider_configured()
    email = EmailOutbox(customer_id=account.customer_id, to_email=account.email, subject=content.subject,
                        body_html=SENSITIVE_BODY, render_context=None, is_sensitive=True,
                        status="Queued" if configured else "Skipped", error_message=None if configured else NOT_CONFIGURED)
    db.add(email)
    db.flush()
    return Delivery(email.email_id, content.html, raw, email.status, content.text)


async def deliver(delivery: Delivery) -> None:
    """Background task: send one link email from memory with its own session (never logs the body or link)."""
    from app.db.session import SessionLocal
    from app.services import email_service
    db = SessionLocal()
    try:
        await email_service.send(db, delivery.email_id, body_override=delivery.html, text_override=delivery.text,
                                 secret=delivery.secret)
    except Exception as exc:  # pragma: no cover - logged without the body or link
        logger.error("Password link email #%s failed: %s", delivery.email_id, type(exc).__name__)
    finally:
        db.close()


def schedule(background_tasks: BackgroundTasks, delivery: Delivery | None) -> None:
    if delivery is not None:
        background_tasks.add_task(deliver, delivery)


def request_reset(db: Session, email: str, ip: str | None) -> Delivery | None:
    """Public forgot-password. Returns a Delivery to schedule after commit, or None. Never raises for the caller."""
    account = db.query(CustomerAccount).filter(CustomerAccount.email == email).with_for_update().first() if email else None
    # Same counting work whether or not the account exists (no fast path for unknown emails).
    per_account = _account_requests_last_hour(db, account.account_id if account else -1)
    per_ip = _ip_requests_last_hour(db, ip)
    if account is None or not account.is_active or not (account.customer and account.customer.is_active):
        return None
    if per_account >= settings.PASSWORD_RESET_MAX_PER_ACCOUNT_PER_HOUR or per_ip >= settings.PASSWORD_RESET_MAX_PER_IP_PER_HOUR:
        return None  # silent: nothing issued, so any older link keeps working until it expires
    return _issue(db, account, "reset", ip=ip)


def staff_send_reset(db: Session, account: CustomerAccount, staff_id: int) -> Delivery:
    """Staff 'Send password reset link': emails the customer's own login address; staff never see the link."""
    account = db.query(CustomerAccount).filter_by(account_id=account.account_id).with_for_update().one()
    if _account_requests_last_hour(db, account.account_id) >= settings.PASSWORD_RESET_MAX_PER_ACCOUNT_PER_HOUR:
        raise ResetLimitReached()
    return _issue(db, account, "reset", requested_by=staff_id)


def send_setup_link(db: Session, account: CustomerAccount, staff_id: int | None) -> Delivery:
    """First-password link for an account created by staff (longer lifetime)."""
    return _issue(db, account, "setup", requested_by=staff_id)


def complete_reset(db: Session, raw_token: str, new_password: str, background_tasks: BackgroundTasks | None) -> CustomerAccount:
    """Set the new password once. Raises InvalidResetLink for any token or account problem (one message)."""
    if not raw_token:
        raise InvalidResetLink()
    token = db.query(PasswordResetToken).filter(PasswordResetToken.token_hash == hash_token(raw_token)) \
        .with_for_update().first()
    now = utcnow()
    if token is None or token.used_at is not None or token.revoked_at is not None or token.expires_at <= now:
        raise InvalidResetLink()
    account = db.query(CustomerAccount).filter_by(account_id=token.customer_account_id).with_for_update().one()
    if not account.is_active or not (account.customer and account.customer.is_active):
        raise InvalidResetLink()
    account.password_hash = hash_password(new_password)
    account.auth_version = (account.auth_version or 0) + 1  # every existing session stops working
    account.email_verified = True  # the link proved the customer reads this address
    token.used_at = now
    db.query(PasswordResetToken).filter(
        PasswordResetToken.customer_account_id == account.account_id, PasswordResetToken.token_id != token.token_id,
        PasswordResetToken.used_at.is_(None), PasswordResetToken.revoked_at.is_(None),
    ).update({PasswordResetToken.revoked_at: now}, synchronize_session=False)
    notify(db, customer_id=account.customer_id, notification_type="password_changed", title="Your password was changed",
           message="The password for your account was changed and you were signed out everywhere. "
                   "If this was not you, contact the showroom.",
           link_path="/login", background_tasks=background_tasks)
    return account


def fail_undelivered(db: Session, older_than_minutes: int = 15) -> int:
    """Link emails are sent from memory by the request's background task. A row still Queued later was never sent
    (for example the server restarted) and cannot be sent from the database: mark it Failed with a clear note."""
    cutoff = utcnow() - timedelta(minutes=older_than_minutes)
    return db.query(EmailOutbox).filter(
        EmailOutbox.is_sensitive.is_(True), EmailOutbox.status == "Queued", EmailOutbox.created_at < cutoff,
    ).update({EmailOutbox.status: "Failed", EmailOutbox.error_message: UNDELIVERED_MESSAGE}, synchronize_session=False)


def revoke_open_links(db: Session, account_id: int) -> None:
    """A password change makes any outstanding reset link useless."""
    db.query(PasswordResetToken).filter(
        PasswordResetToken.customer_account_id == account_id,
        PasswordResetToken.used_at.is_(None), PasswordResetToken.revoked_at.is_(None),
    ).update({PasswordResetToken.revoked_at: utcnow()}, synchronize_session=False)


def last_link_sent(db: Session, account_id: int):
    """Latest link for the staff customer page: (created_at, purpose, staff name or None)."""
    row = db.query(PasswordResetToken).filter_by(customer_account_id=account_id) \
        .order_by(PasswordResetToken.created_at.desc(), PasswordResetToken.token_id.desc()).first()
    if row is None:
        return None
    # Link emails are created only by _issue, in the same transaction as their token, so the account's newest
    # link email belongs to the newest link. Its status says whether the email really went out.
    email = db.query(EmailOutbox.status).filter(
        EmailOutbox.customer_id == row.account.customer_id, EmailOutbox.is_sensitive.is_(True),
    ).order_by(EmailOutbox.email_id.desc()).first()
    return dict(sent_at=row.created_at, purpose=row.purpose, email_status=email.status if email else None,
                sent_by=row.requested_by.full_name if row.requested_by else None,
                requested_by_customer=row.requested_by_user_id is None and row.purpose == "reset")

"""Email sending service — spec 7.9.

Uses HTTPS API providers (Brevo or SendGrid) as Railway blocks SMTP.
Suppresses emails to demo/test domains to avoid sending to fake addresses.

Provider selection via EMAIL_PROVIDER setting:
  - "none":     Email delivery is skipped
  - "brevo":    Brevo HTTPS API (POST https://api.brevo.com/v3/smtp/email)
  - "sendgrid": SendGrid HTTPS API (POST https://api.sendgrid.com/v3/mail/send)
"""
import logging
from dataclasses import dataclass

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.time import utcnow
from app.models.email_outbox import EmailOutbox
from app.emails.templates import get_email_content, notice

logger = logging.getLogger(__name__)

# Reserved names per RFC 2606 / 6761: never sent to, so the provider (Brevo) never sees a bounce from a demo address.
RESERVED_TLDS = {".test", ".invalid", ".example", ".localhost"}
RESERVED_DOMAINS = {"example.com", "example.org", "example.net"}
DEMO_ADDRESS = "Demo address, not sent"


def _is_suppressed_address(email: str) -> bool:
    """True for demo or reserved addresses (RFC 2606 names, their subdomains, EMAIL_SUPPRESS_DOMAINS) and blanks."""
    if not email:
        return True

    domain = email.rsplit("@", 1)[-1].lower() if "@" in email else ""

    # Check reserved TLDs and the reserved example domains (and their subdomains)
    if domain in {t.lstrip(".") for t in RESERVED_TLDS} or any(domain.endswith(tld) for tld in RESERVED_TLDS):
        return True
    if any(domain == d or domain.endswith("." + d) for d in RESERVED_DOMAINS):
        return True

    # Check configured suppress domains
    suppress_domains = [
        d.strip().lower()
        for d in settings.EMAIL_SUPPRESS_DOMAINS.split(",")
        if d.strip()
    ]
    if domain in suppress_domains:
        return True

    return False


async def _send_brevo(to_email: str, to_name: str, subject: str, body_html: str,
                      body_text: str | None = None) -> httpx.Response:
    """Send email via Brevo HTTPS API (HTML plus the plain-text alternative)."""
    payload = {
        "sender": {"name": settings.EMAIL_FROM_NAME, "email": settings.EMAIL_FROM_ADDRESS},
        "to": [{"email": to_email, "name": to_name}],
        "subject": subject,
        "htmlContent": body_html,
    }
    if body_text:
        payload["textContent"] = body_text
    async with httpx.AsyncClient(timeout=10.0) as client:
        return await client.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "api-key": settings.EMAIL_API_KEY,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            json=payload,
        )


async def _send_sendgrid(to_email: str, to_name: str, subject: str, body_html: str,
                         body_text: str | None = None) -> httpx.Response:
    """Send email via SendGrid HTTPS API (text/plain must come before text/html)."""
    content = ([{"type": "text/plain", "value": body_text}] if body_text else []) + [{"type": "text/html", "value": body_html}]
    async with httpx.AsyncClient(timeout=10.0) as client:
        return await client.post(
            "https://api.sendgrid.com/v3/mail/send",
            headers={
                "Authorization": f"Bearer {settings.EMAIL_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "personalizations": [{"to": [{"email": to_email, "name": to_name}]}],
                "from": {
                    "name": settings.EMAIL_FROM_NAME,
                    "email": settings.EMAIL_FROM_ADDRESS,
                },
                "subject": subject,
                "content": content,
            },
        )


PROVIDERS = {
    "brevo": _send_brevo,
    "sendgrid": _send_sendgrid,
}


NOT_CONFIGURED = "Email provider not configured"


def provider_configured() -> bool:
    return bool(
        settings.EMAIL_PROVIDER.lower() in PROVIDERS
        and settings.EMAIL_API_KEY
        and settings.EMAIL_FROM_ADDRESS
    )


@dataclass
class DeliveryResult:
    status: str
    provider_status: int | None
    provider_body: str | None
    detail: str | None


def _redact(message: str) -> str:
    key = settings.EMAIL_API_KEY
    if not key:
        return message
    return message.replace(key, "[redacted]").replace(repr(key)[1:-1], "[redacted]")


async def send(db: Session, email_id: int, *, retry: bool = False,
               body_override: str | None = None, text_override: str | None = None,
               secret: str | None = None) -> DeliveryResult | None:
    """Claim an outbox row so the worker and manual retries cannot send it together.

    F1: a sensitive row (one-time link) is sent only with ``body_override``, the HTML built in memory by the caller;
    it is never written to the row (nor is ``text_override``, its plain-text part), and ``secret`` (the raw token) is scrubbed from any provider error text.
    """
    statuses = ("Failed", "Skipped") if retry else ("Queued",)
    email = (
        db.query(EmailOutbox)
        .filter(EmailOutbox.email_id == email_id, EmailOutbox.status.in_(statuses))
        .populate_existing().with_for_update(skip_locked=True).first()
    )
    if email is None:
        return None
    if email.is_sensitive and body_override is None:
        return None  # nothing stored to send: only the request that created the link can deliver it

    def scrub(text: str) -> str:
        text = _redact(text)
        return text.replace(secret, "[link removed]") if secret else text

    email.error_message = None
    provider_status = None
    provider_body = None
    detail = None
    # The one place that decides whether an outbox row may leave: demo addresses first, so the reason is always clear.
    if _is_suppressed_address(email.to_email):
        email.status = "Skipped"
        email.error_message = DEMO_ADDRESS
    elif not provider_configured():
        email.status = "Skipped"
        email.error_message = NOT_CONFIGURED
    else:
        try:
            body_text = text_override
            if body_override is not None:
                pass  # sensitive: delivered from memory below, never stored
            elif email.render_context:
                context = email.render_context.copy()
                path = context.pop("activity_path", None)
                fallback = context.pop("fallback_message", None)
                content = get_email_content(**context)
                if content is None and fallback is not None:
                    content = notice(context["notification_type"], context["store_url"], context["customer_name"],
                                     email.subject, fallback, path)
                if content:
                    email.subject = content.subject[:200]
                    email.body_html, body_text = content.html, content.text
            recipient_name = email.customer.full_name if email.customer else None
            response = await PROVIDERS[settings.EMAIL_PROVIDER.lower()](
                email.to_email, recipient_name or email.to_email, email.subject,
                body_override if body_override is not None else email.body_html, body_text,
            )
            provider_status = response.status_code
            provider_body = scrub(response.text)
            if response.is_success:
                email.status = "Sent"
                email.sent_at = utcnow()
            else:
                email.status = "Failed"
                email.error_message = f"HTTP {provider_status}: {provider_body}"
        except Exception as exc:
            email.status = "Failed"
            email.error_message = scrub(str(exc) or type(exc).__name__)

    key = settings.EMAIL_API_KEY
    logger.log(
        logging.WARNING if email.status == "Failed" else logging.INFO,
        "Email #%s %s provider=%s http_status=%s key_length=%d key_prefix=%r",
        email_id, email.status, settings.EMAIL_PROVIDER.lower() if provider_configured() else "unconfigured",
        provider_status, len(key), key[:8] if len(key) > 8 else "[withheld]",
    )
    result = DeliveryResult(email.status, provider_status, provider_body, email.error_message or detail)
    db.commit()
    return result

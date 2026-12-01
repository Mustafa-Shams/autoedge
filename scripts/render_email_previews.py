"""Write a preview of every AutoEdge email into docs/EMAIL_PREVIEWS/ (sample data only, no real tokens).

    python scripts/render_email_previews.py

For each email: <name>.html (the email exactly as sent), <name>.dark.html (the same email with its dark-mode rules
forced on, as Apple Mail / iOS / Outlook for Mac show it), <name>.txt (the plain-text part). index.html shows every
email side by side at desktop width (640px) and at 390px. Needs no database, settings or network.
"""
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.emails import templates, theme  # noqa: E402

OUT = ROOT / "docs" / "EMAIL_PREVIEWS"
STORE = "https://autoedge-store.example"
CUSTOMER = "Ali Hassan"
CAR = "2024 Toyota Corolla Altis"
LINK = f"{STORE}/reset-password?token=SAMPLE-NOT-A-REAL-TOKEN"

# (file name, what triggers it, EmailContent)
EMAILS = [
    ("01-welcome", "Customer signs up on the storefront", templates.welcome(STORE, CUSTOMER)),
    ("02-reservation-confirmed", "Customer reserves a car",
     templates.reservation_confirmed(STORE, CUSTOMER, CAR, "$500.00", "Dec 3, 2026", "RSV-2026-0042")),
    ("03-reservation-cancelled", "Reservation cancelled", templates.reservation_cancelled(STORE, CUSTOMER, CAR, "$450.00")),
    ("04-reservation-expired", "Reservation hold runs out (expiry job)",
     templates.reservation_expired(STORE, CUSTOMER, CAR, "$450.00")),
    ("05-reservation-expiring-soon", "Nothing (kept, not wired)",
     templates.reservation_expiring_soon(STORE, CUSTOMER, CAR, "Dec 3, 2026")),
    ("06-purchase-completed", "Sale recorded / reservation completed",
     templates.purchase_completed(STORE, CUSTOMER, CAR, payment_confirmed=True, sale_id=12)),
    ("06b-purchase-recorded", "Sale recorded before payment is verified",
     templates.purchase_completed(STORE, CUSTOMER, CAR, payment_confirmed=False, sale_id=13)),
    ("07-test-drive-requested", "Customer requests a test drive",
     templates.test_drive_requested(STORE, CUSTOMER, CAR, "Dec 3, 2026", "10:00")),
    ("08-test-drive-confirmed", "Staff confirm a test drive",
     templates.test_drive_confirmed(STORE, CUSTOMER, CAR, "Dec 3, 2026", "10:00")),
    ("09-test-drive-declined", "Staff decline a test drive",
     templates.test_drive_declined(STORE, CUSTOMER, CAR, "No car available at that time")),
    ("10-test-drive-expired", "Request not confirmed in 48 hours (expiry job)",
     templates.test_drive_expired(STORE, CUSTOMER, "your vehicle")),
    ("11-test-drive-cancelled", "Customer cancels a test drive",
     templates.notice("test_drive_cancelled", STORE, CUSTOMER, "Test Drive Cancelled",
                      f"Your test drive for {CAR} on Dec 3, 2026 has been cancelled.", "/account/test-drives")),
    ("12-enquiry-replied", "Staff reply to an enquiry", templates.enquiry_replied(STORE, CUSTOMER, "Finance options")),
    ("13-trade-in-offer", "Staff send a trade-in offer",
     templates.trade_in_offer(STORE, CUSTOMER, "2019 Honda Civic", "$9,500.00")),
    ("14-trade-in-expired", "Offer not answered in time (expiry job)",
     templates.trade_in_expired(STORE, CUSTOMER, "2019 Honda Civic")),
    ("15-service-booked", "Customer books a service",
     templates.service_booked(STORE, CUSTOMER, "Full service", CAR, "Dec 3, 2026", "10:00", "$30.00")),
    ("16-service-confirmed", "Staff confirm a service booking",
     templates.service_confirmed(STORE, CUSTOMER, "Full service", "Sam Lee", "Dec 3, 2026", "10:00")),
    ("17-service-completed", "Staff complete a service",
     templates.service_completed(STORE, CUSTOMER, "Full service", CAR)),
    ("18-service-cancelled", "Service booking cancelled",
     templates.notice("service_cancelled", STORE, CUSTOMER, "Service Booking Cancelled",
                      "Your Full service booking on Dec 3, 2026 was cancelled. $30.00 has been refunded to your account.",
                      "/account/receipts/service/41")),
    ("19-restock-available", "A requested car is back in stock",
     templates.restock_available(STORE, CUSTOMER, CAR, 7)),
    ("20-top-up", "Customer tops up the demo bank", templates.top_up(STORE, CUSTOMER, "$1,000.00", "$26,000.00")),
    ("21-password-changed", "Customer sets a new password (F1)", templates.password_changed(STORE, CUSTOMER)),
    ("22-password-reset-link", "Forgot password, or staff 'Send password reset link' (F1, sensitive)",
     templates.password_reset_link(CUSTOMER, LINK, 60)),
    ("23-password-setup-link", "Staff create a customer (F1, sensitive)",
     templates.password_setup_link(CUSTOMER, LINK + "&mode=setup", 72)),
    ("24-delivery-test", "Manager 'Send test email' in the staff Email log", templates.delivery_test()),
]


def forced_dark(html: str) -> str:
    return html.replace("@media (prefers-color-scheme: dark){", "@media all{", 1)


def without_slant(html: str) -> str:
    """Simulates a client that ignores the button's border triangles: the upright fallback button remains."""
    return html.replace("</head>", "<style>.ae-cut-l,.ae-cut-r{border:0 !important;}</style>\n</head>", 1)


def index_page() -> str:
    c, light = theme.COLOR, theme.LIGHT
    rows = "".join(
        f'<section><h2>{escape(name)}</h2><p class="meta"><b>Subject:</b> {escape(email.subject)}<br>'
        f'<b>Triggered by:</b> {escape(trigger)} · <a href="{name}.html">open</a> · <a href="{name}.dark.html">dark</a>'
        f' · <a href="{name}.txt">plain text</a></p><div class="frames">'
        f'<figure><figcaption>Desktop (640px)</figcaption><iframe src="{name}.html" width="640" height="760" title="{escape(name)} desktop"></iframe></figure>'
        f'<figure><figcaption>Phone (390px)</figcaption><iframe src="{name}.html" width="390" height="760" title="{escape(name)} 390px"></iframe></figure>'
        f'<figure><figcaption>Dark mode (390px)</figcaption><iframe src="{name}.dark.html" width="390" height="760" title="{escape(name)} dark"></iframe></figure>'
        f'</div></section>'
        for name, trigger, email in EMAILS)
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoEdge email previews</title>
<style>
body{{margin:0;padding:24px 16px;background:{c['paper']};color:{c['ink']};font-family:{theme.FONT_TEXT};}}
h1{{font-family:{theme.FONT_DISPLAY};font-weight:400;text-transform:uppercase;margin:0 0 8px;}}
h2{{font-family:{theme.FONT_DISPLAY};font-weight:400;margin:32px 0 4px;}}
.meta{{color:{c['ink-muted']};margin:0 0 12px;font-size:14px;}} a{{color:{light['link']};}}
.frames{{display:flex;flex-wrap:wrap;gap:16px;}} figure{{margin:0;}} figcaption{{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:{c['ink-muted']};margin-bottom:4px;}}
iframe{{border:1px solid {c['line']};max-width:100%;background:{c['paper']};}}
</style></head><body>
<h1>AutoEdge email previews</h1>
<p class="meta">{len(EMAILS)} previews (24 emails; the purchase email has two wordings). Sample data only; the reset link is a fake token.
Regenerate with <code>python scripts/render_email_previews.py</code>.</p>
{rows}
</body></html>"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for stale in OUT.glob("*"):
        if stale.suffix in {".html", ".txt"}:
            stale.unlink()
    for name, _, email in EMAILS:
        (OUT / f"{name}.html").write_text(email.html, encoding="utf-8", newline="\n")
        (OUT / f"{name}.dark.html").write_text(forced_dark(email.html), encoding="utf-8", newline="\n")
        (OUT / f"{name}.txt").write_text(f"Subject: {email.subject}\n\n{email.text}", encoding="utf-8", newline="\n")
        if name == "22-password-reset-link":
            (OUT / f"{name}.no-slant.html").write_text(without_slant(email.html), encoding="utf-8", newline="\n")
    (OUT / "index.html").write_text(index_page(), encoding="utf-8", newline="\n")
    print(f"Wrote {len(EMAILS)} email previews to {OUT.relative_to(ROOT)} (open index.html)")


if __name__ == "__main__":
    main()

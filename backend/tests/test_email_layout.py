"""Every email is built on the one shared layout, on the design tokens, escaped, with a plain-text part.

These tests need no database.
"""
import inspect
import json
import re
import shutil
import subprocess
from html.parser import HTMLParser
from pathlib import Path

import pytest

from app.emails import layout, templates, theme

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
OLD_LOOK = ["#0D0F17", "#161821", "#2A2D3E", "#4D7FFF", "#A0A4B8", "#E4E6F0", "#6B7280", "🚗", "display:flex"]
EMOJI = re.compile("[\U0001F000-\U0001FAFF☀-➿⭐⬆⏰-⏺]")
HEX = re.compile(r"#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b")
TOKEN_HEXES = {v.upper() for v in theme.COLOR.values()}
STORE = "https://store.example.test"

SAMPLE = {
    "store_url": STORE, "customer_name": "Ali Hassan", "vehicle_label": "2024 Toyota Corolla", "deposit": "$500.00",
    "expires_at": "Dec 3, 2026", "reference_code": "RSV-2026-0042", "refund_amount": "$450.00", "date": "Dec 3, 2026",
    "time": "10:00", "reason": "No technician available", "subject_line": "Finance options", "offered_value": "$9,500.00",
    "service_type": "Full service", "fee": "$30.00", "technician_name": "Sam Lee", "vehicle_id": 7,
    "payment_confirmed": True, "sale_id": 12, "amount": "$1,000.00", "new_balance": "$26,000.00",
    "url": f"{STORE}/reset-password?token=SAMPLE-NOT-A-REAL-TOKEN", "minutes": 60, "hours": 72,
}


def build(fn, values):
    params = inspect.signature(fn).parameters
    return fn(**{name: values[name] for name in params if name in values})


def all_emails(values=SAMPLE):
    """(name, EmailContent) for every email the system can send."""
    out = [(name, build(fn, values)) for name, fn in templates.TEMPLATES.items() if name != "delivery_test"]
    out.append(("delivery_test", templates.delivery_test()))
    out.append(("password_reset_link", build(templates.password_reset_link, values)))
    out.append(("password_setup_link", build(templates.password_setup_link, values)))
    for kind, title in (("test_drive_cancelled", "Test Drive Cancelled"), ("service_cancelled", "Service Booking Cancelled")):
        out.append((kind, templates.notice(kind, values["store_url"], values["customer_name"], title,
                                           values["reason"], "/account/test-drives")))
    return out


EMAILS = all_emails()
IDS = [name for name, _ in EMAILS]


class TagBalance(HTMLParser):
    VOID = {"meta", "br", "img", "hr", "link", "input"}

    def __init__(self):
        super().__init__()
        self.stack, self.errors = [], []

    def handle_starttag(self, tag, attrs):
        if tag not in self.VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if not self.stack or self.stack[-1] != tag:
            self.errors.append(f"unexpected </{tag}> (open: {self.stack[-3:]})")
        else:
            self.stack.pop()


def body_of(html):
    return html.split("<body", 1)[1]


def test_inventory_is_complete():
    """24 emails: 19 notification templates (including the unused 'reservation expiring soon'), the 2 password link
    emails, the 2 notices for types without a template (test drive / service cancelled) and the manager test email."""
    assert len(EMAILS) == 24 and "reservation_expiring_soon" in IDS
    # Every notification type the code sends has its own template or a notice heading.
    sent = set()
    for path in (BACKEND / "app").rglob("*.py"):
        sent |= set(re.findall(r'notification_type="(\w+)"', path.read_text(encoding="utf-8")))
    missing = sent - set(templates.TEMPLATES) - set(templates.NOTICE_HEADINGS)
    assert not missing, missing


@pytest.mark.parametrize("name,email", EMAILS, ids=IDS)
def test_every_email_uses_the_shared_layout(name, email):
    html = email.html
    assert html.startswith("<!DOCTYPE html>") and f'data-ae-layout="{layout.LAYOUT_MARKER}"' in html
    assert '<meta name="color-scheme" content="light dark">' in html and "prefers-color-scheme: dark" in html
    assert "max-width:600px" in html and "@media (max-width:480px)" in html
    assert html.count("<h1 ") == 1 and "AutoEdge</div>" in html and "Car Showroom</div>" in html
    for line in layout.FOOTER_LINES:
        assert line in html and line in email.text
    for old in OLD_LOOK:
        assert old not in html, old
    assert not EMOJI.search(html) and not EMOJI.search(email.text)
    # Only token colours, all read from tokens.json.
    assert {c.upper() for c in HEX.findall(html)} <= TOKEN_HEXES
    assert theme.COLOR["accent"] in html and theme.COLOR["stripe"] in html


@pytest.mark.parametrize("name,email", EMAILS, ids=IDS)
def test_every_email_is_valid_with_plain_text(name, email):
    parser = TagBalance()
    parser.feed(email.html)
    assert not parser.errors and parser.stack == [], (parser.errors, parser.stack)
    body = body_of(email.html)
    assert not re.search(r"\{\w*\}|\bNone\b", body) and not re.search(r"\{\w*\}|\bNone\b", email.text)
    assert email.text.startswith("AUTOEDGE CAR SHOWROOM") and len(email.text.strip().splitlines()) >= 6
    assert email.subject
    # Every button link appears in the plain text with its label.
    for href in re.findall(r'<a href="([^"]+)"', body):
        assert href.replace("&amp;", "&") in email.text


def test_subjects_are_unchanged():
    subjects = dict((name, email.subject) for name, email in EMAILS)
    assert subjects["welcome"] == "Welcome to AutoEdge!"
    assert subjects["reservation_confirmed"] == "Reservation Confirmed — 2024 Toyota Corolla"
    assert subjects["test_drive_requested"] == "Test Drive Request Submitted — 2024 Toyota Corolla"
    assert subjects["enquiry_replied"] == "New Reply to Your Enquiry — Finance options"
    assert subjects["purchase_completed"] == "Payment received · 2024 Toyota Corolla"
    assert subjects["top_up"] == "Demo Balance Topped Up — $1,000.00"
    assert subjects["password_reset_link"] == "Reset your AutoEdge password"
    assert subjects["password_setup_link"] == "Set your AutoEdge password"
    assert subjects["password_changed"] == "Your AutoEdge password was changed"
    assert subjects["delivery_test"] == "AutoEdge email delivery test"
    assert subjects["service_cancelled"] == "Service Booking Cancelled"


def test_user_values_are_escaped_in_every_email():
    attack = "<script>alert(1)</script><b>bold</b>\"'&"
    values = {k: (attack if isinstance(v, str) and k not in ("store_url", "url") else v) for k, v in SAMPLE.items()}
    for name, email in all_emails(values):
        body = body_of(email.html)
        assert "<script" not in email.html and "<b>bold</b>" not in email.html, name
        if name != "delivery_test":
            assert "&lt;script&gt;alert(1)&lt;/script&gt;&lt;b&gt;bold&lt;/b&gt;" in body, name
    # URLs are escaped inside href too.
    email = templates.password_reset_link("A", 'https://x.test/?a=1&b="><script>', 60)
    assert '"><script>' not in email.html and "&amp;b=&quot;&gt;&lt;script&gt;" in email.html


def test_no_secret_values_in_rendered_emails(monkeypatch):
    from app.core.config import settings
    monkeypatch.setattr(settings, "SECRET_KEY", "secret-key-must-not-leak")
    monkeypatch.setattr(settings, "EMAIL_API_KEY", "api-key-must-not-leak")
    for _, email in all_emails():
        for secret in ("secret-key-must-not-leak", "api-key-must-not-leak"):
            assert secret not in email.html and secret not in email.text


def _luminance(hex_colour):
    channels = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


@pytest.mark.parametrize("scheme,fg,bg", theme.TEXT_PAIRS)
def test_text_colours_meet_wcag_aa(scheme, fg, bg):
    hi, lo = sorted((_luminance(scheme[fg]), _luminance(scheme[bg])), reverse=True)
    assert (hi + 0.05) / (lo + 0.05) >= 4.5, (fg, bg)


def test_backend_token_copy_matches_the_source():
    source = json.loads((ROOT / "packages" / "ui-tokens" / "tokens.json").read_text(encoding="utf-8"))
    copy = json.loads((BACKEND / "app" / "emails" / "tokens.json").read_text(encoding="utf-8"))
    source.pop("$comment"), copy.pop("$comment")
    assert copy == source, "Run: node packages/sync.mjs"


@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js is not installed")
def test_shared_ui_copies_are_in_sync():
    result = subprocess.run(["node", "packages/sync.mjs", "--check"], cwd=ROOT, capture_output=True, text=True)
    assert result.returncode == 0, result.stdout + result.stderr


EMAIL_CODE = [*sorted((BACKEND / "app" / "emails").glob("*.py")),
              BACKEND / "app" / "services" / "email_service.py", BACKEND / "app" / "services" / "notify_service.py",
              BACKEND / "app" / "services" / "password_reset.py", BACKEND / "app" / "api" / "routes" / "email_log.py"]


@pytest.mark.parametrize("path", EMAIL_CODE, ids=lambda p: p.name)
def test_no_hard_coded_colours_in_email_code(path):
    """Guard: colours come from tokens.json through theme.py, never typed into email code."""
    assert not HEX.findall(path.read_text(encoding="utf-8")), path


# ── Slanted button (phase-0 polish) ──────────────────────────────────

BUTTON_EMAILS = [(name, email) for name, email in EMAILS if "<a href=" in body_of(email.html)]


def test_most_emails_have_a_button():
    assert len(BUTTON_EMAILS) >= 22


@pytest.mark.parametrize("name,email", BUTTON_EMAILS, ids=[n for n, _ in BUTTON_EMAILS])
def test_button_is_slanted_with_solid_card_coloured_cuts(name, email):
    html = email.html
    card, red, green = theme.LIGHT["card"], theme.LIGHT["button_bg"], theme.LIGHT["button_bar"]
    # HTML path: border triangles, the background half in the solid card colour (never transparent).
    assert f"border-top:{layout.BUTTON_H}px solid {red};border-left:{layout.SLANT}px solid {card};" in html
    assert f"border-bottom:{layout.BUTTON_H}px solid {red};border-right:{layout.SLANT}px solid {card};" in html
    assert f"border-top:{layout.BUTTON_H}px solid {green};border-left:{layout.SLANT}px solid {card};" in html
    assert "transparent" not in html
    # Dark mode swaps the card-coloured half to the dark card colour (Apple Mail, Outlook.com).
    assert f".ae-cut-l{{border-left-color:{theme.DARK['card']} !important;}}" in html
    assert f"[data-ogsb] .ae-cut-r{{border-right-color:{theme.DARK['card']} !important;}}" in html
    # A real text link, uppercase by CSS like the site buttons.
    links = re.findall(r'<a href="([^"]+)"[^>]*text-transform:uppercase[^>]*>([^<]+)</a>', html)
    assert len(links) == 1 and links[0][1].strip()


@pytest.mark.parametrize("name,email", BUTTON_EMAILS, ids=[n for n, _ in BUTTON_EMAILS])
def test_outlook_windows_gets_a_vml_parallelogram_with_the_same_link(name, email):
    html = email.html
    vml = re.search(r"<!--\[if mso\]><table[^>]*><tr><td><v:shape.*?<!\[endif\]-->", html, re.S)
    assert vml, "no VML button"
    block = vml.group(0)
    href = re.search(r'<a href="([^"]+)"', body_of(html)).group(1)
    assert f'href="{href}"' in block and f'fillcolor="{theme.LIGHT["button_bg"]}"' in block
    assert re.search(r'path="m 0,0 l \d+,0 \d+,48 12,48 x e"', block)
    # The HTML version is hidden from Outlook on Windows, so it never shows two buttons.
    assert "<!--[if !mso]><!--><table role=\"presentation\" class=\"ae-btn-wrap\"" in html
    assert 'xmlns:v="urn:schemas-microsoft-com:vml"' in html


@pytest.mark.parametrize("name,email", BUTTON_EMAILS[:3], ids=[n for n, _ in BUTTON_EMAILS[:3]])
def test_without_the_triangles_it_is_the_upright_button(name, email):
    """A client that drops the border triangles leaves empty cells: the red cell with its link is the old button."""
    stripped = re.sub(r'<td width="12"[^>]*><div class="ae-cut-[lr]"[^>]*></div></td>', "", email.html)
    assert "ae-cut-" not in body_of(stripped).split("</style>")[-1]
    cell = re.search(rf'<td class="ae-btn" bgcolor="{theme.LIGHT["button_bg"]}"[^>]*><a href="[^"]+"', stripped)
    assert cell, "upright red button cell with its link must remain"

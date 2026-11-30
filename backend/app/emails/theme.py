"""The one email design file: maps email roles to the AutoEdge design tokens.

Colour and font VALUES live only in ``tokens.json`` next to this file, a generated copy of
``packages/ui-tokens/tokens.json`` (run ``node packages/sync.mjs``; ``--check`` fails on a stale copy). This module
holds no colour values of its own, only which token each part of an email uses. If the storefront tokens change, the
emails follow after the sync; if an email part should use a different token, edit the mapping below.
"""
import json
from pathlib import Path

TOKENS = json.loads(Path(__file__).with_name("tokens.json").read_text(encoding="utf-8"))
COLOR = TOKENS["color"]

# Web fonts cannot be relied on in email (most clients block them), so they are dropped from the token stacks and
# the stacks' own fallbacks are used: Georgia for the serif display and brand faces, the system UI stack for text.
WEB_ONLY_FONTS = {"Inter Variable", "Inter", "Playfair Display", "Cinzel"}
SANS_EXTRA = ("Roboto", "Helvetica Neue", "Arial")  # common email-safe faces before the generic family


def _email_stack(stack: str, extra: tuple[str, ...] = ()) -> str:
    families = [f.strip().strip('"') for f in stack.split(",")]
    kept = [f for f in families if f not in WEB_ONLY_FONTS]
    generic = [f for f in kept if f in ("serif", "sans-serif")]
    named = [f for f in kept if f not in generic] + [f for f in extra if f not in kept]
    # Single quotes: the stack goes inside style="..." attributes.
    return ", ".join(f"'{f}'" if " " in f else f for f in named + generic)


FONT_TEXT = _email_stack(TOKENS["font"]["sans"], SANS_EXTRA)
FONT_DISPLAY = _email_stack(TOKENS["font"]["display"])
FONT_BRAND = _email_stack(TOKENS["font"]["brand"])
RADIUS_BUTTON = TOKENS["radius"]["ae-sm"]
RADIUS_CARD = TOKENS["radius"]["ae"]

# Light is what every client shows by default (inline styles). Dark is applied by clients that support
# prefers-color-scheme (Apple Mail, iOS, Outlook for Mac) and by Outlook.com's dark mode ([data-ogsc]/[data-ogsb]).
LIGHT = {
    "page": COLOR["paper"],
    "card": COLOR["surface"],
    "border": COLOR["line"],
    "text": COLOR["ink"],
    "muted": COLOR["ink-muted"],
    "link": COLOR["accent"],
    "button_bg": COLOR["accent"],
    "button_text": COLOR["paper"],
    "button_bar": COLOR["stripe"],
    "flag_green": COLOR["stripe"],
    "flag_white": COLOR["paper"],
    "flag_red": COLOR["accent"],
    "footer_bg": COLOR["night"],
    "footer_text": COLOR["night-muted"],
}
DARK = {
    "page": COLOR["night"],
    "card": COLOR["night-2"],
    "border": COLOR["logo-silver"],
    "text": COLOR["paper"],
    "muted": COLOR["night-muted"],
    "link": COLOR["accent-on-dark"],
    "button_bg": COLOR["accent"],
    "button_text": COLOR["paper"],
    "footer_bg": COLOR["night"],
    "footer_text": COLOR["night-muted"],
}

# Pairs that carry text, checked against WCAG AA (4.5:1) by tests/test_email_layout.py.
TEXT_PAIRS = [
    (LIGHT, "text", "card"), (LIGHT, "muted", "card"), (LIGHT, "link", "card"),
    (LIGHT, "button_text", "button_bg"), (LIGHT, "footer_text", "footer_bg"),
    (DARK, "text", "card"), (DARK, "muted", "card"), (DARK, "link", "card"),
    (DARK, "button_text", "button_bg"), (DARK, "footer_text", "footer_bg"),
]

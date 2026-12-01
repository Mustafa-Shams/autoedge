"""The one shared AutoEdge email layout (HTML + plain text). Every email is built here; templates hold copy only.

Email clients are not browsers, so the layout uses nested tables, inline styles, a 600px maximum width that shrinks
to the screen, web-safe fonts (see theme.py), a "bulletproof" button (a coloured table cell, also drawn by Outlook)
and a text wordmark instead of an image, so it looks the same with images blocked.

Every value passed in is HTML-escaped. Templates build content from plain strings plus ``Bold``; there is no way to
pass raw HTML in.
"""
from dataclasses import dataclass
from html import escape

from app.emails import theme

LAYOUT_MARKER = "autoedge-email-v1"  # tests assert every email carries it
FOOTER_LINES = (
    "This is an automated message from AutoEdge Car Showroom.",
    "This is a demo project — no real transactions are involved.",
)


@dataclass(frozen=True)
class EmailContent:
    subject: str
    html: str
    text: str


@dataclass(frozen=True)
class Bold:
    text: str


@dataclass(frozen=True)
class Paragraph:
    parts: tuple  # str and Bold pieces, joined as written


@dataclass(frozen=True)
class Details:
    rows: tuple  # (label, value) pairs


@dataclass(frozen=True)
class Button:
    url: str
    label: str


def p(*parts) -> Paragraph:
    return Paragraph(tuple(parts))


def details(*rows) -> Details:
    return Details(tuple(rows))


def b(text) -> Bold:
    return Bold(str(text))


# ── HTML pieces ──────────────────────────────────────────────────────

L = theme.LIGHT
TEXT_STYLE = f"font-family:{theme.FONT_TEXT};font-size:16px;line-height:1.6;color:{L['text']};"


def _inline(part) -> str:
    if isinstance(part, Bold):
        return f'<strong style="font-weight:600;">{escape(part.text)}</strong>'
    return escape(str(part))


def _paragraph_html(block: Paragraph) -> str:
    return f'<p class="ae-text" style="margin:0 0 16px;{TEXT_STYLE}">{"".join(_inline(x) for x in block.parts)}</p>'


def _details_html(block: Details) -> str:
    rows = "".join(
        f'<tr><td class="ae-muted ae-rule" style="padding:12px 12px 12px 0;border-bottom:1px solid {L["border"]};'
        f'font-family:{theme.FONT_TEXT};font-size:12px;font-weight:500;letter-spacing:0.12em;text-transform:uppercase;'
        f'color:{L["muted"]};vertical-align:top;">{escape(str(label))}</td>'
        f'<td class="ae-text ae-rule" align="right" style="padding:12px 0;border-bottom:1px solid {L["border"]};'
        f'font-family:{theme.FONT_TEXT};font-size:15px;font-weight:600;color:{L["text"]};text-align:right;'
        f'vertical-align:top;word-break:break-word;">{escape(str(value))}</td></tr>'
        for label, value in block.rows)
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
            f'style="border-collapse:collapse;margin:4px 0 20px;border-top:1px solid {L["border"]};" class="ae-rule">'
            f'{rows}</table>')


# Slanted button, like the storefront's split button: a red parallelogram leaning back like "\" with a green accent stripe.
# Everywhere except Outlook on Windows the slanted ends are "border triangles": a zero-size block whose two borders meet on
# a diagonal, one border in the button colour and the other in the CARD colour (solid, never transparent; dark mode
# swaps it through the ae-cut-* classes). A client that ignores those borders shows empty cells instead, i.e. the
# plain upright button, never a broken shape. Outlook on Windows (Word engine, no CSS borders on blocks) gets a VML
# parallelogram with the link on the shape. The HTML link is real text, so it works with images off and is read by
# screen readers; the label is uppercase and letter-spaced like the site buttons.
BUTTON_H = 48   # px, height of the button
SLANT = 12      # px, horizontal run of each slanted end (and the stripe's width)
STRIPE_GAP = 6  # px between the green stripe and the red button


def _cut(colour: str, side: str) -> str:
    """One slanted end. side 'l': the colour fills the top-right half; 'r': the bottom-left half."""
    if side == "l":
        borders = f"border-top:{BUTTON_H}px solid {colour};border-left:{SLANT}px solid {L['card']};"
    else:
        borders = f"border-bottom:{BUTTON_H}px solid {colour};border-right:{SLANT}px solid {L['card']};"
    return (f'<td width="{SLANT}" style="width:{SLANT}px;height:{BUTTON_H}px;padding:0;font-size:0;line-height:0;'
            f'vertical-align:top;"><div class="ae-cut-{side}" style="width:0;height:0;{borders}"></div></td>')


def _vml_width(label: str) -> int:
    return 2 * SLANT + 2 * 22 + round(len(label) * 10.5)


def _button_html(block: Button) -> str:
    url = escape(block.url, quote=True)
    label = escape(block.label)
    upper = escape(block.label.upper())
    width = _vml_width(block.label)
    stripe_w = 2 * SLANT
    outlook = (
        '<!--[if mso]>'
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;"><tr><td>'
        f'<v:shape xmlns:v="urn:schemas-microsoft-com:vml" coordsize="{stripe_w},{BUTTON_H}" '
        f'path="m 0,0 l {SLANT},0 {stripe_w},{BUTTON_H} {SLANT},{BUTTON_H} x e" fillcolor="{L["button_bar"]}" stroked="f" '
        f'style="width:{stripe_w}px;height:{BUTTON_H}px;"></v:shape></td>'
        f'<td width="{STRIPE_GAP}" style="width:{STRIPE_GAP}px;font-size:0;line-height:0;">&nbsp;</td><td>'
        f'<v:shape xmlns:v="urn:schemas-microsoft-com:vml" href="{url}" coordsize="{width},{BUTTON_H}" '
        f'path="m 0,0 l {width - SLANT},0 {width},{BUTTON_H} {SLANT},{BUTTON_H} x e" fillcolor="{L["button_bg"]}" '
        f'stroked="f" style="width:{width}px;height:{BUTTON_H}px;v-text-anchor:middle;">'
        f'<v:textbox inset="0,0,0,0"><center style="color:{L["button_text"]};font-family:Arial,sans-serif;'
        f'font-size:14px;font-weight:bold;letter-spacing:1px;">{upper}</center></v:textbox></v:shape>'
        '</td></tr></table>'
        '<![endif]-->'
    )
    html = (
        '<!--[if !mso]><!-->'
        '<table role="presentation" class="ae-btn-wrap" cellpadding="0" cellspacing="0" border="0" '
        'style="margin:24px 0;border-collapse:collapse;"><tr>'
        + _cut(L["button_bar"], "l") + _cut(L["button_bar"], "r")
        + f'<td width="{STRIPE_GAP}" style="width:{STRIPE_GAP}px;font-size:0;line-height:0;">&nbsp;</td>'
        + _cut(L["button_bg"], "l")
        + f'<td class="ae-btn" bgcolor="{L["button_bg"]}" style="background-color:{L["button_bg"]};height:{BUTTON_H}px;'
        'padding:0;vertical-align:middle;">'
        f'<a href="{url}" target="_blank" style="display:block;padding:0 10px;font-family:{theme.FONT_TEXT};'
        f'font-size:14px;font-weight:700;line-height:{BUTTON_H}px;letter-spacing:0.12em;text-transform:uppercase;'
        f'color:{L["button_text"]};text-decoration:none;white-space:nowrap;">{label}</a></td>'
        + _cut(L["button_bg"], "r")
        + '</tr></table>'
        '<!--<![endif]-->'
    )
    return outlook + html


BLOCK_HTML = {Paragraph: _paragraph_html, Details: _details_html, Button: _button_html}


def _dark_css() -> str:
    d = theme.DARK
    rules = (f".ae-page{{background-color:{d['page']} !important;}}"
             f".ae-card{{background-color:{d['card']} !important;border-color:{d['border']} !important;}}"
             f".ae-rule{{border-color:{d['border']} !important;}}"
             f".ae-text{{color:{d['text']} !important;}}"
             f".ae-muted{{color:{d['muted']} !important;}}"
             f".ae-link{{color:{d['link']} !important;}}"
             f".ae-cut-l{{border-left-color:{d['card']} !important;}}"
             f".ae-cut-r{{border-right-color:{d['card']} !important;}}")
    outlook_com = (f"[data-ogsc] .ae-text{{color:{d['text']} !important;}}"
                   f"[data-ogsc] .ae-muted{{color:{d['muted']} !important;}}"
                   f"[data-ogsc] .ae-link{{color:{d['link']} !important;}}"
                   f"[data-ogsb] .ae-page{{background-color:{d['page']} !important;}}"
                   f"[data-ogsb] .ae-card{{background-color:{d['card']} !important;}}"
                   f"[data-ogsb] .ae-cut-l{{border-left-color:{d['card']} !important;}}"
                   f"[data-ogsb] .ae-cut-r{{border-right-color:{d['card']} !important;}}")
    return f"@media (prefers-color-scheme: dark){{{rules}}}{outlook_com}"


def _html(heading: str, blocks, preheader: str) -> str:
    body = "".join(BLOCK_HTML[type(block)](block) for block in blocks)
    footer = "<br>".join(escape(line) for line in FOOTER_LINES)
    return f"""<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>{escape(heading)}</title>
<style>
:root{{color-scheme:light dark;supported-color-schemes:light dark;}}
body{{margin:0;padding:0;width:100% !important;-webkit-text-size-adjust:100%;}}
a.ae-link{{text-decoration:underline;}}
@media (max-width:480px){{.ae-px{{padding-left:20px !important;padding-right:20px !important;}}.ae-h1{{font-size:24px !important;}}.ae-outer{{padding:16px 8px !important;}}}}
{_dark_css()}
</style>
<!--[if mso]><style>table,td,p,a,h1{{font-family:Arial,sans-serif !important;}}v\\:*{{behavior:url(#default#VML);display:inline-block;}}</style><![endif]-->
</head>
<body class="ae-page" data-ae-layout="{LAYOUT_MARKER}" style="margin:0;padding:0;background-color:{L['page']};">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;">{escape(preheader)}</div>
<table role="presentation" class="ae-page" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{L['page']}" style="background-color:{L['page']};">
<tr><td class="ae-outer" align="center" style="padding:32px 12px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td class="ae-px" style="padding:0 32px 20px;">
<div class="ae-text" style="font-family:{theme.FONT_BRAND};font-size:22px;font-weight:600;letter-spacing:0.3em;text-transform:uppercase;line-height:1.1;color:{L['text']};">AutoEdge</div>
<div class="ae-muted" style="font-family:{theme.FONT_BRAND};font-size:10px;letter-spacing:0.34em;text-transform:uppercase;line-height:1.2;margin-top:6px;color:{L['muted']};">Car Showroom</div>
</td></tr>
<tr><td>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="33%" height="4" bgcolor="{L['flag_green']}" style="height:4px;background-color:{L['flag_green']};font-size:0;line-height:0;">&nbsp;</td>
<td width="33%" height="4" bgcolor="{L['flag_white']}" style="height:4px;background-color:{L['flag_white']};font-size:0;line-height:0;">&nbsp;</td>
<td width="34%" height="4" bgcolor="{L['flag_red']}" style="height:4px;background-color:{L['flag_red']};font-size:0;line-height:0;">&nbsp;</td>
</tr></table>
</td></tr>
<tr><td>
<table role="presentation" class="ae-card" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{L['card']}" style="background-color:{L['card']};border:1px solid {L['border']};border-radius:0 0 {theme.RADIUS_CARD} {theme.RADIUS_CARD};">
<tr><td class="ae-px" style="padding:32px;">
<h1 class="ae-text ae-h1" style="margin:0 0 20px;font-family:{theme.FONT_DISPLAY};font-size:28px;font-weight:400;line-height:1.15;letter-spacing:0.01em;text-transform:uppercase;color:{L['text']};">{escape(heading)}</h1>
{body}
</td></tr>
</table>
</td></tr>
<tr><td class="ae-px" bgcolor="{L['footer_bg']}" style="padding:20px 32px;background-color:{L['footer_bg']};border-radius:{theme.RADIUS_CARD};">
<p style="margin:0;font-family:{theme.FONT_TEXT};font-size:12px;line-height:1.6;color:{L['footer_text']};">{footer}</p>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>"""


# ── Plain text ───────────────────────────────────────────────────────

def _text(heading: str, blocks) -> str:
    out = ["AUTOEDGE CAR SHOWROOM", "", heading, "=" * len(heading), ""]
    for block in blocks:
        if isinstance(block, Paragraph):
            out += ["".join(x.text if isinstance(x, Bold) else str(x) for x in block.parts), ""]
        elif isinstance(block, Details):
            out += [f"{label}: {value}" for label, value in block.rows] + [""]
        elif isinstance(block, Button):
            out += [f"{block.label}: {block.url}", ""]
    out += ["--", *FOOTER_LINES]
    return "\n".join(out) + "\n"


def render(subject: str, heading: str, blocks) -> EmailContent:
    """Build one email. The preview line in inbox lists is the first paragraph after the greeting."""
    paragraphs = [blk for blk in blocks if isinstance(blk, Paragraph)]
    lead = paragraphs[1] if len(paragraphs) > 1 else (paragraphs[0] if paragraphs else None)
    preheader = "".join(x.text if isinstance(x, Bold) else str(x) for x in lead.parts) if lead else heading
    return EmailContent(subject=subject, html=_html(heading, blocks, preheader), text=_text(heading, blocks))

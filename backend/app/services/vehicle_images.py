"""Listing photos: server-side checks, clean re-encoding and signed Cloudinary uploads (docs/IMAGE_PIPELINE.md).

Rules (owner decisions, 2026-12-01):
- Only JPEG, PNG or WebP, recognised by the file's CONTENT (never the name or the browser's type). SVG, animated
  images, damaged files and anything else are refused with a friendly message.
- At most 10 MB and 25 megapixels (checked from the header before decoding: a decompression-bomb guard).
- At least 1280 px wide (a soft warning below 1600 px), landscape ratio 1.3 to 2.0 (4:3 up to 2:1).
- The EXIF orientation is applied first (exif_transpose), then the photo is re-encoded without EXIF, GPS or text
  metadata. The colour profile is kept.
- Uploaded to Cloudinary with a SIGNED request into the folder ``autoedge/vehicles``. Only URLs from that folder of our
  own cloud may be newly placed on a listing; customer trade-in photos live elsewhere in the same account.
The API secret is used only to sign and is never logged, printed or returned.
"""
import hashlib
import logging
import re
import threading
import time
import warnings
from collections import defaultdict, deque
from dataclasses import dataclass
from io import BytesIO

import httpx
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import settings

logger = logging.getLogger(__name__)

FOLDER = "autoedge/vehicles"
MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 25_000_000
MIN_WIDTH = 1280
SHARP_WIDTH = 1600
MIN_RATIO, MAX_RATIO = 1.3, 2.0
UPLOADS_PER_WINDOW, WINDOW_SECONDS = 30, 600
# Pillow format -> (content type, extension, save options). Saving without exif/pnginfo drops all metadata.
FORMATS = {
    "JPEG": ("image/jpeg", "jpg", {"quality": 90, "optimize": True, "progressive": True}),
    "PNG": ("image/png", "png", {"optimize": True}),
    "WEBP": ("image/webp", "webp", {"quality": 90, "method": 6}),
}

NOT_CONFIGURED = "Image upload is not configured"
FOLDER_RULE = ("New photos must be added with “Upload photo”. Links to other websites and customer trade-in "
               "photos cannot be used on a listing.")


class ImageRejected(Exception):
    """A photo or URL that cannot be used. ``message`` is shown to staff as it is."""

    def __init__(self, message: str, status_code: int = 422):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


@dataclass
class CleanImage:
    content: bytes
    content_type: str
    extension: str
    width: int
    height: int
    warning: str | None


def upload_configured() -> bool:
    return bool(settings.CLOUDINARY_CLOUD_NAME and settings.CLOUDINARY_API_KEY and settings.CLOUDINARY_API_SECRET)


def _looks_like_svg(data: bytes) -> bool:
    head = data[:2048].lstrip().lower()
    return head.startswith((b"<svg", b"<?xml", b"<!doctype svg")) or b"<svg" in head


def process_image(data: bytes) -> CleanImage:
    """Check one uploaded file and return a clean re-encoded copy. Raises ImageRejected. CPU-heavy: run in a thread."""
    if len(data) > MAX_BYTES:
        raise ImageRejected("This photo is larger than 10 MB. Export it smaller (for example as a JPEG) and try again.", 413)
    if not data:
        raise ImageRejected("The file is empty. Choose a JPEG, PNG or WebP photo.")
    if _looks_like_svg(data):
        raise ImageRejected("SVG files cannot be used for listing photos. Upload a JPEG, PNG or WebP photo.", 415)
    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)
        try:
            with Image.open(BytesIO(data)) as probe:
                kind = probe.format
                width, height = probe.size
                frames = getattr(probe, "n_frames", 1)
        except UnidentifiedImageError:
            raise ImageRejected("This file is not a photo we can use. Upload a JPEG, PNG or WebP photo.", 415)
        except (Image.DecompressionBombError, Image.DecompressionBombWarning):
            raise ImageRejected("This photo has too many pixels (more than 25 megapixels). Export it smaller and try again.")
        except (OSError, SyntaxError, ValueError):
            raise ImageRejected("This photo is damaged and cannot be read. Export it again and try once more.")
        if kind not in FORMATS:
            raise ImageRejected("Only JPEG, PNG or WebP photos can be used. This file is a different image type.", 415)
        if frames > 1:
            raise ImageRejected("Animated images cannot be used. Upload a single still photo.", 415)
        if width * height > MAX_PIXELS:
            raise ImageRejected("This photo has too many pixels (more than 25 megapixels). Export it smaller and try again.")
        try:
            with Image.open(BytesIO(data)) as check:
                check.verify()
            image = Image.open(BytesIO(data))
            image.load()  # full decode: truncated or corrupt data fails here
        except (Image.DecompressionBombError, Image.DecompressionBombWarning):
            raise ImageRejected("This photo has too many pixels (more than 25 megapixels). Export it smaller and try again.")
        except (OSError, SyntaxError, ValueError):
            raise ImageRejected("This photo is damaged and cannot be read. Export it again and try once more.")

    icc = image.info.get("icc_profile")
    upright = ImageOps.exif_transpose(image)  # turn phone photos the right way up before the EXIF is dropped
    width, height = upright.size
    ratio = width / height  # shape first: a portrait phone photo is told it is portrait, not just too narrow
    if not MIN_RATIO <= ratio <= MAX_RATIO:
        shape = "tall (portrait)" if ratio < 1 else ("almost square" if ratio < MIN_RATIO else "very wide")
        raise ImageRejected(f"This photo is {width}×{height}, which is {shape}. Use a landscape photo between 4:3 and "
                            "2:1 (width divided by height from 1.3 to 2.0) so it fits the cards and the gallery.")
    if width < MIN_WIDTH:
        raise ImageRejected(f"This photo is {width} pixels wide. Listing photos must be at least {MIN_WIDTH} pixels wide.")

    content_type, extension, options = FORMATS[kind]
    if kind == "JPEG" and upright.mode not in ("RGB", "L"):
        upright = upright.convert("RGB")
        icc = None  # a CMYK profile does not describe the converted RGB pixels
    elif kind == "WEBP" and upright.mode not in ("RGB", "RGBA"):
        upright = upright.convert("RGBA" if "A" in upright.mode or "transparency" in image.info else "RGB")
    out = BytesIO()
    upright.save(out, format=kind, **options, **({"icc_profile": icc} if icc else {}))
    content = out.getvalue()
    if len(content) > MAX_BYTES:
        raise ImageRejected("This photo is larger than 10 MB after processing. Export it smaller and try again.", 413)
    warning = None
    if width < SHARP_WIDTH:
        warning = (f"This photo is {width} pixels wide. It can be used, but photos {SHARP_WIDTH} pixels or wider look "
                   "sharper on large screens.")
    return CleanImage(content, content_type, extension, width, height, warning)


# ── Rate limit (per staff user, in memory: per server process) ───────

_recent: dict[int, deque] = defaultdict(deque)
_lock = threading.Lock()


def allow_upload(user_id: int, now: float | None = None) -> bool:
    now = time.monotonic() if now is None else now
    with _lock:
        stamps = _recent[user_id]
        while stamps and now - stamps[0] > WINDOW_SECONDS:
            stamps.popleft()
        if len(stamps) >= UPLOADS_PER_WINDOW:
            return False
        stamps.append(now)
        return True


# ── Cloudinary (signed upload) ───────────────────────────────────────

def _signature(params: dict[str, str]) -> str:
    to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params))
    return hashlib.sha1((to_sign + settings.CLOUDINARY_API_SECRET).encode("utf-8")).hexdigest()


def _scrub(text: str) -> str:
    for value in (settings.CLOUDINARY_API_SECRET, settings.CLOUDINARY_API_KEY):
        if value:
            text = text.replace(value, "[redacted]")
    return text


async def upload_to_cloudinary(image: CleanImage) -> dict:
    """Signed upload into autoedge/vehicles. Returns Cloudinary's JSON. Raises ImageRejected (502) on failure."""
    params = {"folder": FOLDER, "timestamp": str(int(time.time()))}
    form = {**params, "api_key": settings.CLOUDINARY_API_KEY, "signature": _signature(params)}
    url = f"https://api.cloudinary.com/v1_1/{settings.CLOUDINARY_CLOUD_NAME}/image/upload"
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, data=form,
                                         files={"file": (f"photo.{image.extension}", image.content, image.content_type)})
    except httpx.HTTPError as exc:
        logger.warning("Listing photo upload to Cloudinary failed: %s", type(exc).__name__)
        raise ImageRejected("The photo could not be sent to the image service. Please try again.", 502)
    if response.status_code != 200:
        try:
            reason = response.json().get("error", {}).get("message", "")
        except ValueError:
            reason = ""
        logger.warning("Cloudinary refused a listing photo: HTTP %s %s", response.status_code, _scrub(reason)[:200])
        raise ImageRejected("The image service did not accept the photo. Please try again.", 502)
    return response.json()


# ── Which URLs may be newly placed on a listing ──────────────────────

def listing_url_pattern() -> re.Pattern:
    cloud = re.escape(settings.CLOUDINARY_CLOUD_NAME)
    return re.compile(rf"^https://res\.cloudinary\.com/{cloud}/image/upload/(?:v\d+/)?{re.escape(FOLDER)}/"
                      r"[A-Za-z0-9_\-]+(?:/[A-Za-z0-9_\-]+)*\.(?:jpe?g|png|webp)$")


def check_new_listing_urls(urls, existing) -> None:
    """Every URL that is not already saved on this vehicle must be one of our uploads. Unchanged URLs stay valid."""
    new = [u for u in urls if u and u not in existing]
    if not new:
        return
    if not upload_configured():
        raise ImageRejected(f"{NOT_CONFIGURED}, so new photos cannot be added yet. Photos already on the listing can "
                            "stay.", 503)
    pattern = listing_url_pattern()
    if any(not pattern.match(u) for u in new):
        raise ImageRejected(FOLDER_RULE)

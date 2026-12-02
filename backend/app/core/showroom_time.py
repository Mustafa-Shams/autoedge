"""Times shown to customers, always in the showroom's time zone (one place, one constant).

SHOWROOM_TZ comes from settings.SHOWROOM_TIMEZONE ("Asia/Karachi"). Two kinds of values reach the formatter:
- a ``datetime`` is an instant: naive values are UTC (how the database stores instants, see core/time.utcnow) and
  aware values are converted as they are; both are shown on the showroom clock;
- a ``time`` (with a ``date``) is already a showroom wall-clock time: test drive and service slots are booked in
  showroom hours and stored that way, so they are never shifted.
Output: "3:30 PM (Karachi time)", "Dec 5, 2026", "Dec 5, 2026, 3:30 PM (Karachi time)".
"""
from datetime import date, datetime, time, timezone
from zoneinfo import ZoneInfo

from app.core.config import settings

SHOWROOM_TZ = ZoneInfo(settings.SHOWROOM_TIMEZONE)
SHOWROOM_TZ_LABEL = f"{settings.SHOWROOM_TIMEZONE.rsplit('/', 1)[-1].replace('_', ' ')} time"  # "Karachi time"


def to_showroom(instant: datetime) -> datetime:
    """An instant on the showroom clock (naive input is UTC)."""
    if instant.tzinfo is None:
        instant = instant.replace(tzinfo=timezone.utc)
    return instant.astimezone(SHOWROOM_TZ)


def showroom_now() -> datetime:
    return datetime.now(SHOWROOM_TZ)


def _clock(value: time) -> str:
    return f"{value.hour % 12 or 12}:{value.minute:02d} {'AM' if value.hour < 12 else 'PM'}"


def showroom_time(value: datetime | time) -> str:
    """'3:30 PM (Karachi time)'."""
    if isinstance(value, datetime):
        value = to_showroom(value).time()
    return f"{_clock(value)} ({SHOWROOM_TZ_LABEL})"


def showroom_date(value: date | datetime) -> str:
    """'Dec 5, 2026' (an instant is first moved to the showroom clock, so the day can change near midnight UTC)."""
    if isinstance(value, datetime):
        value = to_showroom(value).date()
    return f"{value:%b} {value.day}, {value.year}"


def showroom_datetime(value: date | datetime, at: time | None = None) -> str:
    """'Dec 5, 2026, 3:30 PM (Karachi time)' from an instant, or from a showroom date plus a slot time."""
    if isinstance(value, datetime):
        local = to_showroom(value)
        return f"{showroom_date(local.date())}, {showroom_time(local.time())}"
    return f"{showroom_date(value)}, {showroom_time(at)}" if at is not None else showroom_date(value)

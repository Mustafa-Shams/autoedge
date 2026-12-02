"""The one catalogue of customer notifications (docs/NOTIFICATIONS_AUDIT.md).

Every notification a customer can receive is listed in EVENTS with its title, message and the page it opens.
`notify()` (notify_service.py) refuses any type that is not listed here, so nothing is created ad hoc.
New events are sent with notify_event(db, <event name>, customer_id, **values): the wording, the amounts and the deep link
come from this file. Older events (welcome, reservations, test drives, services, trade-in offers, top-ups...) pass their
own wording and email-template values to notify(); they are listed here too so the catalogue is complete.
"""
from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class Event:
    title: str
    link: str              # deep link; may use {placeholders} from the values
    message: str = ""      # used by notify_event; may use {placeholders}
    email: bool = True     # False: in-app notification only (no email is queued)


PURCHASE = "/account/purchases#sale-{sale_id}"

EVENTS: dict[str, Event] = {
    # Account
    "welcome": Event("Welcome to AutoEdge", "/account"),
    "password_changed": Event("Your password was changed", "/login"),
    "top_up": Event("Demo wallet topped up", "/account/bank"),
    # Demo card (docs/CARD_SYSTEM.md)
    "card_frozen": Event(
        "Card frozen", "/account/bank#card",
        "Your AutoEdge Demo Bank card {card} is frozen. Card payments are refused until you unfreeze it on your Bank page."),
    "card_unfrozen": Event(
        "Card unfrozen", "/account/bank#card",
        "Your AutoEdge Demo Bank card {card} is active again. You can pay with it."),
    "card_payment_declined": Event(
        "Card payment declined", "/account/bank#card",
        "A payment with your AutoEdge Demo Bank card {card} was declined: {reason}. No money was taken."),
    # In-app only: the reservation, purchase or service confirmation email already says it was paid by card.
    "card_payment_authorised": Event(
        "Card payment authorised", "/account/bank",
        "{amount} was paid with your AutoEdge Demo Bank card {card} for {what}.", email=False),
    # Reservations and purchases
    "reservation_confirmed": Event("Reservation confirmed", "/account/deals/{deal_id}"),
    "reservation_cancelled": Event("Reservation cancelled", "/account/reservations"),
    "reservation_expired": Event("Reservation expired", "/account/reservations"),
    "purchase_completed": Event("Purchase recorded", "/account/purchases"),
    "deal_payment_verified": Event(
        "Payment verified", PURCHASE,
        "The showroom verified your full payment of {paid} for purchase #{sale_id} ({vehicle}). "
        "You can collect the car once pickup is arranged."),
    "deal_pickup_scheduled": Event(
        "Pickup arranged", PURCHASE,
        "Collect your {vehicle} (purchase #{sale_id}) at the showroom by {deadline}. Staff verify the VIN at handover."),
    "deal_collected": Event(
        "Car collected", "/account/garage",
        "Your {vehicle} (purchase #{sale_id}) was handed over with VIN {vin}. It is now in your garage."),
    "sale_cancellation_requested": Event(
        "Cancellation request received", PURCHASE,
        "We received your request to cancel purchase #{sale_id} ({vehicle}). A manager will review it. If it is "
        "approved, {percent}% of your payment, {refund}, returns to your demo wallet."),
    "sale_cancellation_approved": Event(
        "Cancellation approved", PURCHASE,
        "Your cancellation of purchase #{sale_id} ({vehicle}) was approved. {percent}% of your payment, {refund}, "
        "was refunded to your demo wallet. The showroom kept a {fee_percent}% cancellation fee of {fee}.{extra}"),
    "sale_cancellation_declined": Event(
        "Cancellation declined", PURCHASE,
        "Your request to cancel purchase #{sale_id} ({vehicle}) was declined.{reason} The purchase stays active: "
        "collect the car at the showroom, or message us from your purchase."),
    # Test drives
    "test_drive_requested": Event("Test drive requested", "/account/test-drives"),
    "test_drive_confirmed": Event("Test drive confirmed", "/account/test-drives"),
    "test_drive_declined": Event("Test drive declined", "/account/test-drives"),
    "test_drive_cancelled": Event(
        "Test drive cancelled", "/account/test-drives",
        "Your test drive of the {vehicle} on {date} was cancelled by the showroom."),
    "test_drive_expired": Event("Test drive request expired", "/account/test-drives"),
    "test_drive_rescheduled": Event(
        "Test drive moved", "/account/test-drives",
        "Your test drive of the {vehicle} is now on {date} at {time}."),
    "test_drive_completed": Event(
        "Test drive completed", "/account/test-drives",
        "Thank you for test driving the {vehicle}. Reserve it or ask us anything from the car's page."),
    "test_drive_missed": Event(
        "Test drive missed", "/account/test-drives",
        "We missed you at your test drive of the {vehicle} on {date}. You can request a new date at any time."),
    # Service
    "service_booked": Event("Service booking placed", "/account/service-bookings"),
    "service_confirmed": Event("Service booking confirmed", "/account/service-bookings"),
    "service_in_progress": Event(
        "Service started", "/account/service-bookings",
        "Work on your {service} for the {vehicle} has started."),
    "service_completed": Event("Service completed", "/account/service-bookings"),
    "service_cancelled": Event("Service booking cancelled", "/account/receipts/service/{booking_id}"),
    # Trade-ins
    "trade_in_received": Event(
        "Trade-in request received", "/account/trade-ins",
        "We received your trade-in request for the {vehicle}. We will review it and send you an offer."),
    "trade_in_under_review": Event(
        "Trade-in under review", "/account/trade-ins",
        "The showroom is reviewing your trade-in request for the {vehicle}."),
    "trade_in_offer": Event("Trade-in offer", "/account/trade-ins"),
    "trade_in_inspection_scheduled": Event(
        "Trade-in inspection booked", "/account/trade-ins",
        "Your {vehicle} inspection is booked for {when}. Bring the car and its documents to the showroom."),
    "trade_in_terms_ready": Event(
        "Inspection result ready", "/account/trade-ins",
        "After inspection the showroom values your {vehicle} at {value}. Review and approve the terms in your account."),
    "trade_in_completed": Event(
        "Trade-in completed", "/account/trade-ins",
        "The showroom has settled your {vehicle} trade-in: {amount}."),
    "trade_in_expired": Event("Trade-in offer expired", "/account/trade-ins"),
    # Enquiries
    "enquiry_received": Event(
        "Enquiry received", "/account/enquiries/{enquiry_id}",
        "We received your enquiry “{subject}”. The reply will appear in your account."),
    "enquiry_replied": Event("New reply to your enquiry", "/account/enquiries/{enquiry_id}"),
    "enquiry_closed": Event(
        "Enquiry closed", "/account/enquiries/{enquiry_id}",
        "The showroom closed your enquiry “{subject}”. You can open a new one at any time."),
    # Stock and reviews
    "restock_requested": Event(
        "Restock request received", "/cars/{vehicle_id}",
        "We will let you know as soon as the {vehicle} is back in stock."),
    "restock_available": Event("Back in stock", "/cars/{vehicle_id}"),
    "review_hidden": Event(
        "Review hidden", "/account/reviews",
        "The showroom hid your review of the {vehicle}. Edit it from your account if you would like it shown again."),
    "review_visible": Event(
        "Review visible again", "/account/reviews",
        "Your review of the {vehicle} is visible on the car's page again."),
}


def money(amount) -> str:
    return f"${Decimal(amount):,.2f}"


def vehicle_label(vehicle) -> str:
    return f"{vehicle.year} {vehicle.make} {vehicle.model}" if vehicle else "your car"


def notify_event(db, event: str, customer_id: int, *, background_tasks=None, **values):
    """Create one catalogued notification (and its email). Values fill the message and the deep link."""
    from app.services.notify_service import notify
    spec = EVENTS[event]
    if not spec.message:
        raise ValueError(f"{event} has no catalogue message; call notify() with its own wording")
    return notify(db, customer_id=customer_id, notification_type=event, title=spec.title,
                  message=spec.message.format(**values), link_path=spec.link.format(**values),
                  background_tasks=background_tasks)

"""Every AutoEdge email (spec 7.9), built on the one shared layout (app/emails/layout.py).

Each function returns ``EmailContent(subject, html, text)``. Subjects are unchanged from before the new layout.
Values are passed as plain strings; the layout escapes them.
"""
from app.emails.layout import Button, EmailContent, b, details, p, render


def _hi(name) -> object:
    return p(f"Hi {name},")


def welcome(store_url: str, customer_name: str) -> EmailContent:
    return render("Welcome to AutoEdge!", "Welcome to AutoEdge", [
        _hi(customer_name),
        p("Welcome to AutoEdge! Your account has been created successfully. "
          "You can now browse our inventory, reserve vehicles, book services, and more."),
        Button(f"{store_url}/cars", "Browse our cars"),
    ])


def reservation_confirmed(store_url: str, customer_name: str, vehicle_label: str, deposit: str,
                          expires_at: str, reference_code: str, card: str | None = None) -> EmailContent:
    rows = [("Deposit", deposit)] + ([("Paid with", f"{card}, authorised with its CVV")] if card else [])
    return render(f"Reservation Confirmed — {vehicle_label}", "Reservation confirmed", [
        _hi(customer_name),
        p("Your reservation for the ", b(vehicle_label), " has been confirmed."),
        details(*rows, ("Reference", reference_code), ("Hold until", expires_at)),
        p("Visit your reservations page to view the receipt or manage your reservation."),
        Button(f"{store_url}/account/reservations", "View reservations"),
    ])


def reservation_cancelled(store_url: str, customer_name: str, vehicle_label: str, refund_amount: str) -> EmailContent:
    return render(f"Reservation Cancelled — {vehicle_label}", "Reservation cancelled", [
        _hi(customer_name),
        p("Your reservation for the ", b(vehicle_label), " has been cancelled."),
        details(("Refund", refund_amount)),
        p("The refund has been credited to your AutoEdge Demo Bank account."),
        Button(f"{store_url}/account/reservations", "View reservations"),
    ])


def reservation_expired(store_url: str, customer_name: str, vehicle_label: str, refund_amount: str) -> EmailContent:
    return render(f"Reservation Expired — {vehicle_label}", "Reservation expired", [
        _hi(customer_name),
        p("Your reservation for the ", b(vehicle_label), " has expired."),
        details(("Deposit refunded", refund_amount)),
        p("Your full deposit has been refunded. The vehicle is now available for others to reserve."),
        Button(f"{store_url}/cars", "Browse cars"),
    ])


def reservation_expiring_soon(store_url: str, customer_name: str, vehicle_label: str, expires_at: str) -> EmailContent:
    """Kept on the new layout by owner decision (2026-11-30); nothing triggers it."""
    return render(f"Reservation Expiring Soon — {vehicle_label}", "Reservation expiring soon", [
        _hi(customer_name),
        p("Your reservation for the ", b(vehicle_label), " is expiring soon."),
        details(("Expires on", expires_at)),
        p("Please visit the showroom to complete your purchase before the reservation expires."),
        Button(f"{store_url}/account/reservations", "View reservations"),
    ])


def test_drive_requested(store_url: str, customer_name: str, vehicle_label: str, date: str, time: str) -> EmailContent:
    return render(f"Test Drive Request Submitted — {vehicle_label}", "Test drive request submitted", [
        _hi(customer_name),
        p("Your test drive request for the ", b(vehicle_label), " has been submitted."),
        details(("Date", date), ("Time", time)),
        p("Our staff will review and confirm your request shortly. You will be notified once it's confirmed."),
        Button(f"{store_url}/account/test-drives", "View test drives"),
    ])


def test_drive_confirmed(store_url: str, customer_name: str, vehicle_label: str, date: str, time: str) -> EmailContent:
    return render(f"Test Drive Confirmed — {vehicle_label}", "Test drive confirmed", [
        _hi(customer_name),
        p("Great news! Your test drive for the ", b(vehicle_label), " has been confirmed."),
        details(("Date", date), ("Time", time)),
        p("Please arrive 10 minutes early with a valid driving licence."),
        Button(f"{store_url}/account/test-drives", "View test drives"),
    ])


def test_drive_declined(store_url: str, customer_name: str, vehicle_label: str, reason: str) -> EmailContent:
    return render(f"Test Drive Declined — {vehicle_label}", "Test drive declined", [
        _hi(customer_name),
        p("Unfortunately, your test drive request for the ", b(vehicle_label), " has been declined."),
        details(("Reason", reason)),
        p("You can submit a new request for a different date/time."),
        Button(f"{store_url}/account/test-drives", "View test drives"),
    ])


def test_drive_expired(store_url: str, customer_name: str, vehicle_label: str) -> EmailContent:
    return render(f"Test Drive Request Expired — {vehicle_label}", "Test drive expired", [
        _hi(customer_name),
        p("Your test drive request for the ", b(vehicle_label),
          " has expired as it was not confirmed within 48 hours."),
        p("Feel free to submit a new request."),
        Button(f"{store_url}/cars", "Browse cars"),
    ])


def enquiry_replied(store_url: str, customer_name: str, subject_line: str) -> EmailContent:
    return render(f"New Reply to Your Enquiry — {subject_line}", "New reply to your enquiry", [
        _hi(customer_name),
        p("Our team has replied to your enquiry: ", b(subject_line), "."),
        p("Visit your enquiries page to view the full conversation."),
        Button(f"{store_url}/account/enquiries", "View enquiries"),
    ])


def trade_in_offer(store_url: str, customer_name: str, vehicle_label: str, offered_value: str) -> EmailContent:
    return render(f"Trade-In Offer Received — {vehicle_label}", "Trade-in offer", [
        _hi(customer_name),
        p("We've reviewed your trade-in request for the ", b(vehicle_label), " and have an offer for you."),
        details(("Offered value", offered_value)),
        p("You can accept or decline this offer on your trade-ins page. The offer is valid for 7 days."),
        Button(f"{store_url}/account/trade-ins", "View offer"),
    ])


def trade_in_expired(store_url: str, customer_name: str, vehicle_label: str) -> EmailContent:
    return render(f"Trade-In Offer Expired — {vehicle_label}", "Trade-in offer expired", [
        _hi(customer_name),
        p("The trade-in offer for your ", b(vehicle_label),
          " has expired. You can submit a new request if you're still interested."),
        Button(f"{store_url}/account/trade-ins", "View trade-ins"),
    ])


def service_booked(store_url: str, customer_name: str, service_type: str, vehicle_label: str,
                   date: str, time: str, fee: str, card: str | None = None) -> EmailContent:
    paid = [("Paid with", f"{card}, authorised with its CVV")] if card else []
    return render(f"Service Booking Confirmed — {service_type}", "Service booking placed", [
        _hi(customer_name),
        p("Your service booking for ", b(service_type), " on your ", b(vehicle_label), " has been placed."),
        details(("Date", date), ("Time", time), ("Booking fee", fee), *paid),
        p("Our team will review and confirm the booking shortly."),
        Button(f"{store_url}/account/service-bookings", "View bookings"),
    ])


def service_confirmed(store_url: str, customer_name: str, service_type: str, technician_name: str,
                      date: str, time: str) -> EmailContent:
    return render(f"Service Confirmed — {service_type}", "Service confirmed", [
        _hi(customer_name),
        p("Your service booking for ", b(service_type), " has been confirmed!"),
        details(("Technician", technician_name), ("Date", date), ("Time", time)),
        p("Please arrive on time for your service appointment."),
        Button(f"{store_url}/account/service-bookings", "View bookings"),
    ])


def service_completed(store_url: str, customer_name: str, service_type: str, vehicle_label: str) -> EmailContent:
    return render(f"Service Completed — {service_type}", "Service completed", [
        _hi(customer_name),
        p("Your ", b(service_type), " service on the ", b(vehicle_label), " has been completed."),
        p("Thank you for choosing AutoEdge for your vehicle servicing needs."),
        Button(f"{store_url}/account/service-bookings", "View details"),
    ])


def restock_available(store_url: str, customer_name: str, vehicle_label: str, vehicle_id: int) -> EmailContent:
    return render(f"Back in Stock — {vehicle_label}", "Back in stock", [
        _hi(customer_name),
        p("Great news! The ", b(vehicle_label), " you requested is now back in stock."),
        p("Don't miss out — reserve it before it's gone!"),
        Button(f"{store_url}/cars/{int(vehicle_id)}", "View car"),
    ])


def purchase_completed(store_url: str, customer_name: str, vehicle_label: str,
                       payment_confirmed: bool = True, sale_id: int | None = None,
                       card: str | None = None) -> EmailContent:
    title = "Payment received" if payment_confirmed else "Purchase recorded"
    next_action = ("Collect your vehicle at the showroom. Staff will verify its VIN at handover."
                   if payment_confirmed else "The showroom will verify your payment before arranging pickup.")
    path = f"{store_url}/account/purchases"
    if sale_id is not None:
        path += f"#sale-{int(sale_id)}"
    return render(f"{title} · {vehicle_label}", title, [
        _hi(customer_name),
        p(f"{title} · {vehicle_label}"),
        *([details(("Paid with", f"{card}, authorised with its CVV"))] if card else []),
        p(next_action),
        Button(path, "View purchase receipt"),
    ])


def top_up(store_url: str, customer_name: str, amount: str, new_balance: str) -> EmailContent:
    return render(f"Demo Balance Topped Up — {amount}", "Balance topped up", [
        _hi(customer_name),
        p("Your AutoEdge Demo Bank account has been topped up by ", b(amount), "."),
        details(("Top-up amount", amount), ("New balance", new_balance)),
        Button(f"{store_url}/account/bank", "View account"),
    ])


def password_changed(store_url: str, customer_name: str) -> EmailContent:
    return render("Your AutoEdge password was changed", "Password changed", [
        _hi(customer_name),
        p("The password for your AutoEdge account was just changed and you were signed out everywhere."),
        p("If this was not you, contact the showroom straight away."),
        Button(f"{store_url}/login", "Sign in"),
    ])


# Notification types with no template of their own (test_drive_cancelled, service_cancelled) use the notification's
# own title and message. Headings for the known ones are in sentence case; the subject stays the notification title.
NOTICE_HEADINGS = {"test_drive_cancelled": "Test drive cancelled", "service_cancelled": "Service booking cancelled"}


def notice(notification_type: str, store_url: str, customer_name: str, title: str, message: str,
           path: str | None) -> EmailContent:
    blocks = [_hi(customer_name), p(message)]
    if path:
        blocks.append(Button(f"{store_url}{path}", "View details"))
    return render(title, NOTICE_HEADINGS.get(notification_type, title), blocks)


def delivery_test() -> EmailContent:
    """Manager's 'Send test email' from the staff Email log."""
    return render("AutoEdge email delivery test", "Email delivery test", [
        p("This is a test email from the AutoEdge staff portal."),
        p("If you can read this, email delivery is working."),
    ])


# ── F1: password emails ─────────────────────────────────────────────
# password_reset_link and password_setup_link carry a one-time link: they are built in memory, sent once and never
# stored (the outbox row keeps a placeholder body). They are deliberately NOT in TEMPLATES, so they can never be
# rendered from a stored render_context.

def password_reset_link(customer_name: str, url: str, minutes: int) -> EmailContent:
    return render("Reset your AutoEdge password", "Reset your password", [
        _hi(customer_name),
        p("We received a request to reset the password for your AutoEdge account. Use the button below to choose "
          f"a new password. The link works once and expires in {int(minutes)} minutes."),
        Button(url, "Reset password"),
        p("If you did not ask for this, you can ignore this email: your password stays the same."),
    ])


def password_setup_link(customer_name: str, url: str, hours: int) -> EmailContent:
    return render("Set your AutoEdge password", "Set your password", [
        _hi(customer_name),
        p("Our showroom team created an AutoEdge account for you. Use the button below to choose your password. "
          f"The link works once and expires in {int(hours)} hours."),
        Button(url, "Set password"),
        p("If the link has expired, use “Forgot password?” on the sign-in page to get a new one."),
    ])


# ── Dispatcher (rendered at send time from a stored render_context) ──

TEMPLATES = {
    "welcome": welcome,
    "reservation_confirmed": reservation_confirmed,
    "reservation_cancelled": reservation_cancelled,
    "reservation_expired": reservation_expired,
    "reservation_expiring_soon": reservation_expiring_soon,
    "test_drive_requested": test_drive_requested,
    "test_drive_confirmed": test_drive_confirmed,
    "test_drive_declined": test_drive_declined,
    "test_drive_expired": test_drive_expired,
    "enquiry_replied": enquiry_replied,
    "trade_in_offer": trade_in_offer,
    "trade_in_expired": trade_in_expired,
    "service_booked": service_booked,
    "service_confirmed": service_confirmed,
    "service_completed": service_completed,
    "restock_available": restock_available,
    "purchase_completed": purchase_completed,
    "top_up": top_up,
    "password_changed": password_changed,
    "delivery_test": lambda store_url, customer_name: delivery_test(),
}


def get_email_content(notification_type: str, store_url: str, customer_name: str, **kwargs) -> EmailContent | None:
    """Content for a notification type, or None if the type has no template of its own."""
    template_fn = TEMPLATES.get(notification_type)
    if not template_fn:
        return None
    return template_fn(store_url=store_url, customer_name=customer_name, **kwargs)

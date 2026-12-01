"""Refund on an approved cancellation of a fully paid sale before pickup (owner decision 2026-12-01).

The customer gets SALE_CANCELLATION_REFUND_PERCENT (80%) of the cash and wallet payments back in the demo wallet,
including a paid deposit; the showroom keeps the rest (a 20% cancellation fee). Lender funding and trade-in value are
not refunded (a trade-in is returned instead). Kept apart so the staff and customer screens share the same numbers.
"""
from decimal import Decimal, ROUND_HALF_UP

from app.core.config import settings

CENTS = Decimal("0.01")


def refundable_paid(sale, deal):
    """Cash and wallet payments that a pre-pickup cancellation can refund (lender funding and trade-in value excluded)."""
    return sale.sale_price - sale.discount - sale.trade_in_credit if sale.payment_type == "Demo Wallet" else (
        (deal.cash_received or Decimal("0")) + sale.deposit_credit)


def refund_amount(sale, deal):
    """Refund on an approved pre-pickup cancellation: SALE_CANCELLATION_REFUND_PERCENT (80%) of what was paid."""
    percent = Decimal(settings.SALE_CANCELLATION_REFUND_PERCENT)
    return (refundable_paid(sale, deal) * percent / 100).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def cancellation_fee(sale, deal):
    """What the showroom keeps: the paid amount minus the refund (20%)."""
    return (refundable_paid(sale, deal) - refund_amount(sale, deal)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

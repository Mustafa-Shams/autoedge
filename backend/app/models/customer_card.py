from sqlalchemy import CheckConstraint, Column, DateTime, ForeignKey, Integer, SmallInteger, String, UniqueConstraint
from sqlalchemy.orm import relationship

from app.core.time import utcnow
from app.db.base import Base


class CustomerCard(Base):
    """The customer's one demo bank card (docs/CARD_SYSTEM.md). The CVV is derived, never stored."""
    __tablename__ = "customer_cards"
    __table_args__ = (
        CheckConstraint("card_number ~ '^[0-9]{16}$'", name="ck_customer_cards_number"),
        CheckConstraint("expiry_month BETWEEN 1 AND 12", name="ck_customer_cards_expiry_month"),
        CheckConstraint("expiry_year BETWEEN 2020 AND 2100", name="ck_customer_cards_expiry_year"),
        CheckConstraint("status IN ('Active','Frozen')", name="ck_customer_cards_status"),
        CheckConstraint("failed_cvv_count >= 0", name="ck_customer_cards_failed_count"),
        UniqueConstraint("customer_id", name="uq_customer_cards_customer"),   # exactly one card per customer
        UniqueConstraint("card_number", name="uq_customer_cards_number"),
    )

    card_id = Column(Integer, primary_key=True)
    customer_id = Column(Integer, ForeignKey("customers.customer_id", ondelete="CASCADE"), nullable=False)
    card_number = Column(String(16), nullable=False)
    expiry_month = Column(SmallInteger, nullable=False)
    expiry_year = Column(SmallInteger, nullable=False)
    status = Column(String(10), nullable=False, default="Active", server_default="Active")
    issued_at = Column(DateTime, nullable=False, default=utcnow)
    frozen_at = Column(DateTime)
    failed_cvv_count = Column(SmallInteger, nullable=False, default=0, server_default="0")
    failed_window_start = Column(DateTime)
    locked_until = Column(DateTime)

    customer = relationship("Customer", back_populates="card")

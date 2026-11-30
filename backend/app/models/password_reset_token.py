"""F1: one-time password reset / setup links for storefront accounts.

Only the SHA-256 hash of the token is stored; the raw token exists only in the emailed link. Rows are never
deleted: they are the audit trail (who asked, which staff member sent it, when it was used or replaced).
"""
from sqlalchemy import CheckConstraint, Column, DateTime, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import relationship

from app.core.time import utcnow
from app.db.base import Base


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"
    __table_args__ = (
        UniqueConstraint("token_hash", name="uq_prt_token_hash"),
        CheckConstraint("expires_at > created_at", name="ck_prt_expiry"),
        CheckConstraint("purpose IN ('reset', 'setup')", name="ck_prt_purpose"),
        Index("idx_prt_account_created", "customer_account_id", "created_at"),
        Index("idx_prt_ip_created", "request_ip", "created_at"),
    )

    token_id = Column(Integer, primary_key=True)
    customer_account_id = Column(Integer, ForeignKey("customer_accounts.account_id", ondelete="CASCADE"), nullable=False)
    token_hash = Column(String(64), nullable=False)  # hex SHA-256 of the raw token
    purpose = Column(String(10), nullable=False, default="reset")  # reset: forgot password; setup: staff-created account
    created_at = Column(DateTime, nullable=False, default=utcnow)
    expires_at = Column(DateTime, nullable=False)
    used_at = Column(DateTime)  # the password was set with this link
    revoked_at = Column(DateTime)  # a newer link or a password change made this one invalid
    requested_by_user_id = Column(Integer, ForeignKey("users.user_id", ondelete="SET NULL"))  # staff who sent it
    request_ip = Column(String(45))  # client IP of a public request (IPv6 fits in 45)

    account = relationship("CustomerAccount")
    requested_by = relationship("User")

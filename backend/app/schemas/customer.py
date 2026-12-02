from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, EmailStr


class CustomerBase(BaseModel):
    full_name: str
    email: Optional[EmailStr] = None
    phone: str
    address: Optional[str] = None
    id_type: Optional[str] = None
    id_number: Optional[str] = None
    notes: Optional[str] = None


class CustomerCreate(CustomerBase):
    """F1: staff never type a customer password. The account gets an unusable password and a set-password link."""
    email: EmailStr


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    id_type: Optional[str] = None
    id_number: Optional[str] = None
    notes: Optional[str] = None


class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)

    customer_id: int
    created_at: datetime
    is_active: bool
    # Staff customer page only: the demo card's last 4 digits and status. Never the full number or a CVV.
    card_last4: Optional[str] = None
    card_status: Optional[str] = None


class PasswordLinkStatus(BaseModel):
    """F1: read-only line on the staff customer page. Never contains a link or a password."""
    has_account: bool
    sent_at: Optional[datetime] = None
    purpose: Optional[str] = None
    email_status: Optional[str] = None  # outbox status of that email: Sent, Queued, Skipped, Failed or Suppressed
    sent_by: Optional[str] = None
    requested_by_customer: bool = False


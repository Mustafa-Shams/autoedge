from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_db, require_role
from app.crud.crud_customer import get_customer, get_customers, create_customer, update_customer
from app.schemas.customer import CustomerCreate, CustomerUpdate, CustomerResponse, PasswordLinkStatus
from app.services import password_reset
from app.models.bank_account import BankAccount
from app.models.bank_transaction import BankTransaction
from app.models.customer import Customer
from app.models.reservation import Reservation
from app.models.service_booking import ServiceBooking
from app.models.test_drive import TestDrive
from app.models.sale import Sale
from app.models.service_job import ServiceJob
from app.models.customer_card import CustomerCard

router = APIRouter(prefix="/customers", tags=["customers"])

ALLOWED = require_role(["manager", "sales_executive", "receptionist"])
MANAGER = require_role(["manager"])


@router.get("/", response_model=List[CustomerResponse])
async def list_customers(
    skip: int = 0,
    limit: int = 20,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    _=Depends(ALLOWED),
):
    return get_customers(db, skip=skip, limit=limit, search=search)


@router.post("/", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
async def create_new_customer(
    customer_in: CustomerCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    staff=Depends(ALLOWED),
):
    """F1: no password from staff; the customer gets an email with a link to set it (PASSWORD_SETUP_TTL_HOURS)."""
    try:
        customer, delivery = create_customer(db, customer_in, staff.user_id)
    except (IntegrityError, ValueError) as exc:
        db.rollback()
        message = str(exc) if isinstance(exc, ValueError) else "A customer with this email already exists."
        raise HTTPException(status_code=409, detail=message) from exc
    password_reset.schedule(background_tasks, delivery)
    return customer


@router.post("/{customer_id}/send-password-reset", status_code=status.HTTP_202_ACCEPTED)
async def send_password_reset(
    customer_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    staff=Depends(ALLOWED),
):
    """F1: email a reset link to the customer's own login address. Staff never see the link; nothing is returned."""
    customer = get_customer(db, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    account = customer.account
    if account is None or not account.email:
        raise HTTPException(status_code=409, detail="This customer has no storefront account. "
                                                    "They can sign up on the website with their email address.")
    if not account.is_active or not customer.is_active:
        raise HTTPException(status_code=409, detail="This customer's account is deactivated.")
    try:
        delivery = password_reset.staff_send_reset(db, account, staff.user_id)
        db.commit()
    except password_reset.ResetLimitReached:
        db.rollback()
        raise HTTPException(status_code=429, detail="A reset email was sent several times in the last hour. "
                                                    "Ask the customer to use the newest email, or try again later.")
    password_reset.schedule(background_tasks, delivery)
    # Say what really happened: without an email provider the row is logged as Skipped and nothing reaches the customer.
    if delivery.status == "Skipped":
        return {"email_status": "Skipped",
                "message": "Email delivery is not configured, so no reset email was sent. The request is in the Email log."}
    return {"email_status": "Queued", "message": "Reset email queued for the customer's email address"}


@router.get("/{customer_id}/password-link", response_model=PasswordLinkStatus)
async def password_link_status(customer_id: int, db: Session = Depends(get_db), _=Depends(ALLOWED)):
    """F1: when the last reset/setup email was sent and by whom (never the link itself)."""
    customer = get_customer(db, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if customer.account is None:
        return PasswordLinkStatus(has_account=False)
    last = password_reset.last_link_sent(db, customer.account.account_id)
    return PasswordLinkStatus(has_account=True, **(last or {}))


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer_detail(customer_id: int, db: Session = Depends(get_db), _=Depends(ALLOWED)):
    c = get_customer(db, customer_id)
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    card = db.query(CustomerCard).filter_by(customer_id=customer_id).one_or_none()
    return CustomerResponse.model_validate(c).model_copy(update=dict(
        card_last4=card.card_number[-4:] if card else None, card_status=card.status if card else None))


@router.put("/{customer_id}", response_model=CustomerResponse)
async def update_customer_detail(
    customer_id: int,
    customer_in: CustomerUpdate,
    db: Session = Depends(get_db),
    _=Depends(ALLOWED),
):
    try:
        c = update_customer(db, customer_id, customer_in)
    except (IntegrityError, ValueError) as exc:
        db.rollback()
        message = str(exc) if isinstance(exc, ValueError) else "The customer could not be updated."
        raise HTTPException(status_code=409, detail=message) from exc
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    return c


@router.get("/{customer_id}/history")
async def get_customer_history(
    customer_id: int,
    db: Session = Depends(get_db),
    _=Depends(ALLOWED),
):
    c = get_customer(db, customer_id)
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    test_drives = db.query(TestDrive).filter(TestDrive.customer_id == customer_id).all()
    sales = db.query(Sale).filter(Sale.customer_id == customer_id).all()
    service_jobs = db.query(ServiceJob).filter(ServiceJob.customer_id == customer_id).all()
    return {
        "customer_id": customer_id,
        "test_drives": [{"test_drive_id": t.test_drive_id, "status": t.status, "scheduled_date": str(t.scheduled_date)} for t in test_drives],
        "sales": [{"sale_id": s.sale_id, "status": s.status, "sale_price": str(s.sale_price)} for s in sales],
        "service_jobs": [{"job_id": j.job_id, "status": j.status, "job_type": j.job_type} for j in service_jobs],
    }

def _lock_customer(db: Session, customer_id: int) -> Customer:
    customer = db.scalars(
        select(Customer).where(Customer.customer_id == customer_id).with_for_update()
    ).first()
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.post("/{customer_id}/deactivate", response_model=CustomerResponse)
def deactivate_customer(customer_id: int, db: Session = Depends(get_db), _=Depends(MANAGER)):
    customer = _lock_customer(db, customer_id)
    customer.is_active = False
    if customer.account:
        customer.account.is_active = False
    db.commit()
    return customer


@router.delete("/{customer_id}", status_code=204)
def delete_customer(customer_id: int, db: Session = Depends(get_db), _=Depends(MANAGER)):
    _lock_customer(db, customer_id)
    history = any(
        db.query(model).filter(model.customer_id == customer_id).first()
        for model in (Reservation, Sale, ServiceBooking, ServiceJob)
    )
    bank_history = (
        db.query(BankTransaction.bank_account_id).join(BankAccount)
        .filter(BankAccount.customer_id == customer_id).first()
    )
    if history or bank_history:
        raise HTTPException(status_code=409, detail="This customer has transaction or service history. Deactivate this customer instead.")
    try:
        db.execute(delete(Customer).where(Customer.customer_id == customer_id))
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="This customer has linked records. Deactivate this customer instead.") from exc

from typing import List, Optional

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.models.customer_account import CustomerAccount
from app.schemas.customer import CustomerCreate, CustomerUpdate
from app.services.customer_accounts import open_customer_account


def get_customer(db: Session, customer_id: int) -> Optional[Customer]:
    return db.get(Customer, customer_id)


def get_customers(
    db: Session, skip: int = 0, limit: int = 20, search: Optional[str] = None,
) -> List[Customer]:
    query = db.query(Customer)
    if search:
        pattern = f"%{search}%"
        query = query.filter(or_(
            Customer.full_name.ilike(pattern), Customer.email.ilike(pattern), Customer.phone.ilike(pattern),
        ))
    return query.order_by(Customer.customer_id).offset(skip).limit(limit).all()


def _check_email(db: Session, email: str, customer_id: int | None = None) -> None:
    for model in (Customer, CustomerAccount):
        query = db.query(model.customer_id).filter(func.lower(model.email) == email)
        if customer_id is not None:
            query = query.filter(model.customer_id != customer_id)
        if query.first():
            raise ValueError("A customer with this email already exists.")


def create_customer(db: Session, obj_in: CustomerCreate, staff_id: int | None = None):
    """Create a customer with a storefront account that has no usable password (F1).

    Returns (customer, delivery): the caller schedules ``delivery`` (the set-password email) after the commit.
    """
    from app.services.password_reset import send_setup_link
    data = obj_in.model_dump()
    data["email"] = data["email"].strip().lower()
    _check_email(db, data["email"])
    customer = Customer(**data)
    db.add(customer)
    db.flush()
    account = open_customer_account(db, customer, None)
    db.flush()
    delivery = send_setup_link(db, account, staff_id)
    db.commit()
    return customer, delivery


def update_customer(db: Session, customer_id: int, obj_in: CustomerUpdate) -> Optional[Customer]:
    customer = db.scalars(
        select(Customer).where(Customer.customer_id == customer_id).with_for_update()
    ).first()
    if not customer:
        return None

    data = obj_in.model_dump(exclude_unset=True)
    email = data.get("email", customer.email)
    if email:
        email = email.strip().lower()
        _check_email(db, email, customer_id)
    if customer.account and not email:
        raise ValueError("An email address is required for a storefront account.")
    if "email" in data:
        data["email"] = email
    for field, value in data.items():
        setattr(customer, field, value)

    # F1: staff can correct the login email (e.g. the customer lost access to the old one), then send a reset link.
    # Staff can no longer set or reset a customer password here.
    if customer.account and customer.account.email != email:
        customer.account.email = email
        customer.account.email_verified = False

    db.commit()
    return customer

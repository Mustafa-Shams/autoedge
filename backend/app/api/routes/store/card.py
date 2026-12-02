"""The customer's demo bank card (docs/CARD_SYSTEM.md).

GET  /store/card           — my card: number, expiry, holder, status and its CVV (the owner only)
POST /store/card/freeze    — freeze my card (card payments are refused)
POST /store/card/unfreeze  — unfreeze it
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_customer, get_db
from app.models.customer import Customer
from app.models.customer_account import CustomerAccount
from app.schemas.card import CardResponse
from app.services import card_service

router = APIRouter(prefix="/store/card", tags=["store-card"])


def _response(db: Session, card, *, with_cvv: bool) -> CardResponse:
    holder = db.query(Customer.full_name).filter_by(customer_id=card.customer_id).scalar() or "Card holder"
    cvv = card_service.cvv_for(card) if with_cvv else None
    return CardResponse(
        card_id=card.card_id, number=card.card_number, number_grouped=card_service.grouped(card.card_number),
        last4=card.card_number[-4:], holder=holder.upper(), expiry=card_service.expiry_text(card),
        status=card.status, expired=card_service.is_expired(card), cvv=cvv,
        cvv_available=card_service.secret_ready(), locked_minutes_left=card_service.minutes_left(card),
    )


@router.get("", response_model=CardResponse)
def my_card(account: CustomerAccount = Depends(get_current_customer), db: Session = Depends(get_db)):
    card = card_service.ensure_card(db, account.customer_id)  # also covers customers created before the migration
    db.commit()
    return _response(db, card, with_cvv=True)


@router.post("/freeze", response_model=CardResponse)
def freeze(account: CustomerAccount = Depends(get_current_customer), db: Session = Depends(get_db)):
    card = card_service.set_frozen(db, account.customer_id, True)
    db.commit()
    return _response(db, card, with_cvv=False)


@router.post("/unfreeze", response_model=CardResponse)
def unfreeze(account: CustomerAccount = Depends(get_current_customer), db: Session = Depends(get_db)):
    card = card_service.set_frozen(db, account.customer_id, False)
    db.commit()
    return _response(db, card, with_cvv=False)

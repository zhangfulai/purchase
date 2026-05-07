from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.dealer import Dealer
from app.schemas.dealer import DealerCreate, DealerUpdate


def get_dealer(db: Session, dealer_id: int) -> Optional[Dealer]:
    return db.query(Dealer).filter(Dealer.id == dealer_id).first()


def get_dealer_by_code(db: Session, code: str) -> Optional[Dealer]:
    return db.query(Dealer).filter(Dealer.code == code).first()


def get_dealers(
    db: Session,
    keyword: Optional[str] = None,
    cooperation_status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> List[Dealer]:
    query = db.query(Dealer)
    if keyword:
        query = query.filter(
            Dealer.name.ilike(f"%{keyword}%") | Dealer.code.ilike(f"%{keyword}%")
        )
    if cooperation_status:
        query = query.filter(Dealer.cooperation_status == cooperation_status)
    return query.offset(skip).limit(limit).all()


def create_dealer(db: Session, dealer_in: DealerCreate) -> Dealer:
    db_dealer = Dealer(**dealer_in.model_dump())
    db.add(db_dealer)
    db.commit()
    db.refresh(db_dealer)
    return db_dealer


def update_dealer(
    db: Session, db_dealer: Dealer, dealer_in: DealerUpdate
) -> Dealer:
    update_data = dealer_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_dealer, field, value)
    db.add(db_dealer)
    db.commit()
    db.refresh(db_dealer)
    return db_dealer


def delete_dealer(db: Session, dealer_id: int) -> None:
    db.query(Dealer).filter(Dealer.id == dealer_id).delete()
    db.commit()

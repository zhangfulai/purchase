from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.specification import Specification
from app.schemas.specification import SpecificationCreate, SpecificationUpdate


def get_specification(db: Session, spec_id: int) -> Optional[Specification]:
    return db.query(Specification).filter(Specification.id == spec_id).first()


def get_specification_by_code(db: Session, code: str) -> Optional[Specification]:
    return db.query(Specification).filter(Specification.code == code).first()


def get_specifications(
    db: Session,
    keyword: Optional[str] = None,
    is_active: Optional[bool] = None,
    skip: int = 0,
    limit: int = 100,
) -> List[Specification]:
    query = db.query(Specification)
    if keyword:
        query = query.filter(
            Specification.name.ilike(f"%{keyword}%") | Specification.code.ilike(f"%{keyword}%")
        )
    if is_active is not None:
        query = query.filter(Specification.is_active == is_active)
    return query.order_by(Specification.sort_order).offset(skip).limit(limit).all()


def create_specification(db: Session, spec_in: SpecificationCreate) -> Specification:
    db_spec = Specification(**spec_in.model_dump())
    db.add(db_spec)
    db.commit()
    db.refresh(db_spec)
    return db_spec


def update_specification(
    db: Session, db_spec: Specification, spec_in: SpecificationUpdate
) -> Specification:
    update_data = spec_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_spec, field, value)
    db.add(db_spec)
    db.commit()
    db.refresh(db_spec)
    return db_spec


def delete_specification(db: Session, spec_id: int) -> None:
    db.query(Specification).filter(Specification.id == spec_id).delete()
    db.commit()

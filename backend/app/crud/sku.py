from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.sku import SKU
from app.schemas.sku import SKUCreate, SKUUpdate


def get_sku(db: Session, sku_id: int) -> Optional[SKU]:
    return db.query(SKU).filter(SKU.id == sku_id).first()


def get_sku_by_code(db: Session, sku_code: str) -> Optional[SKU]:
    return db.query(SKU).filter(SKU.sku_code == sku_code).first()


def get_skus(
    db: Session,
    category_id: Optional[int] = None,
    keyword: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> List[SKU]:
    query = db.query(SKU)
    if category_id:
        query = query.filter(SKU.category_id == category_id)
    if keyword:
        query = query.filter(
            SKU.spu_name.ilike(f"%{keyword}%") | SKU.sku_code.ilike(f"%{keyword}%")
        )
    return query.offset(skip).limit(limit).all()


def create_sku(db: Session, sku_in: SKUCreate) -> SKU:
    db_sku = SKU(**sku_in.model_dump())
    db.add(db_sku)
    db.commit()
    db.refresh(db_sku)
    return db_sku


def update_sku(db: Session, db_sku: SKU, sku_in: SKUUpdate) -> SKU:
    update_data = sku_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_sku, field, value)
    db.add(db_sku)
    db.commit()
    db.refresh(db_sku)
    return db_sku


def delete_sku(db: Session, sku_id: int) -> None:
    db.query(SKU).filter(SKU.id == sku_id).delete()
    db.commit()

from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryUpdate


def get_category(db: Session, category_id: int) -> Optional[Category]:
    return db.query(Category).filter(Category.id == category_id).first()


def get_category_by_code(db: Session, code: str) -> Optional[Category]:
    return db.query(Category).filter(Category.code == code).first()


def get_categories(
    db: Session,
    parent_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
) -> List[Category]:
    query = db.query(Category)
    if parent_id is not None:
        query = query.filter(Category.parent_id == parent_id)
    return query.offset(skip).limit(limit).all()


def get_category_tree(db: Session, parent_id: Optional[int] = None) -> List[Category]:
    query = db.query(Category).filter(Category.is_active == True)
    if parent_id is None:
        query = query.filter(Category.parent_id.is_(None))
    else:
        query = query.filter(Category.parent_id == parent_id)
    return query.order_by(Category.sort_order).all()


def create_category(db: Session, category_in: CategoryCreate) -> Category:
    db_category = Category(**category_in.model_dump())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category


def update_category(
    db: Session, db_category: Category, category_in: CategoryUpdate
) -> Category:
    update_data = category_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_category, field, value)
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category


def delete_category(db: Session, category_id: int) -> None:
    db.query(Category).filter(Category.id == category_id).delete()
    db.commit()

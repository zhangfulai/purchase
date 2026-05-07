from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.response import success_response
from app.core.exceptions import NotFoundException, BusinessException
from app.api.v1.endpoints.auth import get_current_active_user
from app.models.user import User
from app import crud
from app.schemas.category import CategoryCreate, CategoryUpdate, CategoryResponse

router = APIRouter()


@router.get("")
def list_categories(
    parent_id: int | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    categories = crud.category.get_categories(db, parent_id=parent_id, skip=skip, limit=limit)
    return success_response(data=[CategoryResponse.model_validate(c) for c in categories])


@router.get("/tree")
def get_category_tree(
    parent_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    categories = crud.category.get_category_tree(db, parent_id=parent_id)
    return success_response(data=[CategoryResponse.model_validate(c) for c in categories])


@router.post("")
def create_category(
    category_in: CategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    if crud.category.get_category_by_code(db, code=category_in.code):
        raise BusinessException("品类编码已存在")
    category = crud.category.create_category(db, category_in)
    return success_response(data=CategoryResponse.model_validate(category))


@router.get("/{category_id}")
def get_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    category = crud.category.get_category(db, category_id)
    if not category:
        raise NotFoundException("品类不存在")
    return success_response(data=CategoryResponse.model_validate(category))


@router.put("/{category_id}")
def update_category(
    category_id: int,
    category_in: CategoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    category = crud.category.get_category(db, category_id)
    if not category:
        raise NotFoundException("品类不存在")
    if category_in.code and category_in.code != category.code:
        if crud.category.get_category_by_code(db, code=category_in.code):
            raise BusinessException("品类编码已存在")
    category = crud.category.update_category(db, category, category_in)
    return success_response(data=CategoryResponse.model_validate(category))


@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    category = crud.category.get_category(db, category_id)
    if not category:
        raise NotFoundException("品类不存在")
    crud.category.delete_category(db, category_id)
    return success_response()

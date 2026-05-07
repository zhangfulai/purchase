from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.response import success_response
from app.core.exceptions import NotFoundException, BusinessException
from app.api.v1.endpoints.auth import get_current_active_user
from app.models.user import User
from app import crud
from app.schemas.specification import SpecificationCreate, SpecificationUpdate, SpecificationResponse

router = APIRouter()


@router.get("")
def list_specifications(
    keyword: str | None = None,
    is_active: bool | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    specs = crud.specification.get_specifications(db, keyword=keyword, is_active=is_active, skip=skip, limit=limit)
    return success_response(data=[SpecificationResponse.model_validate(s) for s in specs])


@router.post("")
def create_specification(
    spec_in: SpecificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    if crud.specification.get_specification_by_code(db, code=spec_in.code):
        raise BusinessException("规格编码已存在")
    spec = crud.specification.create_specification(db, spec_in)
    return success_response(data=SpecificationResponse.model_validate(spec))


@router.get("/{spec_id}")
def get_specification(
    spec_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    spec = crud.specification.get_specification(db, spec_id)
    if not spec:
        raise NotFoundException("规格不存在")
    return success_response(data=SpecificationResponse.model_validate(spec))


@router.put("/{spec_id}")
def update_specification(
    spec_id: int,
    spec_in: SpecificationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    spec = crud.specification.get_specification(db, spec_id)
    if not spec:
        raise NotFoundException("规格不存在")
    if spec_in.code and spec_in.code != spec.code:
        if crud.specification.get_specification_by_code(db, code=spec_in.code):
            raise BusinessException("规格编码已存在")
    spec = crud.specification.update_specification(db, spec, spec_in)
    return success_response(data=SpecificationResponse.model_validate(spec))


@router.delete("/{spec_id}")
def delete_specification(
    spec_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    spec = crud.specification.get_specification(db, spec_id)
    if not spec:
        raise NotFoundException("规格不存在")
    crud.specification.delete_specification(db, spec_id)
    return success_response()

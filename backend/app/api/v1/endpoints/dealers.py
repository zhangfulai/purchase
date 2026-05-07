from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.response import success_response
from app.core.exceptions import NotFoundException, BusinessException
from app.api.v1.endpoints.auth import get_current_active_user
from app.models.user import User
from app import crud
from app.schemas.dealer import DealerCreate, DealerUpdate, DealerResponse

router = APIRouter()


@router.get("")
def list_dealers(
    keyword: str | None = None,
    cooperation_status: str | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    dealers = crud.dealer.get_dealers(db, keyword=keyword, cooperation_status=cooperation_status, skip=skip, limit=limit)
    return success_response(data=[DealerResponse.model_validate(d) for d in dealers])


@router.post("")
def create_dealer(
    dealer_in: DealerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    if crud.dealer.get_dealer_by_code(db, code=dealer_in.code):
        raise BusinessException("经销商编码已存在")
    dealer = crud.dealer.create_dealer(db, dealer_in)
    return success_response(data=DealerResponse.model_validate(dealer))


@router.get("/{dealer_id}")
def get_dealer(
    dealer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    dealer = crud.dealer.get_dealer(db, dealer_id)
    if not dealer:
        raise NotFoundException("经销商不存在")
    return success_response(data=DealerResponse.model_validate(dealer))


@router.put("/{dealer_id}")
def update_dealer(
    dealer_id: int,
    dealer_in: DealerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    dealer = crud.dealer.get_dealer(db, dealer_id)
    if not dealer:
        raise NotFoundException("经销商不存在")
    if dealer_in.code and dealer_in.code != dealer.code:
        if crud.dealer.get_dealer_by_code(db, code=dealer_in.code):
            raise BusinessException("经销商编码已存在")
    dealer = crud.dealer.update_dealer(db, dealer, dealer_in)
    return success_response(data=DealerResponse.model_validate(dealer))


@router.delete("/{dealer_id}")
def delete_dealer(
    dealer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    dealer = crud.dealer.get_dealer(db, dealer_id)
    if not dealer:
        raise NotFoundException("经销商不存在")
    crud.dealer.delete_dealer(db, dealer_id)
    return success_response()

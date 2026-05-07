from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.response import success_response
from app.core.exceptions import NotFoundException, BusinessException
from app.api.v1.endpoints.auth import get_current_active_user
from app.models.user import User
from app import crud
from app.schemas.purchase import (
    PurchaseOrderCreate,
    PurchaseOrderUpdate,
    PurchaseOrderResponse,
    PurchaseOrderItemResponse,
    PurchaseReceiveRequest,
    PurchaseStatusUpdate,
)

router = APIRouter()


def _build_order_response(order) -> PurchaseOrderResponse:
    data = PurchaseOrderResponse.model_validate(order)
    if order.dealer:
        data.dealer_name = order.dealer.name
        data.dealer_code = order.dealer.code
    if order.creator:
        data.creator_name = order.creator.username

    items = []
    for item in order.items:
        item_data = PurchaseOrderItemResponse.model_validate(item)
        if item.sku:
            item_data.sku_name = item.sku.spu_name
            item_data.sku_code = item.sku.sku_code
        items.append(item_data)
    data.items = items
    return data


@router.get("")
def list_purchase_orders(
    dealer_id: int | None = None,
    status: str | None = None,
    keyword: str | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    orders = crud.purchase.get_purchase_orders(
        db, dealer_id=dealer_id, status=status, keyword=keyword, skip=skip, limit=limit
    )
    result = [_build_order_response(order) for order in orders]
    return success_response(data=result)


@router.post("")
def create_purchase_order(
    order_in: PurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    try:
        order = crud.purchase.create_purchase_order(
            db, order_in, created_by=current_user.id if current_user else None
        )
    except ValueError as e:
        raise BusinessException(str(e))
    return success_response(data=_build_order_response(order))


@router.get("/{order_id}")
def get_purchase_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    order = crud.purchase.get_purchase_order(db, order_id)
    if not order:
        raise NotFoundException("采购单不存在")
    return success_response(data=_build_order_response(order))


@router.put("/{order_id}")
def update_purchase_order(
    order_id: int,
    order_in: PurchaseOrderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    order = crud.purchase.get_purchase_order(db, order_id)
    if not order:
        raise NotFoundException("采购单不存在")
    try:
        order = crud.purchase.update_purchase_order(db, order, order_in)
    except ValueError as e:
        raise BusinessException(str(e))
    return success_response(data=_build_order_response(order))


@router.delete("/{order_id}")
def delete_purchase_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    order = crud.purchase.get_purchase_order(db, order_id)
    if not order:
        raise NotFoundException("采购单不存在")
    try:
        crud.purchase.delete_purchase_order(db, order)
    except ValueError as e:
        raise BusinessException(str(e))
    return success_response()


@router.post("/{order_id}/submit")
def submit_purchase_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """提交采购单（草稿 -> 待审批）"""
    order = crud.purchase.get_purchase_order(db, order_id)
    if not order:
        raise NotFoundException("采购单不存在")
    try:
        order = crud.purchase.update_purchase_status(db, order, "pending")
    except ValueError as e:
        raise BusinessException(str(e))
    return success_response(data=_build_order_response(order))


@router.post("/{order_id}/approve")
def approve_purchase_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """审批通过采购单（待审批 -> 已审批）"""
    order = crud.purchase.get_purchase_order(db, order_id)
    if not order:
        raise NotFoundException("采购单不存在")
    try:
        order = crud.purchase.update_purchase_status(db, order, "approved")
    except ValueError as e:
        raise BusinessException(str(e))
    return success_response(data=_build_order_response(order))


@router.post("/{order_id}/cancel")
def cancel_purchase_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """取消采购单"""
    order = crud.purchase.get_purchase_order(db, order_id)
    if not order:
        raise NotFoundException("采购单不存在")
    try:
        order = crud.purchase.update_purchase_status(db, order, "cancelled")
    except ValueError as e:
        raise BusinessException(str(e))
    return success_response(data=_build_order_response(order))


@router.post("/{order_id}/receive")
def receive_purchase_items(
    order_id: int,
    receive_in: PurchaseReceiveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """采购入库"""
    order = crud.purchase.get_purchase_order(db, order_id)
    if not order:
        raise NotFoundException("采购单不存在")
    try:
        order = crud.purchase.receive_purchase_items(
            db, order, receive_in, operator_id=current_user.id if current_user else None
        )
    except ValueError as e:
        raise BusinessException(str(e))
    return success_response(data=_build_order_response(order))

from typing import Any
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.response import success_response
from app.core.exceptions import NotFoundException, BusinessException
from app.api.v1.endpoints.auth import get_current_active_user
from app.models.user import User
from app import crud
from app.schemas.inventory import InventoryCreate, InventoryUpdate, InventoryResponse, InventoryLogResponse

router = APIRouter()


@router.get("")
def list_inventory(
    sku_id: int | None = None,
    keyword: str | None = None,
    warning_only: bool = False,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    items = crud.inventory.get_inventories(db, sku_id=sku_id, keyword=keyword, warning_only=warning_only, skip=skip, limit=limit)
    result = []
    for item in items:
        data = InventoryResponse.model_validate(item)
        if item.sku:
            data.sku_name = item.sku.spu_name
            data.sku_code = item.sku.sku_code
        result.append(data)
    return success_response(data=result)


@router.post("")
def create_inventory(
    inv_in: InventoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    existing = crud.inventory.get_inventory_by_sku(db, sku_id=inv_in.sku_id)
    if existing:
        raise BusinessException("该SKU已有库存记录")
    inv = crud.inventory.create_inventory(db, inv_in)
    data = InventoryResponse.model_validate(inv)
    if inv.sku:
        data.sku_name = inv.sku.spu_name
        data.sku_code = inv.sku.sku_code
    return success_response(data=data)


@router.get("/{inventory_id}")
def get_inventory(
    inventory_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    inv = crud.inventory.get_inventory(db, inventory_id)
    if not inv:
        raise NotFoundException("库存记录不存在")
    data = InventoryResponse.model_validate(inv)
    if inv.sku:
        data.sku_name = inv.sku.spu_name
        data.sku_code = inv.sku.sku_code
    return success_response(data=data)


@router.put("/{inventory_id}")
def update_inventory(
    inventory_id: int,
    inv_in: InventoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    inv = crud.inventory.get_inventory(db, inventory_id)
    if not inv:
        raise NotFoundException("库存记录不存在")
    inv = crud.inventory.update_inventory(db, inv, inv_in)
    data = InventoryResponse.model_validate(inv)
    if inv.sku:
        data.sku_name = inv.sku.spu_name
        data.sku_code = inv.sku.sku_code
    return success_response(data=data)


@router.post("/{inventory_id}/adjust")
def adjust_inventory(
    inventory_id: int,
    quantity_change: Decimal,
    change_type: str,
    remark: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    inv = crud.inventory.get_inventory(db, inventory_id)
    if not inv:
        raise NotFoundException("库存记录不存在")
    inv = crud.inventory.adjust_inventory(
        db,
        sku_id=inv.sku_id,
        quantity_change=quantity_change,
        change_type=change_type,
        operator_id=current_user.id if current_user else None,
        remark=remark,
    )
    data = InventoryResponse.model_validate(inv)
    if inv.sku:
        data.sku_name = inv.sku.spu_name
        data.sku_code = inv.sku.sku_code
    return success_response(data=data)


@router.get("/{inventory_id}/logs")
def list_inventory_logs(
    inventory_id: int,
    change_type: str | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    inv = crud.inventory.get_inventory(db, inventory_id)
    if not inv:
        raise NotFoundException("库存记录不存在")
    logs = crud.inventory.get_inventory_logs(db, sku_id=inv.sku_id, change_type=change_type, skip=skip, limit=limit)
    result = []
    for log in logs:
        data = InventoryLogResponse.model_validate(log)
        if log.sku:
            data.sku_name = log.sku.spu_name
        if log.operator:
            data.operator_name = log.operator.username
        result.append(data)
    return success_response(data=result)

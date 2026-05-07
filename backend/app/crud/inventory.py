from typing import List, Optional
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.inventory import Inventory, InventoryLog
from app.schemas.inventory import InventoryCreate, InventoryUpdate


def get_inventory(db: Session, inventory_id: int) -> Optional[Inventory]:
    return db.query(Inventory).filter(Inventory.id == inventory_id).first()


def get_inventory_by_sku(db: Session, sku_id: int) -> Optional[Inventory]:
    return db.query(Inventory).filter(Inventory.sku_id == sku_id).first()


def get_inventories(
    db: Session,
    sku_id: Optional[int] = None,
    keyword: Optional[str] = None,
    warning_only: bool = False,
    skip: int = 0,
    limit: int = 100,
) -> List[Inventory]:
    query = db.query(Inventory)
    if sku_id:
        query = query.filter(Inventory.sku_id == sku_id)
    if keyword:
        query = query.join(Inventory.sku).filter(
            Inventory.sku.has(sku_code=keyword) |
            Inventory.sku.has(spu_name=keyword)
        )
    if warning_only:
        query = query.filter(Inventory.quantity <= Inventory.warning_threshold)
    return query.offset(skip).limit(limit).all()


def create_inventory(db: Session, inv_in: InventoryCreate) -> Inventory:
    db_inv = Inventory(**inv_in.model_dump())
    db.add(db_inv)
    db.commit()
    db.refresh(db_inv)
    return db_inv


def update_inventory(db: Session, db_inv: Inventory, inv_in: InventoryUpdate) -> Inventory:
    update_data = inv_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_inv, field, value)
    db.add(db_inv)
    db.commit()
    db.refresh(db_inv)
    return db_inv


def adjust_inventory(
    db: Session,
    sku_id: int,
    quantity_change: Decimal,
    change_type: str,
    reference_type: Optional[str] = None,
    reference_id: Optional[int] = None,
    operator_id: Optional[int] = None,
    remark: Optional[str] = None,
) -> Inventory:
    inv = get_inventory_by_sku(db, sku_id)
    if not inv:
        inv = Inventory(sku_id=sku_id, quantity=0, available_quantity=0, reserved_quantity=0)
        db.add(inv)
        db.flush()

    quantity_before = inv.quantity
    quantity_after = quantity_before + Decimal(str(quantity_change))

    inv.quantity = quantity_after
    inv.available_quantity = quantity_after - inv.reserved_quantity

    log = InventoryLog(
        sku_id=sku_id,
        change_type=change_type,
        quantity_change=quantity_change,
        quantity_before=quantity_before,
        quantity_after=quantity_after,
        reference_type=reference_type,
        reference_id=reference_id,
        operator_id=operator_id,
        remark=remark,
    )
    db.add(log)
    db.commit()
    db.refresh(inv)
    return inv


def get_inventory_logs(
    db: Session,
    sku_id: Optional[int] = None,
    change_type: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> List[InventoryLog]:
    query = db.query(InventoryLog)
    if sku_id:
        query = query.filter(InventoryLog.sku_id == sku_id)
    if change_type:
        query = query.filter(InventoryLog.change_type == change_type)
    return query.order_by(InventoryLog.created_at.desc()).offset(skip).limit(limit).all()

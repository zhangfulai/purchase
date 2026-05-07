from datetime import datetime, timezone
from typing import List, Optional
from decimal import Decimal

from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models.purchase import PurchaseOrder, PurchaseOrderItem
from app.models.inventory import Inventory, InventoryLog
from app.schemas.purchase import PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseReceiveRequest


def generate_order_no(db: Session) -> str:
    """生成采购单号: CG + 年月日 + 4位流水号"""
    prefix = "CG" + datetime.now(timezone.utc).strftime("%Y%m%d")
    last = (
        db.query(PurchaseOrder)
        .filter(PurchaseOrder.order_no.like(f"{prefix}%"))
        .order_by(desc(PurchaseOrder.order_no))
        .first()
    )
    if last:
        seq = int(last.order_no[-4:]) + 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"


def get_purchase_order(db: Session, order_id: int) -> Optional[PurchaseOrder]:
    return db.query(PurchaseOrder).filter(PurchaseOrder.id == order_id).first()


def get_purchase_order_by_no(db: Session, order_no: str) -> Optional[PurchaseOrder]:
    return db.query(PurchaseOrder).filter(PurchaseOrder.order_no == order_no).first()


def get_purchase_orders(
    db: Session,
    dealer_id: Optional[int] = None,
    status: Optional[str] = None,
    keyword: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> List[PurchaseOrder]:
    query = db.query(PurchaseOrder)
    if dealer_id:
        query = query.filter(PurchaseOrder.dealer_id == dealer_id)
    if status:
        query = query.filter(PurchaseOrder.status == status)
    if keyword:
        query = query.filter(
            PurchaseOrder.order_no.ilike(f"%{keyword}%")
        )
    return query.order_by(desc(PurchaseOrder.created_at)).offset(skip).limit(limit).all()


def create_purchase_order(
    db: Session,
    order_in: PurchaseOrderCreate,
    created_by: Optional[int] = None,
) -> PurchaseOrder:
    order_no = generate_order_no(db)
    total_amount = Decimal("0")
    total_quantity = Decimal("0")

    # 计算总金额和总数量
    for item in order_in.items:
        total_amount += item.quantity * item.unit_price
        total_quantity += item.quantity

    db_order = PurchaseOrder(
        order_no=order_no,
        dealer_id=order_in.dealer_id,
        status="draft",
        total_amount=total_amount,
        total_quantity=total_quantity,
        order_date=order_in.order_date,
        expected_date=order_in.expected_date,
        remark=order_in.remark,
        created_by=created_by,
    )
    db.add(db_order)
    db.flush()

    for item in order_in.items:
        db_item = PurchaseOrderItem(
            order_id=db_order.id,
            sku_id=item.sku_id,
            quantity=item.quantity,
            received_quantity=Decimal("0"),
            unit_price=item.unit_price,
            total_price=item.quantity * item.unit_price,
            remark=item.remark,
        )
        db.add(db_item)

    db.commit()
    db.refresh(db_order)
    return db_order


def update_purchase_order(
    db: Session,
    db_order: PurchaseOrder,
    order_in: PurchaseOrderUpdate,
) -> PurchaseOrder:
    # 只有草稿状态可以编辑
    if db_order.status != "draft":
        raise ValueError("只有草稿状态的采购单可以编辑")

    if order_in.dealer_id is not None:
        db_order.dealer_id = order_in.dealer_id
    if order_in.order_date is not None:
        db_order.order_date = order_in.order_date
    if order_in.expected_date is not None:
        db_order.expected_date = order_in.expected_date
    if order_in.remark is not None:
        db_order.remark = order_in.remark

    # 如果更新了items，重新计算
    if order_in.items is not None:
        # 删除旧items
        db.query(PurchaseOrderItem).filter(PurchaseOrderItem.order_id == db_order.id).delete()
        db.flush()

        total_amount = Decimal("0")
        total_quantity = Decimal("0")
        for item in order_in.items:
            db_item = PurchaseOrderItem(
                order_id=db_order.id,
                sku_id=item.sku_id,
                quantity=item.quantity,
                received_quantity=Decimal("0"),
                unit_price=item.unit_price,
                total_price=item.quantity * item.unit_price,
                remark=item.remark,
            )
            db.add(db_item)
            total_amount += item.quantity * item.unit_price
            total_quantity += item.quantity

        db_order.total_amount = total_amount
        db_order.total_quantity = total_quantity

    db.commit()
    db.refresh(db_order)
    return db_order


def delete_purchase_order(db: Session, db_order: PurchaseOrder) -> None:
    if db_order.status != "draft":
        raise ValueError("只有草稿状态的采购单可以删除")
    db.delete(db_order)
    db.commit()


def update_purchase_status(db: Session, db_order: PurchaseOrder, status: str) -> PurchaseOrder:
    """更新采购单状态"""
    valid_transitions = {
        "draft": ["pending", "cancelled"],
        "pending": ["approved", "cancelled"],
        "approved": ["partial", "completed"],
        "partial": ["completed"],
    }

    if status not in valid_transitions.get(db_order.status, []):
        raise ValueError(f"不允许从 {db_order.status} 状态变为 {status} 状态")

    db_order.status = status
    db.commit()
    db.refresh(db_order)
    return db_order


def receive_purchase_items(
    db: Session,
    db_order: PurchaseOrder,
    receive_in: PurchaseReceiveRequest,
    operator_id: Optional[int] = None,
) -> PurchaseOrder:
    """采购入库"""
    if db_order.status not in ("approved", "partial"):
        raise ValueError("只有已审批或部分入库的采购单可以入库")

    for receive_item in receive_in.items:
        db_item = (
            db.query(PurchaseOrderItem)
            .filter(
                PurchaseOrderItem.id == receive_item.item_id,
                PurchaseOrderItem.order_id == db_order.id,
            )
            .first()
        )
        if not db_item:
            raise ValueError(f"采购单项不存在: {receive_item.item_id}")

        remaining = db_item.quantity - db_item.received_quantity
        if receive_item.receive_quantity > remaining:
            raise ValueError(f"入库数量不能超过待入库数量，待入库: {remaining}")

        db_item.received_quantity += receive_item.receive_quantity

        # 更新库存
        inv = (
            db.query(Inventory)
            .filter(Inventory.sku_id == db_item.sku_id)
            .first()
        )
        if not inv:
            inv = Inventory(
                sku_id=db_item.sku_id,
                quantity=Decimal("0"),
                available_quantity=Decimal("0"),
                reserved_quantity=Decimal("0"),
            )
            db.add(inv)
            db.flush()

        quantity_before = inv.quantity
        quantity_after = quantity_before + receive_item.receive_quantity

        inv.quantity = quantity_after
        inv.available_quantity = quantity_after - inv.reserved_quantity

        # 记录库存流水
        log = InventoryLog(
            sku_id=db_item.sku_id,
            change_type="purchase_in",
            quantity_change=receive_item.receive_quantity,
            quantity_before=quantity_before,
            quantity_after=quantity_after,
            reference_type="purchase_order",
            reference_id=db_order.id,
            operator_id=operator_id,
            remark=receive_item.remark or f"采购入库: {db_order.order_no}",
        )
        db.add(log)

    # 更新采购单状态
    all_received = all(item.received_quantity >= item.quantity for item in db_order.items)
    any_received = any(item.received_quantity > 0 for item in db_order.items)

    if all_received:
        db_order.status = "completed"
    elif any_received:
        db_order.status = "partial"

    db.commit()
    db.refresh(db_order)
    return db_order

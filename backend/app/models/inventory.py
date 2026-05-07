from datetime import datetime, timezone

from sqlalchemy import BigInteger, String, DateTime, Text, Numeric, Integer, ForeignKey, Column
from sqlalchemy.orm import relationship

from app.core.database import Base


class Inventory(Base):
    __tablename__ = "inventory"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    sku_id = Column(BigInteger, ForeignKey("skus.id", ondelete="RESTRICT"), nullable=False, unique=True)
    quantity = Column(Numeric(precision=19, scale=4), default=0, nullable=False)
    available_quantity = Column(Numeric(precision=19, scale=4), default=0, nullable=False)
    reserved_quantity = Column(Numeric(precision=19, scale=4), default=0, nullable=False)
    warehouse_location = Column(String(100))
    warning_threshold = Column(Numeric(precision=19, scale=4), default=0)
    remark = Column(Text)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    sku = relationship("SKU")


class InventoryLog(Base):
    __tablename__ = "inventory_logs"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    sku_id = Column(BigInteger, ForeignKey("skus.id", ondelete="RESTRICT"), nullable=False)
    change_type = Column(
        String(20),
        nullable=False,
    )  # purchase_in, sale_out, adjust, check
    quantity_change = Column(Numeric(precision=19, scale=4), nullable=False)
    quantity_before = Column(Numeric(precision=19, scale=4), nullable=False)
    quantity_after = Column(Numeric(precision=19, scale=4), nullable=False)
    reference_type = Column(String(50))  # purchase_order, sale_order, check_order
    reference_id = Column(BigInteger)
    operator_id = Column(BigInteger, ForeignKey("users.id", ondelete="SET NULL"))
    remark = Column(Text)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    sku = relationship("SKU")
    operator = relationship("User")

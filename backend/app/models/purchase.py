from datetime import datetime, timezone

from sqlalchemy import BigInteger, String, DateTime, Text, Numeric, Enum, ForeignKey, Column
from sqlalchemy.orm import relationship

from app.core.database import Base


class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    order_no = Column(String(50), unique=True, nullable=False)
    dealer_id = Column(BigInteger, ForeignKey("dealers.id", ondelete="RESTRICT"), nullable=False)
    status = Column(
        Enum("draft", "pending", "approved", "partial", "completed", "cancelled", name="purchase_status"),
        default="draft",
        nullable=False,
    )
    total_amount = Column(Numeric(precision=19, scale=4), default=0, nullable=False)
    total_quantity = Column(Numeric(precision=19, scale=4), default=0, nullable=False)
    order_date = Column(DateTime(timezone=True), nullable=False)
    expected_date = Column(DateTime(timezone=True))
    remark = Column(Text)
    created_by = Column(BigInteger, ForeignKey("users.id", ondelete="SET NULL"))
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

    dealer = relationship("Dealer")
    creator = relationship("User", foreign_keys=[created_by])
    items = relationship("PurchaseOrderItem", back_populates="order", cascade="all, delete-orphan")


class PurchaseOrderItem(Base):
    __tablename__ = "purchase_order_items"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    order_id = Column(BigInteger, ForeignKey("purchase_orders.id", ondelete="CASCADE"), nullable=False)
    sku_id = Column(BigInteger, ForeignKey("skus.id", ondelete="RESTRICT"), nullable=False)
    quantity = Column(Numeric(precision=19, scale=4), nullable=False)
    received_quantity = Column(Numeric(precision=19, scale=4), default=0, nullable=False)
    unit_price = Column(Numeric(precision=19, scale=4), nullable=False)
    total_price = Column(Numeric(precision=19, scale=4), nullable=False)
    remark = Column(Text)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    order = relationship("PurchaseOrder", back_populates="items")
    sku = relationship("SKU")

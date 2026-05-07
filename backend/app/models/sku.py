from datetime import datetime, timezone

from sqlalchemy import BigInteger, Boolean, String, DateTime, Text, Numeric, JSON, ForeignKey, Column
from sqlalchemy.orm import relationship

from app.core.database import Base


class SKU(Base):
    __tablename__ = "skus"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    spu_name = Column(String(200), nullable=False)
    sku_code = Column(String(100), unique=True, nullable=False)
    barcode = Column(String(100))
    category_id = Column(BigInteger, ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False)
    spec_json = Column(JSON)
    unit = Column(String(20), default="件", nullable=False)
    cost_price = Column(Numeric(precision=19, scale=4), default=0, nullable=False)
    sale_price = Column(Numeric(precision=19, scale=4), default=0, nullable=False)
    weight_kg = Column(Numeric(precision=10, scale=3))
    description = Column(Text)
    images = Column(JSON)
    is_active = Column(Boolean, default=True, nullable=False)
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

    category = relationship("Category")

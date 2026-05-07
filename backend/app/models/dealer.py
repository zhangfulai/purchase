from datetime import datetime, timezone

from sqlalchemy import BigInteger, String, DateTime, Text, Numeric, Enum, Column

from app.core.database import Base


class Dealer(Base):
    __tablename__ = "dealers"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    name = Column(String(200), nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    contact_name = Column(String(50))
    phone = Column(String(20))
    email = Column(String(100))
    address = Column(Text)
    cooperation_status = Column(
        Enum("active", "suspended", "terminated", name="dealer_status"),
        default="active",
        nullable=False,
    )
    credit_limit = Column(Numeric(precision=19, scale=4))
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

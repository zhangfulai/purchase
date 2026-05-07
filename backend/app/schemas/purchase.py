from datetime import datetime
from decimal import Decimal
from typing import Optional, List

from pydantic import BaseModel, Field


class PurchaseOrderItemBase(BaseModel):
    sku_id: int = Field(..., gt=0)
    quantity: Decimal = Field(..., gt=0)
    unit_price: Decimal = Field(..., ge=0)
    remark: Optional[str] = None


class PurchaseOrderItemCreate(PurchaseOrderItemBase):
    pass


class PurchaseOrderItemUpdate(BaseModel):
    sku_id: Optional[int] = Field(None, gt=0)
    quantity: Optional[Decimal] = Field(None, gt=0)
    unit_price: Optional[Decimal] = Field(None, ge=0)
    remark: Optional[str] = None


class PurchaseOrderItemResponse(PurchaseOrderItemBase):
    id: int
    order_id: int
    received_quantity: Decimal
    total_price: Decimal
    created_at: datetime
    sku_name: Optional[str] = None
    sku_code: Optional[str] = None

    class Config:
        from_attributes = True


class PurchaseOrderBase(BaseModel):
    dealer_id: int = Field(..., gt=0)
    order_date: datetime
    expected_date: Optional[datetime] = None
    remark: Optional[str] = None


class PurchaseOrderCreate(PurchaseOrderBase):
    items: List[PurchaseOrderItemCreate] = Field(..., min_length=1)


class PurchaseOrderUpdate(BaseModel):
    dealer_id: Optional[int] = Field(None, gt=0)
    order_date: Optional[datetime] = None
    expected_date: Optional[datetime] = None
    remark: Optional[str] = None
    items: Optional[List[PurchaseOrderItemCreate]] = None


class PurchaseOrderResponse(PurchaseOrderBase):
    id: int
    order_no: str
    status: str
    total_amount: Decimal
    total_quantity: Decimal
    created_by: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    dealer_name: Optional[str] = None
    dealer_code: Optional[str] = None
    creator_name: Optional[str] = None
    items: List[PurchaseOrderItemResponse] = []

    class Config:
        from_attributes = True


class PurchaseReceiveItem(BaseModel):
    item_id: int = Field(..., gt=0)
    receive_quantity: Decimal = Field(..., gt=0)
    remark: Optional[str] = None


class PurchaseReceiveRequest(BaseModel):
    items: List[PurchaseReceiveItem] = Field(..., min_length=1)


class PurchaseStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(pending|approved|cancelled)$")

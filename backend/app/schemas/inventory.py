from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field


class InventoryBase(BaseModel):
    sku_id: int = Field(..., gt=0)
    quantity: Decimal = Field(default=0, ge=0)
    available_quantity: Decimal = Field(default=0, ge=0)
    reserved_quantity: Decimal = Field(default=0, ge=0)
    warehouse_location: Optional[str] = Field(None, max_length=100)
    warning_threshold: Optional[Decimal] = Field(None, ge=0)
    remark: Optional[str] = None


class InventoryCreate(InventoryBase):
    pass


class InventoryUpdate(BaseModel):
    quantity: Optional[Decimal] = Field(None, ge=0)
    available_quantity: Optional[Decimal] = Field(None, ge=0)
    reserved_quantity: Optional[Decimal] = Field(None, ge=0)
    warehouse_location: Optional[str] = Field(None, max_length=100)
    warning_threshold: Optional[Decimal] = Field(None, ge=0)
    remark: Optional[str] = None


class InventoryResponse(InventoryBase):
    id: int
    sku_name: Optional[str] = None
    sku_code: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class InventoryLogBase(BaseModel):
    sku_id: int = Field(..., gt=0)
    change_type: str = Field(..., max_length=20)
    quantity_change: Decimal
    quantity_before: Decimal
    quantity_after: Decimal
    reference_type: Optional[str] = Field(None, max_length=50)
    reference_id: Optional[int] = None
    operator_id: Optional[int] = None
    remark: Optional[str] = None


class InventoryLogResponse(InventoryLogBase):
    id: int
    sku_name: Optional[str] = None
    operator_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

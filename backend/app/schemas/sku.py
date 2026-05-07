import re
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field, field_validator


class SKUBase(BaseModel):
    spu_name: str = Field(..., min_length=1, max_length=200)
    sku_code: str = Field(..., min_length=1, max_length=100)
    barcode: Optional[str] = Field(None, max_length=100)
    category_id: int = Field(..., gt=0)
    spec_json: Optional[dict[str, Any]] = None
    unit: str = Field(default="件", max_length=20)
    cost_price: float = Field(default=0, ge=0)
    sale_price: float = Field(default=0, ge=0)
    weight_kg: Optional[float] = Field(None, ge=0)
    description: Optional[str] = Field(None, max_length=2000)
    images: Optional[list[str]] = None
    is_active: bool = True

    @field_validator("sku_code")
    @classmethod
    def validate_sku_code(cls, v: str) -> str:
        v = v.strip().upper()
        if not re.match(r"^[A-Z0-9_-]+$", v):
            raise ValueError("SKU编码只能包含大写字母、数字、下划线和横线")
        return v

    @field_validator("spu_name")
    @classmethod
    def validate_spu_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("商品名称不能为空")
        return v

    @field_validator("barcode")
    @classmethod
    def validate_barcode(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip()
        if v and not re.match(r"^\d+$", v):
            raise ValueError("条形码只能包含数字")
        return v

    @field_validator("sale_price")
    @classmethod
    def validate_sale_price(cls, v: float, info) -> float:
        cost = info.data.get("cost_price", 0)
        if v < cost:
            raise ValueError("销售价不能低于成本价")
        return v


class SKUCreate(SKUBase):
    pass


class SKUUpdate(BaseModel):
    spu_name: Optional[str] = Field(None, min_length=1, max_length=200)
    sku_code: Optional[str] = Field(None, min_length=1, max_length=100)
    barcode: Optional[str] = Field(None, max_length=100)
    category_id: Optional[int] = Field(None, gt=0)
    spec_json: Optional[dict[str, Any]] = None
    unit: Optional[str] = Field(None, max_length=20)
    cost_price: Optional[float] = Field(None, ge=0)
    sale_price: Optional[float] = Field(None, ge=0)
    weight_kg: Optional[float] = Field(None, ge=0)
    description: Optional[str] = Field(None, max_length=2000)
    images: Optional[list[str]] = None
    is_active: Optional[bool] = None

    @field_validator("sku_code")
    @classmethod
    def validate_sku_code(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip().upper()
        if not re.match(r"^[A-Z0-9_-]+$", v):
            raise ValueError("SKU编码只能包含大写字母、数字、下划线和横线")
        return v

    @field_validator("barcode")
    @classmethod
    def validate_barcode(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip()
        if v and not re.match(r"^\d+$", v):
            raise ValueError("条形码只能包含数字")
        return v

    @field_validator("sale_price")
    @classmethod
    def validate_sale_price(cls, v: Optional[float], info) -> Optional[float]:
        if v is None:
            return v
        cost = info.data.get("cost_price")
        if cost is not None and v < cost:
            raise ValueError("销售价不能低于成本价")
        return v


class SKUResponse(SKUBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class SpecificationBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    code: str = Field(..., min_length=1, max_length=50)
    sort_order: int = Field(default=0, ge=0)
    is_active: bool = True


class SpecificationCreate(SpecificationBase):
    pass


class SpecificationUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    code: Optional[str] = Field(None, min_length=1, max_length=50)
    sort_order: Optional[int] = Field(None, ge=0)
    is_active: Optional[bool] = None


class SpecificationResponse(SpecificationBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

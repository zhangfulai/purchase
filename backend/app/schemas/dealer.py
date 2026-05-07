import re
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class DealerBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    code: str = Field(..., min_length=1, max_length=50)
    contact_name: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    cooperation_status: str = Field(default="active")
    credit_limit: Optional[float] = Field(None, ge=0)
    remark: Optional[str] = Field(None, max_length=1000)

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: str) -> str:
        v = v.strip().upper()
        if not re.match(r"^[A-Z0-9_-]+$", v):
            raise ValueError("经销商编码只能包含大写字母、数字、下划线和横线")
        return v

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("经销商名称不能为空")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip()
        if v and not re.match(r"^1[3-9]\d{9}$", v):
            raise ValueError("手机号格式不正确")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip()
        if v and not re.match(r"^[\w.-]+@[\w.-]+\.\w+$", v):
            raise ValueError("邮箱格式不正确")
        return v

    @field_validator("cooperation_status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        allowed = {"active", "suspended", "terminated"}
        if v not in allowed:
            raise ValueError(f"合作状态必须是以下之一: {', '.join(allowed)}")
        return v


class DealerCreate(DealerBase):
    pass


class DealerUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    code: Optional[str] = Field(None, min_length=1, max_length=50)
    contact_name: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    cooperation_status: Optional[str] = None
    credit_limit: Optional[float] = Field(None, ge=0)
    remark: Optional[str] = Field(None, max_length=1000)

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip().upper()
        if not re.match(r"^[A-Z0-9_-]+$", v):
            raise ValueError("经销商编码只能包含大写字母、数字、下划线和横线")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip()
        if v and not re.match(r"^1[3-9]\d{9}$", v):
            raise ValueError("手机号格式不正确")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip()
        if v and not re.match(r"^[\w.-]+@[\w.-]+\.\w+$", v):
            raise ValueError("邮箱格式不正确")
        return v

    @field_validator("cooperation_status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        allowed = {"active", "suspended", "terminated"}
        if v not in allowed:
            raise ValueError(f"合作状态必须是以下之一: {', '.join(allowed)}")
        return v


class DealerResponse(DealerBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

from datetime import timedelta
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import create_access_token, create_refresh_token, decode_token, verify_password
from app.core.response import success_response
from app.core.exceptions import UnauthorizedException
from app.schemas.auth import LoginRequest, LoginResponse, RefreshRequest
from app.models.user import User

router = APIRouter()
settings = get_settings()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        raise UnauthorizedException("无效的认证令牌")

    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedException("无效的认证令牌")

    user = db.query(User).filter(User.id == int(user_id), User.is_active == True).first()
    if not user:
        raise UnauthorizedException("用户不存在或已被禁用")

    return user


def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.post("/login", )
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)) -> Any:
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise UnauthorizedException("用户名或密码错误")

    if not user.is_active:
        raise UnauthorizedException("用户已被禁用")

    access_token = create_access_token(subject=user.id)
    refresh_token = create_refresh_token(subject=user.id)

    return success_response(data={
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "real_name": user.real_name,
            "role": user.role,
        }
    })


@router.post("/refresh", )
def refresh_token(request: RefreshRequest) -> Any:
    payload = decode_token(request.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise UnauthorizedException("无效的刷新令牌")

    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedException("无效的刷新令牌")

    access_token = create_access_token(subject=int(user_id))
    return success_response(data={"access_token": access_token, "token_type": "bearer"})


@router.get("/me", )
def get_me(current_user: User = Depends(get_current_active_user)) -> Any:
    return success_response(data={
        "id": current_user.id,
        "username": current_user.username,
        "real_name": current_user.real_name,
        "phone": current_user.phone,
        "email": current_user.email,
        "role": current_user.role,
    })

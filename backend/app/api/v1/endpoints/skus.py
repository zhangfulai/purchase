import os
import uuid
from typing import Any

from fastapi import APIRouter, Depends, UploadFile, File, Request
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.response import success_response
from app.core.exceptions import NotFoundException, BusinessException
from app.api.v1.endpoints.auth import get_current_active_user
from app.models.user import User
from app import crud
from app.schemas.sku import SKUCreate, SKUUpdate, SKUResponse

router = APIRouter()
settings = get_settings()

# File type signatures (magic bytes)
FILE_SIGNATURES = {
    b"\xff\xd8\xff": "image/jpeg",
    b"\x89\x50\x4e\x47": "image/png",
    b"\x47\x49\x46\x38": "image/gif",
    b"\x52\x49\x46\x46": "image/webp",  # RIFF header, followed by WEBP
}


@router.get("")
def list_skus(
    category_id: int | None = None,
    keyword: str | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    skus = crud.sku.get_skus(db, category_id=category_id, keyword=keyword, skip=skip, limit=limit)
    return success_response(data=[SKUResponse.model_validate(s) for s in skus])


@router.post("")
def create_sku(
    sku_in: SKUCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    if crud.sku.get_sku_by_code(db, sku_code=sku_in.sku_code):
        raise BusinessException("SKU编码已存在")
    sku = crud.sku.create_sku(db, sku_in)
    return success_response(data=SKUResponse.model_validate(sku))


@router.get("/{sku_id}")
def get_sku(
    sku_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    sku = crud.sku.get_sku(db, sku_id)
    if not sku:
        raise NotFoundException("SKU不存在")
    return success_response(data=SKUResponse.model_validate(sku))


@router.put("/{sku_id}")
def update_sku(
    sku_id: int,
    sku_in: SKUUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    sku = crud.sku.get_sku(db, sku_id)
    if not sku:
        raise NotFoundException("SKU不存在")
    if sku_in.sku_code and sku_in.sku_code != sku.sku_code:
        if crud.sku.get_sku_by_code(db, sku_code=sku_in.sku_code):
            raise BusinessException("SKU编码已存在")
    sku = crud.sku.update_sku(db, sku, sku_in)
    return success_response(data=SKUResponse.model_validate(sku))


@router.delete("/{sku_id}")
def delete_sku(
    sku_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    sku = crud.sku.get_sku(db, sku_id)
    if not sku:
        raise NotFoundException("SKU不存在")
    crud.sku.delete_sku(db, sku_id)
    return success_response()


def _detect_file_type(content: bytes) -> str | None:
    """Detect file type from magic bytes."""
    for sig, ftype in FILE_SIGNATURES.items():
        if content.startswith(sig):
            # WebP needs extra check: RIFF....WEBP
            if ftype == "image/webp" and len(content) >= 12:
                if content[8:12] == b"\x57\x45\x42\x50":
                    return ftype
                continue
            return ftype
    return None


@router.post("/upload")
def upload_sku_image(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    # Read file content
    content = file.file.read()

    # Check file size
    file_size = len(content)
    if file_size > settings.UPLOAD_MAX_SIZE:
        raise BusinessException(f"文件大小超过限制: {settings.UPLOAD_MAX_SIZE / 1024 / 1024:.0f}MB")

    # Validate file type by magic bytes (not trust content_type from client)
    detected_type = _detect_file_type(content)
    if detected_type not in settings.UPLOAD_ALLOWED_TYPES:
        raise BusinessException("不支持的文件类型，仅允许 JPG/PNG/GIF/WebP")

    # Determine extension from detected type
    ext_map = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/gif": ".gif",
        "image/webp": ".webp",
    }
    ext = ext_map.get(detected_type, ".jpg")
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(settings.UPLOAD_DIR, filename)

    with open(filepath, "wb") as f:
        f.write(content)

    # Return full URL
    base_url = str(request.base_url).rstrip("/")
    return success_response(data={"url": f"{base_url}/uploads/{filename}"})

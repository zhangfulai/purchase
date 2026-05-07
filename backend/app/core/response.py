from typing import Any, Generic, TypeVar

from fastapi.responses import JSONResponse
from pydantic import BaseModel

T = TypeVar("T")


class ResponseModel(BaseModel, Generic[T]):
    code: int = 200
    data: T | None = None
    message: str = "success"


def success_response(data: Any = None, message: str = "success", code: int = 200) -> ResponseModel:
    return ResponseModel(code=code, data=data, message=message)


def error_response(message: str = "error", code: int = 500, data: Any = None) -> JSONResponse:
    return JSONResponse(
        status_code=code,
        content={"code": code, "data": data, "message": message},
    )

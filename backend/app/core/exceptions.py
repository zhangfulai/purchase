from fastapi import Request
from fastapi.responses import JSONResponse

from app.core.response import error_response


class BusinessException(Exception):
    def __init__(self, message: str = "业务错误", code: int = 422):
        self.message = message
        self.code = code
        super().__init__(self.message)


class NotFoundException(BusinessException):
    def __init__(self, message: str = "资源不存在"):
        super().__init__(message=message, code=404)


class UnauthorizedException(BusinessException):
    def __init__(self, message: str = "未授权"):
        super().__init__(message=message, code=401)


class ForbiddenException(BusinessException):
    def __init__(self, message: str = "无权限"):
        super().__init__(message=message, code=403)


async def business_exception_handler(request: Request, exc: BusinessException) -> JSONResponse:
    return error_response(message=exc.message, code=exc.code)


async def general_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    return error_response(message="服务器内部错误", code=500)

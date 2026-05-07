from fastapi import APIRouter

from app.api.v1.endpoints import auth, categories, skus, dealers, inventory, specifications, purchases

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["认证"])
api_router.include_router(categories.router, prefix="/categories", tags=["品类管理"])
api_router.include_router(skus.router, prefix="/skus", tags=["SKU管理"])
api_router.include_router(dealers.router, prefix="/dealers", tags=["经销商管理"])
api_router.include_router(inventory.router, prefix="/inventory", tags=["库存管理"])
api_router.include_router(specifications.router, prefix="/specifications", tags=["规格管理"])
api_router.include_router(purchases.router, prefix="/purchases", tags=["采购管理"])

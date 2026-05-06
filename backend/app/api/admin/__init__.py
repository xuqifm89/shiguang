from fastapi import APIRouter
from app.api.admin.auth import router as auth_router
from app.api.admin.dashboard import router as dashboard_router
from app.api.admin.users import router as users_router
from app.api.admin.assets import router as assets_router
from app.api.admin.skills import router as skills_router
from app.api.admin.ai_monitor import router as ai_monitor_router
from app.api.admin.settings import router as settings_router

router = APIRouter(prefix="/admin", tags=["admin"])

router.include_router(auth_router)
router.include_router(dashboard_router)
router.include_router(users_router)
router.include_router(assets_router)
router.include_router(skills_router)
router.include_router(ai_monitor_router)
router.include_router(settings_router)

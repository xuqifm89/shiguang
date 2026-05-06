from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.config import get_settings
from app.core.skill_loader import get_skill_loader

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    import os
    demo_db = os.path.join(os.getcwd(), "demo.db")
    os.environ["DEMO_DB_PATH"] = demo_db
    try:
        from app.core.database import engine, Base
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        print("[拾光引擎] 数据库初始化成功")
    except Exception as e:
        print(f"[拾光引擎] 数据库不可用，运行在演示模式: {e}")
    loader = get_skill_loader()
    loader.load_all()
    print(f"[拾光引擎] 启动完成 — {len(loader.list_all())} 个 Skill 已加载")
    yield
    try:
        await engine.dispose()
    except Exception:
        pass


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="写作与视听的智能中枢，贯穿你的创作全流程",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

from app.api.routes.auth import router as auth_router
from app.api.routes.assets import router as assets_router
from app.api.routes.skills import router as skills_router
from app.api.routes.ai import router as ai_router
from app.api.routes.projects import router as projects_router
from app.api.routes.workflows import router as workflows_router
from app.api.admin import router as admin_router

app.include_router(auth_router, prefix="/api/v1")
app.include_router(assets_router, prefix="/api/v1")
app.include_router(skills_router, prefix="/api/v1")
app.include_router(ai_router, prefix="/api/v1")
app.include_router(projects_router, prefix="/api/v1")
app.include_router(workflows_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")


@app.get("/api/v1/health")
async def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }

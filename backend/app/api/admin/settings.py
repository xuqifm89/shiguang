from __future__ import annotations

from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.api.deps import get_admin_user
from app.models.user import User
from app.models.rbac import AuditLog
from app.schemas.admin import AuditLogResponse
from app.config import get_settings

router = APIRouter(prefix="/settings", tags=["admin-settings"])
settings = get_settings()


@router.get("/system", response_model=dict)
async def get_system_settings(
    admin: User = Depends(get_admin_user),
):
    return {
        "app_name": settings.APP_NAME,
        "app_version": settings.APP_VERSION,
        "debug": settings.DEBUG,
        "database_url": settings.DATABASE_URL.split("@")[-1] if "@" in settings.DATABASE_URL else "sqlite",
        "default_text_model": settings.DEFAULT_TEXT_MODEL,
        "default_image_model": settings.DEFAULT_IMAGE_MODEL,
        "jwt_expire_minutes": settings.JWT_EXPIRE_MINUTES,
    }


@router.get("/audit-logs", response_model=dict)
async def list_audit_logs(
    limit: int = 50,
    offset: int = 0,
    action: Optional[str] = None,
    module: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    query = select(AuditLog).order_by(AuditLog.created_at.desc())
    count_query = select(func.count()).select_from(AuditLog)
    if action:
        query = query.where(AuditLog.action == action)
        count_query = count_query.where(AuditLog.action == action)
    if module:
        query = query.where(AuditLog.module == module)
        count_query = count_query.where(AuditLog.module == module)
    total = (await db.execute(count_query)).scalar() or 0
    result = await db.execute(query.offset(offset).limit(limit))
    logs = [AuditLogResponse.model_validate(log) for log in result.scalars().all()]
    return {"items": logs, "total": total}


@router.post("/init-rbac", response_model=dict)
async def init_rbac_data(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    from app.models.rbac import Role, Permission, RolePermission

    existing_perms = (await db.execute(select(Permission))).scalars().all()
    if existing_perms:
        return {"message": "RBAC 数据已存在，跳过初始化", "permissions": len(existing_perms)}

    default_permissions = [
        ("user:read", "users", "查看用户列表"),
        ("user:write", "users", "编辑用户信息"),
        ("user:delete", "users", "删除用户"),
        ("asset:read", "assets", "查看所有资产"),
        ("asset:write", "assets", "编辑资产"),
        ("asset:delete", "assets", "删除资产"),
        ("skill:read", "skills", "查看技能配置"),
        ("skill:write", "skills", "编辑技能配置"),
        ("ai:read", "ai", "查看 AI 任务"),
        ("ai:write", "ai", "管理 AI 任务"),
        ("settings:read", "settings", "查看系统设置"),
        ("settings:write", "settings", "修改系统设置"),
    ]

    perm_objs = []
    for code, module, desc in default_permissions:
        p = Permission(code=code, module=module, description=desc)
        db.add(p)
        perm_objs.append(p)
    await db.flush()

    admin_role = Role(name="admin", description="管理员，拥有所有权限")
    admin_role.permissions = list(perm_objs)
    db.add(admin_role)

    editor_role = Role(name="editor", description="运营编辑，可管理资产和内容")
    editor_role.permissions = [p for p in perm_objs if p.code in (
        "user:read", "asset:read", "asset:write", "asset:delete",
        "skill:read", "ai:read",
    )]
    db.add(editor_role)

    viewer_role = Role(name="viewer", description="只读查看者")
    viewer_role.permissions = [p for p in perm_objs if p.code.endswith(":read")]
    db.add(viewer_role)

    await db.flush()

    return {
        "message": "RBAC 数据初始化完成",
        "permissions": len(perm_objs),
        "roles": ["admin", "editor", "viewer"],
    }

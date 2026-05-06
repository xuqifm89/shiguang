from __future__ import annotations

import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.api.deps import get_admin_user, require_permissions, create_audit_log
from app.core.security import hash_password
from app.models.user import User
from app.models.rbac import Role, Permission
from app.schemas.admin import (
    AdminUserResponse, AdminUserUpdate, AdminUserCreate, AdminPasswordReset,
    RoleResponse, RoleCreate, RoleUpdate, PermissionResponse,
)

router = APIRouter(prefix="/users", tags=["admin-users"])


_USER_QUERY = select(User).options(selectinload(User.role))


@router.get("", response_model=dict)
async def list_users(
    search: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    role_id: Optional[str] = Query(None),
    limit: int = Query(default=20, le=100),
    offset: int = Query(default=0),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:read")),
):
    query = select(User).where(User.user_type == "client")
    count_query = select(func.count()).select_from(User).where(User.user_type == "client")

    if search:
        filter_cond = or_(
            User.email.contains(search),
            User.username.contains(search),
            User.display_name.contains(search),
        )
        query = query.where(filter_cond)
        count_query = count_query.where(filter_cond)
    if is_active is not None:
        query = query.where(User.is_active == is_active)
        count_query = count_query.where(User.is_active == is_active)
    if role_id:
        query = query.where(User.role_id == role_id)
        count_query = count_query.where(User.role_id == role_id)

    total = (await db.execute(count_query)).scalar() or 0
    query = query.order_by(User.created_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query.options(selectinload(User.role)))

    users = []
    for u in result.scalars().all():
        users.append(AdminUserResponse(
            id=u.id,
            email=u.email,
            username=u.username,
            display_name=u.display_name,
            avatar_url=u.avatar_url,
            user_type=u.user_type,
            is_active=u.is_active,
            is_superuser=u.is_superuser,
            role_id=u.role_id,
            role_name=u.role.name if u.role else None,
            quota_limit=u.quota_limit,
            quota_used=u.quota_used,
            created_at=u.created_at,
            updated_at=u.updated_at,
        ))

    return {"items": users, "total": total}


@router.post("", response_model=AdminUserResponse, status_code=201)
async def create_user(
    data: AdminUserCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:write")),
):
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="该邮箱已注册")
    existing = await db.execute(select(User).where(User.username == data.username))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="该用户名已存在")

    user = User(
        email=data.email,
        username=data.username,
        display_name=data.display_name or data.username,
        hashed_password=hash_password(data.password),
        user_type="client",
        is_active=True,
        is_superuser=data.is_superuser,
        role_id=data.role_id,
    )
    db.add(user)
    await db.flush()
    result = await db.execute(_USER_QUERY.where(User.id == str(user.id)))
    user = result.scalar_one()

    await create_audit_log(
        db, admin.id, "create_user", "users",
        target_id=str(user.id),
        detail=f"创建用户 {user.email}",
        request=request,
    )

    return AdminUserResponse(
        id=user.id,
        email=user.email,
        username=user.username,
        display_name=user.display_name,
        avatar_url=user.avatar_url,
        user_type=user.user_type,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        role_id=user.role_id,
        role_name=user.role.name if user.role else None,
        quota_limit=user.quota_limit,
        quota_used=user.quota_used,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


@router.post("/{user_id}/reset-password", response_model=dict)
async def reset_user_password(
    user_id: uuid.UUID,
    data: AdminPasswordReset,
    request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:write")),
):
    result = await db.execute(select(User).where(User.id == str(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    user.hashed_password = hash_password(data.new_password)
    await create_audit_log(
        db, admin.id, "reset_password", "users",
        target_id=str(user_id),
        detail=f"重置用户 {user.email} 的密码",
        request=request,
    )
    await db.flush()
    return {"message": "密码重置成功"}


@router.get("/{user_id}", response_model=AdminUserResponse)
async def get_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:read")),
):
    result = await db.execute(_USER_QUERY.where(User.id == str(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    return AdminUserResponse(
        id=user.id,
        email=user.email,
        username=user.username,
        display_name=user.display_name,
        avatar_url=user.avatar_url,
        user_type=user.user_type,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        role_id=user.role_id,
        role_name=user.role.name if user.role else None,
        quota_limit=user.quota_limit,
        quota_used=user.quota_used,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


@router.patch("/{user_id}", response_model=AdminUserResponse)
async def update_user(
    user_id: uuid.UUID,
    data: AdminUserUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:write")),
):
    result = await db.execute(_USER_QUERY.where(User.id == str(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    update_data = data.model_dump(exclude_unset=True)
    changes_desc = []
    for key, value in update_data.items():
        old_value = getattr(user, key)
        setattr(user, key, value)
        changes_desc.append(f"{key}: {old_value} → {value}")

    await create_audit_log(
        db, admin.id, "update_user", "users",
        target_id=str(user_id),
        detail=f"修改用户 {user.email}: {', '.join(changes_desc)}",
        request=request,
    )

    await db.flush()
    result = await db.execute(_USER_QUERY.where(User.id == str(user_id)))
    user = result.scalar_one()
    return AdminUserResponse(
        id=user.id,
        email=user.email,
        username=user.username,
        display_name=user.display_name,
        avatar_url=user.avatar_url,
        user_type=user.user_type,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        role_id=user.role_id,
        role_name=user.role.name if user.role else None,
        quota_limit=user.quota_limit,
        quota_used=user.quota_used,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


@router.delete("/{user_id}", status_code=204)
async def delete_user(
    user_id: uuid.UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:delete")),
):
    result = await db.execute(select(User).where(User.id == str(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    if str(user.id) == str(admin.id):
        raise HTTPException(status_code=400, detail="不能删除自己")

    await create_audit_log(
        db, admin.id, "delete_user", "users",
        target_id=str(user_id),
        detail=f"删除用户 {user.email}",
        request=request,
    )
    await db.delete(user)


@router.get("/roles/all", response_model=list[RoleResponse])
async def list_roles(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:read")),
):
    result = await db.execute(select(Role).order_by(Role.name))
    return [RoleResponse.model_validate(r) for r in result.scalars().all()]


@router.post("/roles", response_model=RoleResponse, status_code=201)
async def create_role(
    data: RoleCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:write")),
):
    existing = await db.execute(select(Role).where(Role.name == data.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="角色名称已存在")

    role = Role(name=data.name, description=data.description)
    if data.permission_ids:
        perms_result = await db.execute(select(Permission).where(Permission.id.in_(data.permission_ids)))
        role.permissions = list(perms_result.scalars().all())

    db.add(role)
    await db.flush()
    await db.refresh(role)

    await create_audit_log(
        db, admin.id, "create_role", "users",
        target_id=str(role.id),
        detail=f"创建角色 {role.name}",
        request=request,
    )
    return RoleResponse.model_validate(role)


@router.patch("/roles/{role_id}", response_model=RoleResponse)
async def update_role(
    role_id: uuid.UUID,
    data: RoleUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:write")),
):
    result = await db.execute(select(Role).where(Role.id == str(role_id)))
    role = result.scalar_one_or_none()
    if not role:
        raise HTTPException(status_code=404, detail="角色不存在")

    update_data = data.model_dump(exclude_unset=True)
    permission_ids = update_data.pop("permission_ids", None)

    for key, value in update_data.items():
        setattr(role, key, value)

    if permission_ids is not None:
        perms_result = await db.execute(select(Permission).where(Permission.id.in_(permission_ids)))
        role.permissions = list(perms_result.scalars().all())

    await db.flush()
    await db.refresh(role)

    await create_audit_log(
        db, admin.id, "update_role", "users",
        target_id=str(role_id),
        detail=f"更新角色 {role.name}",
        request=request,
    )
    return RoleResponse.model_validate(role)


@router.get("/permissions/all", response_model=list[PermissionResponse])
async def list_permissions(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("user:read")),
):
    result = await db.execute(select(Permission).order_by(Permission.module, Permission.code))
    return [PermissionResponse.model_validate(p) for p in result.scalars().all()]

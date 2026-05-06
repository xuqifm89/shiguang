from __future__ import annotations

import uuid
from typing import Optional
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import get_settings
from app.core.database import get_db
from app.models.user import User
from app.models.rbac import AuditLog

settings = get_settings()
security = HTTPBearer()


async def get_current_user(
    db: AsyncSession = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> User:
    token = credentials.credentials
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="无效的认证凭据")
    except JWTError:
        raise HTTPException(status_code=401, detail="认证凭据已过期或无效")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="用户不存在")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="账号已被禁用")
    return user


async def get_admin_user(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.is_superuser:
        return current_user
    if current_user.role and current_user.role.name == "admin":
        return current_user
    raise HTTPException(status_code=403, detail="需要管理员权限")


def require_permissions(*permission_codes: str):
    async def _check(current_user: User = Depends(get_admin_user)):
        if current_user.is_superuser:
            return current_user
        if not current_user.role:
            raise HTTPException(status_code=403, detail="用户未分配角色")
        user_perms = {p.code for p in current_user.role.permissions}
        missing = set(permission_codes) - user_perms
        if missing:
            raise HTTPException(status_code=403, detail=f"缺少权限: {', '.join(missing)}")
        return current_user
    return _check


async def create_audit_log(
    db: AsyncSession,
    user_id: str,
    action: str,
    module: str,
    target_id: Optional[str] = None,
    detail: str = "",
    request: Optional[Request] = None,
) -> AuditLog:
    ip_address = None
    if request:
        ip_address = request.client.host if request.client else None
    log = AuditLog(
        user_id=user_id,
        action=action,
        module=module,
        target_id=target_id,
        detail=detail,
        ip_address=ip_address,
    )
    db.add(log)
    await db.flush()
    return log

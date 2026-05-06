from __future__ import annotations

import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.api.deps import get_admin_user, require_permissions, create_audit_log
from app.models.user import User
from app.models.asset import Asset
from app.schemas.admin import AdminAssetResponse

router = APIRouter(prefix="/assets", tags=["admin-assets"])

_ASSET_QUERY = select(Asset).options(selectinload(Asset.owner))


@router.get("", response_model=dict)
async def list_all_assets(
    search: Optional[str] = Query(None),
    asset_type: Optional[str] = Query(None),
    owner_id: Optional[str] = Query(None),
    is_public: Optional[bool] = Query(None),
    limit: int = Query(default=20, le=100),
    offset: int = Query(default=0),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("asset:read")),
):
    query = select(Asset)
    count_query = select(func.count()).select_from(Asset)

    if search:
        query = query.where(Asset.title.contains(search))
        count_query = count_query.where(Asset.title.contains(search))
    if asset_type:
        query = query.where(Asset.asset_type == asset_type)
        count_query = count_query.where(Asset.asset_type == asset_type)
    if owner_id:
        query = query.where(Asset.owner_id == owner_id)
        count_query = count_query.where(Asset.owner_id == owner_id)
    if is_public is not None:
        query = query.where(Asset.is_public == is_public)
        count_query = count_query.where(Asset.is_public == is_public)

    total = (await db.execute(count_query)).scalar() or 0
    query = query.order_by(Asset.created_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query.options(selectinload(Asset.owner)))

    assets = []
    for a in result.scalars().all():
        owner_email = None
        if a.owner:
            owner_email = a.owner.email
        assets.append(AdminAssetResponse(
            id=a.id,
            owner_id=a.owner_id,
            owner_email=owner_email,
            title=a.title,
            asset_type=a.asset_type,
            source=a.source,
            is_public=a.is_public,
            created_at=a.created_at,
            updated_at=a.updated_at,
        ))

    return {"items": assets, "total": total}


@router.get("/{asset_id}", response_model=AdminAssetResponse)
async def get_asset_admin(
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("asset:read")),
):
    result = await db.execute(_ASSET_QUERY.where(Asset.id == str(asset_id)))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    owner_email = asset.owner.email if asset.owner else None
    return AdminAssetResponse(
        id=asset.id,
        owner_id=asset.owner_id,
        owner_email=owner_email,
        title=asset.title,
        asset_type=asset.asset_type,
        source=asset.source,
        is_public=asset.is_public,
        created_at=asset.created_at,
        updated_at=asset.updated_at,
    )


@router.patch("/{asset_id}", response_model=AdminAssetResponse)
async def update_asset_admin(
    asset_id: uuid.UUID,
    is_public: Optional[bool] = None,
    request: Request = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("asset:write")),
):
    result = await db.execute(_ASSET_QUERY.where(Asset.id == str(asset_id)))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")

    if is_public is not None:
        asset.is_public = is_public

    await create_audit_log(
        db, admin.id, "update_asset", "assets",
        target_id=str(asset_id),
        detail=f"管理员修改资产 {asset.title}",
        request=request,
    )
    await db.flush()
    await db.refresh(asset)

    owner_email = asset.owner.email if asset.owner else None
    return AdminAssetResponse(
        id=asset.id,
        owner_id=asset.owner_id,
        owner_email=owner_email,
        title=asset.title,
        asset_type=asset.asset_type,
        source=asset.source,
        is_public=asset.is_public,
        created_at=asset.created_at,
        updated_at=asset.updated_at,
    )


@router.delete("/{asset_id}", status_code=204)
async def delete_asset_admin(
    asset_id: uuid.UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_permissions("asset:delete")),
):
    result = await db.execute(_ASSET_QUERY.where(Asset.id == str(asset_id)))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")

    await create_audit_log(
        db, admin.id, "delete_asset", "assets",
        target_id=str(asset_id),
        detail=f"管理员删除资产 {asset.title}",
        request=request,
    )
    await db.delete(asset)

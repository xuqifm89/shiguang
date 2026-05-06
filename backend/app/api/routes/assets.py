from __future__ import annotations
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.project import Project, ProjectAsset
from app.schemas.asset import (
    AssetCreate, AssetUpdate, AssetResponse, AssetRelationResponse, AssetSearchRequest,
)
from app.services.asset_service import AssetService
from sqlalchemy import select

router = APIRouter(prefix="/assets", tags=["assets"])


@router.post("", response_model=AssetResponse, status_code=201)
async def create_asset(
    data: AssetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AssetService(db)
    asset = await service.create_asset(current_user.id, data)
    await db.refresh(asset)

    if data.project_id:
        proj_result = await db.execute(select(Project).where(Project.id == str(data.project_id)))
        if proj_result.scalar_one_or_none():
            link = ProjectAsset(project_id=str(data.project_id), asset_id=str(asset.id), role="member")
            db.add(link)
            await db.flush()

    return AssetResponse.model_validate(asset)


@router.get("", response_model=list[AssetResponse])
async def list_assets(
    query: Optional[str] = Query(None),
    asset_type: Optional[str] = Query(None),
    project_id: Optional[str] = Query(None),
    limit: int = Query(default=100, le=100),
    offset: int = Query(default=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AssetService(db)

    if project_id:
        stmt = (
            select(ProjectAsset).where(ProjectAsset.project_id == str(project_id))
        )
        pa_result = await db.execute(stmt)
        pa_list = pa_result.scalars().all()
        asset_ids = [pa.asset_id for pa in pa_list]
        if not asset_ids:
            return []
        from app.models.asset import Asset
        asset_stmt = select(Asset).where(
            Asset.id.in_(asset_ids),
            Asset.owner_id == current_user.id,
        )
        if asset_type:
            asset_stmt = asset_stmt.where(Asset.asset_type == asset_type)
        asset_stmt = asset_stmt.offset(offset).limit(limit)
        result = await db.execute(asset_stmt)
        assets = result.scalars().all()
        return [AssetResponse.model_validate(a) for a in assets]

    params = AssetSearchRequest(query=query, asset_type=asset_type, limit=limit, offset=offset)
    assets = await service.search_assets(current_user.id, params)
    return [AssetResponse.model_validate(a) for a in assets]


@router.get("/{asset_id}", response_model=AssetResponse)
async def get_asset(
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AssetService(db)
    asset = await service.get_asset(asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    if str(asset.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权访问该资产")
    return AssetResponse.model_validate(asset)


@router.patch("/{asset_id}", response_model=AssetResponse)
async def update_asset(
    asset_id: uuid.UUID,
    data: AssetUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AssetService(db)
    asset = await service.get_asset(asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    if str(asset.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权修改该资产")
    asset = await service.update_asset(asset_id, data)
    return AssetResponse.model_validate(asset)


@router.delete("/{asset_id}", status_code=204)
async def delete_asset(
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AssetService(db)
    asset = await service.get_asset(asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    if str(asset.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权删除该资产")
    await service.delete_asset(asset_id)


@router.get("/{asset_id}/relations")
async def get_relations(
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AssetService(db)
    relations = await service.get_asset_relations(asset_id)
    return relations

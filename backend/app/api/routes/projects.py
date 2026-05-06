from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.project import Project, ProjectAsset
from app.models.asset import Asset
from app.models.user import User
from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
)

router = APIRouter(prefix="/projects", tags=["projects"])


@router.post("", response_model=ProjectResponse, status_code=201)
async def create_project(
    data: ProjectCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = Project(
        owner_id=current_user.id,
        title=data.title,
        description=data.description,
        project_type=data.project_type,
        extra_metadata=data.metadata or {},
        status="active",
    )
    db.add(project)
    await db.flush()
    await db.refresh(project)
    return ProjectResponse.model_validate(project)


@router.get("", response_model=list[ProjectResponse])
async def list_projects(
    status: Optional[str] = Query(None),
    project_type: Optional[str] = Query(None),
    limit: int = Query(default=20, le=100),
    offset: int = Query(default=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Project).where(Project.owner_id == current_user.id)
    if status:
        query = query.where(Project.status == status)
    if project_type:
        query = query.where(Project.project_type == project_type)
    query = query.order_by(Project.updated_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    return [ProjectResponse.model_validate(p) for p in result.scalars().all()]


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Project).where(Project.id == str(project_id)))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    if str(project.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权访问该项目")
    return ProjectResponse.model_validate(project)


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: uuid.UUID,
    data: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Project).where(Project.id == str(project_id)))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    if str(project.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权修改该项目")
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if key == "metadata":
            project.extra_metadata = value
        else:
            setattr(project, key, value)
    await db.flush()
    await db.refresh(project)
    return ProjectResponse.model_validate(project)


@router.delete("/{project_id}", status_code=204)
async def delete_project(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Project).where(Project.id == str(project_id)))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    if str(project.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权删除该项目")

    pa_result = await db.execute(
        select(ProjectAsset).where(ProjectAsset.project_id == str(project_id))
    )
    for pa in pa_result.scalars().all():
        await db.delete(pa)
    await db.delete(project)


@router.get("/{project_id}/assets")
async def list_project_assets(
    project_id: uuid.UUID,
    limit: int = Query(default=50, le=200),
    offset: int = Query(default=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj_result = await db.execute(select(Project).where(Project.id == str(project_id)))
    project = proj_result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    if str(project.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权访问该项目")

    query = (
        select(Asset)
        .join(ProjectAsset, ProjectAsset.asset_id == Asset.id)
        .where(ProjectAsset.project_id == str(project_id))
        .order_by(Asset.updated_at.desc())
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(query)
    assets = result.scalars().all()

    count_q = (
        select(func.count())
        .select_from(ProjectAsset)
        .where(ProjectAsset.project_id == str(project_id))
    )
    total = (await db.execute(count_q)).scalar() or 0

    from app.schemas.asset import AssetResponse
    return {
        "items": [AssetResponse.model_validate(a) for a in assets],
        "total": total,
        "project_id": str(project_id),
    }


@router.post("/{project_id}/assets/{asset_id}")
async def add_asset_to_project(
    project_id: uuid.UUID,
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj_result = await db.execute(select(Project).where(Project.id == str(project_id)))
    project = proj_result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    if str(project.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权操作该项目")

    ast_result = await db.execute(select(Asset).where(Asset.id == str(asset_id)))
    if not ast_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="资产不存在")

    existing = await db.execute(
        select(ProjectAsset).where(
            ProjectAsset.project_id == str(project_id),
            ProjectAsset.asset_id == str(asset_id),
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="资产已在该项目中")

    link = ProjectAsset(project_id=str(project_id), asset_id=str(asset_id), role="member")
    db.add(link)
    await db.flush()
    return {"message": "资产已添加到项目"}


@router.delete("/{project_id}/assets/{asset_id}")
async def remove_asset_from_project(
    project_id: uuid.UUID,
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj_result = await db.execute(select(Project).where(Project.id == str(project_id)))
    project = proj_result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    if str(project.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权操作该项目")

    result = await db.execute(
        select(ProjectAsset).where(
            ProjectAsset.project_id == str(project_id),
            ProjectAsset.asset_id == str(asset_id),
        )
    )
    pa = result.scalar_one_or_none()
    if not pa:
        raise HTTPException(status_code=404, detail="关联不存在")
    await db.delete(pa)

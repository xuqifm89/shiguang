from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.api.deps import get_admin_user
from app.models.user import User
from app.models.asset import Asset
from app.models.project import Project
from app.models.ai_task import AITask
from app.models.skill import SkillUsage
from app.schemas.admin import DashboardStats, AdminUserResponse, AdminAITaskResponse

router = APIRouter(prefix="/dashboard", tags=["admin-dashboard"])


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    total_users = (await db.execute(select(func.count()).select_from(User).where(User.user_type == "client"))).scalar() or 0
    active_users = (await db.execute(select(func.count()).select_from(User).where(User.is_active == True, User.user_type == "client"))).scalar() or 0
    total_assets = (await db.execute(select(func.count()).select_from(Asset))).scalar() or 0
    total_projects = (await db.execute(select(func.count()).select_from(Project))).scalar() or 0
    total_ai_tasks = (await db.execute(select(func.count()).select_from(AITask))).scalar() or 0
    pending_ai_tasks = (await db.execute(select(func.count()).select_from(AITask).where(AITask.status == "pending"))).scalar() or 0
    total_skill_invocations = (await db.execute(select(func.count()).select_from(SkillUsage))).scalar() or 0

    assets_by_type_result = await db.execute(
        select(Asset.asset_type, func.count()).group_by(Asset.asset_type)
    )
    assets_by_type = {row[0]: row[1] for row in assets_by_type_result.all()}

    recent_users_result = await db.execute(
        select(User).options(selectinload(User.role)).where(User.user_type == "client").order_by(User.created_at.desc()).limit(5)
    )
    recent_users = [AdminUserResponse(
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
    ) for u in recent_users_result.scalars().all()]

    recent_tasks_result = await db.execute(
        select(AITask).order_by(AITask.created_at.desc()).limit(5)
    )
    recent_tasks = [AdminAITaskResponse.model_validate(t) for t in recent_tasks_result.scalars().all()]

    return DashboardStats(
        total_users=total_users,
        active_users=active_users,
        total_assets=total_assets,
        total_projects=total_projects,
        total_ai_tasks=total_ai_tasks,
        pending_ai_tasks=pending_ai_tasks,
        total_skill_invocations=total_skill_invocations,
        assets_by_type=assets_by_type,
        recent_users=recent_users,
        recent_tasks=recent_tasks,
    )

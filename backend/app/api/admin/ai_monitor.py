from __future__ import annotations

import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.api.deps import get_admin_user
from app.models.user import User
from app.models.ai_task import AITask
from app.schemas.admin import AdminAITaskResponse

router = APIRouter(prefix="/ai", tags=["admin-ai"])


@router.get("/tasks", response_model=dict)
async def list_all_tasks(
    status: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    model: Optional[str] = Query(None),
    limit: int = Query(default=20, le=100),
    offset: int = Query(default=0),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    query = select(AITask)
    count_query = select(func.count()).select_from(AITask)

    if status:
        query = query.where(AITask.status == status)
        count_query = count_query.where(AITask.status == status)
    if user_id:
        query = query.where(AITask.user_id == user_id)
        count_query = count_query.where(AITask.user_id == user_id)
    if model:
        query = query.where(AITask.model == model)
        count_query = count_query.where(AITask.model == model)

    total = (await db.execute(count_query)).scalar() or 0
    query = query.order_by(AITask.created_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query)

    tasks = []
    for t in result.scalars().all():
        user_email = None
        if hasattr(t, 'user') and t.user:
            user_email = t.user.email
        tasks.append(AdminAITaskResponse(
            id=t.id,
            user_id=t.user_id,
            user_email=user_email,
            skill_id=t.skill_id,
            model=t.model,
            status=t.status,
            tokens_input=t.tokens_input,
            tokens_output=t.tokens_output,
            duration_ms=t.duration_ms,
            error_message=t.error_message,
            created_at=t.created_at,
            completed_at=t.completed_at,
        ))

    return {"items": tasks, "total": total}


@router.get("/tasks/{task_id}", response_model=AdminAITaskResponse)
async def get_task_detail(
    task_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    result = await db.execute(select(AITask).where(AITask.id == str(task_id)))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    user_email = None
    if hasattr(task, 'user') and task.user:
        user_email = task.user.email
    return AdminAITaskResponse(
        id=task.id,
        user_id=task.user_id,
        user_email=user_email,
        skill_id=task.skill_id,
        model=task.model,
        status=task.status,
        tokens_input=task.tokens_input,
        tokens_output=task.tokens_output,
        duration_ms=task.duration_ms,
        error_message=task.error_message,
        created_at=task.created_at,
        completed_at=task.completed_at,
    )


@router.get("/stats", response_model=dict)
async def get_ai_stats(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    total = (await db.execute(select(func.count()).select_from(AITask))).scalar() or 0
    pending = (await db.execute(select(func.count()).select_from(AITask).where(AITask.status == "pending"))).scalar() or 0
    running = (await db.execute(select(func.count()).select_from(AITask).where(AITask.status == "running"))).scalar() or 0
    completed = (await db.execute(select(func.count()).select_from(AITask).where(AITask.status == "completed"))).scalar() or 0
    failed = (await db.execute(select(func.count()).select_from(AITask).where(AITask.status == "failed"))).scalar() or 0

    model_stats_result = await db.execute(
        select(AITask.model, func.count()).group_by(AITask.model)
    )
    model_stats = {row[0]: row[1] for row in model_stats_result.all()}

    return {
        "total": total,
        "by_status": {
            "pending": pending,
            "running": running,
            "completed": completed,
            "failed": failed,
        },
        "by_model": model_stats,
    }

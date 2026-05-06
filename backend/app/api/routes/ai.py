import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.ai_task import AITaskRequest, AITaskResponse
from app.services.ai_service import AIService

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/generate", response_model=AITaskResponse)
async def create_generation_task(
    request: AITaskRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ai_service = AIService(db)
    task = await ai_service.create_task(
        user_id=current_user.id,
        skill_id=request.skill_id,
        prompt_template=request.prompt_template,
        input_asset_ids=request.input_asset_ids,
        model=request.model,
        model_params=request.model_params,
        project_id=request.project_id,
        save_output=request.save_output,
    )
    return AITaskResponse.model_validate(task)


@router.get("/tasks/{task_id}", response_model=AITaskResponse)
async def get_task(
    task_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ai_service = AIService(db)
    task = await ai_service.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    if str(task.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权访问该任务")
    return AITaskResponse.model_validate(task)

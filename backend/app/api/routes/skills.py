from __future__ import annotations
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.deps import get_current_user
from app.core.skill_loader import get_skill_loader
from app.models.user import User
from app.schemas.skill import SkillResponse, SkillInvokeRequest, SkillInvokeResponse
from app.services.skill_service import SkillService

router = APIRouter(prefix="/skills", tags=["skills"])


@router.get("", response_model=list[SkillResponse])
async def list_skills(
    category: Optional[str] = Query(None, description="按分类筛选"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    skill_service = SkillService(db)
    skills = skill_service.list_skills(category)
    return [
        SkillResponse(
            skill_id=s.skill_id,
            name=s.name,
            category=s.category,
            description=s.description,
            version=s.version,
            input_schema=s.input_schema,
            output_schema=s.output_schema,
            model_preference=s.model_preference,
            default_params=s.default_params,
            is_active=True,
            is_builtin=s.is_builtin,
        )
        for s in skills
    ]


@router.get("/categories", response_model=list[str])
async def list_categories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    skill_service = SkillService(db)
    return skill_service.get_categories()


@router.get("/{skill_id}", response_model=SkillResponse)
async def get_skill(
    skill_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    skill_service = SkillService(db)
    skill = skill_service.get_skill(skill_id)
    if not skill:
        raise HTTPException(status_code=404, detail=f"Skill '{skill_id}' 不存在")
    return SkillResponse(
        skill_id=skill.skill_id,
        name=skill.name,
        category=skill.category,
        description=skill.description,
        version=skill.version,
        input_schema=skill.input_schema,
        output_schema=skill.output_schema,
        model_preference=skill.model_preference,
        default_params=skill.default_params,
        prompt_template={
            "system_prompt": skill.system_prompt,
            "user_prompt_template": skill.user_prompt_template,
        },
        is_active=True,
        is_builtin=skill.is_builtin,
    )


@router.post("/invoke", response_model=SkillInvokeResponse)
async def invoke_skill(
    request: SkillInvokeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    skill_service = SkillService(db)
    response = await skill_service.invoke_skill(current_user.id, request)
    return response


@router.post("/reload")
async def reload_skills(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    skill_service = SkillService(db)
    skill_service.reload_skills()
    return {"message": "Skills 热加载完成", "count": len(skill_service.list_skills())}

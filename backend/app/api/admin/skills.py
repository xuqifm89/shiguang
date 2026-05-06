from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.api.deps import get_admin_user
from app.models.user import User
from app.services.skill_service import SkillService

router = APIRouter(prefix="/skills", tags=["admin-skills"])


@router.get("")
async def list_skills_admin(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    skill_service = SkillService(db)
    skills = skill_service.list_skills()
    return [
        {
            "skill_id": s.skill_id,
            "name": s.name,
            "category": s.category,
            "description": s.description,
            "version": s.version,
            "is_builtin": s.is_builtin,
            "model_preference": s.model_preference,
        }
        for s in skills
    ]


@router.get("/{skill_id}")
async def get_skill_detail(
    skill_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    skill_service = SkillService(db)
    skills = skill_service.list_skills()
    for s in skills:
        if s.skill_id == skill_id:
            return {
                "skill_id": s.skill_id,
                "name": s.name,
                "category": s.category,
                "description": s.description,
                "version": s.version,
                "is_builtin": s.is_builtin,
                "model_preference": s.model_preference,
                "system_prompt": getattr(s, "system_prompt", None),
                "input_schema": getattr(s, "input_schema", None),
                "output_schema": getattr(s, "output_schema", None),
            }
    raise HTTPException(status_code=404, detail="技能不存在")


@router.post("/reload")
async def reload_skills_admin(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    skill_service = SkillService(db)
    skill_service.reload_skills()
    return {"message": "Skills 热加载完成", "count": len(skill_service.list_skills())}

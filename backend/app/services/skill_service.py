from __future__ import annotations
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.skill_loader import get_skill_loader, SkillDefinition
from app.schemas.skill import SkillInvokeRequest, SkillInvokeResponse
from app.services.ai_service import AIService


class SkillService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.loader = get_skill_loader()
        self.ai_service = AIService(db)

    def list_skills(self, category: Optional[str] = None) -> list[SkillDefinition]:
        if category:
            return self.loader.list_by_category(category)
        return self.loader.list_all()

    def get_skill(self, skill_id: str) -> SkillDefinition | None:
        return self.loader.get(skill_id)

    def get_categories(self) -> list[str]:
        return self.loader.get_categories()

    async def invoke_skill(
        self, user_id: uuid.UUID, request: SkillInvokeRequest
    ) -> SkillInvokeResponse:
        skill = self.loader.get(request.skill_id)
        if not skill:
            return SkillInvokeResponse(status="error", content=f"Skill '{request.skill_id}' not found")

        asset_contents: list[str] = []
        if request.input_asset_ids:
            from sqlalchemy import select
            from app.models.asset import Asset
            result = await self.db.execute(
                select(Asset).where(Asset.id.in_([str(aid) for aid in request.input_asset_ids]))
            )
            assets = result.scalars().all()
            for a in assets:
                if a.content:
                    asset_contents.append(f"[{a.title}]\n{a.content}")

        variables = request.variables
        if asset_contents:
            variables["asset_context"] = "\n\n---\n\n".join(asset_contents)

        prompt_data = {
            "system_prompt": skill.system_prompt,
            "user_prompt": skill.render_user_prompt(variables),
            "output_type": skill.output_type,
        }

        if asset_contents:
            prompt_data["user_prompt"] = (
                f"【参考素材】\n{variables.get('asset_context', '')}\n\n---\n\n"
                f"【任务】\n{prompt_data['user_prompt']}"
            )

        model = request.model or skill.model_preference
        model_params = {**skill.default_params, **request.model_params}

        task = await self.ai_service.create_task(
            user_id=user_id,
            skill_id=request.skill_id,
            prompt_template=prompt_data,
            input_asset_ids=request.input_asset_ids,
            model=model,
            model_params=model_params,
            project_id=request.project_id,
            save_output=request.save_output,
        )

        return SkillInvokeResponse(
            task_id=task.id,
            celery_task_id=task.celery_task_id,
            status="pending",
        )

    def reload_skills(self):
        from app.skills.registry import skill_registry
        skill_registry.reload()

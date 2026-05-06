from __future__ import annotations
import uuid
import time
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.ai_task import AITask
from app.models.asset import Asset, AssetSource, AssetType
from app.models.skill import SkillUsage
from app.config import get_settings
from app.core.celery_app import celery_app

settings = get_settings()


class AIService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_task(
        self,
        user_id: uuid.UUID,
        skill_id: Optional[str],
        prompt_template: Optional[dict],
        input_asset_ids: list[uuid.UUID],
        model: str,
        model_params: dict,
        project_id: Optional[uuid.UUID] = None,
        save_output: bool = True,
    ) -> AITask:
        task = AITask(
            user_id=user_id,
            skill_id=skill_id,
            prompt_template=prompt_template,
            input_assets=input_asset_ids,
            model=model,
            model_params=model_params,
            project_id=project_id,
            status="pending",
        )
        self.db.add(task)
        await self.db.flush()

        celery_task = run_ai_task.delay(str(task.id))
        task.celery_task_id = celery_task.id

        if skill_id:
            usage = SkillUsage(
                skill_id=skill_id,
                user_id=user_id,
                input_assets=input_asset_ids,
                model_used=model,
                status="pending",
            )
            self.db.add(usage)

        return task

    async def get_task(self, task_id: uuid.UUID) -> AITask | None:
        from sqlalchemy import select
        result = await self.db.execute(select(AITask).where(AITask.id == str(task_id)))
        return result.scalar_one_or_none()


@celery_app.task(bind=True, max_retries=3)
def run_ai_task(self, task_id: str):
    import asyncio
    from app.core.database import async_session_factory
    from sqlalchemy import select
    import litellm

    async def _run():
        async with async_session_factory() as db:
            result = await db.execute(select(AITask).where(AITask.id == task_id))
            task = result.scalar_one_or_none()
            if not task:
                return

            task.status = "processing"
            await db.commit()

            start_time = time.time()
            try:
                messages = _build_messages(task)
                model = task.model or settings.DEFAULT_TEXT_MODEL
                params = task.model_params or {}

                response = await litellm.acompletion(
                    model=model,
                    messages=messages,
                    api_key=settings.OPENAI_API_KEY,
                    **params,
                )

                content = response.choices[0].message.content
                tokens_input = response.usage.prompt_tokens if response.usage else 0
                tokens_output = response.usage.completion_tokens if response.usage else 0

                task.status = "completed"
                task.tokens_input = tokens_input
                task.tokens_output = tokens_output

                if task.input_assets and len(task.input_assets) > 0:
                    output_asset_type = _infer_output_asset_type(task)
                else:
                    output_asset_type = AssetType.TEXT

                output_asset = Asset(
                    owner_id=task.user_id,
                    title=f"AI 生成 - {task.skill_id or '自定义'}",
                    asset_type=output_asset_type,
                    source=AssetSource.AI_GENERATED,
                    content=content,
                    metadata={"ai_task_id": str(task.id), "model": model},
                )
                db.add(output_asset)
                await db.flush()
                task.output_asset_id = output_asset.id

            except Exception as e:
                task.status = "failed"
                task.error_message = str(e)
                if self.request.retries < self.max_retries:
                    raise self.retry(exc=e, countdown=60)

            finally:
                task.duration_ms = int((time.time() - start_time) * 1000)
                task.completed_at = None  # handled by DB
                await db.commit()

    asyncio.run(_run())


def _build_messages(task: AITask) -> list[dict]:
    messages = []
    if task.prompt_template:
        system_prompt = task.prompt_template.get("system_prompt")
        user_prompt = task.prompt_template.get("user_prompt", "")

        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": user_prompt})
    else:
        messages.append({"role": "user", "content": "请根据上下文生成内容"})

    return messages


def _infer_output_asset_type(task: AITask) -> AssetType:
    if task.prompt_template:
        output_type = task.prompt_template.get("output_type", "text")
        type_map = {
            "text": AssetType.TEXT,
            "image": AssetType.IMAGE,
            "audio": AssetType.AUDIO,
            "video": AssetType.VIDEO,
        }
        return type_map.get(output_type, AssetType.TEXT)
    return AssetType.TEXT

from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.workflow import WorkflowTemplate, WorkflowStep, ProjectWorkflowStep
from app.models.project import Project
from app.models.user import User
from app.schemas.workflow import (
    WorkflowTemplateCreate,
    WorkflowTemplateUpdate,
    WorkflowTemplateResponse,
    WorkflowStepResponse,
    ProjectWorkflowStepResponse,
    ProjectWorkflowStepUpdate,
    ProjectWorkflowSetup,
)

router = APIRouter(prefix="/workflows", tags=["workflows"])

WORKFLOW_NODE_CONFIG = {
    "初步创意": {"folder_type": "文档", "page_type": "single-text"},
    "世界设定": {"folder_type": "文档", "page_type": "single-text"},
    "剧情大纲": {"folder_type": "文档", "page_type": "single-text"},
    "人物角色": {"folder_type": "文档", "page_type": "single-text"},
    "剧情细纲": {"folder_type": "文档", "page_type": "single-text"},
    "剧情内容": {"folder_type": "文档", "page_type": "single-text"},
    "剧情拆解": {"folder_type": "文档", "page_type": "multi-text"},
    "音画提示词生成": {"folder_type": "文档", "page_type": "prompt-gen"},
    "场景图设计": {"folder_type": "图片", "page_type": "image-gen"},
    "角色图设计": {"folder_type": "图片", "page_type": "image-gen"},
    "道具图设计": {"folder_type": "图片", "page_type": "image-gen"},
    "角色音库设计": {"folder_type": "音频", "page_type": "audio-gen"},
    "分镜图生成": {"folder_type": "图片", "page_type": "image-gen"},
    "漫画生成": {"folder_type": "图片", "page_type": "image-gen"},
    "有声书配音": {"folder_type": "音频", "page_type": "audio-gen"},
    "视频生成": {"folder_type": "视频", "page_type": "video-gen"},
    "歌词生成": {"folder_type": "文档", "page_type": "single-text"},
    "音乐生成": {"folder_type": "音频", "page_type": "music-gen"},
    "数字人视频合成": {"folder_type": "视频", "page_type": "digital-human"},
}

DEFAULT_WORKFLOW_TEMPLATES = {
    "文学创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容"],
    "连载漫画": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "音画提示词生成", "场景图设计", "角色图设计", "分镜图生成", "漫画生成"],
    "有声书创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "角色音库设计", "有声书配音"],
    "影视创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "音画提示词生成", "场景图设计", "角色图设计", "道具图设计", "角色音库设计", "分镜图生成", "视频生成"],
    "音乐创作": ["初步创意", "歌词生成", "音乐生成"],
    "IP连载": ["初步创意", "剧情内容", "角色音库设计", "场景图设计", "数字人视频合成"],
}


async def _ensure_system_templates(db: AsyncSession):
    result = await db.execute(
        select(WorkflowTemplate).where(WorkflowTemplate.is_system == True)
    )
    existing = {t.category: t for t in result.scalars().all()}

    for category, step_names in DEFAULT_WORKFLOW_TEMPLATES.items():
        if category in existing:
            continue
        template = WorkflowTemplate(
            name=f"{category}默认流程",
            description=f"系统预设的{category}创作流程",
            category=category,
            is_system=True,
            is_public=True,
        )
        db.add(template)
        await db.flush()

        for order, step_name in enumerate(step_names, 1):
            config = WORKFLOW_NODE_CONFIG.get(step_name, {"folder_type": "文档", "page_type": "single-text"})
            step = WorkflowStep(
                template_id=template.id,
                step_name=step_name,
                step_order=order,
                folder_type=config["folder_type"],
                page_type=config["page_type"],
            )
            db.add(step)
    await db.flush()


@router.get("/nodes", response_model=dict)
async def list_workflow_nodes():
    return {
        "nodes": [
            {"name": name, "folder_type": cfg["folder_type"], "page_type": cfg["page_type"]}
            for name, cfg in WORKFLOW_NODE_CONFIG.items()
        ]
    }


@router.get("/defaults", response_model=dict)
async def list_default_workflows():
    result = {}
    for category, step_names in DEFAULT_WORKFLOW_TEMPLATES.items():
        result[category] = [
            {
                "step_name": name,
                "step_order": i + 1,
                "folder_type": WORKFLOW_NODE_CONFIG[name]["folder_type"],
                "page_type": WORKFLOW_NODE_CONFIG[name]["page_type"],
            }
            for i, name in enumerate(step_names)
        ]
    return result


@router.get("/templates", response_model=list[WorkflowTemplateResponse])
async def list_templates(
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _ensure_system_templates(db)
    query = select(WorkflowTemplate).where(
        (WorkflowTemplate.is_public == True) | (WorkflowTemplate.owner_id == current_user.id)
    )
    if category:
        query = query.where(WorkflowTemplate.category == category)
    query = query.order_by(WorkflowTemplate.is_system.desc(), WorkflowTemplate.updated_at.desc())
    result = await db.execute(query)
    return [WorkflowTemplateResponse.model_validate(t) for t in result.scalars().all()]


@router.get("/templates/{template_id}", response_model=WorkflowTemplateResponse)
async def get_template(
    template_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(WorkflowTemplate).where(WorkflowTemplate.id == str(template_id))
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=404, detail="流程模板不存在")
    return WorkflowTemplateResponse.model_validate(template)


@router.post("/templates", response_model=WorkflowTemplateResponse, status_code=201)
async def create_template(
    data: WorkflowTemplateCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = WorkflowTemplate(
        name=data.name,
        description=data.description,
        category=data.category,
        is_system=False,
        owner_id=current_user.id,
        is_public=data.is_public,
    )
    db.add(template)
    await db.flush()

    for step_data in data.steps:
        step = WorkflowStep(
            template_id=template.id,
            step_name=step_data.step_name,
            step_order=step_data.step_order,
            folder_type=step_data.folder_type,
            page_type=step_data.page_type,
        )
        db.add(step)
    await db.flush()
    await db.refresh(template)
    return WorkflowTemplateResponse.model_validate(template)


@router.patch("/templates/{template_id}", response_model=WorkflowTemplateResponse)
async def update_template(
    template_id: uuid.UUID,
    data: WorkflowTemplateUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(WorkflowTemplate).where(WorkflowTemplate.id == str(template_id))
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=404, detail="流程模板不存在")
    if template.is_system:
        raise HTTPException(status_code=400, detail="系统模板不可修改")
    if str(template.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权修改该模板")

    update_data = data.model_dump(exclude_unset=True)
    steps_data = update_data.pop("steps", None)

    for key, value in update_data.items():
        setattr(template, key, value)

    if steps_data is not None:
        old_steps = await db.execute(
            select(WorkflowStep).where(WorkflowStep.template_id == str(template_id))
        )
        for old_step in old_steps.scalars().all():
            await db.delete(old_step)
        await db.flush()

        for step_data in steps_data:
            step = WorkflowStep(
                template_id=template.id,
                step_name=step_data.step_name,
                step_order=step_data.step_order,
                folder_type=step_data.folder_type,
                page_type=step_data.page_type,
            )
            db.add(step)

    await db.flush()
    await db.refresh(template)
    return WorkflowTemplateResponse.model_validate(template)


@router.delete("/templates/{template_id}", status_code=204)
async def delete_template(
    template_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(WorkflowTemplate).where(WorkflowTemplate.id == str(template_id))
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=404, detail="流程模板不存在")
    if template.is_system:
        raise HTTPException(status_code=400, detail="系统模板不可删除")
    if str(template.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权删除该模板")
    await db.delete(template)


@router.post("/templates/{template_id}/clone", response_model=WorkflowTemplateResponse, status_code=201)
async def clone_template(
    template_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(WorkflowTemplate).where(WorkflowTemplate.id == str(template_id))
    )
    source = result.scalar_one_or_none()
    if not source:
        raise HTTPException(status_code=404, detail="流程模板不存在")

    new_template = WorkflowTemplate(
        name=f"{source.name} (副本)",
        description=source.description,
        category=source.category,
        is_system=False,
        owner_id=current_user.id,
        is_public=True,
    )
    db.add(new_template)
    await db.flush()

    for step in source.steps:
        new_step = WorkflowStep(
            template_id=new_template.id,
            step_name=step.step_name,
            step_order=step.step_order,
            folder_type=step.folder_type,
            page_type=step.page_type,
        )
        db.add(new_step)
    await db.flush()
    await db.refresh(new_template)
    return WorkflowTemplateResponse.model_validate(new_template)


@router.get("/projects/{project_id}/steps", response_model=list[ProjectWorkflowStepResponse])
async def get_project_workflow(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj_result = await db.execute(select(Project).where(Project.id == str(project_id)))
    project = proj_result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    if str(project.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权访问该项目")

    result = await db.execute(
        select(ProjectWorkflowStep)
        .where(ProjectWorkflowStep.project_id == str(project_id))
        .order_by(ProjectWorkflowStep.step_order)
    )
    return [ProjectWorkflowStepResponse.model_validate(s) for s in result.scalars().all()]


@router.post("/projects/{project_id}/steps", response_model=list[ProjectWorkflowStepResponse], status_code=201)
async def setup_project_workflow(
    project_id: uuid.UUID,
    data: ProjectWorkflowSetup,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj_result = await db.execute(select(Project).where(Project.id == str(project_id)))
    project = proj_result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    if str(project.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="无权操作该项目")

    existing = await db.execute(
        select(ProjectWorkflowStep).where(ProjectWorkflowStep.project_id == str(project_id))
    )
    for old_step in existing.scalars().all():
        await db.delete(old_step)
    await db.flush()

    new_steps = []
    for step_data in data.steps:
        step = ProjectWorkflowStep(
            project_id=str(project_id),
            template_id=data.template_id,
            step_name=step_data.step_name,
            step_order=step_data.step_order,
            folder_type=step_data.folder_type,
            page_type=step_data.page_type,
            status="pending",
        )
        db.add(step)
        new_steps.append(step)
    await db.flush()

    return [ProjectWorkflowStepResponse.model_validate(s) for s in new_steps]


@router.patch("/projects/{project_id}/steps/{step_id}", response_model=ProjectWorkflowStepResponse)
async def update_project_step(
    project_id: uuid.UUID,
    step_id: uuid.UUID,
    data: ProjectWorkflowStepUpdate,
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
        select(ProjectWorkflowStep).where(
            ProjectWorkflowStep.id == str(step_id),
            ProjectWorkflowStep.project_id == str(project_id),
        )
    )
    step = result.scalar_one_or_none()
    if not step:
        raise HTTPException(status_code=404, detail="步骤不存在")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(step, key, value)
    await db.flush()
    await db.refresh(step)
    return ProjectWorkflowStepResponse.model_validate(step)

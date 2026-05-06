from typing import Optional
import uuid
from datetime import datetime
from pydantic import BaseModel, Field


class SkillResponse(BaseModel):
    id: Optional[uuid.UUID] = None
    skill_id: str
    name: str
    category: str
    description: Optional[str] = None
    version: str = "1.0.0"
    input_schema: Optional[dict] = None
    output_schema: Optional[dict] = None
    model_preference: Optional[str] = None
    default_params: Optional[dict] = None
    prompt_template: Optional[dict] = None
    is_active: bool = True
    is_builtin: bool = True

    model_config = {"from_attributes": True}


class SkillInvokeRequest(BaseModel):
    skill_id: str
    variables: dict = Field(default_factory=dict)
    input_asset_ids: list[uuid.UUID] = Field(default_factory=list)
    model: Optional[str] = None
    model_params: dict = Field(default_factory=dict)
    project_id: Optional[uuid.UUID] = None
    save_output: bool = True


class SkillInvokeResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    celery_task_id: Optional[str] = None
    status: str
    output_asset_id: Optional[uuid.UUID] = None
    content: Optional[str] = None

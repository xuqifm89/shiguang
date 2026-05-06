from typing import Optional
import uuid
from datetime import datetime
from pydantic import BaseModel, Field


class WorkflowStepCreate(BaseModel):
    step_name: str = Field(min_length=1, max_length=100)
    step_order: int = Field(ge=1)
    folder_type: str = Field(min_length=1, max_length=50)
    page_type: str = Field(min_length=1, max_length=100)


class WorkflowStepResponse(BaseModel):
    id: uuid.UUID
    template_id: uuid.UUID
    step_name: str
    step_order: int
    folder_type: str
    page_type: str
    created_at: datetime

    model_config = {"from_attributes": True}


class WorkflowTemplateCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None
    category: Optional[str] = None
    is_public: bool = True
    steps: list[WorkflowStepCreate] = Field(min_length=1)


class WorkflowTemplateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    category: Optional[str] = None
    is_public: Optional[bool] = None
    steps: Optional[list[WorkflowStepCreate]] = None


class WorkflowTemplateResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    is_system: bool
    owner_id: Optional[uuid.UUID] = None
    is_public: bool
    steps: list[WorkflowStepResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ProjectWorkflowStepResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    template_id: Optional[uuid.UUID] = None
    step_name: str
    step_order: int
    folder_type: str
    page_type: str
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ProjectWorkflowStepUpdate(BaseModel):
    status: Optional[str] = Field(default=None, pattern="^(pending|in_progress|completed)$")


class ProjectWorkflowSetup(BaseModel):
    template_id: Optional[str] = None
    steps: list[WorkflowStepCreate] = Field(min_length=1)

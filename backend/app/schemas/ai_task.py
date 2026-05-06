from typing import Optional
import uuid
from datetime import datetime
from pydantic import BaseModel, Field


class AITaskRequest(BaseModel):
    skill_id: Optional[str] = None
    prompt_template: Optional[dict] = None
    input_asset_ids: list[uuid.UUID] = Field(default_factory=list)
    model: str
    model_params: dict = Field(default_factory=dict)
    project_id: Optional[uuid.UUID] = None
    save_output: bool = True


class AITaskResponse(BaseModel):
    id: uuid.UUID
    skill_id: Optional[str] = None
    model: str
    status: str
    output_asset_id: Optional[uuid.UUID] = None
    tokens_input: Optional[int] = None
    tokens_output: Optional[int] = None
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}

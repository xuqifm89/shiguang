from __future__ import annotations
from typing import Optional
import uuid
import json
from datetime import datetime
from sqlalchemy import String, Text, DateTime, ForeignKey, Integer, func
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base


class AITask(Base):
    __tablename__ = "ai_tasks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    skill_id: Mapped[Optional[str]] = mapped_column(String(255), index=True)
    prompt_template_json: Mapped[Optional[str]] = mapped_column("prompt_template", Text, default="{}")
    input_assets_json: Mapped[Optional[str]] = mapped_column("input_assets", Text, default="[]")
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    model_params_json: Mapped[Optional[str]] = mapped_column("model_params", Text, default="{}")
    output_asset_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("assets.id"))
    project_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("projects.id"))
    status: Mapped[str] = mapped_column(String(50), default="pending", index=True)
    tokens_input: Mapped[Optional[int]] = mapped_column(Integer)
    tokens_output: Mapped[Optional[int]] = mapped_column(Integer)
    duration_ms: Mapped[Optional[int]] = mapped_column(Integer)
    error_message: Mapped[Optional[str]] = mapped_column(Text)
    celery_task_id: Mapped[Optional[str]] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime)

    @property
    def prompt_template(self) -> Optional[dict]:
        try:
            return json.loads(self.prompt_template_json) if self.prompt_template_json else None
        except (json.JSONDecodeError, TypeError):
            return None

    @prompt_template.setter
    def prompt_template(self, value: Optional[dict]):
        self.prompt_template_json = json.dumps(value, ensure_ascii=False) if value else None

    @property
    def input_assets(self) -> list:
        try:
            return json.loads(self.input_assets_json) if self.input_assets_json else []
        except (json.JSONDecodeError, TypeError):
            return []

    @input_assets.setter
    def input_assets(self, value: list):
        self.input_assets_json = json.dumps(value) if value else "[]"

    @property
    def model_params(self) -> dict:
        try:
            return json.loads(self.model_params_json) if self.model_params_json else {}
        except (json.JSONDecodeError, TypeError):
            return {}

    @model_params.setter
    def model_params(self, value: dict):
        self.model_params_json = json.dumps(value, ensure_ascii=False) if value else "{}"

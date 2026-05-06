from __future__ import annotations
from typing import Optional
import uuid
import json
from datetime import datetime
from sqlalchemy import String, Text, DateTime, ForeignKey, Integer, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class SkillRecord(Base):
    __tablename__ = "skill_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    skill_id: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text)
    version: Mapped[str] = mapped_column(String(50), default="1.0.0")
    input_schema_json: Mapped[Optional[str]] = mapped_column("input_schema", Text, default="{}")
    output_schema_json: Mapped[Optional[str]] = mapped_column("output_schema", Text, default="{}")
    model_preference: Mapped[Optional[str]] = mapped_column(String(100))
    default_params_json: Mapped[Optional[str]] = mapped_column("default_params", Text, default="{}")
    prompt_template_json: Mapped[Optional[str]] = mapped_column("prompt_template", Text, default="{}")
    source_file: Mapped[Optional[str]] = mapped_column(String(500))
    is_active: Mapped[bool] = mapped_column(default=True)
    is_builtin: Mapped[bool] = mapped_column(default=True)
    created_by_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    usages: Mapped[list["SkillUsage"]] = relationship("SkillUsage", back_populates="skill", lazy="dynamic")  # type: ignore[name-defined]


class SkillUsage(Base):
    __tablename__ = "skill_usages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    skill_id: Mapped[str] = mapped_column(String(255), ForeignKey("skill_records.skill_id"), nullable=False, index=True)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    input_assets_json: Mapped[Optional[str]] = mapped_column("input_assets", Text, default="[]")
    output_asset_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("assets.id"))
    model_used: Mapped[Optional[str]] = mapped_column(String(100))
    tokens_used: Mapped[Optional[int]] = mapped_column(Integer)
    duration_ms: Mapped[Optional[int]] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(50), default="pending")
    error_message: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    skill: Mapped["SkillRecord"] = relationship("SkillRecord", back_populates="usages")

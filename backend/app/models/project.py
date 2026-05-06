from __future__ import annotations
from typing import Optional
import uuid
import json
from datetime import datetime
from sqlalchemy import String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    project_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    _extra_meta: Mapped[Optional[str]] = mapped_column("extra_metadata", Text, default="{}")
    status: Mapped[str] = mapped_column(String(50), default="draft")
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    owner: Mapped["User"] = relationship("User", back_populates="projects")  # type: ignore[name-defined]
    project_assets: Mapped[list["ProjectAsset"]] = relationship("ProjectAsset", back_populates="project", lazy="dynamic")  # type: ignore[name-defined]
    workflow_steps: Mapped[list["ProjectWorkflowStep"]] = relationship("ProjectWorkflowStep", back_populates="project", cascade="all, delete-orphan", lazy="selectin")  # type: ignore[name-defined]

    @property
    def extra_metadata(self) -> dict:
        try:
            return json.loads(self._extra_meta) if self._extra_meta else {}
        except (json.JSONDecodeError, TypeError):
            return {}

    @extra_metadata.setter
    def extra_metadata(self, value: dict):
        self._extra_meta = json.dumps(value, ensure_ascii=False) if value else "{}"


class ProjectAsset(Base):
    __tablename__ = "project_assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id: Mapped[str] = mapped_column(String(36), ForeignKey("projects.id"), nullable=False, index=True)
    asset_id: Mapped[str] = mapped_column(String(36), ForeignKey("assets.id"), nullable=False, index=True)
    role: Mapped[Optional[str]] = mapped_column(String(100))
    added_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    project: Mapped["Project"] = relationship("Project", back_populates="project_assets")

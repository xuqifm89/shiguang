from __future__ import annotations
from typing import Optional
import uuid
from datetime import datetime
from sqlalchemy import String, Boolean, DateTime, Text, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    username: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    display_name: Mapped[Optional[str]] = mapped_column(String(100))
    avatar_url: Mapped[Optional[str]] = mapped_column(String(500))
    user_type: Mapped[str] = mapped_column(String(20), default="client", index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_superuser: Mapped[bool] = mapped_column(Boolean, default=False)
    role_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("roles.id"), nullable=True, index=True)
    preferences: Mapped[Optional[str]] = mapped_column(Text, default="{}")
    quota_limit: Mapped[int] = mapped_column(default=1000)
    quota_used: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    role: Mapped[Optional["Role"]] = relationship("Role", back_populates="users")  # type: ignore[name-defined]
    assets: Mapped[list["Asset"]] = relationship("Asset", back_populates="owner", lazy="dynamic")  # type: ignore[name-defined]
    projects: Mapped[list["Project"]] = relationship("Project", back_populates="owner", lazy="dynamic")  # type: ignore[name-defined]

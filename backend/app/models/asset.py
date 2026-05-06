from __future__ import annotations
from typing import Optional
import uuid
import json
from datetime import datetime
from sqlalchemy import String, Text, DateTime, ForeignKey, Integer, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
import enum
from app.core.database import Base


class AssetType(str, enum.Enum):
    TEXT = "text"
    IMAGE = "image"
    AUDIO = "audio"
    VIDEO = "video"
    FILE = "file"


class AssetSource(str, enum.Enum):
    UPLOADED = "uploaded"
    AI_GENERATED = "ai_generated"
    IMPORTED = "imported"
    USER_CREATED = "user_created"


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    asset_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    source: Mapped[str] = mapped_column(String(50), default=AssetSource.UPLOADED.value)
    content: Mapped[Optional[str]] = mapped_column(Text)
    file_url: Mapped[Optional[str]] = mapped_column(String(1000))
    file_size: Mapped[Optional[int]] = mapped_column(Integer)
    mime_type: Mapped[Optional[str]] = mapped_column(String(255))
    _tags: Mapped[Optional[str]] = mapped_column("tags", Text, default="[]")
    _extra_meta: Mapped[Optional[str]] = mapped_column("extra_metadata", Text, default="{}")
    version: Mapped[int] = mapped_column(Integer, default=1)
    parent_asset_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("assets.id"), index=True)
    embedding_id: Mapped[Optional[str]] = mapped_column(String(255))
    is_public: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    owner: Mapped["User"] = relationship("User", back_populates="assets")  # type: ignore[name-defined]
    parent: Mapped["Asset | None"] = relationship("Asset", remote_side="Asset.id", backref="children")
    source_relations: Mapped[list["AssetRelation"]] = relationship("AssetRelation", foreign_keys="AssetRelation.source_asset_id", back_populates="source_asset", lazy="dynamic")  # type: ignore[name-defined]
    target_relations: Mapped[list["AssetRelation"]] = relationship("AssetRelation", foreign_keys="AssetRelation.target_asset_id", back_populates="target_asset", lazy="dynamic")  # type: ignore[name-defined]

    @property
    def tags(self) -> list:
        try:
            return json.loads(self._tags) if self._tags else []
        except (json.JSONDecodeError, TypeError):
            return []

    @tags.setter
    def tags(self, value: list):
        self._tags = json.dumps(value, ensure_ascii=False) if value else "[]"

    @property
    def extra_metadata(self) -> dict:
        try:
            return json.loads(self._extra_meta) if self._extra_meta else {}
        except (json.JSONDecodeError, TypeError):
            return {}

    @extra_metadata.setter
    def extra_metadata(self, value: dict):
        self._extra_meta = json.dumps(value, ensure_ascii=False) if value else "{}"


class RelationType(str, enum.Enum):
    DERIVED_FROM = "derived_from"
    INSPIRED_BY = "inspired_by"
    REFERENCED_IN = "referenced_in"
    REMIXED_FROM = "remixed_from"
    EDITED_FROM = "edited_from"


class AssetRelation(Base):
    __tablename__ = "asset_relations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    source_asset_id: Mapped[str] = mapped_column(String(36), ForeignKey("assets.id"), nullable=False, index=True)
    target_asset_id: Mapped[str] = mapped_column(String(36), ForeignKey("assets.id"), nullable=False, index=True)
    relation_type: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    source_asset: Mapped["Asset"] = relationship("Asset", foreign_keys=[source_asset_id], back_populates="source_relations")
    target_asset: Mapped["Asset"] = relationship("Asset", foreign_keys=[target_asset_id], back_populates="target_relations")

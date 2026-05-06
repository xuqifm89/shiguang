from typing import Optional
import uuid
from datetime import datetime
from enum import Enum
from pydantic import BaseModel, Field


class AssetType(str, Enum):
    TEXT = "text"
    IMAGE = "image"
    AUDIO = "audio"
    VIDEO = "video"
    FILE = "file"


class AssetSource(str, Enum):
    UPLOADED = "uploaded"
    AI_GENERATED = "ai_generated"
    IMPORTED = "imported"
    USER_CREATED = "user_created"


class AssetCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    asset_type: AssetType
    source: AssetSource = AssetSource.UPLOADED
    content: Optional[str] = None
    tags: list[str] = Field(default_factory=list)
    extra_metadata: dict = Field(default_factory=dict)
    parent_asset_id: Optional[uuid.UUID] = None
    project_id: Optional[uuid.UUID] = None


class AssetUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    tags: Optional[list[str]] = None
    extra_metadata: Optional[dict] = None
    is_public: Optional[bool] = None


class AssetResponse(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    title: str
    asset_type: AssetType
    source: AssetSource
    content: Optional[str] = None
    file_url: Optional[str] = None
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    tags: Optional[list] = None
    extra_metadata: Optional[dict] = None
    version: int
    parent_asset_id: Optional[uuid.UUID] = None
    is_public: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AssetRelationResponse(BaseModel):
    id: uuid.UUID
    source_asset_id: uuid.UUID
    target_asset_id: uuid.UUID
    relation_type: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AssetSearchRequest(BaseModel):
    query: Optional[str] = None
    asset_type: Optional[AssetType] = None
    tags: Optional[list[str]] = None
    source: Optional[AssetSource] = None
    limit: int = Field(default=20, le=100)
    offset: int = Field(default=0)

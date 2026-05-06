from __future__ import annotations

from typing import Optional
import uuid
from datetime import datetime
from pydantic import BaseModel, Field


class AdminLoginRequest(BaseModel):
    email: str
    password: str


class AdminUserResponse(BaseModel):
    id: uuid.UUID
    email: str
    username: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    user_type: str = "client"
    is_active: bool
    is_superuser: bool
    role_id: Optional[str] = None
    role_name: Optional[str] = None
    quota_limit: int
    quota_used: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AdminUserUpdate(BaseModel):
    display_name: Optional[str] = None
    is_active: Optional[bool] = None
    is_superuser: Optional[bool] = None
    role_id: Optional[str] = None
    quota_limit: Optional[int] = None


class AdminUserCreate(BaseModel):
    email: str = Field(min_length=1, max_length=255)
    username: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=6, max_length=128)
    display_name: Optional[str] = None
    role_id: Optional[str] = None
    is_superuser: bool = False


class AdminPasswordReset(BaseModel):
    new_password: str = Field(min_length=6, max_length=128)


class AdminUserListParams(BaseModel):
    search: Optional[str] = None
    is_active: Optional[bool] = None
    role_id: Optional[str] = None
    limit: int = Field(default=20, le=100)
    offset: int = Field(default=0)


class RoleResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: str
    is_active: bool
    permissions: list["PermissionResponse"] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class RoleCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    description: str = ""
    permission_ids: list[str] = Field(default_factory=list)


class RoleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    description: Optional[str] = None
    is_active: Optional[bool] = None
    permission_ids: Optional[list[str]] = None


class PermissionResponse(BaseModel):
    id: uuid.UUID
    code: str
    module: str
    description: str

    model_config = {"from_attributes": True}


class AdminAssetResponse(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    owner_email: Optional[str] = None
    title: str
    asset_type: str
    source: str
    is_public: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AdminAITaskResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    user_email: Optional[str] = None
    skill_id: Optional[str] = None
    model: str
    status: str
    tokens_input: Optional[int] = None
    tokens_output: Optional[int] = None
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class DashboardStats(BaseModel):
    total_users: int
    active_users: int
    total_assets: int
    total_projects: int
    total_ai_tasks: int
    pending_ai_tasks: int
    total_skill_invocations: int
    assets_by_type: dict[str, int]
    recent_users: list[AdminUserResponse]
    recent_tasks: list[AdminAITaskResponse]


class AuditLogResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    action: str
    module: str
    target_id: Optional[str] = None
    detail: str
    ip_address: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}

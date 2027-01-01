from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class Category(str, Enum):
    DATABASE = "database"
    BACKEND = "backend"
    FRONTEND = "frontend"


class RecommendationStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class FindingResult(str, Enum):
    MATCH = "match"
    MISMATCH = "mismatch"
    MISSING = "missing"


class FindingStatus(str, Enum):
    OPEN = "open"
    RESOLVED = "resolved"
    PASSED = "passed"


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1)
    description: Optional[str] = None
    requirements: Optional[str] = None
    actor: str = Field(min_length=1)


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1)
    description: Optional[str] = None
    requirements: Optional[str] = None
    actor: Optional[str] = None


class ProjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str] = None
    requirements: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RecommendationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent: str
    category: str
    value: str
    reason: Optional[str] = None
    source: Optional[str] = None
    status: str


class ConflictValue(BaseModel):
    agent: str
    value: str


class Conflict(BaseModel):
    category: str
    values: list[ConflictValue]


class RecommendationsResponse(BaseModel):
    items: list[RecommendationRead]
    conflicts: list[Conflict]


class RecommendationUpdate(BaseModel):
    status: RecommendationStatus
    reason: str = Field(min_length=1)
    actor: str = Field(min_length=1)


class DecisionCreate(BaseModel):
    category: Category
    approved_value: str = Field(min_length=1)
    actor: str = Field(min_length=1)


class DecisionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    category: str
    approved_value: str
    approved_by: str
    approved_at: datetime


class AuditEventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    actor: str
    action: str
    details: Any
    created_at: datetime


class StatsResponse(BaseModel):
    decisions: int
    conflicts: int
    open_findings: int
    progress: int
    latest_verification_id: Optional[int] = None

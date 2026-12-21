from pydantic import BaseModel, Field
from typing import Optional

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    priority: str = "medium"
    duration_minutes: int = Field(default=30, ge=5, le=600)
    energy_required: str = "medium"
    deadline: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    priority: Optional[str] = None
    duration_minutes: Optional[int] = Field(default=None, ge=5, le=600)
    status: Optional[str] = None

class ParseRequest(BaseModel):
    text: str

class EventCreate(BaseModel):
    title: str
    start_time: str
    end_time: str
    event_date: str

class ReplanRequest(BaseModel):
    reason: str = "Schedule changed"
    current_time: str

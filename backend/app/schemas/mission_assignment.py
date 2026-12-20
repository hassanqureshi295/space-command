from datetime import date
from pydantic import BaseModel, Field, ConfigDict


class MissionAssignmentBase(BaseModel):
    AstronautID: int = Field(gt=0)
    MissionID: int = Field(gt=0)
    Role: str = Field(min_length=2, max_length=50)
    Assigned_Date: date


class MissionAssignmentCreate(MissionAssignmentBase):
    pass


class MissionAssignmentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    Role: str | None = Field(
        default=None,
        min_length=2,
        max_length=50
    )

    Assigned_Date: date | None = None
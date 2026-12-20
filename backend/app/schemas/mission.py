from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, Field, ConfigDict


class MissionBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    Mission_Name: str = Field(..., min_length=1, max_length=100)
    Objective: Optional[str] = Field(default=None, max_length=200)
    Mission_Type: Optional[str] = Field(default=None, max_length=50)
    Start_Date: date
    Status: Literal["Active", "Completed", "Failed"]
    AgencyID: int


class MissionCreate(MissionBase):
    MissionID: int


class MissionUpdate(MissionBase):
    pass


class MissionResponse(MissionBase):
    MissionID: int
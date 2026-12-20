from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class MissionBase(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    Mission_Name: str = Field(..., min_length=1, max_length=100)
    Objective: Optional[str] = Field(default=None, max_length=200)
    Mission_Type: Optional[str] = Field(default=None, max_length=50)
    Start_Date: date
    Status: Literal["Active", "Completed", "Failed"]
    AgencyID: int = Field(..., gt=0)

    # Oracle stores '' as NULL, so treat blank text as "no value".
    @field_validator("Objective", "Mission_Type", mode="before")
    @classmethod
    def blank_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value


class MissionCreate(MissionBase):
    # Optional: the API generates the next free ID when it is omitted.
    MissionID: Optional[int] = Field(default=None, gt=0)


class MissionUpdate(MissionBase):
    # A MissionID in the body is ignored; the ID in the URL is used.
    model_config = ConfigDict(
        extra="ignore",
        str_strip_whitespace=True,
    )


class MissionResponse(MissionBase):
    model_config = ConfigDict(
        extra="ignore",
        str_strip_whitespace=True,
    )

    MissionID: int
    Agency_Name: Optional[str] = None
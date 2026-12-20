from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


LaunchResult = Literal["Success", "Failure", "Delayed"]


class LaunchBase(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    Launch_Date: date
    Launch_Time: str = Field(..., min_length=1, max_length=20)
    Result: LaunchResult
    RocketID: int = Field(..., gt=0)
    SiteID: int = Field(..., gt=0)

    # Subtype details. Which ones are required depends on Result:
    #   Success -> Orbit_Achieved
    #   Failure -> Failure_Cause
    #   Delayed -> Delay_Reason + Rescheduled_Date
    Orbit_Achieved: Optional[str] = Field(default=None, max_length=100)
    Failure_Cause: Optional[str] = Field(default=None, max_length=200)
    Delay_Reason: Optional[str] = Field(default=None, max_length=200)
    Rescheduled_Date: Optional[date] = None

    # Oracle stores '' as NULL, so treat blank text as "no value".
    @field_validator(
        "Orbit_Achieved",
        "Failure_Cause",
        "Delay_Reason",
        mode="before",
    )
    @classmethod
    def blank_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value


class LaunchCreate(LaunchBase):
    MissionID: int = Field(..., gt=0)

    # Optional: the API uses the next free number of the mission
    # when it is omitted.
    Launch_No: Optional[int] = Field(default=None, gt=0)


class LaunchUpdate(BaseModel):
    """Partial update. MissionID and Launch_No come from the URL."""

    model_config = ConfigDict(
        extra="ignore",
        str_strip_whitespace=True,
    )

    Launch_Date: Optional[date] = None
    Launch_Time: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=20,
    )
    Result: Optional[LaunchResult] = None
    RocketID: Optional[int] = Field(default=None, gt=0)
    SiteID: Optional[int] = Field(default=None, gt=0)

    Orbit_Achieved: Optional[str] = Field(default=None, max_length=100)
    Failure_Cause: Optional[str] = Field(default=None, max_length=200)
    Delay_Reason: Optional[str] = Field(default=None, max_length=200)
    Rescheduled_Date: Optional[date] = None

    @field_validator(
        "Orbit_Achieved",
        "Failure_Cause",
        "Delay_Reason",
        mode="before",
    )
    @classmethod
    def blank_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value


class LaunchResponse(BaseModel):
    model_config = ConfigDict(
        extra="ignore",
        from_attributes=True,
    )

    MissionID: int
    Launch_No: int
    Launch_Date: date
    Launch_Time: str
    Result: LaunchResult
    RocketID: int
    SiteID: int

    # Names resolved by the database (JOINs), ready to display.
    Mission_Name: Optional[str] = None
    Rocket_Name: Optional[str] = None
    Site_Name: Optional[str] = None

    Orbit_Achieved: Optional[str] = None
    Failure_Cause: Optional[str] = None
    Delay_Reason: Optional[str] = None
    Rescheduled_Date: Optional[date] = None
from datetime import date

from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


LaunchResult = Literal["Success", "Failure", "Delayed"]


class LaunchBase(BaseModel):
    Launch_Date: date
    Launch_Time: str = Field(..., min_length=1, max_length=20)
    Result: LaunchResult
    RocketID: int = Field(..., gt=0)
    SiteID: int = Field(..., gt=0)


class LaunchCreate(LaunchBase):
    MissionID: int = Field(..., gt=0)
    Launch_No: int = Field(..., gt=0)

    # Successful launch details
    Orbit_Achieved: str | None = Field(
        default=None,
        max_length=100
    )

    # Failed launch details
    Failure_Cause: str | None = Field(
        default=None,
        max_length=200
    )

    # Delayed launch details
    Delay_Reason: str | None = Field(
        default=None,
        max_length=200
    )
    Rescheduled_Date: date | None = None


class LaunchUpdate(BaseModel):
    Launch_Date: date | None = None
    Launch_Time: str | None = Field(
        default=None,
        min_length=1,
        max_length=20
    )
    RocketID: int | None = Field(default=None, gt=0)
    SiteID: int | None = Field(default=None, gt=0)

    # Subtype details
    Orbit_Achieved: str | None = Field(
        default=None,
        max_length=100
    )
    Failure_Cause: str | None = Field(
        default=None,
        max_length=200
    )
    Delay_Reason: str | None = Field(
        default=None,
        max_length=200
    )
    Rescheduled_Date: date | None = None


class LaunchResponse(BaseModel):
    MissionID: int
    Launch_No: int
    Launch_Date: date
    Launch_Time: str
    Result: LaunchResult
    RocketID: int
    SiteID: int

    Orbit_Achieved: str | None = None
    Failure_Cause: str | None = None
    Delay_Reason: str | None = None
    Rescheduled_Date: date | None = None

    model_config = ConfigDict(from_attributes=True)
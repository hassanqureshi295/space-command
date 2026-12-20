from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict


class AgencyBase(BaseModel):
    Agency_Name: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    Country: str = Field(
        ...,
        min_length=2,
        max_length=50
    )

    Founded_Year: int = Field(
        ...,
        ge=1900,
        le=2100
    )


class AgencyCreate(AgencyBase):
    AgencyID: int = Field(
        ...,
        gt=0
    )


class AgencyUpdate(BaseModel):
    Agency_Name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    Country: str | None = Field(
        default=None,
        min_length=2,
        max_length=50
    )

    Founded_Year: int | None = Field(
        default=None,
        ge=1900,
        le=2100
    )


class AgencyResponse(AgencyBase):
    AgencyID: int

    model_config = ConfigDict(
        from_attributes=True
    )
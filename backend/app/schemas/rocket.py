from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


RocketStatus = Literal["Active", "Retired"]


# ==========================================
# ROCKET BASE SCHEMA
# ==========================================

class RocketBase(BaseModel):

    Rocket_Name: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    Manufacturer: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    Payload_Capacity: float = Field(
        ...,
        gt=0
    )

    Status: RocketStatus


# ==========================================
# CREATE ROCKET
# ==========================================

class RocketCreate(RocketBase):

    RocketID: int = Field(
        ...,
        gt=0
    )


# ==========================================
# UPDATE ROCKET
# ==========================================

class RocketUpdate(BaseModel):

    Rocket_Name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    Manufacturer: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    Payload_Capacity: float | None = Field(
        default=None,
        gt=0
    )

    Status: RocketStatus | None = None


# ==========================================
# ROCKET RESPONSE
# ==========================================

class RocketResponse(RocketBase):

    RocketID: int

    model_config = ConfigDict(
        from_attributes=True
    )
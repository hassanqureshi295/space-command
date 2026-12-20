from datetime import date

from pydantic import BaseModel, Field, ConfigDict


# ==========================================
# ASTRONAUT BASE SCHEMA
# ==========================================

class AstronautBase(BaseModel):

    First_Name: str = Field(
        ...,
        min_length=1,
        max_length=50
    )

    Last_Name: str = Field(
        ...,
        min_length=1,
        max_length=50
    )

    Date_of_Birth: date

    Rank: str | None = Field(
        default=None,
        max_length=50
    )

    AgencyID: int = Field(
        ...,
        gt=0
    )


# ==========================================
# CREATE ASTRONAUT
# ==========================================

class AstronautCreate(AstronautBase):

    AstronautID: int = Field(
        ...,
        gt=0
    )


# ==========================================
# UPDATE ASTRONAUT
# ==========================================

class AstronautUpdate(BaseModel):

    First_Name: str | None = Field(
        default=None,
        min_length=1,
        max_length=50
    )

    Last_Name: str | None = Field(
        default=None,
        min_length=1,
        max_length=50
    )

    Date_of_Birth: date | None = None

    Rank: str | None = Field(
        default=None,
        max_length=50
    )

    AgencyID: int | None = Field(
        default=None,
        gt=0
    )


# ==========================================
# ASTRONAUT RESPONSE
# ==========================================

class AstronautResponse(AstronautBase):

    AstronautID: int

    model_config = ConfigDict(
        from_attributes=True
    )
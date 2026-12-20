from datetime import date

from pydantic import BaseModel, Field, ConfigDict


# ==========================================
# PILOT ASTRONAUT
# ==========================================

class PilotAstronautCreate(BaseModel):
    AstronautID: int = Field(..., gt=0)
    Flight_Hours: int = Field(..., ge=0)


class PilotAstronautUpdate(BaseModel):
    Flight_Hours: int = Field(..., ge=0)


class PilotAstronautResponse(BaseModel):
    AstronautID: int
    Flight_Hours: int

    model_config = ConfigDict(from_attributes=True)


# ==========================================
# MISSION SPECIALIST
# ==========================================

class MissionSpecialistCreate(BaseModel):
    AstronautID: int = Field(..., gt=0)
    Science_Field: str = Field(
        ...,
        min_length=2,
        max_length=100
    )


class MissionSpecialistUpdate(BaseModel):
    Science_Field: str = Field(
        ...,
        min_length=2,
        max_length=100
    )


class MissionSpecialistResponse(BaseModel):
    AstronautID: int
    Science_Field: str

    model_config = ConfigDict(from_attributes=True)


# ==========================================
# PILOT SPECIALIST
# ==========================================

class PilotSpecialistCreate(BaseModel):
    AstronautID: int = Field(..., gt=0)
    Dual_Cert_Date: date


class PilotSpecialistUpdate(BaseModel):
    Dual_Cert_Date: date


class PilotSpecialistResponse(BaseModel):
    AstronautID: int
    Dual_Cert_Date: date

    model_config = ConfigDict(from_attributes=True)
from pydantic import BaseModel, Field, ConfigDict


class SatelliteBase(BaseModel):
    Satellite_Name: str = Field(..., min_length=2, max_length=100)
    Satellite_Type: str = Field(..., min_length=2, max_length=50)
    Weight_kg: float = Field(..., gt=0)
    Orbit_Type: str = Field(..., min_length=2, max_length=50)
    MissionID: int = Field(..., gt=0)
    CustomerID: int | None = Field(default=None, gt=0)


class SatelliteCreate(SatelliteBase):
    SatelliteID: int = Field(..., gt=0)


class SatelliteUpdate(BaseModel):
    Satellite_Name: str | None = Field(default=None, min_length=2, max_length=100)
    Satellite_Type: str | None = Field(default=None, min_length=2, max_length=50)
    Weight_kg: float | None = Field(default=None, gt=0)
    Orbit_Type: str | None = Field(default=None, min_length=2, max_length=50)
    MissionID: int | None = Field(default=None, gt=0)
    CustomerID: int | None = Field(default=None, gt=0)


class SatelliteResponse(SatelliteBase):
    SatelliteID: int

    model_config = ConfigDict(from_attributes=True)
from pydantic import BaseModel, Field, ConfigDict


class NationalityCreate(BaseModel):
    Nationality: str = Field(
        ...,
        min_length=2,
        max_length=50
    )


class NationalityUpdate(BaseModel):
    New_Nationality: str = Field(
        ...,
        min_length=2,
        max_length=50
    )


class NationalityResponse(BaseModel):
    AstronautID: int
    Nationality: str

    model_config = ConfigDict(
        from_attributes=True
    )
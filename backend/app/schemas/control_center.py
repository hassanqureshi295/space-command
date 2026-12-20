from pydantic import BaseModel, Field, ConfigDict


# ==========================================
# CONTROL CENTER BASE
# ==========================================

class ControlCenterBase(BaseModel):

    Center_Name: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    Staff_Count: int = Field(
        ...,
        ge=0
    )


# ==========================================
# CREATE CONTROL CENTER
# ==========================================

class ControlCenterCreate(ControlCenterBase):

    CenterID: int = Field(
        ...,
        gt=0
    )


# ==========================================
# UPDATE CONTROL CENTER
# ==========================================

class ControlCenterUpdate(BaseModel):

    Center_Name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    Staff_Count: int | None = Field(
        default=None,
        ge=0
    )


# ==========================================
# CONTROL CENTER RESPONSE
# ==========================================

class ControlCenterResponse(ControlCenterBase):

    CenterID: int

    model_config = ConfigDict(
        from_attributes=True
    )


# ==========================================
# CONTROL CENTER CONTACT SCHEMAS
# ==========================================

class ContactCreate(BaseModel):

    Contact_No: str = Field(
        ...,
        min_length=1,
        max_length=30
    )


class ContactUpdate(BaseModel):

    New_Contact_No: str = Field(
        ...,
        min_length=1,
        max_length=30
    )


class ContactResponse(BaseModel):

    CenterID: int
    Contact_No: str

    model_config = ConfigDict(
        from_attributes=True
    )
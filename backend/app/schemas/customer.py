from pydantic import BaseModel, Field, ConfigDict, EmailStr, model_validator


# ==========================================
# PRIVATE COMPANY
# ==========================================

class PrivateCompanyCreate(BaseModel):
    CompanyID: int = Field(..., gt=0)
    Company_Name: str = Field(..., min_length=2, max_length=100)
    Country: str = Field(..., min_length=2, max_length=50)


class PrivateCompanyUpdate(BaseModel):
    Company_Name: str | None = Field(default=None, min_length=2, max_length=100)
    Country: str | None = Field(default=None, min_length=2, max_length=50)


class PrivateCompanyResponse(PrivateCompanyCreate):
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# UNIVERSITY
# ==========================================

class UniversityCreate(BaseModel):
    UniversityID: int = Field(..., gt=0)
    University_Name: str = Field(..., min_length=2, max_length=100)
    Country: str = Field(..., min_length=2, max_length=50)


class UniversityUpdate(BaseModel):
    University_Name: str | None = Field(default=None, min_length=2, max_length=100)
    Country: str | None = Field(default=None, min_length=2, max_length=50)


class UniversityResponse(UniversityCreate):
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# SATELLITE CUSTOMER
# ==========================================

class SatelliteCustomerCreate(BaseModel):
    CustomerID: int = Field(..., gt=0)
    Contact_Email: EmailStr
    CompanyID: int | None = Field(default=None, gt=0)
    UniversityID: int | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def validate_customer_category(self):
        if (self.CompanyID is None) == (self.UniversityID is None):
            raise ValueError(
                "A customer must belong to exactly one "
                "private company or university."
            )
        return self


class SatelliteCustomerUpdate(BaseModel):
    Contact_Email: EmailStr | None = None
    CompanyID: int | None = Field(default=None, gt=0)
    UniversityID: int | None = Field(default=None, gt=0)


class SatelliteCustomerResponse(BaseModel):
    CustomerID: int
    Contact_Email: str
    CompanyID: int | None = None
    UniversityID: int | None = None

    model_config = ConfigDict(from_attributes=True)
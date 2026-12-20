from pydantic import BaseModel, Field, ConfigDict


# ==========================================
# LAUNCH SITE BASE
# ==========================================

class LaunchSiteBase(BaseModel):

    Site_Name: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    Location: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    Country: str = Field(
        ...,
        min_length=2,
        max_length=50
    )

    CenterID: int = Field(
        ...,
        gt=0
    )


# ==========================================
# CREATE LAUNCH SITE
# ==========================================

class LaunchSiteCreate(LaunchSiteBase):

    SiteID: int = Field(
        ...,
        gt=0
    )


# ==========================================
# UPDATE LAUNCH SITE
# ==========================================

class LaunchSiteUpdate(BaseModel):

    Site_Name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    Location: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    Country: str | None = Field(
        default=None,
        min_length=2,
        max_length=50
    )

    CenterID: int | None = Field(
        default=None,
        gt=0
    )


# ==========================================
# LAUNCH SITE RESPONSE
# ==========================================

class LaunchSiteResponse(LaunchSiteBase):

    SiteID: int

    model_config = ConfigDict(
        from_attributes=True
    )
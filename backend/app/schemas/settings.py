
from datetime import datetime
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


# =========================================
# ORGANIZATION SETTINGS
# =========================================

class OrganizationSettingsUpdate(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    name_bn: str = Field(
        min_length=3,
        max_length=150,
    )

    name_en: str = Field(
        min_length=3,
        max_length=150,
    )

    about_bn: str | None = Field(
        default=None,
        max_length=5000,
    )

    address: str | None = Field(
        default=None,
        max_length=500,
    )

    contact_phone: str | None = Field(
        default=None,
        max_length=30,
    )

    contact_email: str | None = Field(
        default=None,
        max_length=254,
    )

    facebook_url: str | None = Field(
        default=None,
        max_length=500,
    )

    donation_instructions: str | None = Field(
        default=None,
        max_length=3000,
    )

    @field_validator(
        "about_bn",
        "address",
        "contact_phone",
        "contact_email",
        "facebook_url",
        "donation_instructions",
        mode="before",
    )
    @classmethod
    def normalize_optional_fields(cls, value):

        if isinstance(value, str):

            value = value.strip()

            return value or None

        return value

    @field_validator("facebook_url")
    @classmethod
    def validate_facebook_url(cls, value):

        if value is None:
            return value

        try:
            parsed = urlsplit(value)

            allowed_hosts = {
                "facebook.com",
                "www.facebook.com",
                "m.facebook.com",
            }

            if (
                parsed.scheme != "https"
                or parsed.hostname not in allowed_hosts
                or parsed.username is not None
                or parsed.password is not None
                or parsed.port not in (None, 443)
            ):
                raise ValueError()

        except ValueError:
            raise ValueError(
                "Enter a valid HTTPS Facebook URL."
            )

        return value

    @field_validator("contact_email")
    @classmethod
    def validate_email(cls, value):

        if value is None:
            return value

        local, separator, domain = value.rpartition("@")

        if (
            not separator
            or not local
            or "." not in domain
            or "@" in local
            or any(char.isspace() for char in value)
        ):
            raise ValueError(
                "Enter a valid email address."
            )

        return value


# =========================================
# ADMIN RESPONSE
# =========================================

class OrganizationSettingsResponse(
    OrganizationSettingsUpdate
):

    model_config = ConfigDict(
        from_attributes=True,
    )

    updated_at: datetime


# =========================================
# PUBLIC RESPONSE
# =========================================

class PublicOrganizationResponse(
    OrganizationSettingsUpdate
):

    model_config = ConfigDict(
        from_attributes=True,
    )


# =========================================
# CHANGE PASSWORD
# =========================================

class ChangePasswordRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
    )

    current_password: str = Field(
        min_length=1,
        max_length=128,
    )

    new_password: str = Field(
        min_length=12,
        max_length=128,
    )

    confirm_password: str = Field(
        min_length=12,
        max_length=128,
    )

    @model_validator(mode="after")
    def validate_passwords(self):

        if self.new_password != self.confirm_password:

            raise ValueError(
                "New passwords do not match."
            )

        if self.current_password == self.new_password:

            raise ValueError(
                "New password must be different."
            )

        if not self.new_password.strip():

            raise ValueError(
                "Password cannot be blank."
            )

        return self


from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.models.enums import (
    DonationCategory,
    PaymentMethod,
)


class DonationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    donor_name: str = Field(
        min_length=2,
        max_length=150,
    )

    donor_phone: str | None = Field(
        default=None,
        max_length=20,
    )

    amount: Decimal = Field(
        gt=0,
        max_digits=12,
        decimal_places=2,
    )

    category: DonationCategory

    payment_method: PaymentMethod

    transaction_id: str | None = Field(
        default=None,
        max_length=100,
    )

    donation_date: datetime

    notes: str | None = Field(
        default=None,
        max_length=2000,
    )

    @field_validator("donor_name")
    @classmethod
    def validate_donor_name(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Donor name is too short.")

        return value

    @field_validator(
        "donor_phone",
        "transaction_id",
        "notes",
    )
    @classmethod
    def normalize_optional_fields(
        cls,
        value: str | None,
    ) -> str | None:
        if value is None:
            return None

        value = value.strip()

        return value or None

    @field_validator("donation_date")
    @classmethod
    def validate_donation_date(
        cls,
        value: datetime,
    ) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError(
                "Donation date must include timezone information."
            )

        return value


class DonationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    donor_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )

    donor_phone: str | None = Field(
        default=None,
        max_length=20,
    )

    amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=12,
        decimal_places=2,
    )

    category: DonationCategory | None = None

    payment_method: PaymentMethod | None = None

    transaction_id: str | None = Field(
        default=None,
        max_length=100,
    )

    donation_date: datetime | None = None

    notes: str | None = Field(
        default=None,
        max_length=2000,
    )

    @model_validator(mode="after")
    def validate_update_fields(self):
        if not self.model_fields_set:
            raise ValueError(
                "At least one field must be provided."
            )

        return self

    @field_validator("donor_name")
    @classmethod
    def validate_donor_name(
        cls,
        value: str | None,
    ) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if len(value) < 2:
            raise ValueError("Donor name is too short.")

        return value

    @field_validator(
        "donor_phone",
        "transaction_id",
        "notes",
    )
    @classmethod
    def normalize_optional_fields(
        cls,
        value: str | None,
    ) -> str | None:
        if value is None:
            return None

        value = value.strip()

        return value or None

    @field_validator("donation_date")
    @classmethod
    def validate_donation_date(
        cls,
        value: datetime | None,
    ) -> datetime | None:
        if value is None:
            return None

        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError(
                "Donation date must include timezone information."
            )

        return value


class DonationVoidRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: str = Field(
        min_length=5,
        max_length=1000,
    )

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 5:
            raise ValueError(
                "Void reason must contain at least 5 characters."
            )

        return value


class DonationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    donor_name: str
    donor_phone: str | None
    amount: Decimal
    currency: str
    category: str
    payment_method: str
    transaction_id: str | None
    donation_date: datetime
    receipt_number: str
    recorded_by: UUID

    is_voided: bool
    voided_at: datetime | None
    voided_by: UUID | None
    void_reason: str | None

    notes: str | None
    created_at: datetime
    updated_at: datetime


class DonationListResponse(BaseModel):
    items: list[DonationResponse]
    total: int
    page: int
    page_size: int


class DonationAuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    donation_id: UUID
    actor_id: UUID
    action: str
    old_values: dict | None
    new_values: dict | None
    reason: str | None
    created_at: datetime

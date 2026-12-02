
from datetime import datetime
from decimal import Decimal
from typing import Literal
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
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    donor_name: str = Field(
        min_length=2,
        max_length=150,
    )

    donor_phone: str | None = Field(
        default=None,
        max_length=20,
    )

    is_anonymous: bool = False
    publish_donor_name: bool = False

    amount: Decimal = Field(
        gt=0,
        max_digits=14,
        decimal_places=2,
        le=Decimal("999999999999.99"),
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

    @field_validator(
        "donor_phone",
        "notes",
    )
    @classmethod
    def normalize_optional_fields(cls, value):
        return value or None

    @field_validator("transaction_id")
    @classmethod
    def normalize_transaction_id(cls, value):
        if not value:
            return None

        return value.strip().upper()

    @field_validator("donation_date")
    @classmethod
    def validate_donation_date(cls, value):
        if (
            value.tzinfo is None
            or value.utcoffset() is None
        ):
            raise ValueError(
                "Donation date must include timezone."
            )

        return value

    @model_validator(mode="after")
    def validate_donation(self):
        if (
            self.is_anonymous
            and self.publish_donor_name
        ):
            raise ValueError(
                "Anonymous donor names cannot be published."
            )

        if (
            self.payment_method != PaymentMethod.CASH
            and not self.transaction_id
        ):
            raise ValueError(
                "Transaction reference is required."
            )

        if (
            self.payment_method == PaymentMethod.CASH
            and self.transaction_id
        ):
            raise ValueError(
                "Cash donations cannot have a payment reference."
            )

        return self


class DonationUpdate(DonationCreate):
    reason: str = Field(
        min_length=5,
        max_length=1000,
    )


class DonationVoidRequest(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    reason: str = Field(
        min_length=5,
        max_length=1000,
    )


class DonationVerificationRequest(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    decision: Literal["verify", "reject"]

    reason: str | None = Field(
        default=None,
        max_length=1000,
    )

    @model_validator(mode="after")
    def validate_decision(self):
        if self.decision == "reject":
            if not self.reason or len(self.reason) < 5:
                raise ValueError(
                    "A rejection reason is required."
                )

        return self


class DonationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID

    donor_name: str
    donor_phone: str | None

    is_anonymous: bool
    publish_donor_name: bool

    amount: Decimal
    currency: str

    category: str
    payment_method: str
    transaction_id: str | None

    donation_date: datetime
    receipt_number: str
    recorded_by: UUID

    verification_status: str
    verified_by: UUID | None
    verified_at: datetime | None

    ledger_transaction_id: UUID | None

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

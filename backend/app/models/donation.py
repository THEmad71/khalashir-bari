
from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    Uuid,
    false,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Donation(Base):
    __tablename__ = "donations"

    __table_args__ = (
        CheckConstraint(
            "amount > 0",
            name="positive_amount",
        ),
        CheckConstraint(
            "char_length(donor_name) >= 2",
            name="valid_donor_name",
        ),
        CheckConstraint(
            "currency = 'BDT'",
            name="valid_currency",
        ),
        CheckConstraint(
            "category IN ('general', 'education', "
            "'health', 'relief', "
            "'community_development', 'other')",
            name="valid_category",
        ),
        CheckConstraint(
            "payment_method IN ('cash', "
            "'mobile_banking', 'bank_transfer', 'other')",
            name="valid_payment_method",
        ),
        CheckConstraint(
            "verification_status IN "
            "('pending', 'verified', 'rejected')",
            name="valid_verification_status",
        ),
        CheckConstraint(
            "(verification_status = 'pending' "
            "AND verified_by IS NULL "
            "AND verified_at IS NULL "
            "AND ledger_transaction_id IS NULL) OR "
            "(verification_status = 'verified' "
            "AND verified_by IS NOT NULL "
            "AND verified_at IS NOT NULL "
            "AND ledger_transaction_id IS NOT NULL) OR "
            "(verification_status = 'rejected' "
            "AND verified_by IS NOT NULL "
            "AND verified_at IS NOT NULL "
            "AND ledger_transaction_id IS NULL)",
            name="valid_verification_state",
        ),
        CheckConstraint(
            "NOT (is_anonymous AND publish_donor_name)",
            name="valid_privacy_state",
        ),
        CheckConstraint(
            "(is_voided = false "
            "AND voided_at IS NULL "
            "AND voided_by IS NULL "
            "AND void_reason IS NULL) OR "
            "(is_voided = true "
            "AND voided_at IS NOT NULL "
            "AND voided_by IS NOT NULL "
            "AND void_reason IS NOT NULL)",
            name="valid_void_state",
        ),
        CheckConstraint(
            "payment_method = 'cash' "
            "OR transaction_id IS NOT NULL",
            name="required_payment_reference",
        ),
        Index(
            "ix_donations_donation_date",
            "donation_date",
        ),
        Index(
            "ix_donations_category",
            "category",
        ),
        Index(
            "ix_donations_recorded_by",
            "recorded_by",
        ),
        Index(
            "ix_donations_verification_status",
            "verification_status",
        ),
        Index(
            "uq_donations_payment_transaction",
            "payment_method",
            "transaction_id",
            unique=True,
            postgresql_where=text(
                "transaction_id IS NOT NULL"
            ),
        ),
    )

    id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    donor_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    donor_phone: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True,
    )

    is_anonymous: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=false(),
        nullable=False,
    )

    publish_donor_name: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=false(),
        nullable=False,
    )

    amount: Mapped[Decimal] = mapped_column(
        Numeric(14, 2),
        nullable=False,
    )

    currency: Mapped[str] = mapped_column(
        String(3),
        default="BDT",
        server_default="BDT",
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
    )

    payment_method: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    transaction_id: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    donation_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    receipt_number: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
    )

    recorded_by: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )

    verification_status: Mapped[str] = mapped_column(
        String(20),
        default="pending",
        server_default="pending",
        nullable=False,
    )

    verified_by: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=True,
    )

    verified_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    ledger_transaction_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey(
            "ledger_transactions.id",
            ondelete="RESTRICT",
        ),
        unique=True,
        nullable=True,
    )

    is_voided: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=false(),
        nullable=False,
    )

    voided_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    voided_by: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=True,
    )

    void_reason: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

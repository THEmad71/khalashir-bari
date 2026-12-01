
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
            "category IN ('general', 'education', 'health', "
            "'relief', 'community_development', 'other')",
            name="valid_category",
        ),
        CheckConstraint(
            "payment_method IN ('cash', 'bank_transfer', "
            "'mobile_banking', 'other')",
            name="valid_payment_method",
        ),
        CheckConstraint(
            "(is_voided = false AND voided_at IS NULL "
            "AND voided_by IS NULL AND void_reason IS NULL) "
            "OR (is_voided = true AND voided_at IS NOT NULL "
            "AND voided_by IS NOT NULL "
            "AND void_reason IS NOT NULL)",
            name="valid_void_state",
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
            "ix_donations_donor_name",
            "donor_name",
        ),
        Index(
            "ix_donations_recorded_by",
            "recorded_by",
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

    # Primary Key

    id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    # Donor Information

    donor_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    donor_phone: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True,
    )

    # Financial Information

    amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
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

    # Donation Information

    donation_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    receipt_number: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
    )

    # Record Ownership

    recorded_by: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey(
            "users.id",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )

    # Void Information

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
        ForeignKey(
            "users.id",
            ondelete="RESTRICT",
        ),
        nullable=True,
    )

    void_reason: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Additional Information

    notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Timestamps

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

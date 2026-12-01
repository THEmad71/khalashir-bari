
from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class LedgerTransaction(Base):
    __tablename__ = "ledger_transactions"

    __table_args__ = (
        CheckConstraint(
            "transaction_type IN "
            "('opening_balance', 'donation', "
            "'expense', 'cash_handover', "
            "'transfer', 'reversal')",
            name="valid_transaction_type",
        ),
        CheckConstraint(
            "status IN ('draft', 'posted')",
            name="valid_transaction_status",
        ),
        CheckConstraint(
            "(status = 'draft' AND posted_at IS NULL) "
            "OR "
            "(status = 'posted' AND posted_at IS NOT NULL)",
            name="valid_posting_state",
        ),
        CheckConstraint(
            "(transaction_type = 'reversal' "
            "AND reversal_of_id IS NOT NULL) OR "
            "(transaction_type <> 'reversal' "
            "AND reversal_of_id IS NULL)",
            name="valid_reversal_reference",
        ),
        CheckConstraint(
            "reversal_of_id IS NULL OR reversal_of_id <> id",
            name="no_self_reversal",
        ),
        UniqueConstraint(
            "created_by",
            "idempotency_key",
            name="uq_ledger_actor_idempotency",
        ),
        Index(
            "ix_ledger_transactions_occurred_at",
            "occurred_at",
        ),
        Index(
            "ix_ledger_transactions_type",
            "transaction_type",
        ),
        Index(
            "ix_ledger_transactions_source",
            "source_type",
            "source_id",
        ),
    )

    id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    reference_number: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
    )

    transaction_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="draft",
        server_default="draft",
        nullable=False,
    )

    source_type: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    source_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        nullable=True,
    )

    idempotency_key: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    request_hash: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    reversal_of_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey(
            "ledger_transactions.id",
            ondelete="RESTRICT",
        ),
        unique=True,
        nullable=True,
    )

    created_by: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )

    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    posted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

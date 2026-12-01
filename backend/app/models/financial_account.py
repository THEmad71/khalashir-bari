
from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class FinancialAccount(Base):
    __tablename__ = "financial_accounts"

    __table_args__ = (
        CheckConstraint(
            "account_type IN "
            "('asset', 'liability', 'equity', "
            "'income', 'expense')",
            name="valid_account_type",
        ),
        CheckConstraint(
            "currency = 'BDT'",
            name="valid_currency",
        ),
        CheckConstraint(
            "char_length(name) >= 2",
            name="valid_account_name",
        ),
        Index(
            "ix_financial_accounts_owner_id",
            "owner_id",
        ),
        Index(
            "ix_financial_accounts_account_type",
            "account_type",
        ),
    )

    id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    code: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
    )

    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    account_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    currency: Mapped[str] = mapped_column(
        String(3),
        default="BDT",
        server_default="BDT",
        nullable=False,
    )

    owner_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=True,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        server_default=text("true"),
        nullable=False,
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

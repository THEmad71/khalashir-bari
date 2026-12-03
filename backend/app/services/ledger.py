from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from hashlib import sha256
from uuid import UUID, uuid4
from datetime import datetime, timezone
import json

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    FinancialAccount,
    LedgerEntry,
    LedgerTransaction,
)


ZERO = Decimal("0.00")
MONEY_PRECISION = Decimal("0.01")
MAX_AMOUNT = Decimal("999999999999.99")


# =========================================
# Custom Ledger Exceptions
# =========================================

class LedgerError(Exception):
    """Base exception for financial ledger errors."""


class InvalidAmountError(LedgerError):
    """Raised when a monetary amount is invalid."""


class UnbalancedTransactionError(LedgerError):
    """Raised when total debit and credit are unequal."""


class InvalidAccountError(LedgerError):
    """Raised when a financial account is invalid."""


class InsufficientBalanceError(LedgerError):
    """Raised when an account has insufficient funds."""


class IdempotencyConflictError(LedgerError):
    """Raised when a request key is reused incorrectly."""


# =========================================
# Monetary Validation
# =========================================

def normalize_money(
    value: Decimal | str | int,
) -> Decimal:
    """Validate monetary values without silent rounding."""

    if isinstance(value, (float, bool)):
        raise InvalidAmountError(
            "Floating-point and boolean values are not allowed."
        )

    try:
        amount = Decimal(value)

        if not amount.is_finite():
            raise InvalidAmountError(
                "Amount must be finite."
            )

        if amount < ZERO:
            raise InvalidAmountError(
                "Amount cannot be negative."
            )

        if amount > MAX_AMOUNT:
            raise InvalidAmountError(
                "Amount exceeds the supported limit."
            )

        normalized = amount.quantize(MONEY_PRECISION)

        if amount != normalized:
            raise InvalidAmountError(
                "Amount cannot contain more than two decimal places."
            )

        return ZERO if normalized == ZERO else normalized

    except (InvalidOperation, TypeError, ValueError) as error:
        raise InvalidAmountError(
            "Invalid monetary amount."
        ) from error


# =========================================
# Ledger Entry Input
# =========================================

@dataclass(frozen=True, slots=True)
class LedgerLine:
    account_id: UUID
    debit: Decimal = ZERO
    credit: Decimal = ZERO

    def __post_init__(self):
        debit = normalize_money(self.debit)
        credit = normalize_money(self.credit)

        if debit == ZERO and credit == ZERO:
            raise InvalidAmountError(
                "A ledger entry cannot have zero debit and credit."
            )

        if debit > ZERO and credit > ZERO:
            raise InvalidAmountError(
                "An entry cannot contain both debit and credit."
            )

        object.__setattr__(self, "debit", debit)
        object.__setattr__(self, "credit", credit)


# =========================================
# Debit and Credit Validation
# =========================================

def validate_ledger_lines(
    lines: list[LedgerLine],
) -> tuple[Decimal, Decimal]:

    if len(lines) < 2:
        raise UnbalancedTransactionError(
            "A transaction requires at least two entries."
        )

    account_ids = {
        line.account_id for line in lines
    }

    if len(account_ids) < 2:
        raise UnbalancedTransactionError(
            "A transaction requires at least two different accounts."
        )

    total_debit = sum(
        (line.debit for line in lines),
        ZERO,
    )

    total_credit = sum(
        (line.credit for line in lines),
        ZERO,
    )

    if total_debit <= ZERO:
        raise UnbalancedTransactionError(
            "Transaction amount must be greater than zero."
        )

    if total_debit != total_credit:
        raise UnbalancedTransactionError(
            f"Unbalanced transaction: debit={total_debit}, "
            f"credit={total_credit}."
        )

    return total_debit, total_credit


# =========================================
# Build Balanced Transfer
# =========================================

def build_balanced_transfer(
    *,
    debit_account_id: UUID,
    credit_account_id: UUID,
    amount: Decimal | str | int,
) -> list[LedgerLine]:

    amount = normalize_money(amount)

    if amount <= ZERO:
        raise InvalidAmountError(
            "Transaction amount must be greater than zero."
        )

    if debit_account_id == credit_account_id:
        raise InvalidAccountError(
            "Debit and credit accounts must be different."
        )

    lines = [
        LedgerLine(
            account_id=debit_account_id,
            debit=amount,
        ),
        LedgerLine(
            account_id=credit_account_id,
            credit=amount,
        ),
    ]

    validate_ledger_lines(lines)

    return lines


# =========================================
# Reversal Entries
# =========================================

def build_reversal_lines(
    original_lines: list[LedgerLine],
) -> list[LedgerLine]:

    validate_ledger_lines(original_lines)

    reversal_lines = [
        LedgerLine(
            account_id=line.account_id,
            debit=line.credit,
            credit=line.debit,
        )
        for line in original_lines
    ]

    validate_ledger_lines(reversal_lines)

    return reversal_lines


# =========================================
# Account Balance Calculation
# =========================================

def get_account_balance(
    db: Session,
    account_id: UUID,
) -> Decimal:
    """
    Calculate balance using posted transactions only.

    Asset and expense:
        Debit - Credit

    Liability, equity and income:
        Credit - Debit
    """

    account = db.get(
        FinancialAccount,
        account_id,
    )

    if account is None:
        raise InvalidAccountError(
            "Financial account not found."
        )

    statement = (
        select(
            func.coalesce(
                func.sum(LedgerEntry.debit),
                ZERO,
            ),
            func.coalesce(
                func.sum(LedgerEntry.credit),
                ZERO,
            ),
        )
        .join(
            LedgerTransaction,
            LedgerEntry.transaction_id
            == LedgerTransaction.id,
        )
        .where(
            LedgerEntry.account_id == account_id,
            LedgerTransaction.status == "posted",
        )
    )

    total_debit, total_credit = (
        db.execute(statement).one()
    )

    debit = Decimal(total_debit)
    credit = Decimal(total_credit)

    if account.account_type in {"asset", "expense"}:
        return debit - credit

    if account.account_type in {
        "liability",
        "equity",
        "income",
    }:
        return credit - debit

    raise InvalidAccountError(
        "Unsupported financial account type."
    )


# =========================================
# Request Fingerprint
# =========================================

def build_request_hash(
    *,
    transaction_type: str,
    description: str,
    occurred_at: datetime,
    lines: list[LedgerLine],
    source_type: str | None = None,
    source_id: UUID | None = None,
    reversal_of_id: UUID | None = None,
) -> str:

    validate_ledger_lines(lines)

    if (
        occurred_at.tzinfo is None
        or occurred_at.utcoffset() is None
    ):
        raise LedgerError(
            "Transaction datetime must include timezone."
        )

    normalized_lines = sorted(
        [
            {
                "account_id": str(line.account_id),
                "debit": format(line.debit, ".2f"),
                "credit": format(line.credit, ".2f"),
            }
            for line in lines
        ],
        key=lambda item: (
            item["account_id"],
            item["debit"],
            item["credit"],
        ),
    )

    payload = {
        "transaction_type": transaction_type,
        "description": description,
        "occurred_at": occurred_at.astimezone(
            timezone.utc
        ).isoformat(),
        "source_type": source_type,
        "source_id": (
            str(source_id)
            if source_id
            else None
        ),
        "reversal_of_id": (
            str(reversal_of_id)
            if reversal_of_id
            else None
        ),
        "lines": normalized_lines,
    }

    serialized = json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    )

    return sha256(
        serialized.encode("utf-8")
    ).hexdigest()


# =========================================
# Existing Idempotent Transaction
# =========================================

def find_existing_transaction(
    db: Session,
    *,
    actor_id: UUID,
    idempotency_key: str,
    request_hash: str,
) -> LedgerTransaction | None:

    transaction = db.scalar(
        select(LedgerTransaction).where(
            LedgerTransaction.created_by == actor_id,
            LedgerTransaction.idempotency_key
            == idempotency_key,
        )
    )

    if transaction is None:
        return None

    if transaction.request_hash != request_hash:
        raise IdempotencyConflictError(
            "This idempotency key was already used "
            "with a different request."
        )

    return transaction


# =========================================
# Prepare Donation Posting
# =========================================

def prepare_donation_posting(
    db: Session,
    *,
    donation_id: UUID,
    actor_id: UUID,
    amount: Decimal,
    occurred_at: datetime,
    receiving_account_id: UUID,
    income_account_id: UUID,
) -> LedgerTransaction:

    receiving_account = db.get(
        FinancialAccount,
        receiving_account_id,
    )

    income_account = db.get(
        FinancialAccount,
        income_account_id,
    )

    if (
        receiving_account is None
        or not receiving_account.is_active
        or receiving_account.account_type != "asset"
        or receiving_account.currency != "BDT"
    ):
        raise InvalidAccountError(
            "Invalid receiving account."
        )

    if (
        income_account is None
        or not income_account.is_active
        or income_account.account_type != "income"
        or income_account.currency != "BDT"
        or income_account.owner_id is not None
    ):
        raise InvalidAccountError(
            "Invalid donation income account."
        )

    lines = build_balanced_transfer(
        debit_account_id=receiving_account_id,
        credit_account_id=income_account_id,
        amount=amount,
    )

    description = f"Donation {donation_id}"
    idempotency_key = f"donation:{donation_id}"

    request_hash = build_request_hash(
        transaction_type="donation",
        description=description,
        occurred_at=occurred_at,
        lines=lines,
        source_type="donation",
        source_id=donation_id,
    )

    existing = find_existing_transaction(
        db,
        actor_id=actor_id,
        idempotency_key=idempotency_key,
        request_hash=request_hash,
    )

    if existing is not None:
        return existing

    transaction = LedgerTransaction(
        reference_number=f"LT-{uuid4().hex.upper()}",
        transaction_type="donation",
        description=description,
        status="draft",
        source_type="donation",
        source_id=donation_id,
        idempotency_key=idempotency_key,
        request_hash=request_hash,
        created_by=actor_id,
        occurred_at=occurred_at,
    )

    db.add(transaction)
    db.flush()

    for line in lines:
        db.add(
            LedgerEntry(
                transaction_id=transaction.id,
                account_id=line.account_id,
                debit=line.debit,
                credit=line.credit,
            )
        )

    db.flush()

    return transaction


# =========================================
# Get Financial Account
# =========================================

def get_financial_account(
    db: Session,
    code: str,
) -> FinancialAccount:

    account = db.scalar(
        select(FinancialAccount).where(
            FinancialAccount.code == code
        )
    )

    if (
        account is None
        or not account.is_active
        or account.currency != "BDT"
    ):
        raise InvalidAccountError(
            f"Invalid financial account: {code}"
        )

    return account


# =========================================
# Donation Receiving Account
# SIMPLE CASH COLLECTION SYSTEM
# =========================================

def get_donation_receiving_account(
    db: Session,
    *,
    payment_method: str,
    recorded_by: UUID,
    recorder_role: str,
) -> FinancialAccount:
    """
    All donations go directly to organization accounts.

    Volunteer cash accounts are not used in this system.
    Admin verifies that the money has actually been received
    before the donation is posted.
    """

    if payment_method == "cash":
        code = "ORG-CASH"

    elif payment_method == "mobile_banking":
        code = "ORG-MOBILE"

    elif payment_method == "bank_transfer":
        code = "ORG-BANK"

    else:
        raise InvalidAccountError(
            "Unsupported payment method."
        )

    account = get_financial_account(db, code)

    if (
        account.account_type != "asset"
        or account.owner_id is not None
    ):
        raise InvalidAccountError(
            "Receiving account configuration is invalid."
        )

    return account


# =========================================
# Volunteer Cash Account
# Kept for compatibility with existing code
# =========================================

def ensure_volunteer_cash_account(
    db: Session,
    *,
    volunteer_id: UUID,
) -> FinancialAccount:

    code = f"VOL-{volunteer_id.hex}"

    account = db.scalar(
        select(FinancialAccount).where(
            FinancialAccount.code == code
        )
    )

    if account is None:
        account = FinancialAccount(
            code=code,
            name="Volunteer Cash",
            account_type="asset",
            currency="BDT",
            owner_id=volunteer_id,
            is_active=True,
        )

        db.add(account)
        db.flush()

    if (
        account.owner_id != volunteer_id
        or account.account_type != "asset"
        or account.currency != "BDT"
        or not account.is_active
    ):
        raise InvalidAccountError(
            "Invalid volunteer cash account."
        )

    return account


# =========================================
# Finalize Transaction
# =========================================

def finalize_transaction(
    db: Session,
    transaction: LedgerTransaction,
) -> LedgerTransaction:

    if transaction.status == "posted":
        return transaction

    if transaction.status != "draft":
        raise LedgerError(
            "Invalid transaction status."
        )

    # SessionLocal uses autoflush=False. Persist pending entries first.
    db.flush()

    entries = db.scalars(
        select(LedgerEntry).where(
            LedgerEntry.transaction_id == transaction.id
        )
    ).all()

    lines = [
        LedgerLine(
            account_id=entry.account_id,
            debit=entry.debit,
            credit=entry.credit,
        )
        for entry in entries
    ]

    validate_ledger_lines(lines)

    transaction.status = "posted"
    transaction.posted_at = datetime.now(timezone.utc)

    db.flush()

    return transaction


# =========================================
# Donation Income Accounts
# =========================================

DONATION_INCOME_ACCOUNTS = {
    "general": "INCOME-GENERAL",
    "education": "INCOME-EDUCATION",
    "health": "INCOME-HEALTH",
    "relief": "INCOME-RELIEF",
    "community_development": "INCOME-COMMUNITY",
    "other": "INCOME-OTHER",
}


def get_donation_income_account(
    db: Session,
    category: str,
) -> FinancialAccount:

    code = DONATION_INCOME_ACCOUNTS.get(category)

    if code is None:
        raise InvalidAccountError(
            "Invalid donation category."
        )

    account = get_financial_account(db, code)

    if (
        account.account_type != "income"
        or account.owner_id is not None
    ):
        raise InvalidAccountError(
            "Invalid income account."
        )

    return account

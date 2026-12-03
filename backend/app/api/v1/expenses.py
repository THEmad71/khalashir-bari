from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import require_admin, require_csrf
from app.core.config import get_settings
from app.db.session import get_db
from app.models import FinancialAccount, LedgerEntry, LedgerTransaction, User
from app.services.ledger import (
    LedgerError,
    InvalidAccountError,
    InsufficientBalanceError,
    DONATION_INCOME_ACCOUNTS,
    get_financial_account,
    build_balanced_transfer,
    build_request_hash,
    find_existing_transaction,
    finalize_transaction,
)

router = APIRouter(prefix="/expenses", tags=["Expenses"])
ZERO = Decimal("0.00")
PAYMENT_ACCOUNTS = ("ORG-CASH", "ORG-MOBILE", "ORG-BANK")
EXPENSE_ACCOUNTS = {
    "general": "GENERAL-EXPENSE",
    "education": "EXPENSE-EDUCATION",
    "health": "EXPENSE-HEALTH",
    "relief": "EXPENSE-RELIEF",
    "community_development": "EXPENSE-COMMUNITY",
    "other": "EXPENSE-OTHER",
}


class ExpenseCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    category: Literal[
        "general", "education", "health", "relief",
        "community_development", "other",
    ]
    payment_account: Literal["ORG-CASH", "ORG-MOBILE", "ORG-BANK"]
    description: str = Field(min_length=3, max_length=1000)
    expense_date: datetime
    request_id: UUID


def lock_financial_accounts(db: Session) -> dict[str, FinancialAccount]:
    """Serialize all expense checks, including expenses from different accounts.

    PostgreSQL FOR NO KEY UPDATE is compatible with foreign-key KEY SHARE locks.
    All future money-out operations must follow this same locking protocol.
    """
    rows = db.scalars(
        select(FinancialAccount)
        .where(FinancialAccount.code.in_(PAYMENT_ACCOUNTS))
        .order_by(FinancialAccount.code)
        .with_for_update(key_share=True)
        .execution_options(populate_existing=True)
    ).all()
    accounts = {account.code: account for account in rows}
    if set(accounts) != set(PAYMENT_ACCOUNTS) or any(
        not account.is_active
        or account.account_type != "asset"
        or account.currency != "BDT"
        or account.owner_id is not None
        for account in rows
    ):
        raise InvalidAccountError("Organization payment accounts are not configured correctly.")
    return accounts


def validate_expense_funds(db: Session, *, category: str,
                           payment_account: str, amount: Decimal) -> None:
    """Validate against posted custody and outstanding category commitments.

    Call only after acquiring all organization payment account locks.
    General money is the unreserved portion of organization custody.
    A category may use its own remaining funds plus unreserved general money.
    """
    rows = db.execute(
        select(
            FinancialAccount.code,
            FinancialAccount.account_type,
            func.sum(LedgerEntry.debit - LedgerEntry.credit).label("net"),
        )
        .select_from(LedgerEntry)
        .join(FinancialAccount, FinancialAccount.id == LedgerEntry.account_id)
        .join(LedgerTransaction, LedgerTransaction.id == LedgerEntry.transaction_id)
        .where(
            LedgerTransaction.status == "posted",
            FinancialAccount.currency == "BDT",
            FinancialAccount.owner_id.is_(None),
            FinancialAccount.account_type.in_(["asset", "income", "expense"]),
        )
        .group_by(FinancialAccount.code, FinancialAccount.account_type)
    ).all()
    balances = {row.code: Decimal(row.net or ZERO) for row in rows}
    # Do not silently treat an unknown income/expense account as unrestricted.
    known_codes = set(DONATION_INCOME_ACCOUNTS.values()) | set(EXPENSE_ACCOUNTS.values())
    if any(row.account_type in {"income", "expense"}
           and row.code not in known_codes and row.net != ZERO for row in rows):
        raise InvalidAccountError("Unclassified financial account. Review the ledger before spending.")
    # Reject unknown organization custody with a nonzero balance rather than
    # incorrectly inferring available general funds from an incomplete ledger.
    if any(row.account_type == "asset" and row.code not in PAYMENT_ACCOUNTS
           and row.net != ZERO for row in rows):
        raise InvalidAccountError("Unclassified organization custody. Review the ledger before spending.")
    custody = {code: balances.get(code, ZERO) for code in PAYMENT_ACCOUNTS}
    if any(value < ZERO for value in custody.values()):
        raise InsufficientBalanceError("An organization account has a negative balance. Review the ledger first.")
    if amount > custody[payment_account]:
        raise InsufficientBalanceError("Insufficient balance in the selected payment account.")

    # Income accounts have a normal credit balance; expense accounts debit.
    restricted = {
        name: max(ZERO, -balances.get(income_code, ZERO)
                  - balances.get(EXPENSE_ACCOUNTS[name], ZERO))
        for name, income_code in DONATION_INCOME_ACCOUNTS.items()
        if name != "general"
    }
    total_custody = sum(custody.values(), ZERO)
    reserved = sum(restricted.values(), ZERO)
    if reserved > total_custody:
        raise InsufficientBalanceError("Restricted funds exceed organization custody. Review the ledger first.")
    available_general = total_custody - reserved
    available_for_category = available_general + restricted.get(category, ZERO)
    if amount > available_for_category:
        raise InsufficientBalanceError("Insufficient funds for the selected expense category. Other restricted funds cannot be used.")


@router.post("", dependencies=[Depends(require_csrf)])
def create_expense(
    payload: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    # Allow development posting and explicitly enabled production posting.
    settings = get_settings()

    posting_allowed = (
        settings.app_env == "development"
        or (
            settings.app_env == "production"
            and settings.financial_posting_enabled
        )
    )
    if not posting_allowed:
        raise HTTPException(
        status_code=503,
        detail="Expense posting is not enabled.",
        )
    if payload.expense_date.tzinfo is None or payload.expense_date.utcoffset() is None:
        raise HTTPException(status_code=422, detail="Expense date must include timezone.")

    try:
        # Preserve the existing user-lock order before acquiring custody locks.
        db.scalar(select(User.id).where(User.id == current_user.id).with_for_update())
        payment_accounts = lock_financial_accounts(db)
        payment_account = payment_accounts[payload.payment_account]
        expense_account = get_financial_account(db, EXPENSE_ACCOUNTS[payload.category])
        if expense_account.account_type != "expense" or expense_account.owner_id is not None:
            raise InvalidAccountError("Invalid expense account.")

        lines = build_balanced_transfer(
            debit_account_id=expense_account.id,
            credit_account_id=payment_account.id,
            amount=payload.amount,
        )
        key = f"expense:{payload.request_id}"
        request_hash = build_request_hash(
            transaction_type="expense",
            description=payload.description,
            occurred_at=payload.expense_date,
            lines=lines,
            source_type="expense",
        )
        existing = find_existing_transaction(
            db, actor_id=current_user.id, idempotency_key=key,
            request_hash=request_hash,
        )
        if existing is not None:
            if existing.status != "posted":
                raise HTTPException(status_code=409, detail="Existing expense is not posted. Review it before retrying.")
            result = {"id": str(existing.id), "reference_number": existing.reference_number,
                      "status": existing.status}
            db.commit()
            return result

        validate_expense_funds(db, category=payload.category,
                               payment_account=payload.payment_account, amount=payload.amount)

        transaction = LedgerTransaction(
            reference_number=f"EXP-{uuid4().hex.upper()}",
            transaction_type="expense",
            description=payload.description,
            source_type="expense",
            status="draft",
            created_by=current_user.id,
            occurred_at=payload.expense_date,
            idempotency_key=key,
            request_hash=request_hash,
        )
        db.add(transaction)
        db.flush()
        for line in lines:
            db.add(LedgerEntry(transaction_id=transaction.id, account_id=line.account_id,
                               debit=line.debit, credit=line.credit))
        finalize_transaction(db, transaction)
        result = {"id": str(transaction.id), "reference_number": transaction.reference_number,
                  "status": transaction.status}
        db.commit()
        return result
    except HTTPException:
        db.rollback()
        raise
    except LedgerError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(error)) from error
    except Exception:
        db.rollback()
        raise


@router.get("")
def list_expenses(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    # Latest 100 expense transactions, retaining the existing response shape.
    transactions = db.scalars(
        select(LedgerTransaction)
        .where(LedgerTransaction.transaction_type == "expense")
        .order_by(LedgerTransaction.occurred_at.desc(), LedgerTransaction.id.desc())
        .limit(100)
    ).all()
    items = []
    entries_by_transaction = {}
    if transactions:
        rows = db.execute(
            select(LedgerEntry, FinancialAccount)
            .join(FinancialAccount, LedgerEntry.account_id == FinancialAccount.id)
            .where(LedgerEntry.transaction_id.in_([t.id for t in transactions]))
            .order_by(LedgerEntry.id)
        ).all()
        for entry, account in rows:
            entries_by_transaction.setdefault(entry.transaction_id, []).append((entry, account))

    for transaction in transactions:
        amount = ZERO
        category = ""
        payment_account = ""
        for entry, account in entries_by_transaction.get(transaction.id, []):
            if account.account_type == "expense":
                amount += entry.debit
                category = account.name
            if account.account_type == "asset":
                payment_account = account.name
        items.append({
            "id": str(transaction.id),
            "reference_number": transaction.reference_number,
            "description": transaction.description,
            "amount": format(amount, ".2f"),
            "category": category,
            "payment_account": payment_account,
            "expense_date": transaction.occurred_at.isoformat(),
            "status": transaction.status,
        })

    total_expenses = db.scalar(
        select(func.coalesce(func.sum(LedgerEntry.debit - LedgerEntry.credit), ZERO))
        .select_from(LedgerEntry)
        .join(FinancialAccount, FinancialAccount.id == LedgerEntry.account_id)
        .join(LedgerTransaction, LedgerTransaction.id == LedgerEntry.transaction_id)
        .where(
            LedgerTransaction.status == "posted",
            FinancialAccount.account_type == "expense",
            FinancialAccount.currency == "BDT",
            FinancialAccount.owner_id.is_(None),
        )
    )
    return {"items": items, "total_expenses": format(Decimal(total_expenses or ZERO), ".2f")}

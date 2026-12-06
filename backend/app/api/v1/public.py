
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from typing import Literal
from zoneinfo import ZoneInfo

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    Response,
)

from sqlalchemy import (
    and_,
    or_,
    case,
    func,
    select,
)

from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models import (
    OrganizationSettings,
    Donation,
    FinancialAccount,
    LedgerEntry,
    LedgerTransaction,
)

from app.schemas.settings import (
    PublicOrganizationResponse,
)

from app.services.financial_summary import get_financial_summary


router = APIRouter(
    prefix="/public",
    tags=["Public"],
)


TIMEZONE = ZoneInfo("Asia/Dhaka")
ZERO = Decimal("0.00")


# =========================================
# ACCOUNT CATEGORY MAPPING
# =========================================

INCOME_ACCOUNTS = {
    "INCOME-GENERAL": "general",
    "INCOME-EDUCATION": "education",
    "INCOME-HEALTH": "health",
    "INCOME-RELIEF": "relief",
    "INCOME-COMMUNITY": "community_development",
    "INCOME-OTHER": "other",
}


EXPENSE_ACCOUNTS = {
    "GENERAL-EXPENSE": "general",
    "EXPENSE-EDUCATION": "education",
    "EXPENSE-HEALTH": "health",
    "EXPENSE-RELIEF": "relief",
    "EXPENSE-COMMUNITY": "community_development",
    "EXPENSE-OTHER": "other",
}


ACCOUNT_CATEGORIES = {
    **INCOME_ACCOUNTS,
    **EXPENSE_ACCOUNTS,
}


CATEGORY_LABELS = {
    "general": "সাধারণ",
    "education": "শিক্ষা সহায়তা",
    "health": "স্বাস্থ্যসেবা",
    "relief": "ত্রাণ ও মানবিক সহায়তা",
    "community_development": "এলাকার উন্নয়ন",
    "other": "অন্যান্য",
}


TransactionType = Literal[
    "all",
    "income",
    "expense",
]


CategoryType = Literal[
    "all",
    "general",
    "education",
    "health",
    "relief",
    "community_development",
    "other",
]


def money(value: Decimal) -> str:
    return format(value, ".2f")


# =========================================
# PUBLIC ORGANIZATION INFORMATION
# =========================================

@router.get(
    "/organization",
    response_model=PublicOrganizationResponse,
)
def get_organization(
    response: Response,
    db: Session = Depends(get_db),
):

    settings = db.get(
        OrganizationSettings,
        1,
    )

    if settings is None:
        raise HTTPException(
            status_code=503,
            detail="Organization information is not available.",
        )

    response.headers["Cache-Control"] = "no-store"

    return settings


# =========================================
# PUBLIC FINANCIAL SUMMARY
# =========================================


@router.get("/financial-summary")
def get_public_financial_summary(
    response: Response,
    db: Session = Depends(get_db),
):
    summary = get_financial_summary(db)

    response.headers["Cache-Control"] = "no-store"

    return {
        "currency": "BDT",
        "total_donations": summary["total_donations"],
        "total_expenses": summary["total_expenses"],
        "current_balance": summary["available_balance"],
        "balance_available": summary["accounts_configured"],
    }


# =========================================
# PUBLIC TRANSACTION HISTORY
# =========================================

@router.get("/transactions")
def get_public_transactions(
    response: Response,

    transaction_type: TransactionType = "all",

    category: CategoryType = "all",

    start_date: date | None = None,

    end_date: date | None = None,

    page: int = Query(
        default=1,
        ge=1,
        le=10000,
    ),

    page_size: int = Query(
        default=20,
        ge=1,
        le=50,
    ),

    db: Session = Depends(get_db),
):

    # =====================================
    # VALIDATE DATE RANGE
    # =====================================

    if (
        start_date is not None
        and end_date is not None
        and start_date > end_date
    ):
        raise HTTPException(
            status_code=422,
            detail="Start date cannot be after end date.",
        )

    if end_date == date.max:
        raise HTTPException(
            status_code=422,
            detail="Invalid end date.",
        )

    # =====================================
    # VERIFIED DONATION CONDITION
    # =====================================

    verified_donation = and_(
        Donation.id.is_not(None),
        Donation.verification_status == "verified",
        Donation.is_voided.is_(False),
    )

    # =====================================
    # PUBLIC DONOR NAME
    # =====================================

    donor_display_name = case(
        (
            and_(
                verified_donation,
                Donation.publish_donor_name.is_(True),
                Donation.is_anonymous.is_(False),
                LedgerTransaction.transaction_type == "donation",
            ),
            Donation.donor_name,
        ),
        else_=None,
    )

    # =====================================
    # SIGNED LEDGER AMOUNT
    # =====================================

    amount_expression = case(
        (
            FinancialAccount.account_type == "income",
            LedgerEntry.credit - LedgerEntry.debit,
        ),
        else_=(
            LedgerEntry.debit - LedgerEntry.credit
        ),
    )

    # =====================================
    # BUILD BASE SQLALCHEMY QUERY
    # =====================================

    statement = (
        select(
            LedgerTransaction.id.label(
                "transaction_id"
            ),

            LedgerTransaction.occurred_at.label(
                "occurred_at"
            ),

            LedgerTransaction.transaction_type.label(
                "ledger_type"
            ),

            FinancialAccount.code.label(
                "account_code"
            ),

            FinancialAccount.account_type.label(
                "account_type"
            ),

            amount_expression.label(
                "amount"
            ),

            donor_display_name.label(
                "donor_name"
            ),

            LedgerTransaction.description.label(
                "description"
            ),
        )

        .select_from(LedgerTransaction)

        .join(
            LedgerEntry,
            LedgerEntry.transaction_id
            == LedgerTransaction.id,
        )

        .join(
            FinancialAccount,
            FinancialAccount.id
            == LedgerEntry.account_id,
        )

        .outerjoin(
            Donation,
            Donation.ledger_transaction_id
            == LedgerTransaction.id,
        )

        .where(
            LedgerTransaction.status == "posted",

            FinancialAccount.currency == "BDT",

            FinancialAccount.owner_id.is_(None),

            FinancialAccount.account_type.in_(
                ["income", "expense"]
            ),
        )
    )

    # =====================================
    # PUBLICATION RULE
    # =====================================
    # Donations must be verified and posted.
    # Expenses and accounting reversals
    # must be posted.

    statement = statement.where(
        or_(
            and_(
                LedgerTransaction.transaction_type == "donation",
                FinancialAccount.account_type == "income",
                verified_donation,
            ),
            and_(
                LedgerTransaction.transaction_type == "expense",
                FinancialAccount.account_type == "expense",
            ),
            LedgerTransaction.transaction_type == "reversal",
        )
    )

    # =====================================
    # TRANSACTION TYPE FILTER
    # =====================================

    if transaction_type != "all":

        statement = statement.where(
            FinancialAccount.account_type
            == transaction_type
        )

    # =====================================
    # CATEGORY FILTER
    # =====================================

    if category != "all":

        category_codes = [
            code

            for code, category_name
            in ACCOUNT_CATEGORIES.items()

            if category_name == category
        ]

        statement = statement.where(
            FinancialAccount.code.in_(
                category_codes
            )
        )

    # =====================================
    # START DATE FILTER
    # =====================================

    if start_date is not None:

        start_datetime = datetime.combine(
            start_date,
            time.min,
            tzinfo=TIMEZONE,
        )

        statement = statement.where(
            LedgerTransaction.occurred_at
            >= start_datetime
        )

    # =====================================
    # END DATE FILTER
    # =====================================

    if end_date is not None:

        end_datetime = datetime.combine(
            end_date + timedelta(days=1),
            time.min,
            tzinfo=TIMEZONE,
        )

        statement = statement.where(
            LedgerTransaction.occurred_at
            < end_datetime
        )

    # =====================================
    # CREATE SUBQUERY
    # =====================================

    records = statement.subquery(
        "public_records"
    )

    # =====================================
    # GROUP LEDGER RECORDS
    # =====================================

    grouped = (
        select(
            records.c.transaction_id,

            records.c.occurred_at,

            records.c.ledger_type,

            records.c.account_code,

            records.c.account_type,

            records.c.donor_name,

            records.c.description,

            func.sum(
                records.c.amount
            ).label("amount"),
        )

        .group_by(
            records.c.transaction_id,

            records.c.occurred_at,

            records.c.ledger_type,

            records.c.account_code,

            records.c.account_type,

            records.c.donor_name,

            records.c.description,
        )

        .subquery(
            "grouped_public_records"
        )
    )

    # =====================================
    # COUNT RECORDS
    # =====================================

    total = db.scalar(
        select(
            func.count()
        ).select_from(grouped)
    ) or 0

    # =====================================
    # FETCH PAGINATED RECORDS
    # =====================================

    paginated_statement = (
        select(grouped)

        .order_by(
            grouped.c.occurred_at.desc(),

            grouped.c.transaction_id.desc(),

            grouped.c.account_code.asc(),
        )

        .offset(
            (page - 1) * page_size
        )

        .limit(page_size)
    )

    rows = db.execute(
        paginated_statement
    ).all()

    # =====================================
    # BUILD SAFE PUBLIC RESPONSE
    # =====================================

    items = []

    for row in rows:

        account_type = row.account_type

        amount = Decimal(
            row.amount or ZERO
        )

        category_value = ACCOUNT_CATEGORIES.get(
            row.account_code,
            "other",
        )

        category_label = CATEGORY_LABELS.get(
            category_value,
            "অন্যান্য",
        )

        is_adjustment = (
            row.ledger_type == "reversal"
            or amount < ZERO
        )

        if is_adjustment:

            title = "হিসাব সংশোধন"

        elif account_type == "income":

            title = (
                row.donor_name
                or "নাম প্রকাশে অনিচ্ছুক"
            )

        else:

            title = (
                row.description
                or "ব্যয়ের বিবরণ দেওয়া হয়নি"
            )

        transaction_date = (
            row.occurred_at
            .astimezone(TIMEZONE)
            .date()
            .isoformat()
        )

        items.append({
            "type": account_type,

            "title": title,

            "category": category_value,

            "category_label": category_label,

            "amount": money(amount),

            "date": transaction_date,

            "is_adjustment": is_adjustment,
        })

    # =====================================
    # FINAL RESPONSE
    # =====================================

    response.headers["Cache-Control"] = "no-store"

    return {
        "currency": "BDT",

        "items": items,

        "total": total,

        "page": page,

        "page_size": page_size,
    }

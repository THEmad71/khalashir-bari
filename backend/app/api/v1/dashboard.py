from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.db.session import get_db
from app.models import (
    Donation,
    DonationAuditLog,
    FinancialAccount,
    LedgerEntry,
    LedgerTransaction,
    User,
)
from app.services.financial_summary import get_financial_summary


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)


ORGANIZATION_ACCOUNTS = {
    "cash": "ORG-CASH",
    "mobile": "ORG-MOBILE",
    "bank": "ORG-BANK",
}


ACTIVITY_LABELS = {
    "verified": "Donation Verified",
    "rejected": "Donation Rejected",
    "voided": "Donation Voided",
    "created": "Donation Recorded",
    "updated": "Donation Updated",
}


TRANSACTION_LABELS = {
    "expense": "Expense Posted",
    "opening_balance": "Opening Balance",
    "transfer": "Fund Transfer",
    "reversal": "Transaction Reversed",
    "cash_handover": "Cash Handover",
}


def money(value: Decimal) -> str:
    return format(Decimal(value), ".2f")


# =========================================
# DASHBOARD SUMMARY
# =========================================

@router.get("/summary")
def dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    zero = Decimal("0.00")

    # ----------------------------------
    # Donation Summary
    # ----------------------------------

    donation_statement = select(
        Donation.verification_status,
        func.count(Donation.id),
        func.coalesce(
            func.sum(Donation.amount),
            zero,
        ),
    ).where(
        Donation.is_voided.is_(False)
    ).group_by(
        Donation.verification_status
    )

    donation_rows = db.execute(
        donation_statement
    ).all()

    donations = {
        "pending": {
            "count": 0,
            "amount": zero,
        },
        "verified": {
            "count": 0,
            "amount": zero,
        },
        "rejected": {
            "count": 0,
            "amount": zero,
        },
    }

    for status_name, count, amount in donation_rows:
        if status_name in donations:
            donations[status_name] = {
                "count": count,
                "amount": Decimal(amount),
            }

    financial = get_financial_summary(db)
    # Preserve the existing frontend response shape. Missing values are
    # flagged by accounts_configured; these legacy strings are placeholders.
    balances = {key: value if value is not None else "0.00"
                for key, value in financial["balances"].items()}
    available_balance = financial["available_balance"]
    missing_accounts = financial["missing_accounts"]

    # ----------------------------------
    # Response
    # ----------------------------------

    return {
        "currency": "BDT",

        "donations": {
            "total_count": sum(
                item["count"]
                for item in donations.values()
            ),

            "total_amount": money(
                sum(
                    (
                        item["amount"]
                        for item in donations.values()
                    ),
                    zero,
                )
            ),

            "verified_count": donations["verified"]["count"],
            "verified_amount": financial["total_donations"],

            "pending_count": donations["pending"]["count"],
            "pending_amount": money(
                donations["pending"]["amount"]
            ),

            "rejected_count": donations["rejected"]["count"],
            "rejected_amount": money(
                donations["rejected"]["amount"]
            ),
        },

        "expenses": {
            "total_amount": financial["total_expenses"],
            "account_count": financial["expense_account_count"],
        },

        "organization_balance": {
            "cash": balances["cash"],
            "mobile": balances["mobile"],
            "bank": balances["bank"],
            "total_available": available_balance if available_balance is not None else "0.00",
        },

        "accounts_configured": not missing_accounts,
        "missing_accounts": missing_accounts,
    }


# =========================================
# RECENT DASHBOARD ACTIVITIES
# =========================================

@router.get("/activities")
def dashboard_activities(
    limit: int = Query(
        default=10,
        ge=1,
        le=50,
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    zero = Decimal("0.00")

    activities = []

    # ----------------------------------
    # Donation Audit Activities
    # ----------------------------------

    audit_records = db.execute(
        select(
            DonationAuditLog,
            Donation,
        )
        .join(
            Donation,
            DonationAuditLog.donation_id == Donation.id,
        )
        .order_by(
            DonationAuditLog.created_at.desc(),
            DonationAuditLog.id.desc(),
        )
        .limit(limit)
    ).all()

    for audit, donation in audit_records:

        activities.append({
            "id": str(audit.id),
            "type": "donation",
            "action": audit.action,

            "title": ACTIVITY_LABELS.get(
                audit.action,
                "Donation Activity",
            ),

            "description": (
                f"Donation record {donation.receipt_number}"
            ),

            "amount": money(donation.amount),

            "status": audit.action,

            "date": audit.created_at.isoformat(),

            "reason": audit.reason,

            "_sort_date": audit.created_at,
        })

    # ----------------------------------
    # Posted Ledger Activities
    # ----------------------------------

    transactions = db.scalars(
        select(LedgerTransaction)
        .where(
            LedgerTransaction.status == "posted",
            LedgerTransaction.transaction_type != "donation",
        )
        .order_by(
            LedgerTransaction.posted_at.desc(),
            LedgerTransaction.id.desc(),
        )
        .limit(limit)
    ).all()

    for transaction in transactions:

        amount = zero

        # Calculate actual posted expense amount.
        if transaction.transaction_type == "expense":

            expense_amount = db.scalar(
                select(
                    func.coalesce(
                        func.sum(LedgerEntry.debit),
                        zero,
                    )
                )
                .join(
                    FinancialAccount,
                    LedgerEntry.account_id
                    == FinancialAccount.id,
                )
                .where(
                    LedgerEntry.transaction_id
                    == transaction.id,
                    FinancialAccount.account_type == "expense",
                )
            )

            amount = Decimal(
                expense_amount or zero
            )

        activities.append({
            "id": str(transaction.id),

            "type": transaction.transaction_type,

            "action": "posted",

            "title": TRANSACTION_LABELS.get(
                transaction.transaction_type,
                "Transaction Posted",
            ),

            "description": transaction.description,

            "amount": (
                money(amount)
                if transaction.transaction_type == "expense"
                else None
            ),

            "status": transaction.status,

            "date": transaction.posted_at.isoformat(),

            "reference_number": transaction.reference_number,

            "_sort_date": transaction.posted_at,
        })

    # ----------------------------------
    # Merge and Sort Activities
    # ----------------------------------

    activities.sort(
        key=lambda item: (
            item["_sort_date"],
            item["id"],
        ),
        reverse=True,
    )

    # ----------------------------------
    # Remove Internal Sorting Field
    # ----------------------------------

    results = []

    for activity in activities[:limit]:

        activity.pop("_sort_date", None)

        results.append(activity)

    return {
        "items": results,
        "total": len(results),
    }

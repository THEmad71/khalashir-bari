from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.db.session import get_db
from app.models import User
from app.services.financial_summary import get_financial_summary

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/summary")
def financial_report(
    start_date: date | None = None,
    end_date: date | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    try:
        report = get_financial_summary(db, start_date=start_date, end_date=end_date, monthly=True)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return {
        "currency": "BDT",
        "start_date": start_date.isoformat() if start_date else None,
        "end_date": end_date.isoformat() if end_date else None,
        **{key: report[key] for key in (
            "total_donations", "total_expenses", "net_income", "available_balance",
            "accounts_configured", "missing_accounts", "monthly_report",
            "donation_categories", "expense_categories",
        )},
    }

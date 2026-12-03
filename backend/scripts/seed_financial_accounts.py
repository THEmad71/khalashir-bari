
from sqlalchemy import select

from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models import FinancialAccount


DEFAULT_ACCOUNTS = [
    ("ORG-CASH", "Organization Cash", "asset"),
    ("ORG-MOBILE", "Mobile Banking", "asset"),
    ("ORG-BANK", "Bank Account", "asset"),

    ("DONATION-INCOME", "Donation Income", "income"),
    ("INCOME-GENERAL", "General Fund", "income"),
    ("INCOME-EDUCATION", "Education Fund", "income"),
    ("INCOME-HEALTH", "Health Fund", "income"),
    ("INCOME-RELIEF", "Relief Fund", "income"),
    ("INCOME-COMMUNITY", "Community Development Fund", "income"),
    ("INCOME-OTHER", "Other Fund", "income"),

    ("GENERAL-EXPENSE", "General Expense", "expense"),
    ("OPENING-EQUITY", "Opening Balance", "equity"),
    ("EXPENSE-EDUCATION", "Education Expense", "expense"),
("EXPENSE-HEALTH", "Health Expense", "expense"),
("EXPENSE-RELIEF", "Relief Expense", "expense"),
("EXPENSE-COMMUNITY", "Community Development Expense", "expense"),
("EXPENSE-OTHER", "Other Expense", "expense"),
]


def seed_financial_accounts():
    if get_settings().app_env != "development":
        raise RuntimeError(
            "Account setup is restricted to development."
        )

    created = 0
    skipped = 0

    with SessionLocal.begin() as db:
        for code, name, account_type in DEFAULT_ACCOUNTS:

            existing = db.scalar(
                select(FinancialAccount).where(
                    FinancialAccount.code == code
                )
            )

            if existing is not None:
                if (
                    existing.account_type != account_type
                    or existing.currency != "BDT"
                    or existing.owner_id is not None
                    or not existing.is_active
                ):
                    raise ValueError(
                        f"Account configuration conflict: {code}"
                    )

                print(f"Already exists: {code}")
                skipped += 1
                continue

            db.add(
                FinancialAccount(
                    code=code,
                    name=name,
                    account_type=account_type,
                    currency="BDT",
                    is_active=True,
                )
            )

            created += 1
            print(f"Prepared: {code}")

    print("\nFinancial account setup completed.")
    print(f"Created: {created}")
    print(f"Skipped: {skipped}")


if __name__ == "__main__":
    seed_financial_accounts()

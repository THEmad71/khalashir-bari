from app.db.session import SessionLocal
from app.models import FinancialAccount, User
from app.services.ledger import get_account_balance
from sqlalchemy import select

accounts_to_check = [
    "INCOME-GENERAL",
    "INCOME-COMMUNITY",
    "INCOME-EDUCATION",
    "INCOME-HEALTH",
    "INCOME-RELIEF",
    "INCOME-OTHER",
    "GENERAL-EXPENSE",
    "EXPENSE-COMMUNITY",
    "ORG-CASH",
    "ORG-MOBILE",
    "ORG-BANK",
]

with SessionLocal() as db:
    print("\n=== FINANCIAL ACCOUNT AUDIT ===")

    for code in accounts_to_check:
        account = db.scalar(
            select(FinancialAccount).where(
                FinancialAccount.code == code
            )
        )

        if account is None:
            print(f"{code}: ACCOUNT NOT FOUND")
            continue

        balance = get_account_balance(db, account.id)

        print(f"{code}: BDT {balance:.2f}")

    print("\n=== ADMIN ACCOUNTS ===")

    admins = db.scalars(
        select(User).where(User.role == "admin")
    ).all()

    for admin in admins:
        print(f"Admin ID: {admin.id}")

"""Read-only financial aggregates shared by public and admin endpoints."""
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy import and_, case, func, null, or_, select
from sqlalchemy.orm import Session

from app.models import Donation, FinancialAccount, LedgerEntry, LedgerTransaction

ZERO = Decimal('0.00')
TIMEZONE = ZoneInfo('Asia/Dhaka')
ORGANIZATION_ACCOUNTS = {'cash': 'ORG-CASH', 'mobile': 'ORG-MOBILE', 'bank': 'ORG-BANK'}


def money(value: Decimal) -> str:
    return format(value, '.2f')


def public_income_expense_condition():
    """Requires the Donation outer join on ledger_transaction_id."""
    return or_(
        and_(LedgerTransaction.transaction_type == 'donation',
             FinancialAccount.account_type == 'income',
             Donation.id.is_not(None),
             Donation.verification_status == 'verified',
             Donation.is_voided.is_(False)),
        and_(LedgerTransaction.transaction_type == 'expense',
             FinancialAccount.account_type == 'expense'),
        and_(LedgerTransaction.transaction_type == 'reversal',
             FinancialAccount.account_type.in_(['income', 'expense'])),
    )


def get_financial_summary(db: Session, *, start_date: date | None = None,
                          end_date: date | None = None, monthly: bool = False) -> dict:
    """One SQL statement: current custody and recognized income/expense.

    Date filters apply only to income/expense. Custody is always current.
    Historical inactive income/expense accounts remain in the totals.
    """
    if start_date and end_date and start_date > end_date:
        raise ValueError('Start date cannot be after end date.')
    if end_date == date.max:
        raise ValueError('Invalid end date.')
    codes = list(ORGANIZATION_ACCOUNTS.values())
    is_asset = and_(FinancialAccount.account_type == 'asset',
                    FinancialAccount.code.in_(codes), FinancialAccount.is_active.is_(True))
    recognized = public_income_expense_condition()
    if start_date:
        recognized = and_(recognized, LedgerTransaction.occurred_at >= datetime.combine(start_date, time.min, tzinfo=TIMEZONE))
    if end_date:
        recognized = and_(recognized, LedgerTransaction.occurred_at < datetime.combine(end_date + timedelta(days=1), time.min, tzinfo=TIMEZONE))
    month = (case((FinancialAccount.account_type.in_(['income', 'expense']),
                   func.to_char(func.timezone('Asia/Dhaka', LedgerTransaction.occurred_at), 'YYYY-MM')),
                  else_=None) if monthly else null())
    posted = (select(LedgerEntry.account_id.label('account_id'), month.label('report_month'),
                     (LedgerEntry.debit - LedgerEntry.credit).label('net'))
              .select_from(LedgerEntry)
              .join(LedgerTransaction, LedgerTransaction.id == LedgerEntry.transaction_id)
              .join(FinancialAccount, FinancialAccount.id == LedgerEntry.account_id)
              .outerjoin(Donation, Donation.ledger_transaction_id == LedgerTransaction.id)
              .where(LedgerTransaction.status == 'posted', FinancialAccount.currency == 'BDT',
                     FinancialAccount.owner_id.is_(None), or_(is_asset, recognized))
              .subquery('posted_financial_rows'))
    statement = (select(FinancialAccount.code, FinancialAccount.name, FinancialAccount.account_type,
                        posted.c.report_month, func.coalesce(func.sum(posted.c.net), ZERO).label('net'),
                        func.count(posted.c.account_id).label('entry_count'))
                 .select_from(FinancialAccount)
                 .outerjoin(posted, posted.c.account_id == FinancialAccount.id)
                 .where(FinancialAccount.currency == 'BDT', FinancialAccount.owner_id.is_(None),
                        or_(is_asset, FinancialAccount.account_type.in_(['income', 'expense'])))
                 .group_by(FinancialAccount.code, FinancialAccount.name, FinancialAccount.account_type,
                           posted.c.report_month))
    balances = {}
    income = expense = ZERO
    expense_codes = set()
    months = {}
    categories = {'income': {}, 'expense': {}}
    for row in db.execute(statement):
        net = Decimal(row.net)
        if row.account_type == 'asset':
            balances[row.code] = net
            continue
        if row.account_type == 'expense':
            expense_codes.add(row.code)
        if not row.entry_count:
            continue
        amount = -net if row.account_type == 'income' else net
        if row.account_type == 'income':
            income += amount
        else:
            expense += amount
        bucket = categories[row.account_type].setdefault(row.code, {'name': row.name, 'amount': ZERO})
        bucket['amount'] += amount
        if monthly and row.report_month is not None:
            bucket = months.setdefault(row.report_month, {'income': ZERO, 'expense': ZERO})
            bucket[row.account_type] += amount
    missing = sorted(set(codes) - balances.keys())
    return {'total_donations': money(income), 'total_expenses': money(expense),
            'net_income': money(income - expense),
            'available_balance': money(sum(balances.values(), ZERO)) if not missing else None,
            'accounts_configured': not missing, 'missing_accounts': missing,
            'balances': {key: money(balances[code]) if code in balances else None
                         for key, code in ORGANIZATION_ACCOUNTS.items()},
            'monthly_report': [{'month': month, 'income': money(v['income']),
                                'expense': money(v['expense']), 'net': money(v['income'] - v['expense'])}
                               for month, v in sorted(months.items())],
            'donation_categories': [{'code': code, 'name': v['name'], 'amount': money(v['amount'])}
                                    for code, v in sorted(categories['income'].items())],
            'expense_categories': [{'code': code, 'name': v['name'], 'amount': money(v['amount'])}
                                   for code, v in sorted(categories['expense'].items())],
            'expense_account_count': len(expense_codes)}

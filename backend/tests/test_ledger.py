
from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

import pytest

from app.services.ledger import (
    InvalidAmountError,
    InvalidAccountError,
    UnbalancedTransactionError,
    LedgerLine,
    build_balanced_transfer,
    build_reversal_lines,
    build_request_hash,
    normalize_money,
    validate_ledger_lines,
)


# =========================================
# Money Validation
# =========================================

@pytest.mark.parametrize(
    "value,expected",
    [
        ("100", Decimal("100.00")),
        ("1500.50", Decimal("1500.50")),
        (500, Decimal("500.00")),
        (Decimal("0.00"), Decimal("0.00")),
        ("999999999999.99", Decimal("999999999999.99")),
    ],
)
def test_normalize_valid_money(
    value,
    expected,
):
    assert normalize_money(value) == expected


@pytest.mark.parametrize(
    "value",
    [
        "-100",
        "10.999",
        "NaN",
        "Infinity",
        "invalid",
        "1000000000000.00",
        10.50,
        True,
    ],
)
def test_reject_invalid_money(value):

    with pytest.raises(InvalidAmountError):
        normalize_money(value)


# =========================================
# Ledger Entry Validation
# =========================================

def test_reject_empty_ledger_entry():

    with pytest.raises(InvalidAmountError):
        LedgerLine(
            account_id=uuid4(),
        )


def test_reject_debit_and_credit_together():

    with pytest.raises(InvalidAmountError):
        LedgerLine(
            account_id=uuid4(),
            debit=Decimal("100.00"),
            credit=Decimal("100.00"),
        )


def test_balanced_transaction():

    lines = [
        LedgerLine(
            account_id=uuid4(),
            debit=Decimal("5000.00"),
        ),
        LedgerLine(
            account_id=uuid4(),
            credit=Decimal("5000.00"),
        ),
    ]

    debit, credit = validate_ledger_lines(lines)

    assert debit == Decimal("5000.00")
    assert credit == Decimal("5000.00")


def test_unbalanced_transaction():

    lines = [
        LedgerLine(
            account_id=uuid4(),
            debit=Decimal("5000.00"),
        ),
        LedgerLine(
            account_id=uuid4(),
            credit=Decimal("4000.00"),
        ),
    ]

    with pytest.raises(UnbalancedTransactionError):
        validate_ledger_lines(lines)


def test_reject_single_entry_transaction():

    lines = [
        LedgerLine(
            account_id=uuid4(),
            debit=Decimal("100.00"),
        ),
    ]

    with pytest.raises(UnbalancedTransactionError):
        validate_ledger_lines(lines)


def test_reject_single_account_transaction():

    account_id = uuid4()

    lines = [
        LedgerLine(
            account_id=account_id,
            debit=Decimal("100.00"),
        ),
        LedgerLine(
            account_id=account_id,
            credit=Decimal("100.00"),
        ),
    ]

    with pytest.raises(UnbalancedTransactionError):
        validate_ledger_lines(lines)


# =========================================
# Transfer Validation
# =========================================

def test_build_balanced_transfer():

    debit_account = uuid4()
    credit_account = uuid4()

    lines = build_balanced_transfer(
        debit_account_id=debit_account,
        credit_account_id=credit_account,
        amount="3000.00",
    )

    assert len(lines) == 2
    assert lines[0].debit == Decimal("3000.00")
    assert lines[1].credit == Decimal("3000.00")


def test_reject_same_account_transfer():

    account_id = uuid4()

    with pytest.raises(InvalidAccountError):
        build_balanced_transfer(
            debit_account_id=account_id,
            credit_account_id=account_id,
            amount="100",
        )


def test_reject_zero_amount_transfer():

    with pytest.raises(InvalidAmountError):
        build_balanced_transfer(
            debit_account_id=uuid4(),
            credit_account_id=uuid4(),
            amount="0.00",
        )


# =========================================
# Reversal Validation
# =========================================

def test_reverse_transaction():

    original = build_balanced_transfer(
        debit_account_id=uuid4(),
        credit_account_id=uuid4(),
        amount="1500.00",
    )

    reversed_lines = build_reversal_lines(original)

    assert reversed_lines[0].credit == Decimal("1500.00")
    assert reversed_lines[1].debit == Decimal("1500.00")

    assert reversed_lines[0].account_id == original[0].account_id
    assert reversed_lines[1].account_id == original[1].account_id

    assert validate_ledger_lines(reversed_lines) == (
        Decimal("1500.00"),
        Decimal("1500.00"),
    )


# =========================================
# Idempotency Fingerprint
# =========================================

def test_same_request_hash():

    lines = build_balanced_transfer(
        debit_account_id=uuid4(),
        credit_account_id=uuid4(),
        amount="500.00",
    )

    occurred_at = datetime.now(timezone.utc)

    first_hash = build_request_hash(
        transaction_type="donation",
        description="Cash donation",
        occurred_at=occurred_at,
        lines=lines,
    )

    second_hash = build_request_hash(
        transaction_type="donation",
        description="Cash donation",
        occurred_at=occurred_at,
        lines=list(reversed(lines)),
    )

    assert first_hash == second_hash
    assert len(first_hash) == 64


def test_changed_amount_changes_hash():

    debit_account = uuid4()
    credit_account = uuid4()

    occurred_at = datetime.now(timezone.utc)

    first_lines = build_balanced_transfer(
        debit_account_id=debit_account,
        credit_account_id=credit_account,
        amount="500.00",
    )

    second_lines = build_balanced_transfer(
        debit_account_id=debit_account,
        credit_account_id=credit_account,
        amount="700.00",
    )

    first_hash = build_request_hash(
        transaction_type="donation",
        description="Cash donation",
        occurred_at=occurred_at,
        lines=first_lines,
    )

    second_hash = build_request_hash(
        transaction_type="donation",
        description="Cash donation",
        occurred_at=occurred_at,
        lines=second_lines,
    )

    assert first_hash != second_hash


# =========================================
# Complete Financial Flow Simulation
# =========================================

def test_donation_handover_and_expense():

    volunteer_cash = uuid4()
    organization_cash = uuid4()
    donation_income = uuid4()
    expense_account = uuid4()

    donation = build_balanced_transfer(
        debit_account_id=volunteer_cash,
        credit_account_id=donation_income,
        amount="5000.00",
    )

    handover = build_balanced_transfer(
        debit_account_id=organization_cash,
        credit_account_id=volunteer_cash,
        amount="3000.00",
    )

    expense = build_balanced_transfer(
        debit_account_id=expense_account,
        credit_account_id=organization_cash,
        amount="1000.00",
    )

    all_lines = donation + handover + expense

    def net_debit(account_id):

        return sum(
            (
                line.debit - line.credit
                for line in all_lines
                if line.account_id == account_id
            ),
            Decimal("0.00"),
        )

    volunteer_balance = net_debit(volunteer_cash)
    organization_balance = net_debit(organization_cash)
    total_income = -net_debit(donation_income)
    total_expense = net_debit(expense_account)

    assert volunteer_balance == Decimal("2000.00")
    assert organization_balance == Decimal("2000.00")
    assert total_income == Decimal("5000.00")
    assert total_expense == Decimal("1000.00")

    assert (
        volunteer_balance + organization_balance
        == total_income - total_expense
    )

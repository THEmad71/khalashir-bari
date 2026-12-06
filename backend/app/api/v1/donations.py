from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID, uuid4

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
)
from sqlalchemy import func, or_, select
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_user,
    require_admin,
    require_csrf,
)
from app.core.config import get_settings
from app.db.session import get_db
from app.models import (
    Donation,
    DonationAuditLog,
    LedgerTransaction,
    User,
)
from app.schemas.donation import (
    DonationAuditLogResponse,
    DonationCreate,
    DonationListResponse,
    DonationResponse,
    DonationUpdate,
    DonationVerificationRequest,
    DonationVoidRequest,
)
from app.services.ledger import (
    LedgerError,
    get_donation_receiving_account,
    get_donation_income_account,
    prepare_donation_posting,
    finalize_transaction,
)

router = APIRouter(
    prefix="/donations",
    tags=["Donations"],
)

# All new donations belong to the organization-wide community development fund.
COMMUNITY_DONATION_CATEGORY = "community_development"

def require_preview_environment():
    if get_settings().app_env != "development":
        raise HTTPException(
            status_code=503,
            detail="Financial posting is not enabled.",
        )

def require_financial_posting_enabled():
    settings = get_settings()

    if settings.app_env == "development":
        return

    if (
        settings.app_env == "production"
        and settings.financial_posting_enabled
    ):
        return

    raise HTTPException(
        status_code=503,
        detail="Financial posting is not enabled.",
    )

def donation_snapshot(donation: Donation) -> dict:
    return DonationResponse.model_validate(
        donation
    ).model_dump(mode="json")


def record_audit(
    db: Session,
    donation: Donation,
    actor: User,
    action: str,
    old_values: dict | None = None,
    new_values: dict | None = None,
    reason: str | None = None,
):
    db.add(
        DonationAuditLog(
            donation_id=donation.id,
            actor_id=actor.id,
            action=action,
            old_values=old_values,
            new_values=new_values,
            reason=reason,
        )
    )


def handle_database_error(
    db: Session,
    error: DBAPIError,
):
    db.rollback()

    original = error.orig
    sqlstate = getattr(original, "sqlstate", None)

    if (
        not sqlstate
        and original.args
        and isinstance(original.args[0], dict)
    ):
        sqlstate = original.args[0].get("C")

    if sqlstate == "23505":
        raise HTTPException(
            status_code=409,
            detail="A duplicate donation reference exists.",
        ) from error

    raise error


def scoped_statement(current_user: User):
    statement = select(Donation)

    if current_user.role != "admin":
        statement = statement.where(
            Donation.recorded_by == current_user.id
        )

    return statement


def find_donation(
    db: Session,
    donation_id: UUID,
    current_user: User,
    lock: bool = False,
):
    statement = scoped_statement(
        current_user
    ).where(
        Donation.id == donation_id
    )

    if lock:
        statement = statement.with_for_update().execution_options(populate_existing=True)

    donation = db.scalar(statement)

    if donation is None:
        raise HTTPException(
            status_code=404,
            detail="Donation not found.",
        )

    return donation


def require_pending(donation: Donation):
    if (
        donation.is_voided
        or donation.verification_status != "pending"
    ):
        raise HTTPException(
            status_code=409,
            detail=(
                "Only active pending donations "
                "can be modified."
            ),
        )


@router.post(
    "",
    response_model=DonationResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def create_donation(
    payload: DonationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_financial_posting_enabled()

    donation_data = payload.model_dump(mode="python")
    donation_data["category"] = COMMUNITY_DONATION_CATEGORY

    donation = Donation(
        **donation_data,
        currency="BDT",
        receipt_number=f"KB-{uuid4().hex.upper()}",
        recorded_by=current_user.id,
        verification_status="pending",
    )

    try:
        db.add(donation)
        db.flush()
        db.refresh(donation)

        record_audit(
            db=db,
            donation=donation,
            actor=current_user,
            action="created",
            new_values=donation_snapshot(donation),
        )

        db.commit()

    except DBAPIError as error:
        handle_database_error(db, error)

    except Exception:
        db.rollback()
        raise

    return donation


@router.get(
    "",
    response_model=DonationListResponse,
)
def list_donations(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(
        default=None,
        max_length=150,
    ),
    verification_status: str | None = Query(
        default=None,
        pattern="^(pending|verified|rejected)$",
    ),
    include_voided: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = scoped_statement(current_user)

    if not include_voided:
        statement = statement.where(
            Donation.is_voided.is_(False)
        )

    if verification_status:
        statement = statement.where(
            Donation.verification_status
            == verification_status
        )

    if search and search.strip():
        term = f"%{search.strip()}%"

        statement = statement.where(
            or_(
                Donation.donor_name.ilike(term),
                Donation.receipt_number.ilike(term),
                Donation.transaction_id.ilike(term),
            )
        )

    total = db.scalar(
        select(func.count()).select_from(
            statement.subquery()
        )
    ) or 0

    items = db.scalars(
        statement
        .order_by(
            Donation.donation_date.desc(),
            Donation.id.desc(),
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return DonationListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/summary")
def donation_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = select(
        Donation.verification_status,
        func.count(Donation.id),
        func.coalesce(
            func.sum(Donation.amount),
            Decimal("0.00"),
        ),
    ).where(
        Donation.is_voided.is_(False)
    )

    if current_user.role != "admin":
        statement = statement.where(
            Donation.recorded_by == current_user.id
        )

    rows = db.execute(
        statement.group_by(
            Donation.verification_status
        )
    ).all()

    result = {
        "pending_count": 0,
        "pending_amount": "0.00",
        "verified_count": 0,
        "verified_amount": "0.00",
        "rejected_count": 0,
        "rejected_amount": "0.00",
        "currency": "BDT",
    }

    for verification, count, amount in rows:
        result[f"{verification}_count"] = count
        result[f"{verification}_amount"] = format(
            amount,
            ".2f",
        )

    return result


@router.get(
    "/{donation_id}",
    response_model=DonationResponse,
)
def get_donation(
    donation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return find_donation(
        db,
        donation_id,
        current_user,
    )


@router.patch(
    "/{donation_id}",
    response_model=DonationResponse,
    dependencies=[Depends(require_csrf)],
)
def update_donation(
    donation_id: UUID,
    payload: DonationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    require_financial_posting_enabled()

    donation = find_donation(
        db,
        donation_id,
        current_user,
        lock=True,
    )

    require_pending(donation)

    old_values = donation_snapshot(donation)

    try:
        updates = payload.model_dump(
            exclude={"reason", "category"}
        )

        for field, value in updates.items():
            setattr(donation, field, value)

        db.flush()
        db.refresh(donation)

        record_audit(
            db=db,
            donation=donation,
            actor=current_user,
            action="updated",
            old_values=old_values,
            new_values=donation_snapshot(donation),
            reason=payload.reason,
        )

        db.commit()

    except DBAPIError as error:
        handle_database_error(db, error)

    except Exception:
        db.rollback()
        raise

    return donation



@router.post(
    "/{donation_id}/verify",
    response_model=DonationResponse,
    dependencies=[Depends(require_csrf)],
)
def verify_donation(
    donation_id: UUID,
    payload: DonationVerificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    require_financial_posting_enabled()

    donation = find_donation(
        db,
        donation_id,
        current_user,
        lock=True,
    )

    if (
        payload.decision == "verify"
        and donation.verification_status == "verified"
        and donation.ledger_transaction_id is not None
        and not donation.is_voided
    ):
        transaction = db.get(LedgerTransaction, donation.ledger_transaction_id)
        if (
            transaction is None
            or transaction.status != "posted"
            or transaction.transaction_type != "donation"
            or transaction.source_type != "donation"
            or transaction.source_id != donation.id
        ):
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail="Verified donation ledger requires review.",
            )
        db.commit()
        return donation

    require_pending(donation)
    old_values = donation_snapshot(donation)

    try:
        existing_posting = db.scalar(
            select(LedgerTransaction.id).where(
                LedgerTransaction.source_type == "donation",
                LedgerTransaction.source_id == donation.id,
            ).limit(1)
        )

        if existing_posting is not None:
            raise HTTPException(
                status_code=409,
                detail="Existing ledger transaction requires review.",
            )

        if payload.decision == "reject":
            donation.verification_status = "rejected"
            donation.verified_by = current_user.id
            donation.verified_at = datetime.now(timezone.utc)

            db.flush()

            record_audit(
                db=db,
                donation=donation,
                actor=current_user,
                action="rejected",
                old_values=old_values,
                new_values=donation_snapshot(donation),
                reason=payload.reason,
            )

            db.commit()
            return donation

        if donation.payment_method != "cash":
            raise HTTPException(
                status_code=409,
                detail="Only cash donations are supported.",
            )

        recorder = db.scalar(
            select(User)
            .where(User.id == donation.recorded_by)
            .execution_options(populate_existing=True)
        )

        if recorder is None:
            raise HTTPException(
                status_code=409,
                detail="Donation recorder not found.",
            )

        receiving = get_donation_receiving_account(
            db,
            payment_method=donation.payment_method,
            recorded_by=recorder.id,
            recorder_role=recorder.role,
        )

        income = get_donation_income_account(
            db,
            COMMUNITY_DONATION_CATEGORY,
        )

        transaction = prepare_donation_posting(
            db,
            donation_id=donation.id,
            actor_id=current_user.id,
            amount=donation.amount,
            occurred_at=donation.donation_date,
            receiving_account_id=receiving.id,
            income_account_id=income.id,
        )

        finalize_transaction(db, transaction)

        donation.verification_status = "verified"
        donation.verified_by = current_user.id
        donation.verified_at = datetime.now(timezone.utc)
        donation.ledger_transaction_id = transaction.id

        db.flush()

        record_audit(
            db=db,
            donation=donation,
            actor=current_user,
            action="verified",
            old_values=old_values,
            new_values=donation_snapshot(donation),
            reason=payload.reason,
        )

        db.commit()
        db.refresh(donation)

        return donation

    except HTTPException:
        db.rollback()
        raise

    except LedgerError as error:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=str(error),
        ) from error

    except Exception:
        db.rollback()
        raise


@router.post(
    "/{donation_id}/void",
    response_model=DonationResponse,
    dependencies=[Depends(require_csrf)],
)
def void_donation(
    donation_id: UUID,
    payload: DonationVoidRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    require_financial_posting_enabled()

    donation = find_donation(
        db,
        donation_id,
        current_user,
        lock=True,
    )

    require_pending(donation)

    old_values = donation_snapshot(donation)

    try:
        donation.is_voided = True
        donation.voided_at = datetime.now(
            timezone.utc
        )
        donation.voided_by = current_user.id
        donation.void_reason = payload.reason

        db.flush()
        db.refresh(donation)

        record_audit(
            db=db,
            donation=donation,
            actor=current_user,
            action="voided",
            old_values=old_values,
            new_values=donation_snapshot(donation),
            reason=payload.reason,
        )

        db.commit()

    except Exception:
        db.rollback()
        raise

    return donation


@router.get(
    "/{donation_id}/audit",
    response_model=list[DonationAuditLogResponse],
)
def get_donation_audit(
    donation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    find_donation(
        db,
        donation_id,
        current_user,
    )

    return db.scalars(
        select(DonationAuditLog)
        .where(
            DonationAuditLog.donation_id
            == donation_id
        )
        .order_by(
            DonationAuditLog.created_at.desc()
        )
    ).all()

@router.post(
    "/{donation_id}/posting-preview",
    dependencies=[Depends(require_csrf)],
)
def preview_donation_posting(
    donation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    require_preview_environment()

    donation = find_donation(
        db,
        donation_id,
        current_user,
        lock=True,
    )

    require_pending(donation)

    existing_posting = db.scalar(
        select(LedgerTransaction.id)
        .where(
            LedgerTransaction.source_type == "donation",
            LedgerTransaction.source_id == donation.id,
        )
        .limit(1)
    )
    if existing_posting is not None:
        raise HTTPException(
            status_code=409,
            detail="An existing ledger transaction requires review.",
        )

    if donation.payment_method != "cash":
        raise HTTPException(
            status_code=409,
            detail="Only cash donations are supported in this preview.",
        )

    recorder = db.scalar(
        select(User)
        .where(User.id == donation.recorded_by)
        .execution_options(populate_existing=True)
    )

    if recorder is None:
        raise HTTPException(
            status_code=409,
            detail="Donation recorder not found.",
        )

    try:
        with db.begin_nested() as preview:
            receiving = get_donation_receiving_account(
                db,
                payment_method=donation.payment_method,
                recorded_by=recorder.id,
                recorder_role=recorder.role,
            )

            income = get_donation_income_account(
                db,
                COMMUNITY_DONATION_CATEGORY,
            )

            transaction = prepare_donation_posting(
                db,
                donation_id=donation.id,
                actor_id=current_user.id,
                amount=donation.amount,
                occurred_at=donation.donation_date,
                receiving_account_id=receiving.id,
                income_account_id=income.id,
            )

            old_values = donation_snapshot(donation)
            finalize_transaction(db, transaction)

            donation.verification_status = "verified"
            donation.verified_by = current_user.id
            donation.verified_at = datetime.now(timezone.utc)
            donation.ledger_transaction_id = transaction.id
            db.flush()
            db.refresh(donation)

            record_audit(
                db=db,
                donation=donation,
                actor=current_user,
                action="verified",
                old_values=old_values,
                new_values=donation_snapshot(donation),
                reason="Development posting preview",
            )
            db.flush()

            result = {
                "success": True,
                "amount": format(donation.amount, ".2f"),
                "receiving_account": receiving.name,
                "income_account": income.name,
                "message": "Verification and posting preview successful. All changes rolled back; no money was posted.",
            }

            preview.rollback()

        db.rollback()
        return result

    except LedgerError as error:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=str(error),
        ) from error

    except Exception:
        db.rollback()
        raise

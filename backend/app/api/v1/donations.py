
from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID
import secrets

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
)
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_user,
    require_admin,
    require_csrf,
)
from app.db.session import get_db
from app.models import (
    Donation,
    DonationAuditLog,
    User,
)
from app.schemas.donation import (
    DonationAuditLogResponse,
    DonationCreate,
    DonationListResponse,
    DonationResponse,
    DonationUpdate,
    DonationVoidRequest,
)


router = APIRouter(
    prefix="/donations",
    tags=["Donations"],
)


def generate_receipt_number() -> str:
    """Generate a cryptographically random receipt number."""
    return f"KB-{secrets.token_hex(8).upper()}"


def json_safe(value):
    """Convert values into JSON-compatible representations."""
    if isinstance(value, dict):
        return {
            key: json_safe(item)
            for key, item in value.items()
        }

    if isinstance(value, list):
        return [json_safe(item) for item in value]

    if isinstance(value, (UUID, datetime)):
        return str(value)

    if isinstance(value, Decimal):
        return str(value)

    return value


def donation_snapshot(donation: Donation) -> dict:
    """Capture relevant donation fields for audit history."""
    return {
        "donor_name": donation.donor_name,
        "donor_phone": donation.donor_phone,
        "amount": str(donation.amount),
        "currency": donation.currency,
        "category": donation.category,
        "payment_method": donation.payment_method,
        "transaction_id": donation.transaction_id,
        "donation_date": donation.donation_date.isoformat(),
        "receipt_number": donation.receipt_number,
        "is_voided": donation.is_voided,
        "voided_at": (
            donation.voided_at.isoformat()
            if donation.voided_at
            else None
        ),
        "voided_by": (
            str(donation.voided_by)
            if donation.voided_by
            else None
        ),
        "void_reason": donation.void_reason,
        "notes": donation.notes,
    }


def record_audit(
    db: Session,
    donation: Donation,
    actor: User,
    action: str,
    old_values: dict | None = None,
    new_values: dict | None = None,
    reason: str | None = None,
) -> None:
    """Add an audit event to the current database transaction."""

    db.add(
        DonationAuditLog(
            donation_id=donation.id,
            actor_id=actor.id,
            action=action,
            old_values=json_safe(old_values),
            new_values=json_safe(new_values),
            reason=reason,
        )
    )


def commit_transaction(db: Session) -> None:
    """Commit changes and translate integrity errors safely."""
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "The operation conflicts with an existing "
                "financial record."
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
    """Create a donation. Admin and volunteers are allowed."""

    donation = Donation(
        donor_name=payload.donor_name,
        donor_phone=payload.donor_phone,
        amount=payload.amount,
        currency="BDT",
        category=payload.category.value,
        payment_method=payload.payment_method.value,
        transaction_id=payload.transaction_id,
        donation_date=payload.donation_date,
        receipt_number=generate_receipt_number(),
        recorded_by=current_user.id,
        notes=payload.notes,
    )

    try:
        db.add(donation)
        db.flush()

        record_audit(
            db=db,
            donation=donation,
            actor=current_user,
            action="created",
            new_values=donation_snapshot(donation),
        )

        commit_transaction(db)
        db.refresh(donation)

    except HTTPException:
        raise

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
    search: str | None = Query(default=None, max_length=150),
    include_voided: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return paginated donation records."""

    statement = select(Donation)
    if current_user.role != "admin":
        statement = statement.where(
            Donation.recorded_by == current_user.id
        )

    if not include_voided:
        statement = statement.where(
            Donation.is_voided.is_(False)
        )

    if search:
        search_term = f"%{search.strip()}%"

        statement = statement.where(
            or_(
                Donation.donor_name.ilike(search_term),
                Donation.receipt_number.ilike(search_term),
                Donation.transaction_id.ilike(search_term),
            )
        )

    total = db.scalar(
        select(func.count()).select_from(
            statement.order_by(None).subquery()
        )
    ) or 0

    items = db.scalars(
        statement
        .order_by(Donation.donation_date.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return DonationListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/summary",
)
def donation_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return financial totals excluding voided donations."""

    statement = select(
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
    total_count, total_amount = db.execute(
        statement
    ).one()

    return {
        "total_donations": total_count,
        "total_amount": total_amount,
        "currency": "BDT",
    }


@router.get(
    "/{donation_id}",
    response_model=DonationResponse,
)
def get_donation(
    donation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve a donation by UUID."""

    donation = db.get(Donation, donation_id)

    if donation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )
    if (
         current_user.role != "admin"
             and donation.recorded_by != current_user.id
        ):
        raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Donation not found.",
    )
    return donation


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
    """Update a donation. Administrators only."""

    donation = db.scalar(
        select(Donation)
        .where(Donation.id == donation_id)
        .with_for_update()
    )

    if donation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )

    if donation.is_voided:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Voided donations cannot be modified.",
        )

    old_values = donation_snapshot(donation)

    updates = payload.model_dump(exclude_unset=True)

    for field, value in updates.items():
        if field in {"category", "payment_method"}:
            value = value.value

        setattr(donation, field, value)

    new_values = donation_snapshot(donation)

    if old_values == new_values:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No changes were provided.",
        )

    try:
        record_audit(
            db=db,
            donation=donation,
            actor=current_user,
            action="updated",
            old_values=old_values,
            new_values=new_values,
        )

        commit_transaction(db)
        db.refresh(donation)

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    return donation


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
    """Void a donation without deleting its financial history."""

    donation = db.scalar(
        select(Donation)
        .where(Donation.id == donation_id)
        .with_for_update()
    )

    if donation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )

    if donation.is_voided:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Donation has already been voided.",
        )

    old_values = donation_snapshot(donation)

    donation.is_voided = True
    donation.voided_at = datetime.now(timezone.utc)
    donation.voided_by = current_user.id
    donation.void_reason = payload.reason

    new_values = donation_snapshot(donation)

    try:
        record_audit(
            db=db,
            donation=donation,
            actor=current_user,
            action="voided",
            old_values=old_values,
            new_values=new_values,
            reason=payload.reason,
        )

        commit_transaction(db)
        db.refresh(donation)

    except HTTPException:
        raise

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
    """Retrieve audit history. Administrators only."""

    donation = db.get(Donation, donation_id)

    if donation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )

    logs = db.scalars(
        select(DonationAuditLog)
        .where(
            DonationAuditLog.donation_id == donation_id
        )
        .order_by(DonationAuditLog.created_at.desc())
    ).all()

    return logs

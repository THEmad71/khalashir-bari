from fastapi import APIRouter

from app.schemas.system import OrganizationResponse


router = APIRouter(
    prefix="/public",
    tags=["Public"],
)


@router.get(
    "/organization",
    response_model=OrganizationResponse,
)
def get_organization():
    return OrganizationResponse(
        name_bn="খালাছির বাড়ি উন্নয়নমূলক সংগঠন",
        name_en="Khalashir Bari Development Organization",
    )
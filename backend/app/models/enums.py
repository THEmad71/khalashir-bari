from enum import StrEnum


class UserRole(StrEnum):
    ADMIN = "admin"
    VOLUNTEER = "volunteer"

from enum import StrEnum


class UserRole(StrEnum):
    ADMIN = "admin"
    VOLUNTEER = "volunteer"


class DonationCategory(StrEnum):
    GENERAL = "general"
    EDUCATION = "education"
    HEALTH = "health"
    RELIEF = "relief"
    COMMUNITY_DEVELOPMENT = "community_development"
    OTHER = "other"


class PaymentMethod(StrEnum):
    CASH = "cash"
    BANK_TRANSFER = "bank_transfer"
    MOBILE_BANKING = "mobile_banking"
    OTHER = "other"

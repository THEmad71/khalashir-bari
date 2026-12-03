
from app.db.session import SessionLocal
from app.models import OrganizationSettings


def seed_organization_settings():

    with SessionLocal() as db:

        existing = db.get(
            OrganizationSettings,
            1,
        )

        if existing is not None:

            print(
                "Organization settings already exist."
            )

            return

        settings = OrganizationSettings(
            id=1,

            name_bn="খালাছির বাড়ি উন্নয়নমূলক সংগঠন",

            name_en=(
                "Khalashir Bari Development Organization"
            ),
        )

        try:

            db.add(settings)

            db.commit()

            print(
                "Organization settings created successfully."
            )

        except Exception:

            db.rollback()

            raise


if __name__ == "__main__":

    seed_organization_settings()

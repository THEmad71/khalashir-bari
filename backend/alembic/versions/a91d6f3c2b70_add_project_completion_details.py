
"""Add completion details to projects."""

from alembic import op
import sqlalchemy as sa


revision = "a91d6f3c2b70"
down_revision = "7c1dfc639ad4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "projects",
        sa.Column(
            "completion_details",
            sa.Text(),
            nullable=True,
        ),
        schema="public",
    )


def downgrade() -> None:
    op.drop_column(
        "projects",
        "completion_details",
        schema="public",
    )

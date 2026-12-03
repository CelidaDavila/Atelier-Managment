"""Create the customer table."""

from alembic import op
import sqlalchemy as sa

revision = "31d8bf5a907c"
down_revision = "6b4ef0aa172c"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "customer",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("email", sa.String, nullable=False),
        sa.Column("phone", sa.String, nullable=False),
    )


def downgrade():
    op.drop_table("customer")

"""Store uploaded product photos."""

from alembic import op
import sqlalchemy as sa

revision = "7f43c86ad219"
down_revision = "704ef69cb2a1"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("product") as table:
        table.add_column(sa.Column("photo_type", sa.String(), nullable=True))
        table.add_column(sa.Column("photo_bytes", sa.LargeBinary(), nullable=True))


def downgrade():
    with op.batch_alter_table("product") as table:
        table.drop_column("photo_bytes")
        table.drop_column("photo_type")

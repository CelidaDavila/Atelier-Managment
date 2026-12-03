"""Preserve the sample customers referenced by the sample sales."""

from alembic import op
import sqlalchemy as sa

revision = "a4f2e91c703b"
down_revision = "31d8bf5a907c"
branch_labels = None
depends_on = None

customers = sa.table(
    "customer",
    sa.column("id", sa.Integer),
    sa.column("name", sa.String),
    sa.column("email", sa.String),
    sa.column("phone", sa.String),
)


def upgrade():
    connection = op.get_bind()
    if connection.scalar(sa.select(customers.c.id).limit(1)) is None:
        op.bulk_insert(customers, [
            {"id": 1, "name": "Elena Robles", "email": "elena@correo.mx", "phone": "55 1234 8801"},
            {"id": 2, "name": "Mariana Vélez", "email": "mariana@correo.mx", "phone": "55 2940 1132"},
            {"id": 3, "name": "Sofía Luna", "email": "sofia@correo.mx", "phone": "55 8821 4600"},
        ])


def downgrade():
    # Preserve records that users may have edited since the upgrade.
    pass

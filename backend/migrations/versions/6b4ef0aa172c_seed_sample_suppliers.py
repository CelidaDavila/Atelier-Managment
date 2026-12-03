"""Preserve the sample suppliers referenced by the sample products."""

from alembic import op
import sqlalchemy as sa

revision = "6b4ef0aa172c"
down_revision = "00cf2f3954b8"
branch_labels = None
depends_on = None

suppliers = sa.table(
    "supplier",
    sa.column("id", sa.Integer),
    sa.column("name", sa.String),
    sa.column("contact", sa.String),
    sa.column("email", sa.String),
    sa.column("phone", sa.String),
)

sample_suppliers = [
    {"id": 1, "name": "Maison Textil", "contact": "Claudia Ríos", "email": "pedidos@maisontextil.mx", "phone": "55 4008 2190"},
    {"id": 2, "name": "Atelier del Sur", "contact": "Pablo Serra", "email": "ventas@atelierdelsur.mx", "phone": "33 2188 4401"},
    {"id": 3, "name": "Lino & Forma", "contact": "Teresa Vidal", "email": "hola@linoforma.mx", "phone": "81 1992 3170"},
]


def upgrade():
    connection = op.get_bind()
    if connection.scalar(sa.select(suppliers.c.id).limit(1)) is None:
        op.bulk_insert(suppliers, sample_suppliers)


def downgrade():
    # Keep supplier records because users can edit them after the upgrade.
    pass

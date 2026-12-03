"""Load the sales previously displayed as examples in React."""

from datetime import datetime, timedelta, timezone

from alembic import op
import sqlalchemy as sa

revision = "62741fd0a5c2"
down_revision = "b81154efd811"
branch_labels = None
depends_on = None


def upgrade():
    sales = sa.table(
        "sale", sa.column("id", sa.Integer), sa.column("date", sa.String),
        sa.column("customer_id", sa.Integer),
    )
    items = sa.table(
        "sale_item", sa.column("sale_id", sa.Integer), sa.column("product_id", sa.Integer),
        sa.column("name", sa.String), sa.column("size", sa.String),
        sa.column("color", sa.String), sa.column("qty", sa.Integer),
        sa.column("price_cents", sa.Integer),
    )
    if op.get_bind().scalar(sa.select(sales.c.id).limit(1)) is not None:
        return

    now = datetime.now(timezone.utc)
    op.bulk_insert(sales, [
        {"id": 1046, "date": (now - timedelta(hours=23)).isoformat(), "customer_id": None},
        {"id": 1047, "date": (now - timedelta(minutes=145)).isoformat(), "customer_id": 2},
        {"id": 1048, "date": (now - timedelta(minutes=38)).isoformat(), "customer_id": 1},
    ])
    op.bulk_insert(items, [
        {"sale_id": 1046, "product_id": 5, "name": "Falda Plisada Noa", "size": "CH", "color": "Rosa viejo", "qty": 1, "price_cents": 245000},
        {"sale_id": 1047, "product_id": 2, "name": "Vestido Margot", "size": "CH", "color": "Negro", "qty": 1, "price_cents": 389000},
        {"sale_id": 1048, "product_id": 3, "name": "Blusa de Seda Alba", "size": "M", "color": "Perla", "qty": 1, "price_cents": 219000},
    ])


def downgrade():
    # Keep existing sales when rolling back the seed revision.
    pass

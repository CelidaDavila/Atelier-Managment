"""Preserve the catalog and initial stock previously displayed in React."""

from alembic import op
import sqlalchemy as sa

revision = "704ef69cb2a1"
down_revision = "9e3d9af276d5"
branch_labels = None
depends_on = None

CATALOG = [
    (1, "Blazer Étoile", "AT-BL-001", "Sastrería", 429000, 1, "#c9b6a3",
     [("CH", "Marfil", 4), ("M", "Negro", 2), ("G", "Negro", 0)]),
    (2, "Vestido Margot", "AT-VS-014", "Vestidos", 389000, 2, "#232323",
     [("CH", "Negro", 7), ("M", "Negro", 5), ("G", "Borgoña", 2)]),
    (3, "Blusa de Seda Alba", "AT-BL-021", "Blusas", 219000, 1, "#e6dfd2",
     [("CH", "Perla", 9), ("M", "Perla", 6), ("G", "Champaña", 4)]),
    (4, "Pantalón Colette", "AT-PA-008", "Pantalones", 269000, 3, "#77716b",
     [("26", "Grafito", 3), ("28", "Grafito", 2), ("30", "Camel", 0)]),
    (5, "Falda Plisada Noa", "AT-FA-005", "Faldas", 245000, 2, "#8b6f67",
     [("CH", "Rosa viejo", 8), ("M", "Rosa viejo", 3)]),
]


def upgrade():
    products = sa.table(
        "product", sa.column("id", sa.Integer), sa.column("name", sa.String),
        sa.column("sku", sa.String), sa.column("category", sa.String),
        sa.column("price_cents", sa.Integer), sa.column("supplier_id", sa.Integer),
        sa.column("tone", sa.String), sa.column("version", sa.Integer),
    )
    variants = sa.table(
        "product_variant", sa.column("product_id", sa.Integer), sa.column("size", sa.String),
        sa.column("color", sa.String), sa.column("stock", sa.Integer),
    )
    suppliers = sa.table("supplier", sa.column("id", sa.Integer), sa.column("name", sa.String))
    connection = op.get_bind()
    if connection.scalar(sa.select(products.c.id).limit(1)) is not None:
        return

    sample_names = {1: "Maison Textil", 2: "Atelier del Sur", 3: "Lino & Forma"}
    supplier_ids = {
        supplier.id for supplier in connection.execute(sa.select(suppliers))
        if sample_names.get(supplier.id) == supplier.name
    }
    op.bulk_insert(products, [
        dict(id=pid, name=name, sku=sku, category=category, price_cents=price,
             supplier_id=supplier_id if supplier_id in supplier_ids else None, tone=tone, version=1)
        for pid, name, sku, category, price, supplier_id, tone, _ in CATALOG
    ])
    op.bulk_insert(variants, [
        dict(product_id=pid, size=size, color=color, stock=stock)
        for pid, _, _, _, _, _, _, options in CATALOG
        for size, color, stock in options
    ])


def downgrade():
    # Preserve any catalog records that users have edited.
    pass

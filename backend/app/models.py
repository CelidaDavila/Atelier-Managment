from datetime import datetime, timezone

import sqlalchemy as sa
import sqlalchemy.orm as orm
from app import db

class Supplier(db.Model):
    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    name: orm.Mapped[str]
    contact: orm.Mapped[str]
    email: orm.Mapped[str]
    phone: orm.Mapped[str]

    def __repr__(self):
        return f'<Supplier {self.name}>'


class Customer(db.Model):
    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    name: orm.Mapped[str]
    email: orm.Mapped[str]
    phone: orm.Mapped[str]


class Sale(db.Model):
    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    request_id: orm.Mapped[str | None] = orm.mapped_column(unique=True)
    date: orm.Mapped[str] = orm.mapped_column(default=lambda: datetime.now(timezone.utc).isoformat())
    customer_id: orm.Mapped[int | None] = orm.mapped_column(sa.ForeignKey("customer.id"))
    items: orm.Mapped[list["SaleItem"]] = orm.relationship(
        cascade="all, delete-orphan", order_by="SaleItem.id", lazy="selectin"
    )


class SaleItem(db.Model):
    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    sale_id: orm.Mapped[int] = orm.mapped_column(sa.ForeignKey("sale.id"), index=True)
    product_id: orm.Mapped[int]
    name: orm.Mapped[str]
    size: orm.Mapped[str]
    color: orm.Mapped[str]
    qty: orm.Mapped[int]
    price_cents: orm.Mapped[int]


class Product(db.Model):
    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    name: orm.Mapped[str]
    sku: orm.Mapped[str] = orm.mapped_column(unique=True)
    category: orm.Mapped[str]
    price_cents: orm.Mapped[int]
    supplier_id: orm.Mapped[int | None] = orm.mapped_column(sa.ForeignKey("supplier.id"))
    tone: orm.Mapped[str]
    photo_type: orm.Mapped[str | None]
    photo_bytes: orm.Mapped[bytes | None] = orm.mapped_column(sa.LargeBinary, deferred=True)
    version: orm.Mapped[int] = orm.mapped_column(default=1)
    variants: orm.Mapped[list["ProductVariant"]] = orm.relationship(
        cascade="all, delete-orphan", order_by="ProductVariant.id", lazy="selectin"
    )


class ProductVariant(db.Model):
    __table_args__ = (
        sa.UniqueConstraint("product_id", "size", "color"),
        sa.CheckConstraint("stock >= 0", name="ck_product_variant_stock"),
    )

    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    product_id: orm.Mapped[int] = orm.mapped_column(sa.ForeignKey("product.id"))
    size: orm.Mapped[str]
    color: orm.Mapped[str]
    stock: orm.Mapped[int]


class StockMovement(db.Model):
    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    product_id: orm.Mapped[int] = orm.mapped_column(sa.ForeignKey("product.id"), index=True)
    size: orm.Mapped[str]
    color: orm.Mapped[str]
    delta: orm.Mapped[int]
    reason: orm.Mapped[str]
    date: orm.Mapped[str] = orm.mapped_column(default=lambda: datetime.now(timezone.utc).isoformat())


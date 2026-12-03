from uuid import UUID

from flask import Blueprint, abort, jsonify, request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from . import db
from .models import Customer, Sale, SaleItem

bp = Blueprint("sales", __name__)


def sale_json(sale):
    result = {
        "id": f"V-{sale.id}",
        "date": sale.date,
        "items": [
            {
                "productId": item.product_id,
                "name": item.name,
                "size": item.size,
                "color": item.color,
                "qty": item.qty,
                "price": item.price_cents / 100,
            }
            for item in sale.items
        ],
        "total": sum(item.qty * item.price_cents for item in sale.items) / 100,
    }
    if sale.customer_id is not None:
        result["customerId"] = sale.customer_id
    return result


def sale_item(data):
    if not isinstance(data, dict):
        abort(400)
    product_id, qty, price_cents = (data.get(key) for key in ("productId", "qty", "priceCents"))
    if type(product_id) is not int or not 0 < product_id < 2**53:
        abort(400)
    if type(qty) is not int or not 0 < qty < 2**53:
        abort(400)
    if type(price_cents) is not int or not 0 <= price_cents < 2**53:
        abort(400)
    labels = {key: data.get(key) for key in ("name", "size", "color")}
    if any(not isinstance(value, str) or not value.strip() for value in labels.values()):
        abort(400)
    return SaleItem(product_id=product_id, qty=qty, price_cents=price_cents, **labels)


@bp.get("/api/sales")
def list_sales():
    sales = db.session.scalars(select(Sale).order_by(Sale.id.desc()))
    return jsonify([sale_json(sale) for sale in sales])


@bp.post("/api/sales")
def create_sale():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)
    request_id = data.get("requestId")
    if not isinstance(request_id, str):
        abort(400)
    try:
        request_id = str(UUID(request_id))
    except ValueError:
        abort(400)

    raw_items = data.get("items")
    if not isinstance(raw_items, list) or not raw_items:
        abort(400)
    items = [sale_item(item) for item in raw_items]
    variants = {(item.product_id, item.size, item.color) for item in items}
    if len(variants) != len(items) or sum(item.qty * item.price_cents for item in items) >= 2**53:
        abort(400)

    customer_id = data.get("customerId")
    if customer_id is not None and (
        type(customer_id) is not int
        or not 0 < customer_id < 2**53
        or db.session.get(Customer, customer_id) is None
    ):
        abort(400)

    sale = Sale(request_id=request_id, customer_id=customer_id, items=items)
    db.session.add(sale)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        existing = db.session.scalar(select(Sale).where(Sale.request_id == request_id))
        if existing is None:
            raise
        previous = sale_json(existing)
        submitted = sale_json(sale)
        if previous.get("customerId") != submitted.get("customerId") or previous["items"] != submitted["items"]:
            abort(409)
        return jsonify(previous)
    return jsonify(sale_json(sale)), 201

from flask import Blueprint, abort, jsonify, request
from sqlalchemy import select

from . import db
from .models import Supplier

bp = Blueprint("suppliers", __name__)

SUPPLIER_FIELDS = ("name", "contact", "email", "phone")


def supplier_json(supplier):
    return {"id": supplier.id, **{field: getattr(supplier, field) for field in SUPPLIER_FIELDS}}


def supplier_data():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)

    values = {}
    for field in SUPPLIER_FIELDS:
        value = data.get(field)
        if not isinstance(value, str) or not value.strip():
            abort(400)
        values[field] = value.strip()
    return values


@bp.get("/api/suppliers")
def list_suppliers():
    suppliers = db.session.scalars(select(Supplier).order_by(Supplier.id))
    return jsonify([supplier_json(supplier) for supplier in suppliers])


@bp.post("/api/suppliers")
def create_supplier():
    supplier = Supplier(**supplier_data())
    db.session.add(supplier)
    db.session.commit()
    return jsonify(supplier_json(supplier)), 201


@bp.patch("/api/suppliers/<int:supplier_id>")
def update_supplier(supplier_id):
    supplier = db.get_or_404(Supplier, supplier_id)
    for field, value in supplier_data().items():
        setattr(supplier, field, value)
    db.session.commit()
    return jsonify(supplier_json(supplier))

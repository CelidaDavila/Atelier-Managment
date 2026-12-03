from flask import Blueprint, abort, jsonify, request
from sqlalchemy import select

from . import db
from .models import Customer, Supplier

bp = Blueprint("suppliers", __name__)

SUPPLIER_FIELDS = ("name", "contact", "email", "phone")
CUSTOMER_FIELDS = ("name", "email", "phone")


def contact_json(record, fields):
    return {"id": record.id, **{field: getattr(record, field) for field in fields}}


def contact_data(fields):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)

    values = {}
    for field in fields:
        value = data.get(field)
        if not isinstance(value, str) or not value.strip():
            abort(400)
        values[field] = value.strip()
    return values


@bp.get("/api/suppliers")
def list_suppliers():
    suppliers = db.session.scalars(select(Supplier).order_by(Supplier.id))
    return jsonify([contact_json(supplier, SUPPLIER_FIELDS) for supplier in suppliers])


@bp.post("/api/suppliers")
def create_supplier():
    supplier = Supplier(**contact_data(SUPPLIER_FIELDS))
    db.session.add(supplier)
    db.session.commit()
    return jsonify(contact_json(supplier, SUPPLIER_FIELDS)), 201


@bp.patch("/api/suppliers/<int:supplier_id>")
def update_supplier(supplier_id):
    supplier = db.get_or_404(Supplier, supplier_id)
    for field, value in contact_data(SUPPLIER_FIELDS).items():
        setattr(supplier, field, value)
    db.session.commit()
    return jsonify(contact_json(supplier, SUPPLIER_FIELDS))


@bp.get("/api/customers")
def list_customers():
    customers = db.session.scalars(select(Customer).order_by(Customer.id))
    return jsonify([contact_json(customer, CUSTOMER_FIELDS) for customer in customers])


@bp.post("/api/customers")
def create_customer():
    customer = Customer(**contact_data(CUSTOMER_FIELDS))
    db.session.add(customer)
    db.session.commit()
    return jsonify(contact_json(customer, CUSTOMER_FIELDS)), 201


@bp.patch("/api/customers/<int:customer_id>")
def update_customer(customer_id):
    customer = db.get_or_404(Customer, customer_id)
    for field, value in contact_data(CUSTOMER_FIELDS).items():
        setattr(customer, field, value)
    db.session.commit()
    return jsonify(contact_json(customer, CUSTOMER_FIELDS))

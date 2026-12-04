import base64
import binascii
import re

from flask import Blueprint, Response, abort, jsonify, request
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError

from . import db
from .models import Product, ProductVariant, StockMovement, Supplier

bp = Blueprint("products", __name__)
MAX_SAFE_INTEGER = 2**53 - 1
MAX_PHOTO_BYTES = 2 * 1024 * 1024
PHOTO_SIGNATURES = {
    "image/jpeg": b"\xff\xd8\xff",
    "image/png": b"\x89PNG\r\n\x1a\n",
    "image/webp": b"RIFF",
}


def product_json(product):
    return {
        "id": product.id,
        "name": product.name,
        "sku": product.sku,
        "category": product.category,
        "price": product.price_cents / 100,
        "supplierId": product.supplier_id,
        "tone": product.tone,
        "photoUrl": f"/api/products/{product.id}/photo?v={product.version}" if product.photo_type else None,
        "version": product.version,
        "variants": [
            {"size": variant.size, "color": variant.color, "stock": variant.stock}
            for variant in product.variants
        ],
    }


def request_object():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)
    return data


def text_field(data, key):
    value = data.get(key)
    if not isinstance(value, str) or not value.strip():
        abort(400)
    return value.strip()


def integer_field(data, key, minimum=0):
    value = data.get(key)
    if type(value) is not int or not minimum <= value <= MAX_SAFE_INTEGER:
        abort(400)
    return value


def product_data(data):
    tone = text_field(data, "tone")
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", tone):
        abort(400)
    supplier_id = data.get("supplierId")
    if supplier_id is not None and (
        type(supplier_id) is not int
        or not 0 < supplier_id <= MAX_SAFE_INTEGER
        or db.session.get(Supplier, supplier_id) is None
    ):
        abort(400)
    fields = {
        "name": text_field(data, "name"),
        "sku": text_field(data, "sku").upper(),
        "category": text_field(data, "category"),
        "price_cents": integer_field(data, "priceCents"),
        "supplier_id": supplier_id,
        "tone": tone,
    }
    if "photo" in data:
        fields["photo_type"], fields["photo_bytes"] = photo_data(data["photo"])
    return fields


def photo_data(value):
    if value is None:
        return None, None
    message = "Elige una imagen PNG, JPG o WebP de hasta 2 MB."
    if not isinstance(value, str) or len(value) > 4 * ((MAX_PHOTO_BYTES + 2) // 3) + 32:
        abort(400, description=message)
    header, separator, encoded = value.partition(",")
    mime_type = header.removeprefix("data:").removesuffix(";base64")
    signature = PHOTO_SIGNATURES.get(mime_type)
    if not separator or header != f"data:{mime_type};base64" or signature is None:
        abort(400, description=message)
    try:
        photo = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error):
        abort(400, description=message)
    if len(photo) > MAX_PHOTO_BYTES or not photo.startswith(signature):
        abort(400, description=message)
    if mime_type == "image/webp" and photo[8:12] != b"WEBP":
        abort(400, description=message)
    return mime_type, photo


def variant_data(data):
    raw_variants = data.get("variants")
    if not isinstance(raw_variants, list) or not raw_variants:
        abort(400)
    variants = []
    used = set()
    for raw in raw_variants:
        if not isinstance(raw, dict):
            abort(400)
        size, color = text_field(raw, "size"), text_field(raw, "color")
        key = (size.casefold(), color.casefold())
        if key in used:
            abort(400)
        used.add(key)
        variants.append(ProductVariant(size=size, color=color, stock=integer_field(raw, "stock")))
    return variants


def lock_product(product_id, version=None):
    statement = update(Product).where(Product.id == product_id)
    if version is not None:
        statement = statement.where(Product.version == version)
    result = db.session.execute(statement.values(version=Product.version + 1))
    if result.rowcount == 0:
        if db.session.get(Product, product_id) is None:
            abort(404)
        abort(409, description="La prenda cambió. Actualiza los datos antes de volver a guardar.")
    return db.session.get(Product, product_id)


def change_stock(product, size, color, delta, reason):
    variant = next((v for v in product.variants if v.size == size and v.color == color), None)
    if variant is None:
        abort(409, description="Esta variante ya no está disponible.")
    stock = variant.stock + delta
    if not 0 <= stock <= MAX_SAFE_INTEGER:
        abort(409, description="Las existencias actuales no permiten este movimiento.")
    variant.stock = stock
    db.session.add(StockMovement(
        product_id=product.id, size=size, color=color, delta=delta, reason=reason
    ))


@bp.get("/api/products")
def list_products():
    products = db.session.scalars(select(Product).order_by(Product.id))
    return jsonify([product_json(product) for product in products])


@bp.post("/api/products")
def create_product():
    data = request_object()
    product = Product(**product_data(data), variants=variant_data(data))
    db.session.add(product)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        abort(409, description="Este SKU ya está registrado.")
    return jsonify(product_json(product)), 201


@bp.get("/api/products/<int:product_id>/photo")
def product_photo(product_id):
    photo = db.session.execute(
        select(Product.photo_type, Product.photo_bytes).where(Product.id == product_id)
    ).one_or_none()
    if photo is None or photo.photo_type is None:
        abort(404)
    response = Response(photo.photo_bytes, mimetype=photo.photo_type)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.cache_control.no_cache = True
    response.add_etag()
    return response.make_conditional(request)


@bp.patch("/api/products/<int:product_id>")
def update_product(product_id):
    data = request_object()
    fields = product_data(data)
    variants = variant_data(data)
    product = lock_product(product_id, integer_field(data, "version", minimum=1))
    try:
        for field, value in fields.items():
            setattr(product, field, value)
        product.variants.clear()
        db.session.flush()
        product.variants = variants
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        abort(409, description="Este SKU ya está registrado.")
    return jsonify(product_json(product))


@bp.post("/api/products/<int:product_id>/stock-movements")
def create_stock_movement(product_id):
    data = request_object()
    kind = data.get("type")
    if kind not in ("Entrada", "Salida"):
        abort(400)
    size, color = text_field(data, "size"), text_field(data, "color")
    reason = text_field(data, "reason")
    qty = integer_field(data, "qty", minimum=1)
    product = lock_product(product_id, integer_field(data, "version", minimum=1))
    change_stock(product, size, color, qty if kind == "Entrada" else -qty, reason)
    db.session.commit()
    return jsonify(product_json(product)), 201


@bp.errorhandler(400)
@bp.errorhandler(404)
@bp.errorhandler(409)
def product_error(error):
    message = {
        400: error.description if error.description != type(error).description else "Revisa los datos de la prenda o del movimiento.",
        404: "No se encontró la prenda.",
        409: error.description,
    }[error.code]
    db.session.rollback()
    return jsonify(error=message), error.code

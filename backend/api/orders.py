from flask import Blueprint, request, jsonify
from services.order_service import OrderService
import json

orders_bp = Blueprint("orders", __name__)


@orders_bp.route("/orders", methods=["POST"])
def create_order():
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "message": "No data"}), 400

    user_info = data.get("userInfo", {})

    address = user_info.get("address", "")
    lat, lon = None, None
    for line in address.split("\n"):
        if "พิกัด:" in line:
            try:
                parts = line.replace("พิกัด:", "").strip().split(",")
                lat = float(parts[0].strip())
                lon = float(parts[1].strip())
            except (ValueError, IndexError):
                pass

    cart = data.get("cart", [])
    if isinstance(cart, str):
        try:
            cart = json.loads(cart)
        except json.JSONDecodeError:
            cart = []

    svc = OrderService()
    result = svc.create_order(
        name=user_info.get("name", ""),
        phone=user_info.get("phone", ""),
        address=address,
        email=user_info.get("email", ""),
        cart=cart,
        total=data.get("total", 0),
        lat=lat,
        lon=lon,
        is_ai_verified=data.get("isAiVerified", False)
    )

    return jsonify({"success": True, "order_id": result["id"]})


@orders_bp.route("/orders", methods=["GET"])
def get_orders():
    svc = OrderService()
    email = request.args.get("email")
    phone = request.args.get("phone")

    if email:
        orders = svc.find_by_email(email)
    elif phone:
        orders = svc.find_by_phone(phone)
    else:
        orders = svc.get_all()

    return jsonify({"success": True, "data": orders})


@orders_bp.route("/orders/<int:order_id>", methods=["GET"])
def get_order(order_id):
    svc = OrderService()
    order = svc.get_by_id(order_id)
    if not order:
        return jsonify({"success": False, "message": "Not found"}), 404
    return jsonify({"success": True, "data": order})


@orders_bp.route("/orders/<int:order_id>", methods=["PUT"])
def update_order(order_id):
    data = request.get_json()
    svc = OrderService()

    if "status" in data:
        svc.update_status(order_id, data["status"])

    if "drone_dispatched" in data:
        svc.update_drone_dispatched(order_id, data["drone_dispatched"])

    return jsonify({"success": True})


@orders_bp.route("/orders/<int:order_id>", methods=["DELETE"])
def delete_order(order_id):
    svc = OrderService()
    svc.delete(order_id)
    return jsonify({"success": True})

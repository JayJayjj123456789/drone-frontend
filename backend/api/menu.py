from flask import Blueprint, request, jsonify
from database.db import get_db
from services.order_service import OrderService

menu_bp = Blueprint("menu", __name__)


@menu_bp.route("/menu/items", methods=["GET"])
def get_menu_items():
    conn = get_db()
    rows = conn.execute("SELECT * FROM menu_items ORDER BY category, name").fetchall()
    conn.close()
    items = []
    for r in rows:
        d = dict(r)
        d["id"] = str(d["id"])
        items.append(d)
    return jsonify({"success": True, "data": items})


# ── Admin: Menu CRUD ──

@menu_bp.route("/admin/menu", methods=["POST"])
def add_menu_item():
    data = request.get_json()
    if not data or not data.get("name"):
        return jsonify({"success": False, "message": "Name required"}), 400

    import time
    item_id = str(int(time.time()))[-6:]

    conn = get_db()
    conn.execute(
        """INSERT INTO menu_items (id, name, category, price, stock, image_url, description)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (item_id, data["name"], data.get("category", "general"),
         data.get("price", 0), data.get("stock", 0),
         data.get("image", ""), data.get("desc", ""))
    )
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Added", "id": item_id})


@menu_bp.route("/admin/menu/<item_id>", methods=["PUT"])
def update_menu_item(item_id):
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "message": "No data"}), 400

    conn = get_db()
    existing = conn.execute(
        "SELECT * FROM menu_items WHERE id=?", (item_id,)
    ).fetchone()

    if not existing:
        conn.close()
        return jsonify({"success": False, "message": "Not found"}), 404

    conn.execute(
        """UPDATE menu_items SET name=?, category=?, price=?, stock=?, description=?
           WHERE id=?""",
        (data.get("name", existing["name"]),
         data.get("category", existing["category"]),
         data.get("price", existing["price"]),
         data.get("stock", existing["stock"]),
         data.get("desc", existing["description"]),
         item_id)
    )
    if "image" in data:
        conn.execute("UPDATE menu_items SET image_url=? WHERE id=?",
                     (data["image"], item_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Updated"})


@menu_bp.route("/admin/menu/<item_id>", methods=["DELETE"])
def delete_menu_item(item_id):
    conn = get_db()
    conn.execute("DELETE FROM menu_items WHERE id=?", (item_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Deleted"})


# ── Admin: Dashboard ──

@menu_bp.route("/admin/dashboard", methods=["GET"])
def dashboard():
    conn = get_db()
    orders = conn.execute("SELECT * FROM orders ORDER BY id DESC LIMIT 100").fetchall()
    items = conn.execute("SELECT * FROM menu_items").fetchall()
    conn.close()

    total_sales = sum(o["total"] or 0 for o in orders)
    total_orders = len(orders)
    avg_order = round(total_sales / total_orders, 2) if total_orders > 0 else 0

    category_data = {}
    for item in items:
        cat = item["category"] or "อื่นๆ"
        category_data[cat] = category_data.get(cat, 0) + (item["price"] or 0)

    recent = []
    for o in orders[:10]:
        recent.append({
            "timestamp": o["timestamp"],
            "name": o["customer_name"],
            "items": o["cart_json"],
            "total": o["total"],
            "status": o["status"],
            "lat": o["lat"],
            "lon": o["lon"],
        })

    return jsonify({
        "success": True,
        "data": {
            "totalSales": total_sales,
            "totalOrders": total_orders,
            "avgOrder": avg_order,
            "totalProducts": len(items),
            "categoryData": [{"name": k, "value": v}
                             for k, v in category_data.items()],
            "recentOrders": recent,
        }
    })

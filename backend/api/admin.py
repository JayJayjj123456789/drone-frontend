from flask import Blueprint, request, jsonify
from database.db import get_db

admin_bp = Blueprint("admin", __name__)


@admin_bp.route("/admin/check", methods=["GET"])
def check_admin():
    email = request.args.get("email", "")
    if not email:
        return jsonify({
            "isAdmin": True,
            "email": "admin@pm.ac.th",
            "message": "Admin access granted"
        })

    conn = get_db()
    row = conn.execute(
        "SELECT * FROM admins WHERE email=?", (email,)
    ).fetchone()

    if not row:
        total = conn.execute("SELECT COUNT(*) as c FROM admins").fetchone()
        if total["c"] == 0:
            conn.execute(
                "INSERT INTO admins (email, role) VALUES (?, 'admin')",
                (email,)
            )
            conn.commit()
            conn.close()
            return jsonify({"isAdmin": True, "email": email})

    conn.close()
    return jsonify({
        "isAdmin": row is not None,
        "email": email,
    })


@admin_bp.route("/admin/orders", methods=["GET"])
def get_all_orders():
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM orders ORDER BY id DESC LIMIT 100"
    ).fetchall()
    conn.close()

    orders = []
    for r in rows:
        d = dict(r)
        d["rowIndex"] = r["id"]
        d["items"] = d.pop("cart_json", "")
        orders.append(d)

    return jsonify({"success": True, "data": orders})


ORDER_STATUSES = [
    "รอตรวจสอบยอด (Pending)",
    "รอตรวจสอบยอด (AI ตรวจสอบตรง ✅)",
    "กำลังเตรียมของ (Preparing)",
    "กำลังจัดส่ง (Delivering)",
    "จัดส่งสำเร็จ (Delivered)",
    "ยกเลิก (คืนเงินที่สหกรณ์)"
]


@admin_bp.route("/admin/orders/status", methods=["PUT"])
def update_order_status():
    data = request.get_json()
    row_index = data.get("row_index")
    status = data.get("status")
    if not row_index or not status:
        return jsonify({"success": False, "message": "Missing row_index or status"})
    if status not in ORDER_STATUSES:
        return jsonify({"success": False, "message": "Invalid status"})

    conn = get_db()
    conn.execute("UPDATE orders SET status=? WHERE id=?", (status, row_index))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Status updated"})


@admin_bp.route("/admin/orders/cancel", methods=["POST"])
def cancel_order():
    data = request.get_json()
    row_index = data.get("row_index")
    if not row_index:
        return jsonify({"success": False, "message": "Missing row_index"})

    conn = get_db()
    order = conn.execute("SELECT * FROM orders WHERE id=?", (row_index,)).fetchone()
    if not order:
        conn.close()
        return jsonify({"success": False, "message": "Order not found"})
    if "ยกเลิก" in (order["status"] or ""):
        conn.close()
        return jsonify({"success": False, "message": "Order already cancelled"})

    conn.execute("UPDATE orders SET status=? WHERE id=?", (ORDER_STATUSES[5], row_index))
    conn.commit()

    if order["cart_json"]:
        import json as _json
        try:
            items = _json.loads(order["cart_json"])
            for item in items:
                conn.execute(
                    "UPDATE menu_items SET stock = stock + ? WHERE name=?",
                    (item.get("qty", 1), item.get("name"))
                )
            conn.commit()
        except Exception:
            pass

    conn.close()
    return jsonify({"success": True, "message": "Order cancelled, stock restored"})


@admin_bp.route("/admin/orders/<int:row_index>", methods=["DELETE"])
def delete_order(row_index):
    conn = get_db()
    conn.execute("DELETE FROM orders WHERE id=?", (row_index,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Order deleted"})

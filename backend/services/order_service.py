import json
from database.db import get_db


class OrderService:
    def create_order(self, name, phone, address, email, cart, total,
                     lat=None, lon=None, is_ai_verified=False):
        conn = get_db()
        cursor = conn.execute(
            """INSERT INTO orders
               (customer_name, phone, email, address, lat, lon,
                cart_json, total, status, is_ai_verified)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (name, phone, email, address, lat, lon,
             json.dumps(cart, ensure_ascii=False), total,
             "pending", 1 if is_ai_verified else 0)
        )
        order_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return {"id": order_id, "success": True}

    def get_all(self):
        conn = get_db()
        rows = conn.execute(
            "SELECT * FROM orders ORDER BY id DESC LIMIT 100"
        ).fetchall()
        conn.close()
        return [dict(r) for r in rows]

    def find_by_email(self, email):
        conn = get_db()
        rows = conn.execute(
            "SELECT * FROM orders WHERE email=? ORDER BY id DESC LIMIT 50",
            (email,)
        ).fetchall()
        conn.close()
        return [dict(r) for r in rows]

    def find_by_phone(self, phone):
        conn = get_db()
        rows = conn.execute(
            "SELECT * FROM orders WHERE phone=? ORDER BY id DESC LIMIT 50",
            (phone,)
        ).fetchall()
        conn.close()
        return [dict(r) for r in rows]

    def get_by_id(self, order_id):
        conn = get_db()
        row = conn.execute(
            "SELECT * FROM orders WHERE id=?", (order_id,)
        ).fetchone()
        conn.close()
        return dict(row) if row else None

    def update_status(self, order_id, status):
        conn = get_db()
        conn.execute(
            "UPDATE orders SET status=? WHERE id=?", (status, order_id)
        )
        conn.commit()
        conn.close()

    def update_drone_dispatched(self, order_id, dispatched=True):
        conn = get_db()
        conn.execute(
            "UPDATE orders SET drone_dispatched=? WHERE id=?",
            (1 if dispatched else 0, order_id)
        )
        conn.commit()
        conn.close()

    def delete(self, order_id):
        conn = get_db()
        conn.execute("DELETE FROM orders WHERE id=?", (order_id,))
        conn.commit()
        conn.close()

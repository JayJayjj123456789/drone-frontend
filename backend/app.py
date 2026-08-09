from flask import Flask
from flask_cors import CORS
from flask_socketio import SocketIO

from config import SERVER_HOST, SERVER_PORT
from drone.connector import DroneConnector
from database.db import init_db

app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

from api.orders import orders_bp
from api.drone_api import drone_bp
from api.menu import menu_bp
from api.admin import admin_bp

app.register_blueprint(orders_bp, url_prefix="/api")
app.register_blueprint(drone_bp, url_prefix="/api/drone")
app.register_blueprint(menu_bp, url_prefix="/api")
app.register_blueprint(admin_bp, url_prefix="/api")

from websocket.telemetry import register_telemetry_handlers
register_telemetry_handlers(socketio)


@app.route("/")
def index():
    return {
        "status": "JTC Drone Backend",
        "version": "1.0.0",
        "endpoints": {
            "health": "GET /api/health",
            "drone_status": "GET /api/drone/status",
            "menu": "GET /api/menu/items",
            "orders": "GET/POST /api/orders",
            "drone_arm": "POST /api/drone/arm",
            "drone_takeoff": "POST /api/drone/takeoff",
            "drone_goto": "POST /api/drone/goto",
            "drone_rtl": "POST /api/drone/rtl",
            "drone_mission": "POST /api/drone/mission",
            "fly_to_order": "POST /api/drone/fly-to-order",
            "admin_check": "GET /api/admin/check",
            "dashboard": "GET /api/admin/dashboard",
        }
    }


@app.route("/api/health")
def health():
    dc = DroneConnector()
    return {
        "status": "ok",
        "drone_connected": dc.is_connected(),
    }


if __name__ == "__main__":
    print("=" * 50)
    print("  JTC Drone Backend v1.0.0")
    print("=" * 50)

    init_db()

    dc = DroneConnector()
    if dc.connect():
        print("[Main] Drone connected successfully!")
    else:
        print("[Main] Drone not connected. Only API will work.")

    print(f"[Main] Server starting on http://{SERVER_HOST}:{SERVER_PORT}")
    socketio.run(app, host=SERVER_HOST, port=SERVER_PORT, allow_unsafe_werkzeug=True)

# Laptop GCS + pymavlink — Implementation Plan

> สำหรับโปรเจกต์ JTC Smartpilot x Drone Delivery  
> สถาปัตยกรรม: Laptop Ground Station + Telemetry Radio → ArduPilot

---

## สารบัญ

1. [Architecture Overview](#1-architecture-overview)
2. [Hardware Setup](#2-hardware-setup)
3. [Project Structure](#3-project-structure)
4. [Phase 1: Foundation](#4-phase-1-foundation--python-backend--rest-api)
5. [Phase 2: Replace GAS Calls in Frontend](#5-phase-2-replace-gas-calls-in-frontend)
6. [Phase 3: Real-time Telemetry](#6-phase-3-real-time-telemetry--websocket)
7. [Phase 4: Drone Mission Control](#7-phase-4-drone-mission-control)
8. [Phase 5: Order-to-Flight Pipeline](#8-phase-5-order-to-flight-pipeline)
9. [Testing with SITL](#9-testing-with-sitl)
10. [Deployment to Real Hardware](#10-deployment-to-real-hardware)
11. [API Reference](#11-api-reference)
12. [Troubleshooting](#12-troubleshooting)

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    LAPTOP (Ground Station)                   │
│                                                             │
│  ┌──────────────────┐       ┌──────────────────────────┐   │
│  │  Frontend (JTC)  │◄─────►│  Python Backend          │   │
│  │  (Vite dev server)│      │  (Flask/FastAPI)          │   │
│  │  localhost:5173   │      │  localhost:5000           │   │
│  └──────────────────┘       └──────────┬───────────────┘   │
│                                        │                   │
│                                        │ pymavlink         │
│                                        ▼                   │
│                              ┌──────────────────┐          │
│                              │  USB → UART      │          │
│                              │  (CP2102 / FTDI) │          │
│                              └────────┬─────────┘          │
└───────────────────────────────────────┼────────────────────┘
                                        │
                              ┌─────────▼─────────┐
                              │  Telemetry Radio   │
                              │  (Sik 915MHz)      │
                              └─────────┬─────────┘
                                        │
                              ┌─────────▼─────────┐
                              │  Telemetry Radio   │
                              │  (on drone)        │
                              └─────────┬─────────┘
                                        │ UART
                              ┌─────────▼─────────┐
                              │  Flight Controller │
                              │  (Matek F405 Wing) │
                              │  ArduPilot FW      │
                              └───────────────────┘
```

### Data Flow — Order to Flight

```
User กรอก order + GPS พิกัดบนเว็บ
        │
        ▼
Frontend ส่ง Data → POST /api/orders
        │
        ▼
Python Backend:
  1. บันทึก order ลง SQLite/JSON
  2. สร้าง waypoint จากพิกัดผู้ใช้
  3. สร้าง mission plan (takeoff → waypoint → RTL)
        │
        ▼
POST /api/drone/mission → pymavlink → ArduPilot
        │
        ▼
Drone บิน AUTO mode:
  - Takeoff → บินไปพิกัดผู้ใช้ → RTL
        │
        ▼
Telemetry ส่งกลับ real-time → WebSocket → Frontend
  (lat, lon, alt, heading, battery, mode, status)
```

---

## 2. Hardware Setup

### สำหรับ Laptop GCS

| อุปกรณ์ | หมายเหตุ |
|---------|---------|
| Laptop (Windows/Linux/Mac) | รัน Python backend + Frontend |
| Telemetry Radio v3 (Sik 915MHz) | เชื่อมต่อ USB → COM port |
| CP2102 USB-to-TTL (optional) | ถ้าใช้ serial แทน telemetry radio |

### การเชื่อมต่อ

```
[Sik Radio 915MHz] ── USB ── [Laptop]
                                       COM port (Windows): COM3, COM4, etc.
                                       Baud rate: 57600 (default ArduPilot)

[Drone: Matek F405 Wing V2]
  TELEM1 port ── UART ── [Sik Radio on drone]
```

### Windows: หา COM Port

```powershell
# ดู COM port ที่ใช้ได้ทั้งหมด
[System.IO.Ports.SerialPort]::getportnames()

# หรือดูจาก Device Manager
# Ports (COM & LPT) → USB Serial Port (COM3)
```

---

## 3. Project Structure

```
E:\dronekhrongngan\
├── index.html              # Frontend (JTC)
├── Scripts.html            # Frontend scripts (จะแก้ไขบางส่วน)
├── Styles.html             # Frontend styles
├── vite.config.js          # Vite dev server
├── package.json
│
├── backend/                # ★ Python backend (ใหม่)
│   ├── requirements.txt
│   ├── app.py              # Flask/FastAPI main entry
│   ├── config.py           # Settings (COM port, baud, etc.)
│   ├── drone/
│   │   ├── __init__.py
│   │   ├── connector.py    # pymavlink connection
│   │   ├── commander.py    # Arm, takeoff, goto, RTL
│   │   ├── mission.py      # Mission upload/start
│   │   ├── telemetry.py    # Read telemetry
│   │   └── waypoint.py     # Waypoint generation
│   ├── api/
│   │   ├── __init__.py
│   │   ├── orders.py       # Order CRUD endpoints
│   │   ├── drone_api.py    # Drone control endpoints
│   │   ├── menu.py         # Menu/product endpoints
│   │   └── admin.py        # Admin endpoints
│   ├── services/
│   │   ├── __init__.py
│   │   ├── order_service.py    # Order logic
│   │   ├── mission_service.py  # Mission planning logic
│   │   └── slip_ocr.py         # OCR (optional)
│   ├── database/
│   │   ├── __init__.py
│   │   ├── db.py           # SQLite setup
│   │   └── schema.sql      # Table definitions
│   └── websocket/
│       ├── __init__.py
│       └── telemetry.py    # WebSocket handlers
│
├── word/
│   ├── โครงงานวิทยาศาสตร์.docx
│   ├── ardupilot-python-backend-research.md
│   └── laptop-gcs-pymavlink-plan.md   # ← ไฟล์นี้
```

---

## 4. Phase 1: Foundation — Python Backend + REST API

### Step 1.1: Create virtual environment & install

```bash
cd E:\dronekhrongngan
python -m venv backend\venv
.\backend\venv\Scripts\activate

# Install dependencies
pip install flask flask-cors flask-socketio
pip install pymavlink
pip install requests
```

### Step 1.2: `backend/config.py`

```python
import os

# MAVLink connection
MAVLINK_CONNECTION = os.getenv("MAVLINK_CONNECTION", "com14")  # COM port
MAVLINK_BAUD = int(os.getenv("MAVLINK_BAUD", "57600"))
MAVLINK_DIALECT = "ardupilotmega"

# SITL mode (for testing without real drone)
SITL_MODE = os.getenv("SITL_MODE", "true").lower() == "true"
SITL_CONNECTION = "udpin:127.0.0.1:14550"

# Server
SERVER_HOST = "0.0.0.0"
SERVER_PORT = 5000

# Database
DATABASE_PATH = os.path.join(os.path.dirname(__file__), "database", "jtc.db")

# Drone defaults
DEFAULT_TAKEOFF_ALT = 15  # meters
DEFAULT_FLIGHT_SPEED = 5  # m/s
HOME_LAT = 15.2132
HOME_LON = 102.4936
```

### Step 1.3: `backend/drone/connector.py`

```python
import time
import threading
from pymavlink import mavutil
from config import MAVLINK_CONNECTION, MAVLINK_BAUD, SITL_MODE, SITL_CONNECTION


class DroneConnector:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
                cls._instance._initialized = False
            return cls._instance

    def connect(self):
        if self._initialized:
            return True

        conn_str = SITL_CONNECTION if SITL_MODE else MAVLINK_CONNECTION
        baud = MAVLINK_BAUD

        try:
            self.mav = mavutil.mavlink_connection(conn_str, baud=baud)
            self.mav.wait_heartbeat(timeout=10)
            print(f"[Drone] Connected! System={self.mav.target_system}, "
                  f"Component={self.mav.target_component}")
            self._initialized = True
            self._start_telemetry_thread()
            return True
        except Exception as e:
            print(f"[Drone] Connection failed: {e}")
            return False

    def disconnect(self):
        if self._initialized:
            self._initialized = False
            print("[Drone] Disconnected")

    def is_connected(self):
        return self._initialized

    def get_mav(self):
        return self.mav

    def _start_telemetry_thread(self):
        # รับ telemetry ใน background thread
        def _loop():
            while self._initialized:
                msg = self.mav.recv_match(blocking=False)
                if msg:
                    self._last_msg = msg
                time.sleep(0.01)

        thread = threading.Thread(target=_loop, daemon=True)
        thread.start()
```

### Step 1.4: `backend/drone/commander.py`

```python
import time
import math
from pymavlink import mavutil
from drone.connector import DroneConnector


class DroneCommander:
    def __init__(self):
        self.connector = DroneConnector()
        self.mav = self.connector.get_mav()

    # ── ARM ──
    def arm(self):
        self.mav.arducopter_arm()
        return self._wait_for_armed()

    def disarm(self):
        self.mav.arducopter_disarm()
        return True

    def _wait_for_armed(self, timeout=15):
        start = time.time()
        while time.time() - start < timeout:
            msg = self.mav.recv_match(type="HEARTBEAT", blocking=False)
            if msg and (msg.base_mode & mavutil.mavlink.MAV_MODE_FLAG_SAFETY_ARMED):
                return True
            time.sleep(0.5)
        return False

    # ── MODE ──
    def set_mode(self, mode):
        """ mode: 'GUIDED', 'AUTO', 'RTL', 'LOITER', 'STABILIZE', 'LAND' """
        mode_map = {
            "STABILIZE": 0, "ACRO": 1, "ALT_HOLD": 2, "AUTO": 3,
            "GUIDED": 4, "LOITER": 5, "RTL": 6, "CIRCLE": 7,
            "LAND": 9, "DRIFT": 11, "SPORT": 13, "FLIP": 14,
            "POSHOLD": 16, "BRAKE": 17, "THROW": 18,
        }
        mode_id = mode_map.get(mode.upper())
        if mode_id is None:
            return False, f"Unknown mode: {mode}"

        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_DO_SET_MODE, 0,
            1, mode_id, 0, 0, 0, 0, 0
        )
        return True, f"Switched to {mode}"

    # ── TAKEOFF ──
    def takeoff(self, altitude):
        self.set_mode("GUIDED")
        time.sleep(0.5)
        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_NAV_TAKEOFF, 0,
            0, 0, 0, 0, 0, 0, altitude
        )
        return True

    # ── GOTO ──
    def goto_position(self, lat, lon, alt=None):
        if alt is None:
            alt = 15
        self.mav.mav.mission_item_send(
            self.mav.target_system, self.mav.target_component,
            0, 3,  # seq=0, frame=GLOBAL_RELATIVE_ALT
            mavutil.mavlink.MAV_CMD_NAV_WAYPOINT,
            0, 0,  # current=0, autocontinue=1
            0, 0, 0, 0,  # params 1-4
            lat, lon, alt
        )
        return True

    # ── RTL ──
    def return_to_launch(self):
        self.set_mode("RTL")
        return True

    # ── LAND ──
    def land(self):
        self.set_mode("LAND")
        return True

    # ── SET HOME ──
    def set_home(self, lat, lon, alt):
        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_DO_SET_HOME, 0,
            0, 0, 0, 0, lat, lon, alt
        )
        return True
```

### Step 1.5: `backend/drone/telemetry.py`

```python
import math
from pymavlink import mavutil


class TelemetryReader:
    def __init__(self, mav):
        self.mav = mav

    def get_telemetry(self):
        result = {
            "lat": None, "lon": None, "alt": None,
            "relative_alt": None,
            "heading": None, "groundspeed": None, "airspeed": None,
            "roll": None, "pitch": None, "yaw": None,
            "voltage": None, "current": None, "battery_remaining": None,
            "armed": False, "mode": "UNKNOWN",
            "gps_fix_type": 0, "gps_satellites": 0,
        }

        # GPS
        msg = self.mav.recv_match(type="GLOBAL_POSITION_INT", blocking=False)
        if msg:
            result["lat"] = msg.lat / 1e7
            result["lon"] = msg.lon / 1e7
            result["alt"] = msg.alt / 1000
            result["relative_alt"] = msg.relative_alt / 1000
            result["heading"] = msg.hdg / 100

        # Attitude
        msg = self.mav.recv_match(type="ATTITUDE", blocking=False)
        if msg:
            result["roll"] = math.degrees(msg.roll)
            result["pitch"] = math.degrees(msg.pitch)
            result["yaw"] = math.degrees(msg.yaw)

        # Battery
        msg = self.mav.recv_match(type="SYS_STATUS", blocking=False)
        if msg:
            result["voltage"] = msg.voltage_battery / 1000
            result["current"] = msg.current_battery / 100
            result["battery_remaining"] = msg.battery_remaining

        # VFR_HUD (speed)
        msg = self.mav.recv_match(type="VFR_HUD", blocking=False)
        if msg:
            result["groundspeed"] = msg.groundspeed
            result["airspeed"] = msg.airspeed

        # GPS status
        msg = self.mav.recv_match(type="GPS_RAW_INT", blocking=False)
        if msg:
            result["gps_fix_type"] = msg.fix_type
            result["gps_satellites"] = msg.satellites_visible

        # Heartbeat (armed + mode)
        msg = self.mav.recv_match(type="HEARTBEAT", blocking=False)
        if msg:
            result["armed"] = bool(msg.base_mode & mavutil.mavlink.MAV_MODE_FLAG_SAFETY_ARMED)
            result["mode"] = self._mode_to_string(msg.custom_mode)

        return result

    def _mode_to_string(self, mode_id):
        modes = {0: "STABILIZE", 1: "ACRO", 2: "ALT_HOLD", 3: "AUTO",
                 4: "GUIDED", 5: "LOITER", 6: "RTL", 7: "CIRCLE",
                 9: "LAND", 11: "DRIFT", 13: "SPORT", 16: "POSHOLD",
                 17: "BRAKE"}
        return modes.get(mode_id, f"MODE_{mode_id}")
```

### Step 1.6: `backend/drone/mission.py`

```python
from pymavlink import mavutil
from drone.connector import DroneConnector
import time


class MissionManager:
    def __init__(self):
        self.connector = DroneConnector()
        self.mav = self.connector.get_mav()

    def upload_and_start_mission(self, waypoints, takeoff_alt=15):
        """
        waypoints: list of (lat, lon, alt)
        ArduPilot REQUIRES:
          - seq 0 = home (waypoint)
          - seq 1 = takeoff command
          - seq 2+ = waypoints
        """
        self.mav.mav.mission_count_send(
            self.mav.target_system, self.mav.target_component,
            len(waypoints)  # including home + takeoff
        )

        seq = 0
        for wp in waypoints:
            lat, lon, alt = wp
            frame = mavutil.mavlink.MAV_FRAME_GLOBAL_RELATIVE_ALT
            command = mavutil.mavlink.MAV_CMD_NAV_WAYPOINT
            current = 1 if seq == 0 else 0

            self.mav.mav.mission_item_send(
                self.mav.target_system, self.mav.target_component,
                seq, frame, command, current, 1,
                0, 0, 0, 0,  # params
                int(lat * 1e7), int(lon * 1e7), alt
            )
            seq += 1
            time.sleep(0.1)

        # Set mode AUTO to start mission
        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_DO_SET_MODE, 0,
            1, 3, 0, 0, 0, 0, 0  # 3 = AUTO
        )
        return True

    def upload_mission_from_order(self, user_lat, user_lon, user_alt=15):
        """สร้าง mission: Home → Takeoff → User Location → RTL"""
        waypoints = [
            (0, 0, 0),                        # seq 0: Home
            (0, 0, takeoff_alt),              # seq 1: Takeoff
            (user_lat, user_lon, user_alt),    # seq 2: Destination
            (0, 0, 0),                         # seq 3: RTL (lat=0,lon=0 triggers RTL)
        ]
        return self.upload_and_start_mission(waypoints)
```

### Step 1.7: `backend/app.py` (Flask main)

```python
from flask import Flask
from flask_cors import CORS
from flask_socketio import SocketIO

from config import SERVER_HOST, SERVER_PORT
from drone.connector import DroneConnector

# Flask app
app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Import routes
from api.orders import orders_bp
from api.drone_api import drone_bp
from api.menu import menu_bp
from api.admin import admin_bp

app.register_blueprint(orders_bp, url_prefix="/api")
app.register_blueprint(drone_bp, url_prefix="/api/drone")
app.register_blueprint(menu_bp, url_prefix="/api/menu")
app.register_blueprint(admin_bp, url_prefix="/api/admin")

# WebSocket telemetry
from websocket.telemetry import register_telemetry_handlers
register_telemetry_handlers(socketio)

@app.route("/")
def index():
    return {"status": "JTC Drone Backend", "version": "1.0.0"}

@app.route("/api/health")
def health():
    dc = DroneConnector()
    return {
        "drone_connected": dc.is_connected(),
        "sitl_mode": dc.mav is not None,
    }

if __name__ == "__main__":
    print("[JTC Backend] Starting...")
    dc = DroneConnector()
    if dc.connect():
        print("[JTC Backend] Drone connected!")
    else:
        print("[JTC Backend] Drone NOT connected (SITL mode)")
    socketio.run(app, host=SERVER_HOST, port=SERVER_PORT, debug=True)
```

### Step 1.8: `backend/api/drone_api.py`

```python
from flask import Blueprint, request, jsonify
from drone.connector import DroneConnector
from drone.commander import DroneCommander
from drone.mission import MissionManager
from drone.telemetry import TelemetryReader

drone_bp = Blueprint("drone", __name__)

def get_commander():
    dc = DroneConnector()
    if not dc.is_connected():
        return None
    return DroneCommander()

@drone_bp.route("/status", methods=["GET"])
def status():
    dc = DroneConnector()
    return jsonify({"connected": dc.is_connected()})

@drone_bp.route("/connect", methods=["POST"])
def connect():
    dc = DroneConnector()
    ok = dc.connect()
    return jsonify({"success": ok, "message": "Connected" if ok else "Failed"})

@drone_bp.route("/disconnect", methods=["POST"])
def disconnect():
    dc = DroneConnector()
    dc.disconnect()
    return jsonify({"success": True})

@drone_bp.route("/arm", methods=["POST"])
def arm():
    cmd = get_commander()
    if not cmd: return jsonify({"success": False, "error": "Not connected"}), 503
    ok = cmd.arm()
    return jsonify({"success": ok, "message": "Armed" if ok else "Arm failed"})

@drone_bp.route("/disarm", methods=["POST"])
def disarm():
    cmd = get_commander()
    if not cmd: return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.disarm()
    return jsonify({"success": True})

@drone_bp.route("/takeoff", methods=["POST"])
def takeoff():
    alt = request.json.get("altitude", 15)
    cmd = get_commander()
    if not cmd: return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.takeoff(alt)
    return jsonify({"success": True, "altitude": alt})

@drone_bp.route("/goto", methods=["POST"])
def goto():
    data = request.json
    cmd = get_commander()
    if not cmd: return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.goto_position(data["lat"], data["lon"], data.get("alt", 15))
    return jsonify({"success": True})

@drone_bp.route("/rtl", methods=["POST"])
def rtl():
    cmd = get_commander()
    if not cmd: return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.return_to_launch()
    return jsonify({"success": True, "message": "Returning to launch"})

@drone_bp.route("/land", methods=["POST"])
def land():
    cmd = get_commander()
    if not cmd: return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.land()
    return jsonify({"success": True})

@drone_bp.route("/mode", methods=["POST"])
def mode():
    mode = request.json.get("mode", "GUIDED")
    cmd = get_commander()
    if not cmd: return jsonify({"success": False, "error": "Not connected"}), 503
    ok, msg = cmd.set_mode(mode)
    return jsonify({"success": ok, "message": msg})

@drone_bp.route("/telemetry", methods=["GET"])
def telemetry():
    dc = DroneConnector()
    if not dc.is_connected():
        return jsonify({"error": "Not connected"}), 503
    reader = TelemetryReader(dc.get_mav())
    return jsonify(reader.get_telemetry())

@drone_bp.route("/mission", methods=["POST"])
def mission():
    """
    สร้าง mission และส่งให้ drone บินอัตโนมัติ
    Body: { "waypoints": [{"lat": ..., "lon": ..., "alt": ...}], "takeoff_alt": 15 }
    """
    data = request.json
    waypoints = data.get("waypoints", [])
    if len(waypoints) < 2:
        return jsonify({"success": False, "error": "Need at least 2 waypoints"}), 400

    dc = DroneConnector()
    if not dc.is_connected():
        return jsonify({"success": False, "error": "Not connected"}), 503

    mm = MissionManager()
    mm.upload_and_start_mission(waypoints, data.get("takeoff_alt", 15))
    return jsonify({
        "success": True,
        "message": f"Mission started with {len(waypoints)} waypoints"
    })

@drone_bp.route("/fly-to-order", methods=["POST"])
def fly_to_order():
    """
    รับ order ID → ดึงพิกัดผู้ใช้ → สั่ง drone บินไป
    """
    order_id = request.json.get("order_id")
    # TODO: ดึงพิกัดจาก database
    user_lat = request.json.get("lat")
    user_lon = request.json.get("lon")
    if not user_lat or not user_lon:
        return jsonify({"success": False, "error": "Missing lat/lon"}), 400

    dc = DroneConnector()
    if not dc.is_connected():
        return jsonify({"success": False, "error": "Not connected"}), 503

    mm = MissionManager()
    mm.upload_mission_from_order(user_lat, user_lon, 15)
    return jsonify({
        "success": True,
        "message": f"Flying to ({user_lat}, {user_lon})"
    })
```

---

## 5. Phase 2: Replace GAS Calls in Frontend

### 5.1 สร้าง `backend/api/orders.py`

```python
from flask import Blueprint, request, jsonify
from database.db import Database
from services.order_service import OrderService

orders_bp = Blueprint("orders", __name__)

@orders_bp.route("/orders", methods=["POST"])
def create_order():
    data = request.json
    svc = OrderService()

    # Extract coordinates from address field
    address = data.get("userInfo", {}).get("address", "")
    lat, lon = parse_coordinates(address)

    order = svc.create_order(
        name=data.get("userInfo", {}).get("name", ""),
        phone=data.get("userInfo", {}).get("phone", ""),
        address=address,
        email=data.get("userInfo", {}).get("email", ""),
        cart=json.loads(data.get("cart", "[]")) if isinstance(data.get("cart"), str) else data.get("cart", []),
        total=data.get("total", 0),
        lat=lat,
        lon=lon,
        is_ai_verified=data.get("isAiVerified", False)
    )
    return jsonify({"success": True, "order_id": order.get("id")})

@orders_bp.route("/orders", methods=["GET"])
def get_orders():
    svc = OrderService()
    email = request.args.get("email")
    if email:
        orders = svc.find_by_email(email)
    else:
        orders = svc.get_all()
    return jsonify({"success": True, "data": orders})

@orders_bp.route("/orders/<order_id>", methods=["PUT"])
def update_order(order_id):
    data = request.json
    svc = OrderService()
    svc.update_status(order_id, data.get("status"))
    return jsonify({"success": True})

@orders_bp.route("/orders/<order_id>", methods=["DELETE"])
def delete_order(order_id):
    svc = OrderService()
    svc.delete(order_id)
    return jsonify({"success": True})
```

### 5.2 Frontend: เปลี่ยนจาก `google.script.run` → `fetch()`

**ใน `Scripts.html`** — สร้าง API helper layer:

```javascript
// =================================================================
// NEW: Python Backend API Client
// =================================================================
const API_BASE = "http://localhost:5000/api";

const api = {
    async get(endpoint) {
        const res = await fetch(`${API_BASE}${endpoint}`);
        return res.json();
    },
    async post(endpoint, body) {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        return res.json();
    },
    async put(endpoint, body) {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        return res.json();
    },
    async del(endpoint) {
        const res = await fetch(`${API_BASE}${endpoint}`, { method: "DELETE" });
        return res.json();
    }
};
```

### 5.3 ฟังก์ชันที่ต้องเปลี่ยน (และฟังก์ชันที่ใช้ได้ต่อ)

| GAS Function | New API Endpoint | สถานะ |
|-------------|------------------|--------|
| `getMenuItems()` | `GET /api/menu/items` | ✅ เปลี่ยน |
| `processOrder()` | `POST /api/orders` | ✅ เปลี่ยน |
| `findOrder(email)` | `GET /api/orders?email=...` | ✅ เปลี่ยน |
| `checkAdmin()` | `GET /api/admin/check` | ✅ เปลี่ยน |
| `getSmartSuggestions()` | Client-side (localStorage) | 🔄 client-side |
| `sendChatWithAI()` | Disable / Local logic | 🔄 ใช้ mock |
| `getOrders()` | `GET /api/admin/orders` | ✅ เปลี่ยน |
| `updateOrderStatus()` | `PUT /api/orders/:id` | ✅ เปลี่ยน |
| `cancelOrder()` | `PUT /api/orders/:id` | ✅ เปลี่ยน |
| `addMenuItem()` | `POST /api/admin/menu` | ✅ เปลี่ยน |
| `updateMenuItem()` | `PUT /api/admin/menu/:id` | ✅ เปลี่ยน |
| `deleteMenuItem()` | `DELETE /api/admin/menu/:id` | ✅ เปลี่ยน |
| Drone control | `POST /api/drone/*` | ✅ ใหม่ |
| Telemetry | WebSocket | ✅ ใหม่ |

### 5.4 ตัวอย่าง: เปลี่ยน `loadMenuItemsFromServer()`

```javascript
// OLD (Google Apps Script)
function loadMenuItemsFromServer() {
    if (typeof google === 'undefined') return;
    google.script.run
        .withSuccessHandler(items => {
            globalMenuItems = items;
            renderMenu(items);
            updateAiRecommendation();
        })
        .getMenuItems();
}

// NEW (Python Backend)
async function loadMenuItemsFromServer() {
    try {
        const data = await api.get("/menu/items");
        if (data.success && data.data) {
            globalMenuItems = data.data;
            renderMenu(data.data);
            updateAiRecommendation();
        }
    } catch (e) {
        console.error("Menu load error:", e);
        // Fallback to mock data
    }
}
```

### 5.5 ตัวอย่าง: เปลี่ยน `handleOrderSubmit()`

```javascript
// NEW: handleOrderSubmit
async function handleOrderSubmit(e) {
    e.preventDefault();
    if (cart.length === 0) return showToast("กรุณาเลือกสินค้าก่อน", "error");

    showLoading();

    const orderData = {
        userInfo: {
            name: document.getElementById('inputName').value,
            phone: document.getElementById('inputPhone').value,
            address: document.getElementById('inputAddress').value,
            email: currentUserEmail
        },
        cart: cart,
        total: getTotalAmount(),
        isAiVerified: document.getElementById('slipVerified').value === 'true'
    };

    try {
        const result = await api.post("/orders", orderData);
        hideLoading();
        if (result.success) {
            navigateTo('confirmation');
            cart = [];
            updateCartUI();
            showToast("สั่งซื้อสำเร็จ! 🎉", "success");
        } else {
            showToast(result.message || "เกิดข้อผิดพลาด", "error");
        }
    } catch (err) {
        hideLoading();
        showToast("เกิดข้อผิดพลาด กรุณาลองใหม่", "error");
    }
}
```

### 5.6 ตัวอย่าง: Drone Control Buttons ใน Admin Panel

```javascript
// =================================================================
// DRONE CONTROLS — สำหรับ Admin panel
// =================================================================

async function droneArm() {
    const res = await api.post("/drone/arm");
    showToast(res.message, res.success ? "success" : "error");
}

async function droneTakeoff() {
    const alt = prompt("ความสูง (เมตร):", "15") || 15;
    const res = await api.post("/drone/takeoff", { altitude: parseFloat(alt) });
    showToast(res.success ? `Takeoff to ${alt}m` : "Failed", res.success ? "success" : "error");
}

async function droneGoTo(lat, lon) {
    const res = await api.post("/drone/goto", { lat, lon, alt: 15 });
    showToast(res.success ? "Drone flying to destination" : "Failed", res.success ? "success" : "error");
}

async function droneRTL() {
    const res = await api.post("/drone/rtl");
    showToast("Returning to launch", "info");
}

async function droneFlyToOrder(orderId, lat, lon) {
    const res = await api.post("/drone/fly-to-order", {
        order_id: orderId, lat, lon
    });
    showToast(res.message, res.success ? "success" : "error");
}
```

---

## 6. Phase 3: Real-time Telemetry + WebSocket

### 6.1 `backend/websocket/telemetry.py`

```python
import time
import threading
from flask_socketio import emit
from drone.connector import DroneConnector
from drone.telemetry import TelemetryReader


def register_telemetry_handlers(socketio):
    TELEMETRY_INTERVAL = 0.5  # seconds

    @socketio.on("connect")
    def on_connect():
        print(f"[WS] Client connected")
        emit("status", {"message": "Connected to JTC Drone Backend"})

    @socketio.on("disconnect")
    def on_disconnect():
        print(f"[WS] Client disconnected")

    @socketio.on("start_telemetry")
    def on_start_telemetry():
        """Client requests to start receiving telemetry stream"""
        _start_telemetry_stream(socketio)

    @socketio.on("stop_telemetry")
    def on_stop_telemetry():
        _stop_telemetry_stream()

    @socketio.on("command")
    def on_command(data):
        """Client sends drone command via WebSocket"""
        from drone.commander import DroneCommander
        cmd = DroneCommander()

        action = data.get("action", "")
        payload = data.get("payload", {})

        if action == "arm": cmd.arm()
        elif action == "disarm": cmd.disarm()
        elif action == "takeoff": cmd.takeoff(payload.get("altitude", 15))
        elif action == "goto": cmd.goto_position(payload["lat"], payload["lon"], payload.get("alt", 15))
        elif action == "rtl": cmd.return_to_launch()
        elif action == "land": cmd.land()
        elif action == "mode": cmd.set_mode(payload.get("mode", "GUIDED"))

        emit("command_result", {"action": action, "success": True})


# Telemetry streaming
_telemetry_thread = None
_telemetry_running = False

def _start_telemetry_stream(socketio):
    global _telemetry_thread, _telemetry_running
    if _telemetry_running:
        return

    _telemetry_running = True
    _telemetry_thread = threading.Thread(
        target=_telemetry_loop, args=(socketio,), daemon=True
    )
    _telemetry_thread.start()

def _stop_telemetry_stream():
    global _telemetry_running
    _telemetry_running = False

def _telemetry_loop(socketio):
    dc = DroneConnector()
    if not dc.is_connected():
        return

    reader = TelemetryReader(dc.get_mav())
    global _telemetry_running

    while _telemetry_running:
        data = reader.get_telemetry()
        socketio.emit("telemetry", data)
        time.sleep(TELEMETRY_INTERVAL)
```

### 6.2 Frontend: รับ Telemetry ผ่าน WebSocket

```javascript
// =================================================================
// WEBSOCKET TELEMETRY CLIENT
// =================================================================
let telemetrySocket = null;

function connectTelemetry() {
    telemetrySocket = io("http://localhost:5000");

    telemetrySocket.on("connect", () => {
        console.log("[Telemetry] Connected to backend");
        telemetrySocket.emit("start_telemetry");
    });

    telemetrySocket.on("disconnect", () => {
        console.log("[Telemetry] Disconnected");
    });

    telemetrySocket.on("telemetry", (data) => {
        updateTelemetryUI(data);
    });

    telemetrySocket.on("status", (data) => {
        console.log("[Telemetry]", data.message);
    });
}

function updateTelemetryUI(data) {
    // อัปเดตตำแหน่ง drone บนแผนที่
    if (data.lat && data.lon && map) {
        if (window.droneMarker) {
            droneMarker.setLatLng([data.lat, data.lon]);
        } else {
            droneMarker = L.marker([data.lat, data.lon], {
                icon: droneIcon
            }).addTo(map);
        }
    }

    // อัปเดตค่า telemetry ใน HUD
    const el = (id) => document.getElementById(id);
    if (el("telemetryLat")) el("telemetryLat").innerText = data.lat?.toFixed(6) || "-";
    if (el("telemetryLon")) el("telemetryLon").innerText = data.lon?.toFixed(6) || "-";
    if (el("telemetryAlt")) el("telemetryAlt").innerText = data.relative_alt?.toFixed(1) + " m" || "-";
    if (el("telemetryHeading")) el("telemetryHeading").innerText = data.heading?.toFixed(0) + "°" || "-";
    if (el("telemetrySpeed")) el("telemetrySpeed").innerText = data.groundspeed?.toFixed(1) + " m/s" || "-";
    if (el("telemetryBattery")) el("telemetryBattery").innerText = data.battery_remaining + "%" || "-";
    if (el("telemetryMode")) el("telemetryMode").innerText = data.mode || "-";
    if (el("telemetryArmed")) {
        el("telemetryArmed").innerText = data.armed ? "✅ ARMED" : "❌ DISARMED";
        el("telemetryArmed").className = data.armed ? "text-success fw-bold" : "text-danger fw-bold";
    }
}

// Drone icon สำหรับ Leaflet
const droneIcon = L.divIcon({
    html: '<div style="transform: rotate(45deg); font-size: 24px;">🚁</div>',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    className: ""
});
```

---

## 7. Phase 4: Drone Mission Control

### 7.1 Mission Planning Flow

```
Admin คลิก "ส่งโดรน"
        │
        ▼
Frontend ส่ง: POST /api/drone/fly-to-order
  { order_id: 123, lat: 15.2132, lon: 102.4936 }
        │
        ▼
Backend:
  1. เช็ค connection drone
  2. สร้าง mission waypoints:
     [0] Home          → MAV_CMD_NAV_WAYPOINT (lat=home, lon=home, alt=0)
     [1] Takeoff       → MAV_CMD_NAV_TAKEOFF (alt=15m)
     [2] User Location → MAV_CMD_NAV_WAYPOINT (lat=user, lon=user, alt=15m)
     [3] RTL           → MAV_CMD_NAV_RETURN_TO_LAUNCH
  3. Upload mission → ArduPilot
  4. Arm drone
  5. Set mode = AUTO → Mission starts
        │
        ▼
Drone: Takeoff → Fly to user → RTL → Land
        │
        ▼
Telemetry stream → Frontend map
```

### 7.2 Frontend: Admin One-Click Dispatch

```html
<!-- ใน Admin panel, แถวของ order -->
<button class="btn btn-sm btn-success"
        onclick="dispatchDrone('{{order.id}}', {{order.lat}}, {{order.lon}})">
  🚁 ส่งโดรน
</button>
```

```javascript
async function dispatchDrone(orderId, lat, lon) {
    showLoading();
    try {
        // Step 1: Arm
        await api.post("/drone/arm");
        showToast("Drone armed", "success");

        // Step 2: Takeoff
        await api.post("/drone/takeoff", { altitude: 15 });

        // Step 3: Start mission to user
        await new Promise(r => setTimeout(r, 3000)); // wait for takeoff

        const res = await api.post("/drone/fly-to-order", {
            order_id: orderId, lat, lon
        });
        showToast(res.message, "success");
    } catch (e) {
        showToast("Dispatch failed: " + e, "error");
    }
    hideLoading();
}
```

---

## 8. Phase 5: Order-to-Flight Pipeline

### 8.1 Complete Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER FLOW                                 │
├─────────────────────────────────────────────────────────────────┤
│ 1. User สั่งสินค้าบนเว็บ (เลือกสินค้า + ระบุพิกัด GPS)           │
│ 2. Frontend → POST /api/orders (บันทึก order + พิกัดใน DB)       │
│ 3. Admin เปิด Dashboard → เห็น order + พิกัดบนแผนที่              │
│ 4. Admin กด "🚁 ส่งโดรน"                                        │
│ 5. Backend: Arm → Takeoff → Mission Upload → AUTO               │
│ 6. Drone บินไปพิกัดผู้ใช้ → ปล่อยพัสดุ → RTL                     │
│ 7. User ติดตาม drone แบบ real-time ผ่าน Web                     │
└─────────────────────────────────────────────────────────────────┘
```

### 8.2 Database Schema (SQLite)

```sql
-- backend/database/schema.sql

CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT DEFAULT (datetime('now', '+7 hours')),
    customer_name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    lat REAL,
    lon REAL,
    cart_json TEXT,          -- JSON array of cart items
    total REAL,
    status TEXT DEFAULT 'pending',
    is_ai_verified INTEGER DEFAULT 0,
    drone_dispatched INTEGER DEFAULT 0,
    drone_mission_id TEXT
);

CREATE TABLE menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT,
    price REAL,
    stock INTEGER,
    image_url TEXT,
    description TEXT
);

CREATE TABLE admins (
    email TEXT PRIMARY KEY,
    role TEXT DEFAULT 'admin'
);

-- Seed data
INSERT INTO menu_items VALUES
('1', 'ปากกาน้ำเงิน', 'stationary', 5, 100, '', 'ปากกาลูกลื่น'),
('2', 'ขนมเลย์', 'snack', 20, 50, '', 'เลย์รสออริจินัล'),
('3', 'น้ำดื่ม', 'snack', 10, 100, '', 'น้ำดื่มขวด 600ml'),
('4', 'หน้ากากอนามัย', 'general', 5, 200, '', 'สีขาว 1 ชิ้น');
```

---

## 9. Testing with SITL

### 9.1 Setup SITL

```bash
# 1. Clone ArduPilot (one-time)
git clone https://github.com/ArduPilot/ardupilot.git
cd ardupilot
git submodule update --init --recursive

# 2. รัน SITL Copter + ส่ง telemetry ออก port 14550
cd ArduCopter
sim_vehicle.py --console --map --out=udp:127.0.0.1:14550
```

### 9.2 รัน Backend + SITL

```bash
# Terminal 1: SITL
cd ardupilot/ArduCopter
sim_vehicle.py -v ArduCopter --out=udp:127.0.0.1:14550

# Terminal 2: Python Backend
cd E:\dronekhrongngan\backend
.\venv\Scripts\activate
set SITL_MODE=true
python app.py

# Terminal 3: Frontend
cd E:\dronekhrongngan
npm run dev
```

### 9.3 SITL Test Commands

```powershell
# Test 1: เช็ค connection
curl http://localhost:5000/api/health

# Test 2: Arm
curl -X POST http://localhost:5000/api/drone/arm

# Test 3: Takeoff
curl -X POST http://localhost:5000/api/drone/takeoff ^
  -H "Content-Type: application/json" ^
  -d '{"altitude": 15}'

# Test 4: Goto (ไปพิกัดถัดไป)
curl -X POST http://localhost:5000/api/drone/goto ^
  -H "Content-Type: application/json" ^
  -d '{"lat": 15.2200, "lon": 102.5000, "alt": 20}'

# Test 5: RTL
curl -X POST http://localhost:5000/api/drone/rtl

# Test 6: ดึง telemetry
curl http://localhost:5000/api/drone/telemetry

# Test 7: Mission
curl -X POST http://localhost:5000/api/drone/mission ^
  -H "Content-Type: application/json" ^
  -d '{"waypoints": [[15.2132, 102.4936, 0], [15.2132, 102.4936, 15], [15.2200, 102.5000, 20], [15.2132, 102.4936, 0]], "takeoff_alt": 15}'

# Test 8: สร้าง order + ส่ง drone
curl -X POST http://localhost:5000/api/orders ^
  -H "Content-Type: application/json" ^
  -d '{"userInfo": {"name": "สมชาย", "phone": "0812345678", "address": "พิกัด: 15.22, 102.50\nตึก 4", "email": "test@pm.ac.th"}, "cart": [{"id": "1", "name": "ปากกา", "qty": 2, "price": 5}], "total": 10}'

curl -X POST http://localhost:5000/api/drone/fly-to-order ^
  -H "Content-Type: application/json" ^
  -d '{"order_id": 1, "lat": 15.22, "lon": 102.50}'
```

---

## 10. Deployment to Real Hardware

### Step-by-step

```powershell
# === Step 1: เชื่อมต่อ Telemetry Radio ===
# ต่อ Sik Radio → USB port laptop
# ดู COM port ที่ได้
[System.IO.Ports.SerialPort]::getportnames()
# สมมติได้ COM4

# === Step 2: ตั้งค่า config ===
# แก้ไข backend/config.py:
SITL_MODE = False
MAVLINK_CONNECTION = "com4"   # หรือ port ที่เจอ
MAVLINK_BAUD = 57600

# === Step 3: ทดสอบ connection ===
cd backend
.\venv\Scripts\activate
python -c "
from drone.connector import DroneConnector
dc = DroneConnector()
ok = dc.connect()
print('Connected:', ok)
if ok:
    from drone.telemetry import TelemetryReader
    import time
    reader = TelemetryReader(dc.get_mav())
    for _ in range(10):
        print(reader.get_telemetry())
        time.sleep(1)
"

# === Step 4: รัน Backend ===
python app.py

# === Step 5: รัน Frontend ===
# เปิดอีก terminal
cd E:\dronekhrongngan
npm run dev

# === Step 6: เปิดเบราว์เซอร์ ===
# http://localhost:5173
```

### ตรวจสอบก่อนบินจริง

```
[ ] Telemetry radio ทั้งสองตัวเชื่อมต่อกัน (LED สถานะ)
[ ] COM port ถูกต้อง
[ ] Baud rate ตรงกัน (57600)
[ ] ArduPilot firmware พร้อม
[ ] GPS lock (satellites ≥ 6)
[ ] EKF status OK
[ ] Compass calibration (ถ้าใช้)
[ ] ทดสอบ arm/disarm ใน SITL ก่อน
[ ] ทดสอบ takeoff/land ใน SITL ก่อน
[ ] ทดสอบ mission ใน SITL ก่อน
[ ] Safety switch รู้จักวิธีใช้
```

---

## 11. API Reference

### Drone Control

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| GET | `/api/drone/status` | — | เช็ค connection |
| POST | `/api/drone/arm` | — | Arm motors |
| POST | `/api/drone/disarm` | — | Disarm motors |
| POST | `/api/drone/takeoff` | `{altitude: 15}` | Takeoff |
| POST | `/api/drone/goto` | `{lat, lon, alt}` | Fly to GPS point |
| POST | `/api/drone/rtl` | — | Return to launch |
| POST | `/api/drone/land` | — | Land now |
| POST | `/api/drone/mode` | `{mode: "GUIDED"}` | Change flight mode |
| GET | `/api/drone/telemetry` | — | Get current telemetry |
| POST | `/api/drone/mission` | `{waypoints: [...], takeoff_alt: 15}` | Upload & start mission |
| POST | `/api/drone/fly-to-order` | `{order_id, lat, lon}` | Auto fly to customer |

### Orders

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/orders` | Order object | Create order |
| GET | `/api/orders` | `?email=...` | Get orders |
| PUT | `/api/orders/:id` | `{status: ...}` | Update status |
| DELETE | `/api/orders/:id` | — | Delete order |

### Menu

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| GET | `/api/menu/items` | — | Get all products |
| POST | `/api/admin/menu` | Item object | Add product (admin) |
| PUT | `/api/admin/menu/:id` | Item object | Update product (admin) |
| DELETE | `/api/admin/menu/:id` | — | Delete product (admin) |

### WebSocket Events

| Event | Direction | Data | Description |
|-------|-----------|------|-------------|
| `telemetry` | Server → Client | `{lat, lon, alt, heading, ...}` | Real-time drone data |
| `command` | Client → Server | `{action, payload}` | Send drone command |
| `command_result` | Server → Client | `{action, success}` | Command ACK |
| `status` | Server → Client | `{message}` | Connection status |

---

## 12. Troubleshooting

### Connection Issues

| ปัญหา | สาเหตุ | วิธีแก้ |
|-------|--------|--------|
| `wait_heartbeat timeout` | COM port ผิด หรือ baud rate ไม่ตรง | ตรวจ COM port ด้วย Device Manager |
| `No heartbeat` | Drone ยังไม่เปิด หรือ telemetry radio ไม่เชื่อมต่อ | เช็ค LED สถานะ radio |
| `Permission denied` (Linux) | ไม่มีสิทธิ์เข้าถึง serial port | `sudo chmod 666 /dev/ttyUSB0` |
| `Connection refused` | SITL ยังไม่รัน | รัน `sim_vehicle.py` ก่อน |
| `SerialException` | COM port ถูกโปรแกรมอื่นใช้ | ปิด Mission Planner, QGC |

### Drone Won't Arm

| ปัญหา | วิธีแก้ |
|-------|--------|
| Pre-arm fail: GPS not ready | รอ GPS lock (satellites ≥ 6) |
| Pre-arm fail: EKF not ready | รอดู `vehicle.wait_ready()` |
| Pre-arm fail: Compass not calibrated | ตั้งค่า compass |
| Pre-arm fail: Safety switch on | ปลด safety switch |
| `Mode change to AUTO failed` | ต้อง arm/takeoff ก่อน แล้วค่อยเข้า AUTO |

---

> จัดทำสำหรับโครงการ JTC Smartpilot x Drone Delivery  
> โรงเรียนพิมายวิทยา  
> July 2026

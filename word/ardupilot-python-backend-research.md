# ArduPilot + Python Backend Research

> Deep search results: เชื่อมต่อ Frontend JTC → Python Backend → ArduPilot  
> ค้นหาเมื่อ: July 2026

---

## 1. Overview: สถาปัตยกรรมที่แนะนำ

```
[Frontend JTC (HTML/CSS/JS)]
        ↕ HTTP REST + WebSocket
[Python Backend (Flask/FastAPI)]
        ↕ MAVLink protocol (pymavlink / MAVSDK)
[ArduPilot Flight Controller (Matek F405 Wing V2)]
```

- **แทนที่** Google Apps Script + Google Sheets ด้วย Python server
- Frontend JTC เดิม **ใช้ได้เลย** แค่เปลี่ยน endpoint จาก `google.script.run` → REST API
- รับตำแหน่งจาก `navigator.geolocation` → ส่งไป Python → ArduPilot สั่งบินอัตโนมัติ

---

## 2. 3 ตัวเลือก Library หลัก

### 2.1 pymavlink ✅ Recommended

| รายการ | รายละเอียด |
|--------|-----------|
| **Status** | ✅ Active maintenance (official ArduPilot team) |
| **ระดับ** | Low-level — ส่ง/รับ MAVLink messages โดยตรง |
| **ข้อดี** | รองรับ ArduPilot ดีที่สุด, flexible, ควบคุมทุกอย่างได้ |
| **ข้อเสีย** | ต้องเขียนโค้ดจัดการ heartbeat, command ACK เอง |
| **ติดตั้ง** | `pip install pymavlink` |
| **ใช้กับ** | ArduPilot, PX4 |
| **Python** | รองรับ Python 3.12+ |

### 2.2 MAVSDK-Python

| รายการ | รายละเอียด |
|--------|-----------|
| **Status** | ✅ Active (official MAVLink team) |
| **ระดับ** | High-level async API |
| **ข้อดี** | สะอาด, asyncio, API สวยงาม |
| **ข้อเสีย** | ArduPilot รองรับไม่เต็มที่ (ต้องใช้ mission_raw), มี known issue กับ mission start |
| **ติดตั้ง** | `pip install mavsdk` |
| **ใช้กับ** | PX4 (หลัก), ArduPilot (มีข้อจำกัด) |

### 2.3 DroneKit-Python ⚠️ Deprecated

| รายการ | รายละเอียด |
|--------|-----------|
| **Status** | ❌ Deprecated (ไม่มีการอัปเดต 5+ ปี) |
| **ระดับ** | High-level API |
| **ข้อดี** | ใช้ง่าย, มี tutorial เยอะ |
| **ข้อเสีย** | ไม่รองรับ Python 3.10+ โดยตรง ต้อง workaround, bug ไม่มีใครแก้ |
| **ติดตั้ง** | `pip install dronekit` |
| **ใช้กับ** | ArduPilot |

---

## 3. MAVLink Connection Types

```python
# === Serial (RPi to Pixhawk via UART) ===
# RPi GPIO UART
vehicle = pymavlink.mavutil.mavlink_connection("/dev/ttyAMA0", baud=57600)

# USB-to-Serial adapter
vehicle = pymavlink.mavutil.mavlink_connection("/dev/ttyUSB0", baud=57600)

# Windows (CP2102 USB-to-TTL)
vehicle = pymavlink.mavutil.mavlink_connection("com14", baud=57600)

# === UDP (SITL หรือ Telemetry radio) ===
# Listen mode (รับ data จาก drone)
vehicle = pymavlink.mavutil.mavlink_connection("udpin:0.0.0.0:14550")

# Out mode (ส่ง data ไป drone)
vehicle = pymavlink.mavutil.mavlink_connection("udpout:127.0.0.1:14550")

# === TCP ===
vehicle = pymavlink.mavutil.mavlink_connection("tcp:127.0.0.1:5760")
vehicle = pymavlink.mavutil.mavlink_connection("tcpin:0.0.0.0:5678")

# === SITL (Software in the Loop) ===
# ใช้สำหรับทดสอบก่อนขึ้นจริง
# Terminal 1: เปิด SITL
#   sim_vehicle.py -v ArduCopter --out=udp:127.0.0.1:14550
# Terminal 2: ต่อ Python
vehicle = pymavlink.mavutil.mavlink_connection("udpin:127.0.0.1:14550")
vehicle.wait_heartbeat()
```

---

## 4. Open Source Reference Projects

### 4.1 UARV — เหมาะกับโปรเจกต์นี้ที่สุด

- **Repo:** github.com/jonaw2005/UARV
- **Stack:** Flask + Flask-SocketIO + pymavlink + Leaflet
- **HW:** RPi → UART → Pixhawk (ArduPilot)
- **API endpoints:**
  - `/api/arm`, `/api/disarm`
  - `/api/takeoff`
  - `/api/goto` (GPS coordinate)
  - `/api/change_flightmode`
  - `/api/get_telemetry`
  - `/api/mission_upload`, `/api/mission_download`, `/api/mission_start`
  - `/api/abort_mission`
- **Frontend:** HTML/CSS/JS + Leaflet map, real-time telemetry, mission planner

### 4.2 WebGCS

- **Repo:** github.com/PeterJBurke/webgcs
- **Stack:** Flask + SocketIO + PyMAVLink + Leaflet + IndexedDB (offline maps)
- **Stack:** Flask + SocketIO + PyMAVLink
- **Features:** Real-time telemetry, arm/takeoff/land, mission planning, offline maps
- **Hardware:** RPi + ArduPilot (UART), Desktop + ArduPilot (TCP)

### 4.3 BVLOS Simulator (Virginia Tech Research)

- **Paper:** VT BVLOS Simulation Framework
- **Stack:** Flask + DroneKit + ArduPilot SITL + Docker
- **Endpoints:** `/save_waypoints`, `/launch`, `/hover`, `/reroute`, `/land`
- **Real-time:** Socket.IO for telemetry streaming
- **แนวคิด:** ใช้ Flask เป็น integration layer ระหว่าง Web UI ↔ SITL ↔ MAVProxy

### 4.4 SkyLink-Commander

- **Repo:** github.com/yogesh031020/SkyLink-Commander
- **Stack:** FastAPI + pymavlink + WebSocket
- **HW:** RPi 4 + APM 2.8 (CP2102 USB-to-TTL) — baud 57600
- **Frontend:** Glassmorphism HUD (altitude, heading, battery, flight mode)
- **เด่น:** โค้ด compact, mock mode สำหรับทดสอบ, reconnect logic

### 4.5 Cevheri

- **Repo:** github.com/iBz-04/Cevheri
- **Stack:** FastAPI + MAVSDK + Next.js (PWA) + Socket.IO
- **Communication:** gRPC → mavsdk_server → UDP → PX4 SITL
- **Endpoints:** `/api/velocity`, `/api/battery`, `/api/camera`, `/api/rtl`
- **เด่น:** Progressive Web App, Google Maps integration

---

## 5. ตัวอย่างโค้ดสำคัญ

### 5.1 pymavlink — รับ Telemetry แบบ Real-time

```python
from pymavlink import mavutil
import math

# Connect
connection = mavutil.mavlink_connection(
    "udpin:0.0.0.0:14550",
    dialect="ardupilotmega"
)
connection.wait_heartbeat()
print(f"Connected — system {connection.target_system}")

# รับเฉพาะ message ที่ต้องการ
TARGETS = {"GLOBAL_POSITION_INT", "ATTITUDE", "SYS_STATUS"}

while True:
    msg = connection.recv_match(type=list(TARGETS), blocking=True, timeout=1)
    if msg is None:
        continue

    msg_type = msg.get_type()

    if msg_type == "GLOBAL_POSITION_INT":
        lat = msg.lat / 1e7
        lon = msg.lon / 1e7
        alt = msg.alt / 1000
        rel_alt = msg.relative_alt / 1000
        print(f"GPS: {lat:.6f}, {lon:.6f}, alt={alt:.1f}m, rel={rel_alt:.1f}m")

    elif msg_type == "ATTITUDE":
        roll = math.degrees(msg.roll)
        pitch = math.degrees(msg.pitch)
        yaw = math.degrees(msg.yaw)
        print(f"ATT: roll={roll:.1f}, pitch={pitch:.1f}, yaw={yaw:.1f}")

    elif msg_type == "SYS_STATUS":
        voltage = msg.voltage_battery / 1000
        current = msg.current_battery / 100
        remaining = msg.battery_remaining
        print(f"BAT: {voltage:.2f}V, {current:.1f}A, {remaining}%")
```

### 5.2 MAVSDK-Python — Mission Upload (ArduPilot)

**Critical:** ArduPilot ต้องการ:
1. Sequence 0 = home position (`MAV_CMD_NAV_WAYPOINT`)
2. Sequence 1 = `MAV_CMD_NAV_TAKEOFF`
3. `action.arm()` + `action.takeoff()` ก่อน `mission_raw.start_mission()`

```python
import asyncio
from mavsdk import System
from mavsdk import mission_raw

async def run():
    drone = System()
    await drone.connect(system_address="udp://:14540")

    # Wait for connection
    async for state in drone.core.connection_state():
        if state.is_connected:
            print("Connected!")
            break

    # Get current GPS
    async for gps in drone.telemetry.position():
        lat, lon = gps.latitude_deg, gps.longitude_deg
        break

    mission_items = []

    # Item 0: Home position (REQUIRED by ArduPilot)
    mission_items.append(mission_raw.MissionItem(
        0, 3, 16, 1, 1, 0, 0, 0, 0,
        int(lat * 1e7), int(lon * 1e7), 0.0, 0
    ))

    # Item 1: Takeoff
    mission_items.append(mission_raw.MissionItem(
        1, 3, 22, 0, 1, 10, 0, 0, 0,
        0, 0, 10.0, 0
    ))

    # Item 2: Waypoint destination
    mission_items.append(mission_raw.MissionItem(
        2, 3, 16, 0, 1, 0, 0, 0, 0,
        int(-35.361354 * 1e7), int(149.165218 * 1e7), 15.0, 0
    ))

    # Item 3: RTL
    mission_items.append(mission_raw.MissionItem(
        3, 3, 20, 0, 1, 0, 0, 0, 0,
        0, 0, 0, 0
    ))

    # Upload mission
    await drone.mission_raw.upload_mission(mission_items)
    print("Mission uploaded")

    # Arm & takeoff FIRST
    print("Arming...")
    await drone.action.arm()
    print("Takeoff...")
    await drone.action.takeoff()
    await asyncio.sleep(10)

    # Start mission (switch to AUTO mode)
    print("Starting mission...")
    await drone.mission_raw.start_mission()

asyncio.run(run())
```

### 5.3 DroneKit-Python — Simple GoTo (Python 3.10+ workaround)

```python
# Python 3.10+ workaround สำหรับ DroneKit
import sys
import collections
if sys.version_info.major == 3 and sys.version_info.minor >= 10:
    setattr(collections, "MutableMapping", collections.abc.MutableMapping)

from dronekit import connect, VehicleMode, LocationGlobalRelative
import time

vehicle = connect("udp:127.0.0.1:14550", wait_ready=True)

def arm_and_takeoff(target_alt):
    while not vehicle.is_armable:
        print("Waiting for vehicle to initialize...")
        time.sleep(1)

    vehicle.mode = VehicleMode("GUIDED")
    vehicle.armed = True

    while not vehicle.armed:
        print("Waiting for arming...")
        time.sleep(1)

    vehicle.simple_takeoff(target_alt)

    while True:
        alt = vehicle.location.global_relative_frame.alt
        print(f"Altitude: {alt:.2f}m")
        if alt >= target_alt * 0.95:
            print("Reached target altitude")
            break
        time.sleep(1)

arm_and_takeoff(10)

# Fly to GPS point
point = LocationGlobalRelative(-35.361354, 149.165218, 20)
vehicle.simple_goto(point)

time.sleep(30)

# Return to launch
vehicle.mode = VehicleMode("RTL")
```

### 5.4 Flask REST API Backend (pymavlink)

```python
from flask import Flask, request, jsonify
from flask_socketio import SocketIO, emit
from pymavlink import mavutil
import threading
import math
import time

app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins="*")

# MAVLink connection
vehicle = mavutil.mavlink_connection(
    "udpin:0.0.0.0:14550",
    dialect="ardupilotmega"
)
vehicle.wait_heartbeat()

# === REST Endpoints ===

@app.route("/api/arm", methods=["POST"])
def arm():
    vehicle.mav.command_long_send(
        vehicle.target_system, vehicle.target_component,
        mavutil.mavlink.MAV_CMD_COMPONENT_ARM_DISARM,
        0, 1, 0, 0, 0, 0, 0, 0
    )
    return jsonify({"success": True})

@app.route("/api/takeoff", methods=["POST"])
def takeoff():
    alt = request.json.get("altitude", 10)
    vehicle.mav.command_long_send(
        vehicle.target_system, vehicle.target_component,
        mavutil.mavlink.MAV_CMD_NAV_TAKEOFF,
        0, 0, 0, 0, 0, 0, 0, alt
    )
    return jsonify({"success": True, "altitude": alt})

@app.route("/api/goto", methods=["POST"])
def goto():
    data = request.json
    vehicle.mav.mission_item_send(
        vehicle.target_system, vehicle.target_component,
        0, 3, mavutil.mavlink.MAV_CMD_NAV_WAYPOINT,
        0, 0, 0, 0, 0, 0,
        data["lat"], data["lon"], data.get("alt", 20)
    )
    return jsonify({"success": True})

@app.route("/api/rtl", methods=["POST"])
def rtl():
    vehicle.mav.command_long_send(
        vehicle.target_system, vehicle.target_component,
        mavutil.mavlink.MAV_CMD_NAV_RETURN_TO_LAUNCH,
        0, 0, 0, 0, 0, 0, 0, 0
    )
    return jsonify({"success": True})

@app.route("/api/telemetry", methods=["GET"])
def telemetry():
    msg = vehicle.recv_match(type="GLOBAL_POSITION_INT", blocking=False)
    if msg:
        return jsonify({
            "lat": msg.lat / 1e7,
            "lon": msg.lon / 1e7,
            "alt": msg.alt / 1000,
            "relative_alt": msg.relative_alt / 1000
        })
    return jsonify({"error": "No telemetry"})

# === WebSocket Telemetry Stream ===
def telemetry_loop():
    while True:
        msg = vehicle.recv_match(type=["GLOBAL_POSITION_INT", "ATTITUDE", "SYS_STATUS"],
                                  blocking=False)
        if msg:
            t = msg.get_type()
            data = {"type": t, "time": time.time()}
            if t == "GLOBAL_POSITION_INT":
                data.update(lat=msg.lat/1e7, lon=msg.lon/1e7, alt=msg.alt/1000)
            elif t == "ATTITUDE":
                data.update(roll=math.degrees(msg.roll),
                           pitch=math.degrees(msg.pitch),
                           yaw=math.degrees(msg.yaw))
            elif t == "SYS_STATUS":
                data.update(voltage=msg.voltage_battery/1000,
                           battery_remaining=msg.battery_remaining)
            socketio.emit("telemetry", data)
        time.sleep(0.1)

@socketio.on("connect")
def on_connect():
    emit("status", {"message": "Connected to drone backend"})

if __name__ == "__main__":
    thread = threading.Thread(target=telemetry_loop, daemon=True)
    thread.start()
    socketio.run(app, host="0.0.0.0", port=5000, debug=True)
```

---

## 6. MAV_CMD Reference สำหรับ ArduPilot

| Command | ID | ใช้ทำ |
|---------|----|-------|
| `MAV_CMD_NAV_WAYPOINT` | 16 | บินไปยังจุดพิกัด |
| `MAV_CMD_NAV_TAKEOFF` | 22 | บินขึ้น |
| `MAV_CMD_NAV_LAND` | 21 | ลงจอด |
| `MAV_CMD_NAV_RETURN_TO_LAUNCH` | 20 | Return to Launch |
| `MAV_CMD_NAV_LOITER_UNLIM` | 17 | โฉบอยู่กับที่ |
| `MAV_CMD_DO_CHANGE_SPEED` | 178 | เปลี่ยนความเร็ว |
| `MAV_CMD_CONDITION_YAW` | 115 | เปลี่ยนทิศทาง |
| `MAV_CMD_DO_SET_HOME` | 179 | ตั้งค่า Home |
| `MAV_CMD_COMPONENT_ARM_DISARM` | 400 | Arm/Disarm |
| `MAV_CMD_MISSION_START` | 300 | เริ่ม Mission |

---

## 7. SITL Simulation (ทดสอบก่อนขึ้นจริง)

```bash
# === ติดตั้ง ArduPilot SITL ===
git clone https://github.com/ArduPilot/ardupilot.git
cd ardupilot
git submodule update --init --recursive

# === รัน SITL Copter ===
sim_vehicle.py -v ArduCopter --map --console

# === รัน SITL + ส่ง telemetry ออกไป ===
sim_vehicle.py -v ArduCopter --out=udp:127.0.0.1:14550

# === รัน SITL + หลาย output ===
sim_vehicle.py -v ArduCopter \
    --out=udp:127.0.0.1:14550 \
    --out=udp:127.0.0.1:14551

# === Windows: ใช้ Mission Planner SITL ===
# หรือใช้ WSL2 แล้วรัน ardupilot SITL บน Linux
```

---

## 8. การเชื่อมต่อ Hardware จริง

### กรณีที่ 1: RPi บน Drone (แนะนำ)

```
[Pixhawk/Matek F405] ──UART── [Raspberry Pi] ──WiFi/4G── [Backend Server]
                                       │
                                   Python Backend
                                   (Flask/FastAPI)
                                       │
                                   REST API + WebSocket
                                       │
                                  Frontend JTC
```

### กรณีที่ 2: Laptop Ground Station (เริ่มต้นง่าย)

```
[Pixhawk/Matek F405] ──Telemetry Radio 915MHz── [Sik Radio USB] ──[Laptop]
                                                                       │
                                                                   Python Backend
                                                                   (Flask/FastAPI)
                                                                       │
                                                                   REST API + WebSocket
                                                                       │
                                                                  Frontend JTC (browser)
```

### การตั้งค่า Serial บน Windows

```powershell
# หา COM port ที่ drone ต่ออยู่
[System.IO.Ports.SerialPort]::getportnames()

# ทั่วไปจะเป็น COM3, COM4, COM5, COM14
# baud rate: 57600 (ค่าเริ่มต้น ArduPilot telemetry)
```

---

## 9. สรุป Roadmap สำหรับโปรเจกต์นี้

| Phase | ขั้นตอน | เวลาประมาณ |
|-------|--------|-----------|
| **1** | ทดสอบ SITL + pymavlink บนเครื่องตัวเอง | 1-2 วัน |
| **2** | สร้าง Flask/FastAPI server + REST endpoints | 2-3 วัน |
| **3** | ปรับ Frontend JTC → เรียก API แทน GAS | 1-2 วัน |
| **4** | เพิ่ม WebSocket real-time telemetry + Leaflet | 1-2 วัน |
| **5** | ทดสอบ Mission upload + AUTO mode (SITL) | 1-2 วัน |
| **6** | ทดสอบกับ drone จริง (Loiter → Guided → Auto) | 3-5 วัน |
| **7** | ปรับปรุงความปลอดภัย, error handling | 1-2 วัน |

**รวมประมาณ 2-3 สัปดาห์** สำหรับ prototype ที่ใช้งานได้

---

## 10. Links & Resources

### Libraries
- **pymavlink:** github.com/ArduPilot/pymavlink
- **MAVSDK-Python:** github.com/mavlink/MAVSDK-Python
- **DroneKit-Python:** github.com/dronekit/dronekit-python
- **MAVLink Protocol:** mavlink.io

### Reference Projects
- **UARV:** github.com/jonaw2005/UARV
- **WebGCS:** github.com/PeterJBurke/webgcs
- **SkyLink-Commander:** github.com/yogesh031020/SkyLink-Commander
- **Cevheri:** github.com/iBz-04/Cevheri
- **Aetherius UAV:** github.com/markwu123454/aetherius-uav
- **simple-web-control:** github.com/blksail-edu/simple-web-control
- **web-gcs (Starbound):** gitee.com/tonight1234/web-gcs
- **uav-api:** pypi.org/project/uav-api

### Tutorials
- ArduPilot SITL Setup: ardupilot.org/dev/docs/sitl-simulator-software-in-the-loop.html
- MAVSDK Python Quickstart: github.com/mavlink/MAVSDK-docs/blob/main/en/python/quickstart.md
- pymavlink tutorial series: youtube.com (Intelligent Quads)
- DroneKit docs: dronekit-python.readthedocs.io

### Research Papers
- BVLOS Simulation Framework: vtechworks.lib.vt.edu (Virginia Tech, 2025)
- Autonomous Navigation for Delivery Drone: Miranda et al., 2021 (IEEE Access)
- Cloud-based UAV Control: Queralta et al., 2020 (Sensors)

---

> จัดทำขึ้นสำหรับโครงการ JTC Smartpilot x Drone Delivery  
> โรงเรียนพิมายวิทยา (Phimai Wittaya School)  
> July 2026

# 📊 Smart Pilot-X — System Flowchart Prompts (Mermaid)

## 🔌 Simple Integration Overview

```mermaid
flowchart LR
    A["💻 Laptop\n(Browser)"] -->|"HTTP POST\n/api/drone/mission"| B["⚙️ Flask Backend\nlocalhost:5000"]
    B -->|"MAVLink\nCOM3 / USB"| C["📋 Mission Planner\n(ดูเส้นทาง)"]
    C -->|"Waypoints"| D["🚁 Drone\nMATEK F405"]
```

---

> Copy แต่ละ block ไปใช้ใน [Mermaid Live Editor](https://mermaid.live) หรือ GitHub Markdown ได้เลย

---

## 1. 🗺️ Overview Pipeline — ภาพรวมทั้งระบบ

```mermaid
flowchart TD
    subgraph USER["👤 ผู้ใช้งาน (User)"]
        A["🌐 Google Apps Script\nWeb Frontend\nindex.html"]
        T["🗺️ Test Page\ntest-delivery.html\nLeaflet Map"]
    end

    subgraph GAS["☁️ Google Cloud"]
        GS["📊 Google Sheets\nDatabase (GAS)"]
        GAS_API["⚡ Apps Script API\ndoPost / doGet"]
    end

    subgraph BACKEND["🖥️ Flask Backend (localhost:5000)"]
        direction TB
        FLASK["🔵 Flask App\napp.py"]
        API["📌 REST API\n/api/drone/*\n/api/orders"]
        WS["🔌 Socket.IO\nReal-time Telemetry"]
        DB["🗄️ SQLite\norders.db"]
        SVC["⚙️ Services\norder_service.py"]
        PYMAV["🛰️ pymavlink\nMAVLink Protocol"]
    end

    subgraph DRONE["🚁 Hardware"]
        MP["📋 Mission Planner\n(ดูเส้นทาง)"]
        FC["🎛️ MATEK F405 Wing V2\nFlight Controller"]
        GPS["🛰️ GPS Module"]
        ESC["⚡ ESC + Motors"]
    end

    A -->|"HTTP POST /api/orders"| FLASK
    T -->|"HTTP POST /api/drone/mission"| API
    A <-->|"Google Apps Script API"| GAS_API
    GAS_API <--> GS

    FLASK --> API
    FLASK --> WS
    API --> SVC
    SVC --> DB
    API --> PYMAV

    PYMAV -->|"MAVLink Serial COM3 / 115200"| FC
    PYMAV -->|"Telemetry Radio 915 MHz / 57600"| FC
    FC --> GPS
    FC --> ESC
    MP -.->|"Read WPs (ดูเส้นทางเฉยๆ)"| FC

    WS -->|"Socket.IO emit telemetry data"| T
```

---

## 2. 🛒 Order Flow — ลูกค้าสั่งซื้อถึงโดรนบิน

```mermaid
flowchart TD
    START([🟢 ลูกค้าเปิดเว็บไซต์]) --> BROWSE
    BROWSE["🛍️ เลือกสินค้าจาก Menu"] --> PIN
    PIN["📍 ปักหมุดบนแผนที่ Leaflet Map"] --> FILL
    FILL["📝 กรอกข้อมูล ชื่อ / เบอร์ / อีเมล"] --> SUBMIT

    SUBMIT["🔘 กด ยืนยันคำสั่งซื้อ"] --> POST_ORDER
    POST_ORDER["📤 HTTP POST /api/orders\n{name, phone, lat, lon, cart}"] --> SAVE_DB
    SAVE_DB["💾 บันทึกลง SQLite orders.db\nstatus = pending"] --> ADMIN_NOTIFY
    ADMIN_NOTIFY["🔔 Admin เห็นออเดอร์ใหม่ที่ Dashboard"] --> ADMIN_CHECK

    ADMIN_CHECK{{"🧑‍💼 Admin ตรวจสอบและอนุมัติ?"}}
    ADMIN_CHECK -->|"✅ อนุมัติ"| SEND_MISSION
    ADMIN_CHECK -->|"❌ ยกเลิก"| CANCEL

    SEND_MISSION["📡 POST /api/drone/mission\n{lat, lon, alt}"] --> BUILD_WP
    BUILD_WP["🗺️ build_delivery_mission()\nสร้าง 4 Waypoints:\n① HOME ② TAKEOFF ③ DELIVERY ④ RTL"] --> UPLOAD
    UPLOAD["📤 upload_mission() ส่ง MAVLink MISSION_ITEM"] --> FC
    FC["🎛️ MATEK F405 รับ Waypoints"] --> ARM_CHECK

    ARM_CHECK{{"⚡ Admin กด ARM?"}}
    ARM_CHECK -->|"ยังไม่กด (DISARMED)"| WAIT
    ARM_CHECK -->|"กด ARM + AUTO mode"| FLY
    WAIT["⏳ โดรนรอในสถานะ DISARMED"] --> ARM_CHECK

    FLY["🚁 โดรนบินตาม Waypoints อัตโนมัติ"] --> DELIVER
    DELIVER["📦 ส่งของถึงจุดหมาย ลดระดับ → ปล่อยพัสดุ"] --> RTL
    RTL["🏠 Return to Launch กลับจุดเริ่มต้น"] --> LAND
    LAND["🛬 ลงจอดอัตโนมัติ"] --> UPDATE_DB

    CANCEL["❌ Update status = cancelled"] --> DONE2
    UPDATE_DB["✅ Update orders status = delivered"] --> DONE

    DONE([🏁 ภารกิจสำเร็จ])
    DONE2([🔚 ยกเลิก])
```

---

## 3. ⚙️ Backend Architecture — โครงสร้าง Flask Module

```mermaid
flowchart TD
    subgraph ENTRY["Entry Point"]
        APP["🔵 app.py — Flask + SocketIO port 5000"]
    end

    subgraph API_LAYER["API Layer — /api/*"]
        DA["📌 drone_api.py\n/drone/status /drone/telemetry\n/drone/mission /drone/arm\n/drone/takeoff /drone/rtl"]
        OA["📦 order_api.py\n/orders /orders/:id"]
        MA["🍽️ menu_api.py\n/menu/items"]
        AA["👤 admin_api.py\n/admin/dashboard"]
        HEALTH["💚 /api/health"]
    end

    subgraph DRONE_LAYER["Drone Layer"]
        DC["🔌 connector.py\nDroneConnector (Singleton)\nMAVLink connection + Heartbeat thread"]
        TEL["📡 telemetry.py\nTelemetryReader get_telemetry()"]
        MIS["🗺️ mission.py\nbuild_delivery_mission()\nupload_mission()"]
        CMD["⚡ commander.py\narm() / disarm()\ntakeoff() / land() / goto_position()"]
    end

    subgraph SERVICE_LAYER["Service Layer"]
        OS["📋 order_service.py\ncreate_order() / get_all()\nupdate_status()"]
    end

    subgraph DATA_LAYER["Data Layer"]
        DB_MOD["🗄️ db.py — get_db() / init_db()"]
        SQLITE[("💾 SQLite orders.db")]
    end

    subgraph WS_LAYER["WebSocket Layer"]
        WS["🔌 websocket/telemetry.py\nSocket.IO handlers\nstart_telemetry / stop_telemetry / command"]
    end

    subgraph CFG["Configuration"]
        CFG_PY["⚙️ config.py\nMAVLINK_CONNECTION / MAVLINK_BAUD\nSITL_MODE / HOME_LAT / HOME_LON\nDEFAULT_TAKEOFF_ALT"]
    end

    APP --> DA & OA & MA & AA & HEALTH
    APP --> WS
    DA --> DC & TEL & MIS & CMD
    OA --> OS
    OS --> DB_MOD
    DB_MOD --> SQLITE
    WS --> DC & TEL & CMD
    DC & TEL & MIS & CMD --> CFG_PY
    TEL --> DC
    MIS --> DC
    CMD --> DC
```

---

## 4. 🛸 MAVLink Mission Upload — Sequence Diagram

```mermaid
sequenceDiagram
    participant WEB as 🌐 Web / Test Page
    participant FLASK as ⚙️ Flask Backend
    participant PYMAV as 🛰️ pymavlink
    participant FC as 🎛️ MATEK F405

    WEB->>FLASK: POST /api/drone/mission {lat, lon, alt}

    activate FLASK
    FLASK->>FLASK: build_delivery_mission()<br/>① HOME (0,0,0)<br/>② TAKEOFF (home_lat, home_lon, 15m)<br/>③ DELIVERY (user_lat, user_lon, 15m)<br/>④ RTL (0,0,0)
    FLASK->>PYMAV: upload_mission(waypoints)
    deactivate FLASK

    activate PYMAV
    PYMAV->>FC: MISSION_CLEAR_ALL
    FC-->>PYMAV: MISSION_ACK (cleared)
    PYMAV->>FC: MISSION_COUNT = 4
    FC-->>PYMAV: MISSION_REQUEST (seq=0)
    PYMAV->>FC: MISSION_ITEM seq=0 MAV_CMD_NAV_WAYPOINT HOME
    FC-->>PYMAV: MISSION_REQUEST (seq=1)
    PYMAV->>FC: MISSION_ITEM seq=1 MAV_CMD_NAV_TAKEOFF (alt=15)
    FC-->>PYMAV: MISSION_REQUEST (seq=2)
    PYMAV->>FC: MISSION_ITEM seq=2 MAV_CMD_NAV_WAYPOINT (user point)
    FC-->>PYMAV: MISSION_REQUEST (seq=3)
    PYMAV->>FC: MISSION_ITEM seq=3 MAV_CMD_NAV_RETURN_TO_LAUNCH
    FC-->>PYMAV: MISSION_ACK (accepted ✅)
    deactivate PYMAV

    PYMAV-->>FLASK: Mission uploaded OK
    FLASK-->>WEB: {success: true, waypoints: 4}

    Note over FC: โดรนเก็บ Waypoints ไว้ในหน่วยความจำ<br/>ยังคง DISARMED — ไม่บินจนกว่า Admin จะสั่ง
```

---

## 5. 📡 Telemetry Real-time Loop

```mermaid
flowchart TD
    subgraph FC_SIDE["🎛️ Flight Controller"]
        FC_SEND["FC broadcasts MAVLink messages ทุก 50-200ms\nHEARTBEAT / GLOBAL_POSITION_INT\nSYS_STATUS / ATTITUDE\nGPS_RAW_INT / VFR_HUD"]
    end

    subgraph BACKEND_SIDE["⚙️ Backend Thread"]
        READ["🔄 TelemetryReader get_telemetry()"]
        PARSE["📊 Parse & Flatten:\nlat, lon, alt, heading, groundspeed\nbattery_remaining, armed, mode\ngps_fix_type, satellites"]
        CACHE["💾 Cache ใน DroneConnector._telemetry_cache"]
        EMIT["📤 socketio.emit('telemetry') ทุก 500ms"]
    end

    subgraph CLIENT_SIDE["🌐 Web Client"]
        RECV["📥 socket.on('telemetry')"]
        UPDATE_MAP["🗺️ อัปเดตตำแหน่งโดรนบน Leaflet Map"]
        UPDATE_HUD["📊 อัปเดต HUD: Battery / Mode / Heading / GPS"]
    end

    subgraph GPS_FALLBACK["📍 GPS Fallback Logic"]
        GPS_CHECK{{"gps_fix_type == 0?\n(ไม่มีสัญญาณ GPS)"}}
        USE_GPS["✅ ใช้พิกัดจาก GPS จริง"]
        USE_HOME["🏠 ใช้พิกัด Home จาก config.py\n(15.2132, 102.4936)"]
    end

    FC_SEND -->|"Serial COM3 หรือ Telemetry Radio 915MHz"| READ
    READ --> PARSE
    PARSE --> CACHE
    CACHE --> EMIT
    EMIT -->|"Socket.IO WebSocket"| RECV
    RECV --> UPDATE_MAP
    RECV --> UPDATE_HUD
    PARSE --> GPS_CHECK
    GPS_CHECK -->|"No — มี GPS"| USE_GPS
    GPS_CHECK -->|"Yes — ไม่มี GPS"| USE_HOME
```

---

## 📋 วิธีใช้

| วิธี | ขั้นตอน |
|---|---|
| **GitHub / GitLab** | วาง code block ````mermaid` ลงใน `.md` file — render อัตโนมัติ |
| **Mermaid Live** | ไปที่ [mermaid.live](https://mermaid.live) → วาง code → Export PNG/SVG |
| **Notion** | สร้าง block `/code` → เลือก Mermaid → วาง code |
| **VS Code** | ติดตั้ง extension "Mermaid Preview" → preview ใน editor |
| **Word / PowerPoint** | Export เป็น PNG จาก mermaid.live แล้ว Insert Image |

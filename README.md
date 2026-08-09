# 🚁 Smart Pilot-X — Drone Delivery System

> โครงงานวิทยาศาสตร์ สาขาคอมพิวเตอร์ โรงเรียนพิมายวิทยา  
> การพัฒนาโดรนขนส่งพัสดุโดยใช้ระบบ Autopilot

---

## 📋 สิ่งที่ต้องมีก่อนเริ่ม (Requirements)

| อุปกรณ์ | รายละเอียด |
|---|---|
| โดรน | MATEK F405 Wing V2 + ArduPilot firmware |
| การเชื่อมต่อ | USB-C จาก FC ไป PC **หรือ** Telemetry Radio 915 MHz |
| Mission Planner | ดาวน์โหลดจาก [ardupilot.org/planner](https://ardupilot.org/planner/) |
| Python | 3.10 ขึ้นไป (แนะนำ 3.12) |
| Git | [git-scm.com](https://git-scm.com/) |
| OS | Windows 10/11 |

---

## 🗂️ โครงสร้างโปรเจกต์

```
dronekhrongngan/
├── backend/              ← Flask + pymavlink (ตัวเชื่อมต่อโดรน)
│   ├── app.py            ← จุดเริ่มต้น server
│   ├── config.py         ← การตั้งค่าทั้งหมด
│   ├── api/              ← HTTP endpoints
│   ├── drone/            ← MAVLink connection, commands, mission
│   ├── database/         ← SQLite (orders, menu, admins)
│   ├── services/         ← business logic
│   ├── websocket/        ← real-time telemetry via Socket.IO
│   └── requirements.txt  ← Python dependencies
├── apps/                 ← Google Apps Script frontend (เว็บสั่งซื้อ)
│   ├── index.html        ← หน้าเว็บหลัก
│   └── code.js           ← Google Apps Script server-side
├── test-delivery.html    ← หน้าทดสอบส่งภารกิจ (Leaflet map)
├── word/                 ← เอกสารโครงงาน
└── HANDOFF.md            ← บันทึกการทดสอบ
```

---

## 🚀 วิธีติดตั้งและเริ่มใช้งาน (Setup from Zero)

### ขั้นตอนที่ 1 — Clone โปรเจกต์

เปิด PowerShell แล้วรันคำสั่ง:

```powershell
git clone https://github.com/JayJayjj123456789/drone-frontend.git
cd drone-frontend
```

---

### ขั้นตอนที่ 2 — ติดตั้ง Python dependencies

```powershell
cd backend
pip install flask flask-cors flask-socketio requests pyserial --break-system-packages
pip install pymavlink==2.4.41 --break-system-packages
```

> ⚠️ ถ้า pip บอกว่า "externally managed" ให้เพิ่ม `--break-system-packages` ต่อท้ายเสมอ

ตรวจสอบว่าติดตั้งสำเร็จ:

```powershell
python -c "import flask, pymavlink, serial; print('All OK')"
```

ถ้าขึ้น `All OK` แปลว่าพร้อมใช้งาน

---

### ขั้นตอนที่ 3 — เชื่อมต่อโดรนกับ PC

มี 2 วิธี เลือกอย่างใดอย่างหนึ่ง:

#### วิธี A: USB-C (สำหรับทดสอบบนโต๊ะ)

```
[MATEK FC] ──USB-C──► [PC]
```

1. เสียบ USB-C จาก MATEK เข้า PC
2. เปิด **Device Manager** → Ports (COM & LPT)
3. จด COM port ที่ขึ้นมา (เช่น **COM3**)
4. เปิด Mission Planner → เลือก **COM3** / Baud **115200** → คลิก **CONNECT**

#### วิธี B: Telemetry Radio 915 MHz (สำหรับบินจริง)

```
[MATEK FC] ──TELEM1──► [Air Radio 🛸] ))) ไร้สาย ))) [Ground Radio] ──USB──► [PC]
```

1. เสียบ Ground Radio เข้า USB port ของ PC
2. เปิด **Device Manager** → Ports (COM & LPT)
3. จด COM port ของ Ground Radio (เช่น **COM5**)
4. เปิด Mission Planner → เลือก **COM5** / Baud **57600** → คลิก **CONNECT**

> ⚠️ USB ใช้ baud **115200** | Telemetry Radio ใช้ baud **57600**

---

### ขั้นตอนที่ 4 — ตั้งค่า Environment Variables

เปิด PowerShell ใน folder `backend/` แล้วตั้งค่าตามวิธีที่เชื่อมต่อ:

#### ถ้าใช้ USB-C (COM3):

```powershell
$env:MAVLINK_CONNECTION = "COM3"
$env:MAVLINK_BAUD = "115200"
$env:SITL_MODE = "false"
```

#### ถ้าใช้ Telemetry Radio (COM5):

```powershell
$env:MAVLINK_CONNECTION = "COM5"
$env:MAVLINK_BAUD = "57600"
$env:SITL_MODE = "false"
```

> 💡 เปลี่ยน COM3 หรือ COM5 ให้ตรงกับที่ Device Manager แสดง

---

### ขั้นตอนที่ 5 — รัน Backend Server

```powershell
cd backend
python app.py
```

ถ้าเชื่อมต่อสำเร็จจะเห็น:

```
==================================================
  JTC Drone Backend v1.0.0
==================================================
[DB] Database initialized
[Drone] Waiting for heartbeat on COM3...
[Drone] Connected! System=1, Component=0
[Main] Drone connected successfully!
[Main] Server starting on http://0.0.0.0:5000
```

ถ้าเห็น `Connection failed: Permission denied` แปลว่า Mission Planner กำลังใช้ COM port อยู่  
→ ให้ **Disconnect Mission Planner ก่อน** แล้วรัน backend ใหม่

---

### ขั้นตอนที่ 6 — ตรวจสอบการเชื่อมต่อ

เปิด PowerShell หน้าต่างใหม่แล้วรัน:

```powershell
# ตรวจสอบว่า backend ทำงานและโดรนเชื่อมต่อ
Invoke-WebRequest -Uri http://localhost:5000/api/health -UseBasicParsing | Select-Object -ExpandProperty Content

# ดูข้อมูล telemetry จากโดรน
Invoke-WebRequest -Uri http://localhost:5000/api/drone/telemetry -UseBasicParsing | Select-Object -ExpandProperty Content
```

ผลลัพธ์ที่ถูกต้อง:
```json
{"drone_connected": true, "status": "ok"}
```

---

### ขั้นตอนที่ 7 — ทดสอบส่งภารกิจ (Mission Test)

1. เปิดไฟล์ `test-delivery.html` ในเบราว์เซอร์
2. **คลิกบนแผนที่** เพื่อเลือกจุดส่งของ
3. คลิก **"Send Mission to Drone"**
4. ถ้าสำเร็จจะขึ้น ✓ Mission Uploaded!
5. กลับไปที่ Mission Planner → **Flight Plan** tab → คลิก **"Read WPs"**
6. จะเห็น waypoints ปรากฏบนแผนที่ใน Mission Planner

> ✅ โดรนยังคง **DISARMED** ตลอด — ไม่มีการบินจริง ปลอดภัย 100%

---

## 🌐 API Endpoints

| Method | Endpoint | คำอธิบาย |
|---|---|---|
| GET | `/api/health` | ตรวจสอบสถานะ backend + drone |
| GET | `/api/drone/status` | สถานะโดรน |
| GET | `/api/drone/telemetry` | ข้อมูล GPS, battery, mode, attitude |
| POST | `/api/drone/connect` | เชื่อมต่อโดรน |
| POST | `/api/drone/mission` | ส่ง waypoints ไปยังโดรน (**ไม่ arm**) |
| POST | `/api/drone/mode` | เปลี่ยน flight mode |
| POST | `/api/drone/arm` | ⚠️ Arm โดรน (ระวัง!) |
| POST | `/api/drone/takeoff` | ⚠️ บินขึ้น |
| POST | `/api/drone/rtl` | Return to Launch |
| POST | `/api/drone/land` | ลงจอด |
| GET | `/api/orders` | ดูคำสั่งซื้อทั้งหมด |
| POST | `/api/orders` | สร้างคำสั่งซื้อใหม่ |
| GET | `/api/menu/items` | ดูรายการสินค้า |
| GET | `/api/admin/dashboard` | แดชบอร์ดผู้ดูแลระบบ |

---

## ⚙️ การตั้งค่า (config.py)

| ตัวแปร | ค่า default | คำอธิบาย |
|---|---|---|
| `MAVLINK_CONNECTION` | `com4` | COM port ของโดรน |
| `MAVLINK_BAUD` | `57600` | Baud rate |
| `SITL_MODE` | `false` | ใช้ SITL simulator แทนโดรนจริง |
| `SERVER_PORT` | `5000` | Port ของ backend |
| `HOME_LAT` | `15.2132` | พิกัด home (latitude) |
| `HOME_LON` | `102.4936` | พิกัด home (longitude) |
| `DEFAULT_TAKEOFF_ALT` | `15` | ความสูงบินขึ้น (เมตร) |

ทุกตัวแปรสามารถ override ได้ด้วย environment variable เช่น:

```powershell
$env:MAVLINK_CONNECTION = "COM5"
$env:HOME_LAT = "15.2200"
```

---

## 🔌 Pipeline การทำงาน

```
[Google Apps Script Frontend]  (apps/index.html)
        ↓ HTTP POST /api/orders
[Backend Flask]  localhost:5000
        ↓ POST /api/drone/mission
[pymavlink]
        ↓ MAVLink protocol
[Mission Planner]  (ถ้าใช้ UDP bridge)
        ↓ หรือตรงไป ↓
[MATEK F405 Flight Controller]  (COM3 / Telemetry Radio)
        ↓
[โดรนขนส่งพัสดุ Smart Pilot-X]
```

---

## 🛠️ Troubleshooting

### ❌ `Permission denied: 'COM3'`
Mission Planner กำลังใช้ COM port อยู่  
→ คลิก **DISCONNECT** ใน Mission Planner ก่อนรัน backend

### ❌ `No module named 'flask'`
ยังไม่ได้ติดตั้ง dependencies  
→ รัน `pip install flask flask-cors flask-socketio requests pyserial --break-system-packages`

### ❌ `No module named 'pymavlink'`
→ รัน `pip install pymavlink==2.4.41 --break-system-packages`

### ❌ `Waiting for heartbeat...` แล้วค้าง
- ตรวจสอบว่า COM port ถูกต้องใน `$env:MAVLINK_CONNECTION`
- ตรวจสอบว่าสาย USB เสียบแน่น
- ลองถอดและเสียบ USB ใหม่

### ❌ Mission ส่งไปแล้วแต่ไม่เห็นใน Mission Planner
- ใน Mission Planner → **Flight Plan** tab → คลิก **"Read WPs"**
- ถ้ายังไม่เห็น ให้ Disconnect แล้ว Connect Mission Planner ใหม่

### ❌ GPS แสดง `lat: 0.0`
โดรนอยู่ในร่ม ไม่มีสัญญาณดาวเทียม  
→ ระบบจะใช้พิกัด home จาก config.py (`15.2132, 102.4936`) แทนโดยอัตโนมัติ  
→ ถ้าต้องการ GPS จริง ให้นำโดรนออกนอกอาคาร

---

## 👥 ทีมพัฒนา

- **นายกฤติกุล เกษมสุข**
- **นายชิษณุพงศ์ คำเพชรดี**
- **นายภูรินท์ จิตรหาญ**

ครูที่ปรึกษา: นายสนิท แก้วหนองแสง และนายเอกชัย บุญทิสา  
โรงเรียนพิมายวิทยา จ.นครราชสีมา

# เนื้อหาที่เพิ่มในรายงาน Smart Pilot-X
> เพิ่ม 3 จุด: บทที่ 3 (3.6.4), บทที่ 4 (4.2.3), บทที่ 5 (5.3 ต่อท้าย)

---

## 📌 จุดที่ 1 — บทที่ 3 วิธีดำเนินงาน
> เพิ่มต่อจาก **3.6.3 กระบวนการไหลของข้อมูล (Data Flow Process)**

### 3.6.4 การพัฒนา Backend Server สำหรับส่งภารกิจไปยังโดรน (Python Flask + MAVLink)

คณะผู้จัดทำได้พัฒนา Backend Server โดยใช้ภาษา Python ร่วมกับ Framework Flask และไลบรารี pymavlink เพื่อทำหน้าที่เป็นตัวกลาง (Middleware) ในการรับคำสั่งจากเว็บไซต์และแปลงเป็นคำสั่ง MAVLink ส่งตรงไปยัง Flight Controller โดยมีขั้นตอนการทำงานดังนี้

**3.6.4.1 โครงสร้างของ Backend Server**

Backend Server ถูกออกแบบให้มีโครงสร้างแบบ Modular แบ่งออกเป็น 4 ส่วนหลัก ได้แก่

1. **drone/** — จัดการการเชื่อมต่อ MAVLink กับ Flight Controller โดยตรง ประกอบด้วย
   - connector.py : เชื่อมต่อกับ FC ผ่าน COM Port หรือ Telemetry Radio
   - commander.py : ส่งคำสั่งควบคุม เช่น Arm, Mode, Takeoff
   - mission.py : สร้างและอัปโหลด Waypoints ไปยังโดรน
   - telemetry.py : อ่านข้อมูล GPS, ความเร็ว, แบตเตอรี่ แบบเรียลไทม์

2. **api/** — รับคำสั่งจากเว็บไซต์ผ่าน HTTP REST API

3. **database/** — จัดเก็บข้อมูลคำสั่งซื้อและรายการสินค้าด้วย SQLite

4. **websocket/** — ส่งข้อมูล Telemetry แบบเรียลไทม์ไปยังหน้าเว็บผ่าน Socket.IO

**3.6.4.2 โปรโตคอล MAVLink และการส่ง Mission**

MAVLink (Micro Air Vehicle Link) คือโปรโตคอลการสื่อสารมาตรฐานที่ใช้ระหว่าง Ground Control Station และ Flight Controller โดยในโครงงานนี้ใช้ไลบรารี pymavlink ในการส่ง Mission Items ไปยัง MATEK F405 Wing V2 ซึ่งมีขั้นตอนดังนี้

1. ล้าง Mission เดิมออกจาก FC (MISSION_CLEAR_ALL)
2. แจ้งจำนวน Waypoints ที่จะส่ง (MISSION_COUNT)
3. ส่ง Waypoint ทีละจุด (MISSION_ITEM) พร้อมพิกัด Latitude, Longitude, Altitude
4. FC รับ Mission และแสดงเส้นทางใน Mission Planner

**3.6.4.3 รูปแบบการเชื่อมต่อกับ Flight Controller**

Backend Server รองรับการเชื่อมต่อ 2 รูปแบบ ได้แก่

| รูปแบบ | อุปกรณ์ | Baud Rate | ระยะทาง |
|---|---|---|---|
| USB-C | สาย USB ตรงจาก FC | 115200 | ~2 เมตร (ทดสอบบนโต๊ะ) |
| Telemetry Radio | SiK 915 MHz (คู่) | 57600 | ~1-3 กิโลเมตร (บินจริง) |

**3.6.4.4 Pipeline การทำงานของระบบทั้งหมด**

กระบวนการทำงานของระบบเริ่มต้นจากผู้ใช้สั่งซื้อสินค้าบนเว็บไซต์ จากนั้นระบบจะดำเนินการตามลำดับดังนี้

```
(1) ผู้ใช้คลิกเลือกพิกัดบนแผนที่ Leaflet และกดสั่งซื้อ
        ↓ HTTP POST
(2) Flask Backend รับพิกัดและสร้าง Waypoints
        ↓ MAVLink Protocol
(3) pymavlink ส่ง Mission ไปยัง Flight Controller
        ↓ COM Port / Telemetry Radio 915 MHz
(4) MATEK F405 Wing V2 รับ Mission
        ↓
(5) Mission Planner แสดงเส้นทางบนแผนที่
        ↓
(6) โดรนบินตามเส้นทางอัตโนมัติ (Autopilot Mode)
```

---

## 📌 จุดที่ 2 — บทที่ 4 ผลการทดลอง
> เพิ่มต่อจาก **4.2.2 ส่วนผู้ดูแลระบบและฐานข้อมูล**

### 4.2.3 ผลการทดสอบระบบ Backend เชื่อมต่อโดรน (Flask + MAVLink Integration Test)

จากการทดสอบการส่งภารกิจจากเว็บไซต์ไปยัง Flight Controller ผ่าน Flask Backend และ MAVLink Protocol ได้ผลการทดสอบดังนี้

**ผลการทดสอบการเชื่อมต่อ**

Backend Server สามารถเชื่อมต่อกับ MATEK F405 Wing V2 ได้สำเร็จ โดยเมื่อเริ่มต้น Server จะแสดงผลดังนี้

```
[Drone] Waiting for heartbeat on COM3...
[Drone] Connected! System=1, Component=0
[Main] Drone connected successfully!
[Main] Server starting on http://0.0.0.0:5000
```

**ผลการทดสอบการส่ง Mission**

เมื่อทำการส่ง Waypoints จากเว็บไซต์ทดสอบผ่านแผนที่ Leaflet โดยคลิกเลือกจุดส่งของบนแผนที่ ระบบดำเนินการได้ดังนี้

| หัวข้อทดสอบ | ผลการทดสอบ |
|---|---|
| การเชื่อมต่อ Backend กับ FC | สำเร็จ ใช้เวลา < 3 วินาที |
| การส่ง Waypoints (3 จุด) | สำเร็จ ใช้เวลา < 2 วินาที |
| Mission Planner แสดงเส้นทาง | แสดงผลถูกต้องหลัง Read WPs |
| สถานะโดรนระหว่างทดสอบ | DISARMED ตลอด (ปลอดภัย) |
| ข้อมูล Telemetry (Battery, Mode) | รับได้ถูกต้องแบบเรียลไทม์ |

**ผลการทดสอบ Telemetry**

ระบบสามารถอ่านข้อมูล Telemetry จาก FC และแสดงผลผ่าน API ได้ถูกต้อง เช่น

```json
{
  "armed": false,
  "battery_remaining": 99,
  "mode": "STABILIZE",
  "heading": 226.97,
  "gps_fix_type": 0,
  "lat": 0.0,
  "lon": 0.0
}
```

> หมายเหตุ: ค่า lat/lon เป็น 0.0 เนื่องจากทดสอบในร่ม ไม่มีสัญญาณ GPS
> ระบบจึงใช้พิกัด Home จาก config.py (15.2132, 102.4936) แทนโดยอัตโนมัติ

**[ภาพประกอบ]** — ใส่ภาพ Screenshot ของ Mission Planner แสดง Waypoints บนแผนที่

---

## 📌 จุดที่ 3 — บทที่ 5 ข้อเสนอแนะ
> เพิ่มต่อท้ายย่อหน้าแรกของ **5.3 ข้อเสนอแนะ** ที่มีอยู่แล้ว

### เพิ่มต่อจาก "...เชื่อมต่อโปรแกรมควบคุมโดรนเข้ากับเว็ปไซต์ JTC..."

ระบบ Backend Server ที่พัฒนาด้วย Python Flask และ pymavlink ในโครงงานนี้ถือเป็นพื้นฐานสำคัญสำหรับการพัฒนาต่อยอดในอนาคต โดยมีข้อเสนอแนะดังนี้

- **การ Arm และ Takeoff อัตโนมัติ** เมื่อผู้ควบคุมยืนยันคำสั่งซื้อผ่านหน้า Admin โดรนควรสามารถ Arm และบินขึ้นได้โดยอัตโนมัติผ่านระบบเว็บไซต์ โดยไม่ต้องใช้ Mission Planner เป็นตัวกลาง

- **การแสดงตำแหน่งโดรนแบบเรียลไทม์** ระบบ WebSocket ที่พัฒนาไว้สามารถต่อยอดให้แสดงตำแหน่งโดรนบนแผนที่ Leaflet ในหน้าเว็บไซต์แบบ Live Tracking ได้ทันที

- **การเชื่อมต่อผ่าน Telemetry Radio 915 MHz** เพื่อให้ Backend Server สามารถสั่งการโดรนได้ในระยะไกลขณะบินจริง โดยไม่ต้องใช้สาย USB เชื่อมต่อกับ PC


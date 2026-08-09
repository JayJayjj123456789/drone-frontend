# การเชื่อมต่อโดรนผ่าน Telemetry Radio 915 MHz

## ทำไมต้องใช้ Telemetry แทน USB?

| | USB (สาย) | Telemetry 915 MHz (ไร้สาย) |
|---|---|---|
| ระยะ | ~2 เมตร (ความยาวสาย) | ~1–3 กิโลเมตร |
| การใช้งานจริง | ทดสอบบนโต๊ะเท่านั้น | บินจริงได้ |
| ความปลอดภัย | ต้องนั่งติดโดรน | ควบคุมระยะไกลได้ |

---

## อุปกรณ์ที่ต้องใช้ (ต้องมี 2 ตัวเสมอ)

```
[MATEK FC]──TELEM port──►[Air Radio 🛸]  )))wireless)))  [Ground Radio 💻]──USB──►[PC]
```

### Air Radio (ติดบนโดรน)
- เสียบเข้าพอร์ต **TELEM1** หรือ **TELEM2** ของ MATEK F405
- รับไฟจาก FC (5V)
- ใช้สาย UART 4 เส้น: **TX, RX, 5V, GND**

### Ground Radio (อยู่กับ PC)
- เสียบ USB เข้า PC โดยตรง
- Windows จะแสดงเป็น COM port ใหม่ (เช่น COM4, COM5)

---

## ขั้นตอนการเชื่อมต่อ

### 1. ต่อ Air Radio เข้า MATEK FC
```
MATEK TELEM1 pin:
  TX  ──► RX ของ Air Radio
  RX  ──► TX ของ Air Radio
  5V  ──► 5V ของ Air Radio
  GND ──► GND ของ Air Radio
```
> ⚠️ TX ต่อไป RX เสมอ (ไขว้กัน)

### 2. เสียบ Ground Radio เข้า PC
- เสียบ USB ground radio เข้า PC
- รอให้ Windows ติดตั้ง driver อัตโนมัติ
- เปิด **Device Manager** → Ports (COM & LPT) → จด COM port ที่ขึ้นมาใหม่ (เช่น **COM5**)

### 3. เชื่อมต่อใน Mission Planner
- Top right dropdown: เลือก **COM5** (พอร์ตของ ground radio)
- Baud rate: **57600** (ค่า default ของ SiK 915 MHz)
- คลิก **CONNECT**

### 4. เชื่อมต่อ Backend
```powershell
cd E:\dronekhrongngan\backend
$env:MAVLINK_CONNECTION = "COM5"
$env:MAVLINK_BAUD = "57600"
$env:SITL_MODE = "false"
& ".\venv\bin\python.exe" app.py
```

---

## Baud Rate ที่ถูกต้อง

| Radio | Baud Rate |
|---|---|
| SiK 915 MHz (มาตรฐาน) | **57600** |
| RFD900x | **57600** |
| USB ตรง (MATEK) | **115200** |

> SiK 915 MHz ใช้ **57600** เสมอ ไม่ใช่ 115200

---

## ตรวจสอบว่า Radio จับคู่กันแล้วหรือยัง

Radio SiK ที่ซื้อมาเป็นคู่จะ **จับคู่มาจากโรงงานแล้ว** (Pre-paired)  
สังเกตได้จาก:
- ไฟ LED **สีเขียว** = เชื่อมต่อสำเร็จ
- ไฟ LED **สีแดงกะพริบ** = กำลังหาสัญญาณ
- ไฟ LED **สีแดงค้าง** = ไม่พบคู่

---

## Pipeline สมบูรณ์ (ไร้สาย)

```
[เว็บไซต์ Google Apps Script]
        ↓ HTTP
[Backend Flask + pymavlink]  ← localhost:5000
        ↓ MAVLink (COM5, 57600)
[Ground Radio 915 MHz] ))) ไร้สาย ))) [Air Radio 915 MHz]
        ↓ UART TELEM1
[MATEK F405 Wing V2]
        ↓
[โดรนขนส่งพัสดุ Smart Pilot-X]
```

---

## หมายเหตุสำหรับโครงงาน

จากบทคัดย่อโครงงาน Smart Pilot-X ระบุว่า:
> *"ระบบสื่อสาร Telemetry 915 MHz"*

แสดงว่าโดรนมี Air Radio ติดอยู่แล้ว เพียงแค่:
1. หา **Ground Radio** (คู่ของ Air Radio ที่ติดโดรน)
2. เสียบเข้า PC
3. เปลี่ยน COM port และ baud rate ใน backend เป็น **57600**
4. ทุกอย่างทำงานเหมือนเดิม ไม่ต้องแก้โค้ด


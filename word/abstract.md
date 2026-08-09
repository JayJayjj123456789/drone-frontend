# บทคัดย่อ (Abstract)

## โครงงานวิทยาศาสตร์ สาขาคอมพิวเตอร์
**เรื่อง Smart Pilot-X : การพัฒนาโดรนขนส่งพัสดุ โดยใช้ระบบ Autopilot**

โดย นายกฤติกุล เกษมสุข, นายชิษณุพงศ์ คำเพชรดี, นายภูรินท์ จิตรหาญ
คุณครูที่ปรึกษา นายสนิท แก้วหนองแสง และนายเอกชัย บุญทิสา

---

## บทคัดย่อ (ภาษาไทย)

โครงงานนี้มีวัตถุประสงค์เพื่อ (1) ออกแบบโดรนโดยใช้เทคนิค Optimization ให้โครงสร้างแข็งแรงและมีน้ำหนักที่เหมาะสม (2) สร้างเว็บไซต์ที่เชื่อมต่อกับโดรนเพื่อวัดและส่งข้อมูลทางไกลแบบเรียลไทม์ และ (3) สร้างต้นแบบที่สามารถต่อยอดสู่การขนส่งจริงและงานวิจัยในอนาคต

ดำเนินการโดยออกแบบโครงโดรนขนาด 300 มิลลิเมตร ด้วยโปรแกรม Altair Inspire ตามหลักการ Topology Optimization ลดน้ำหนักโครงสร้างจาก 763 กรัม เหลือ 118 กรัม โดยคงความแข็งแรง ประกอบชุดควบคุมการบิน Matek F405 Wing V2 รองรับเฟิร์มแวร์ ArduPilot มอเตอร์ 1300KV แบตเตอรี่ LiPo 4S และระบบสื่อสาร Telemetry 915 MHz พร้อมพัฒนาเว็บแอปพลิเคชันสั่งซื้อสินค้าด้วย Google Apps Script ร่วมกับ Google Sheets ซึ่งดึงพิกัดจากอุปกรณ์ผู้ใช้ด้วย JavaScript และส่งต่อไปยังโปรแกรม Mission Planner เพื่อวางแผนภารกิจการบิน

ผลการทดลองพบว่าโดรนต้นแบบมีอัตราแรงขับต่อน้ำหนักมากกว่า 2:1 บินในโหมด Loiter, AltHold และ Stabilize ได้อย่างเสถียร โดยใช้ GPS gepGPS 1025 DI (ถอดชิป Barometer ออก) รักษาตำแหน่งได้แม่นยำ ±10 เซนติเมตร และบินตามเส้นทางระยะ 30 เมตรได้ตรงตามเป้าหมาย ระบบเว็บไซต์รับคำสั่งซื้อและดึงพิกัดได้โดยคลาดเคลื่อนไม่เกิน 3–5 เมตร และสามารถส่งพิกัดไปสร้างไฟล์ภารกิจสำหรับ Mission Planner ได้โดยตรง

สรุปได้ว่าโครงงานบรรลุวัตถุประสงค์ทั้งสามข้อ ต้นแบบโดรนขนส่งพัสดุที่มีระบบสั่งซื้อผ่านเว็บแบบเรียลไทม์นี้เป็นพื้นฐานสำคัญสำหรับการพัฒนาการขนส่งทางอากาศแบบอัตโนมัติในอนาคต

**คำสำคัญ:** โดรนขนส่งพัสดุ, ระบบนำร่องอัตโนมัติ (Autopilot), การออกแบบเชิงทอพอโลยี (Topology Optimization), ArduPilot, เว็บแอปพลิเคชันสั่งซื้อ, การวัดและส่งข้อมูลทางไกลแบบเรียลไทม์

---

## Abstract (English)

**Title:** Smart Pilot-X: Development of a Parcel Delivery Drone Using an Autopilot System

**Authors:** Kittikul Kasemsuk, Chisanupong Khamphaedee, Phurin Jithan
**Advisors:** Mr. Sanit Kaewnongsang and Mr. Ekachai Boontisa

This project aims to (1) design a drone using optimization techniques for a strong yet lightweight structure, (2) build a website that connects to the drone for real-time telemetry, and (3) create a prototype extendable to real delivery use and future research.

A 300 mm frame was designed in Altair Inspire using topology optimization, reducing structural weight from 763 g to 118 g while maintaining strength. The drone was assembled with a Matek F405 Wing V2 flight controller running ArduPilot firmware, 1300 KV motors, a LiPo 4S battery, and 915 MHz telemetry. A web ordering system was developed with Google Apps Script and Google Sheets, capturing user geolocation via JavaScript and forwarding waypoints to Mission Planner.

Results showed a thrust-to-weight ratio above 2:1 and stable flight in Loiter, AltHold, and Stabilize modes. With a gepGPS 1025 DI module (barometer removed), position-holding accuracy reached ±10 cm, and a 30 m Loiter flight reached the target accurately. The website received orders and geolocation with only 3–5 m error and exported waypoints to Mission Planner directly.

All three objectives were achieved. This parcel delivery drone with a real-time web ordering system provides a foundation for long-range automated aerial delivery.

**Keywords:** parcel delivery drone, autopilot system, topology optimization, ArduPilot, web ordering application, real-time telemetry

---

*อ้างอิงจากรายงาน: โครงงานวิทยาศาสตร์ สาขาคอมพิวเตอร์ เรื่อง Smart Pilot-X (โครงการประชุมวิชาการและนำเสนอผลงานของนักเรียนในโครงการห้องเรียนพิเศษวิทยาศาสตร์ คณิตศาสตร์ เทคโนโลยี และสิ่งแวดล้อม กลุ่มภาคตะวันออกเฉียงเหนือตอนล่าง ครั้งที่ 16 ปีการศึกษา 2569)*

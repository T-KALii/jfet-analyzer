# JFET Analyzer (Web)

เปิดใช้งานเว็บคำนวณได้ที่นี่: **[เปิดเว็บ JFET Analyzer](https://t-kalii.github.io/jfet-analyzer/jfet-analyzer-web/)**

เว็บคำนวณแบบฝังตัว (ไม่ต้องติดตั้ง/ไม่มี dependency) ที่พอร์ตตรรกะจาก repository T-KALii/jfet-analyzer ไปเป็น HTML/CSS/JavaScript ธรรมดา

## วิธีใช้

กดลิงก์ **[เปิดเว็บ JFET Analyzer](https://t-kalii.github.io/jfet-analyzer/jfet-analyzer-web/)** เพื่อเปิดใช้งานในเบราว์เซอร์ได้ทันที หรือเปิด index.html ในเครื่อง จากนั้นป้อนค่าแล้วกด **คำนวณผลลัพธ์**

* ค่าเริ่มต้นคือ Case จาก README ของ repo: VDD = 15 V, RD = 2 kΩ, RS = 1 kΩ, IDSS = 8 mA, VP = -4 V
* ปุ่มตัวอย่าง: Case 15 V, Case 6 V (ทดสอบ saturation warning), IDSS 12 mA, RS = 0
* เลือกหน่วยได้ทุกช่อง (mA/A/μA, V/mV, Ω/kΩ/MΩ) — โปรแกรมแปลงเป็นหน่วยภายในก่อนคำนวณเสมอ

## สิ่งที่แสดง

| ส่วน | รายละเอียด |
| :--- | :--- |
| Validation | ตรวจ IDSS > 0, VP < 0, VGS min < max, VDD > 0, R ≥ 0 พร้อมข้อความภาษาไทย |
| Q-point | IDQ, VGSQ, VDSQ, VDS(sat) (4 ทศนิยม) |
| Status | Saturation Valid หรือ Model Warning พร้อมรายการคำเตือน (cutoff, VGS > 0, saturation fail) |
| ขั้นตอนคำนวณ | แปลงหน่วย → รากสมการ quadratic → ตรวจ Shockley → KVL → เงื่อนไข saturation |
| กราฟ | Transfer curve + self-bias load line + VP line + Q-point (วาดด้วย Canvas, hover ดูค่าได้) |
| ตาราง/CSV | สวีป VGS จำนวน 200 จุด แสดงตัวอย่าง 21 จุด ดาวน์โหลด CSV ได้ |

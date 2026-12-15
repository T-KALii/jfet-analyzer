# JFET Analyzer (Web)

เว็บคำนวณแบบฝังตัว (ไม่ต้องติดตั้ง/ไม่มี dependency) ที่พอร์ตตรรกะจาก [jfet-analyzer-web/index.html](https://github.com/T-KALii/jfet-analyzer/blob/main/jfet-analyzer-web/index.html) ไปเป็น HTML/CSS/JavaScript ธรรมดา

## วิธีใช้

เปิด `index.html` ในเบราว์เซอร์ (ดับเบิลคลิกก็ได้) จากนั้นป้อนค่แล้วกด **คำนวณผลลัพธ์**

- ค่าเริ่มต้นคือ Case จาก README ของ repo: `VDD = 15 V, RD = 2 kΩ, RS = 1 kΩ, IDSS = 8 mA, VP = -4 V`
- ปุ่มตัวอย่าง: `Case 15 V`, `Case 6 V` (ทดสอบ saturation warning), `IDSS 12 mA`, `RS = 0`
- เลือกหน่วยได้ทุกช่อง (`mA/A/µA`, `V/mV`, `Ω/kΩ/MΩ`) — โปรแกรมแปลงเป็นหน่วยภายในก่อนคำนวณเสมอ

## สิ่งที่แสดง

| ส่วน | รายละเอียด |
| :--- | :--- |
| Validation | ตรวจ IDSS > 0, VP < 0, VGS min < max, VDD > 0, R ≥ 0 พร้อมข้อความภาษาไทย |
| Q-point | `IDQ`, `VGSQ`, `VDSQ`, `VDS(sat)` (4 ทศนิยม) |
| Status | `Saturation Valid` หรือ `Model Warning` พร้อมรายการคำเตือน (cutoff, VGS > 0, saturation fail) |
| ขั้นตอนคำนวณ | แปลงหน่วย → รากสมการ quadratic → ตรวจ Shockley → KVL → เงื่อนไข saturation |
| กราฟ | Transfer curve + self-bias load line + VP line + Q-point (วาดด้วย Canvas, hover ดูค่าได้) |
| ตาราง/CSV | สวีป VGS จำนวน 200 จุด แสดงตัวอย่าง 21 จุด ดาวน์โหลด CSV ได้ |
| คำนวณจุดเดี่ยว | หา `ID` ที่ `VGS` ใดก็ได้ (เทียบได้กับเคส J1/J3 ใน `docs/validation.md`) |

## สมการ (ตาม repo ต้นฉบับ)

```
ID(VGS) = IDSS · (1 − VGS / VP)²         สำหรับ VP ≤ VGS ≤ 0
VGS ≤ VP                                → Cutoff, ID = 0
VGS > 0                                 → แจ้งเตือน forward-bias

Self-bias: VGS = −ID · RS
IDSS·(RS/VP)²·x² + (2·IDSS·RS/VP − 1)·x + IDSS = 0
เลือก_root ที่ VP ≤ VGS ≤ 0 และ 0 ≤ ID ≤ IDSS

VDSQ    = VDD − IDQ·(RD + RS)
VDS(sat) = VGSQ − VP
Saturation ใช้ได้เมื่อ VDSQ ≥ VDS(sat) และ VDSQ ≥ 0
```

หน่วยภายใน: `ID` เป็น mA, แรงดันเป็น V, ความต้านทานเป็น kΩ → `VGS [V] = −ID [mA] × RS [kΩ]`

## ผลเทียบเคียง (ผ่านการตรวจแล้วในเบราว์เซอร์)

| เคส | ผลที่ได้ |
| :--- | :--- |
| VDD 15 V | IDQ 2.0000 mA, VGSQ −2.0000 V, VDSQ 9.0000 V, VDS(sat) 2.0000 V → Saturation Valid |
| VDD 6 V | IDQ 2.0000 mA, VDSQ 0.0000 V < 2.0000 V → Model Warning |
| VGS = −2 V, IDSS 8 mA | ID = 2.0000 mA |
| RS = 0, VDD 30 V | IDQ = 8 mA, VGSQ = 0 V → Saturation Valid |

## ขอบเขต

รองรับเฉพาะ **N-channel JFET แบบจำลอง Shockley (DC)** ไม่รองรับ MOSFET, AC small-signal, SPICE/ngspice ตามที่ระบุไว้ใน `docs/ideas.md` ของ repo ต้นฉบับ


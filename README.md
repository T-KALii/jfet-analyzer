# FET Bias & Q-Point Analyzer (Lab 06, ต่อยอดจาก Lab 5)

## 🔗 เปิดใช้งานออนไลน์ (GitHub Pages)
**[https://t-kalii.github.io/jfet-analyzer/jfet-analyzer-web/](https://t-kalii.github.io/jfet-analyzer/jfet-analyzer-web/)**

เว็บแอปสำหรับวิเคราะห์ DC Bias และ Q-point ของ N-channel **JFET / d-MOSFET / e-MOSFET** ครอบคลุมกรณี **EE01–EE09** (Fixed, Self, Voltage-Divider, Drain Feedback ตามความเหมาะสม)

## วิธีเปิดใช้งาน (Web)
- เปิดไฟล์ `jfet-analyzer-web/index.html` ด้วยเบราว์เซอร์ (ดับเบิลคลิกได้)
- หรือเปิด `index.html` ที่ root (จะ redirect ไปหน้าเว็บ)

## สิ่งที่ระบบแสดง
- เลือกชนิด FET และวงจรไบอัส (EE01–EE09)
- คำนวณ `IDQ, VGSQ, VDSQ` และแรงดัน node `VG, VS, VD`
- กราฟ A: Transfer Characteristic + Bias Line (หาจุดตัด Q)
- กราฟ B: DC Drain Load Line (VDS–ID) + จุด Q
- แสดงสมการ/ขั้นตอนคำนวณ และ Operating Status/Warning (Cutoff, ไม่ผ่าน region, ไม่มี physical root)

## โครงสร้างหลัก
- `jfet-analyzer-web/` — เว็บแอป (HTML/CSS/JS)
- `src/` — โค้ด Python เวอร์ชัน Lab 5 (อ้างอิง)
- `docs/` — เอกสารประกอบเดิม

## หน่วยที่ใช้
- IDSS/ID/IDQ: mA, แรงดัน: V, ความต้านทาน: kΩ, K: mA/V²

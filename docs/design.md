JFET Analyzer — System & Program Design

ภาพรวมสถาปัตยกรรม (Architecture Overview)
โปรแกรม jfet-analyzer ออกแบบให้ทำงานแบบเป็นลำดับขั้นและแยกส่วนหน้าที่ชัดเจน เพื่อให้ตรวจสอบสมการและผลลัพธ์ได้ง่าย:
Input & Validation Layer: รับพารามิเตอร์ของ N-channel JFET (IDSS, VP, ช่วง VGS) และค่าอุปกรณ์ Self-Bias (VDD, RD, RS) พร้อมตรวจสอบเครื่องหมายลบของ VP และแปลงหน่วยให้เป็นมาตรฐานเดียวกัน
Shockley & Self-Bias Calculation Layer: คำนวณค่า Transfer Characteristic และหาจุดทำงาน Q-point (IDQ, VGSQ, VDSQ) พร้อมตรวจเงื่อนไขสถานะการทำงานและสร้าง Warning
3. Output & Plotting Layer: แสดงผลลัพธ์ตัวเลข สถานะการทำงาน ข้อความ Warning และพล็อตกราฟ Transfer Curve ที่มีหน่วยกำกับชัดเจน

การจัดการหน่วยและเงื่อนไขทางวิศวกรรม
เครื่องหมายของ VP: ต้องเป็นค่าลบเสมอ (VP < 0) หากป้อนค่าไม่เป็นลบให้แจ้งเตือนหรือตรวจสอบทันที
การกำหนดหน่วยมาตรฐาน: กำหนดหน่วยอ้างอิงให้สอดคล้องกันทั้งการคำนวณ (เช่น แปลงกระแสและตัวต้านทานให้หน่วยสัมพันธ์กันก่อนคูณ/หาร) เพื่อไม่ให้เกิดความผิดพลาดจากการคูณข้ามหน่วยโดยตรง
ช่วงสมการ Shockley และสถานะการทำงาน:
  - ช่วง VGS ที่ใช้สมการ Shockley ปกติ: VP <= VGS <= 0
  - หาก VGS <= VP: ถือว่าอยู่ในช่วง Cutoff (ID = 0) พร้อมแจ้งสถานะ/คำเตือน
  - หาก VGS > 0: แจ้ง Warning ว่าอยู่นอกขอบเขตการใช้งานมาตรฐานของแบบจำลอง
  - ตรวจสอบเงื่อนไข Saturation (VDS >= VGS - VP) ก่อนสรุปจุดทำงาน หากไม่เป็นไปตามเงื่อนไขให้แจ้งเตือนให้ชัดเจน

โครงสร้างไฟล์และฟังก์ชันที่วางแผนไว้
- `src/` (หรือโมดูลหลักของโปรเจกต์):
  - แยกฟังก์ชันตรวจสอบค่าและแปลงหน่วย
  - แยกฟังก์ชันคำนวณ Transfer Characteristic และพล็อตกราฟ
  - แยกฟังก์ชันคำนวณจุดทำงาน DC Self-Bias และตรวจเงื่อนไข Saturation / Cutoff / Warning
- `docs/`: เก็บเอกสารประกอบ (`ideas.md`, `design.md`, `validation.md`)

ขอบเขตที่ยึดตาม Scope
- รองรับเฉพาะ N-channel JFET ตามแบบจำลอง Shockley ในโหมด DC Transfer และ DC Self-Bias
- ไม่รวม MOSFET, AC small-signal analysis, SPICE/ngspice, Web UI หรือ GUI

## 5. Architecture & Data Flow Diagram

```mermaid
flowchart LR
    A["Input<br/>IDSS, VP, VGS range<br/>VDD, RD, RS + Units"] --> B["Validate<br/>Unit Check & Conversion<br/>VP < 0, VGS/Saturation Check<br/>Warnings / Errors"]
    B --> C["Transfer Model<br/>Shockley I_D vs V_GS<br/>Cutoff & VGS > 0 Check"]
    B --> D["Self-Bias Solver<br/>Q-point: IDQ, VGSQ, VDSQ<br/>Saturation Check"]
    C --> E["Result + Plot<br/>Transfer Curve, Q-point,<br/>Status & Warnings"]
    D --> E
```

### หน้าที่ของแต่ละโมดูล (Module Responsibilities & Data Flow)
- **Input:** รับค่าพารามิเตอร์ของ N-channel JFET (`IDSS`, `VP`, ช่วง `VGS`), ค่าองค์ประกอบวงจร DC Self-Bias (`VDD`, `RD`, `RS`) และหน่วยของแต่ละค่า แล้วส่งต่อไปยัง `Validate`
- **Validate:** ตรวจสอบความถูกต้องของหน่วยและแปลงหน่วยให้อยู่ในระบบเดียวกันก่อนคำนวณ ตรวจสอบเครื่องหมายลบของ `VP` (`VP < 0`) และดักเงื่อนไขผิดปกติ/Warning (เช่น `VGS > 0`, ช่วง `Cutoff`, หรือเงื่อนไข `Saturation` ไม่ครบ) ก่อนส่งค่าที่ตรวจสอบแล้วไปยัง `Transfer Model` และ `Self-Bias Solver`
- **Transfer Model:** รับค่าพารามิเตอร์และช่วง `VGS` ที่ผ่านการตรวจสอบ แล้วคำนวณกระแส `ID` ตามแบบจำลอง Shockley พร้อมระบุสถานะช่วง Cutoff หรือคำเตือนกรณี `VGS > 0` ส่งผลลัพธ์ต่อไปยัง `Result + Plot`
- **Self-Bias Solver:** รับค่าพารามิเตอร์ JFET และค่า `RD`, `RS`, `VDD` ที่ผ่านการตรวจสอบ แล้วคำนวณจุดทำงาน Q-point (`IDQ`, `VGSQ`, `VDSQ`) พร้อมตรวจสอบเงื่อนไข Saturation (`VDS >= VGS - VP`) และสร้าง Warning ที่เกี่ยวข้อง ส่งต่อให้ `Result + Plot`
- **Result + Plot:** รวมผลลัพธ์ตัวเลข สถานะการทำงาน ข้อความ Warning และพล็อตกราฟ Transfer Characteristic ที่มีหน่วยกำกับชัดเจน

### เหตุผลที่เลือกโครงสร้างนี้
แยกส่วน `Validate` ออกจากสมการคำนวณหลัก (`Transfer Model` และ `Self-Bias Solver`) เพื่อให้การตรวจหน่วยและการแจ้ง Warning เกิดขึ้นอย่างเป็นระบบ ลดความเสี่ยงจากการคำนวณข้ามหน่วยโดยตรง และทำให้ตรวจสอบความถูกต้องของแต่ละขั้นตอนได้ง่าย

Design reviewed and approved by me
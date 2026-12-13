# ⚡ SMART SPORTS AI (v3.6)

ระบบบริหารจัดการแข่งขันกีฬาเครือข่ายโรงเรียน (Zero-Scroll One-Page Split View) พัฒนาบน **Google Apps Script + Google Sheets + Google Drive**

## ✨ ฟีเจอร์หลักในเวอร์ชัน v3.6
- **Zero-Scroll One-Page Split View (Clean Light UI):** ล็อกความสูงหน้าจอ `100vh` บนเดสก์ท็อป เลื่อนดูข้อมูลเฉพาะภายในกรอบตารางและรายการ พร้อม Sticky Header และปรับเรียงซ้อนอัตโนมัติบนมือถือ
- **🏆 หน้าเหรียญรางวัล (ซ้าย 35% / ขวา 65%):**
  - ฝั่งซ้าย: ตารางอันดับเหรียญรวม 9 โรงเรียน
  - ฝั่งขวา: ปุ่มสลับ `[ 🏅 สรุปเหรียญแยกกีฬา ]` | `[ ⚖️ ทำเนียบกรรมการ ]` พร้อมตัวกรองชนิดกีฬา
- **⚔️ หน้าแมตช์แข่ง & การส่งรายชื่อ (Unified Dashboard ซ้าย 35% / ขวา 65%):**
  - ฝั่งซ้าย: Dashboard สถานะการลงทะเบียนเชื่อมข้อมูลจริงจาก `Sports_Quota` + `Athletes` (คลิกการ์ดกีฬาเพื่อกรองสายแข่งฝั่งขวาได้ทันที, Guest สามารถกดปุ่มดูรายชื่อโรงเรียนที่สมัครได้)
  - ฝั่งขวา: สายการแข่งขัน ตารางคะแนนในสาย โปรแกรมแข่งขัน ผลการแข่งขัน และใบส่งตัว A4 พร้อม QR Code
- **📝 ระบบลงทะเบียน & ตรวจรายชื่อซ้ำซ้อน:** รองรับครูผู้ฝึกสอนมากกว่า 1 คน ตรวจสอบโควต้า Min–Max และตรวจชื่อนักกีฬาซ้ำซ้อนอัตโนมัติทั้งในทีมเดียวกันและข้ามรายการ
- **🏅 Multi-Template Certificate Studio & รายงาน A4:** ออกแบบเกียรติบัตรผูกเฉพาะโรงเรียนหรือ `ALL`, พิมพ์เกียรติบัตรทั้งหมดรวดเดียว (Batch Print A4 แนวนอน), สรุปยอดอาหาร/น้ำดื่ม/งบประมาณ และ Export CSV (UTF-8 BOM)

## 📁 โครงสร้างไฟล์
- `รหัส.js` — Backend Google Apps Script (API, Auth, Sheets CRUD, Drive Upload, Bracket Draw, Scoring)
- `Index.html` — Frontend UI & Client Logic (Zero-Scroll Split View, Modals, A4 Print, Certificate Studio)
- `Stylesheet.html` — Clean Light UI & Responsive Split View CSS
- `appsscript.json` — Google Apps Script Manifest (`Asia/Bangkok`)
- `docs/` — คู่มือการใช้งานสำหรับโรงเรียน (`02_คู่มือการใช้งานสำหรับโรงเรียน_v3.6.pdf`)

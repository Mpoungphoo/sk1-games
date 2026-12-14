# ⚡ SMART SPORTS AI (v3.8 — Mobile Field Edition)

ระบบบริหารจัดการแข่งขันกีฬาเครือข่ายโรงเรียน พัฒนาบน **Google Apps Script + Google Sheets + Google Drive**

## ✨ ฟีเจอร์หลักในเวอร์ชัน v3.8
- **🌙 โหมดมืด / ☀️ โหมดสว่าง (Dark / Light Mode):** ปุ่มสลับโหมดบน Top Bar ทั้งเดสก์ท็อปและมือถือ (จำค่าใน `localStorage`) โทน Slate Dark (`#0f172a` / `#1e293b` / `#f8fafc` / `#334155`) โดยระบบพิมพ์ A4 และเกียรติบัตรบังคับพื้นขาวตัวอักษรดำตามมาตรฐานราชการเสมอ
- **📘 ปุ่มคู่มือมุมบน & Mobile Bottom Dock:** ย้ายปุ่ม `[📘 คู่มือ]` ไปไว้บน Top Bar ข้างปุ่มเข้าสู่ระบบ และล็อก `#mobile-bottom-dock` บนมือถือด้วย CSS Grid ให้แบ่งช่องพอดีจอ 100% ไม่เลื่อนซ้าย-ขวา
- **📥 เมนูหลักใหม่ `[ส่งออกรายงาน]`:** แยกหน้าส่งออกรายงาน (PDF A4 & Excel CSV) ออกจากหน้าเกียรติบัตร (School User ส่งออกเฉพาะโรงเรียนตนเอง / Admin ส่งออกภาพรวม 9 โรงเรียน + สรุปยอดอาหารและงบประมาณ)
- **📱 Mobile Field UI & แชร์ผลเข้า LINE:** การ์ดสถานะลงทะเบียน 2 คอลัมน์, Top Popup กรอกข้อมูลเหนือคีย์บอร์ดมือถือ, ปุ่ม `📤 แชร์ผล` ส่งผลแข่งเข้า LINE และจัดแถวฟอร์มลงทะเบียนบนคอมให้เรียง 1 บรรทัดสวยงาม
- **🔄 ระบบมอบสิทธิ์แก้ชื่อหน้างาน (Onsite Edit):** Admin สามารถเปิด/ปิดสิทธิ์ `Onsite_Edit_Schools` รายโรงเรียนใน `⚙️ จัดการระบบ > จัดการผู้ใช้` เพื่อให้กดปุ่ม `🔄 เปลี่ยนตัว` นักกีฬา/กรรมการหน้างานได้ทันทีแม้ระบบปิดรับสมัคร (ซิงก์เกียรติบัตรอัตโนมัติ)
- **⚡ Auto Cache-Buster (`?v=`):** ตรวจสอบ `APP_BUILD` อัตโนมัติและรีโหลดเวอร์ชันใหม่เมื่อมีการอัปเดตระบบ

## 📁 โครงสร้างไฟล์
- `รหัส.js` — Backend Google Apps Script (API, Auth, Sheets CRUD, Drive Upload, Bracket Draw, Scoring, Onsite Edit, `APP_BUILD`)
- `Index.html` — Frontend UI & Client Logic (Zero-Scroll Split View, Mobile Field UI, Modals, A4 Print, Certificate Studio)
- `Stylesheet.html` — Responsive Split View CSS, Mobile Field UI & Slate Dark Mode
- `appsscript.json` — Google Apps Script Manifest (`Asia/Bangkok`)
- `docs/` — คู่มือการใช้งานสำหรับโรงเรียน (`02_คู่มือการใช้งานสำหรับโรงเรียน_v3.8.pdf`)

# ⚡ SMART SPORTS AI (v3.9 — Mobile Field & Speed Edition)

ระบบบริหารจัดการแข่งขันกีฬาเครือข่ายโรงเรียน พัฒนาบน **Google Apps Script + Google Sheets + Google Drive**

## ✨ ฟีเจอร์หลักในเวอร์ชัน v3.9
- **⚡ โหลดไวด้วย `CacheService` + Lazy Load + Snapshot:** แคชข้อมูลหน้าแรก 60 วินาที (หั่น Chunk อัตโนมัติ) พร้อม `clearAppCache_()` ทุกจุดที่มีการบันทึก/แก้ไข/ลบ, โหลด `Cert_Template` แบบ Lazy Load และแสดงผลทันทีจาก `localStorage` Snapshot พร้อม Auto-Retry
- **📅 แยกเมนูผู้ชมทั่วไป (Guest):** แสดง 3 ปุ่มชัดเจน `[🏆 เหรียญรางวัล]` | `[📅 ตารางแข่ง]` | `[⚔️ ผลแข่ง]` ทั้งบนคอมและมือถือ
- **🖼️ แชร์ผลแข่งเป็นรูปภาพกราฟิก (`1080×1080 px`):** สลับธีมสีและไอคอนตามชนิดกีฬาอัตโนมัติ พร้อมปุ่ม บันทึก PNG, คัดลอกรูป (`ClipboardItem`), แชร์ผ่านแอปมือถือ, แชร์เข้า LINE และ Facebook
- **⚖️ กรรมการผูกแมตช์ & โทรออก:** เลือกกรรมการตามชนิดกีฬาใน Modal บันทึกผล แสดงบนการ์ดแมตช์ และแสดงปุ่ม `[📞 โทร]` ในทำเนียบกรรมการเมื่อ Login
- **📥 นำเข้ารายชื่อแบบกลุ่ม (Bulk Import):** รองรับทั้งดาวน์โหลด/อัปโหลดไฟล์แม่แบบ `.csv` (UTF-8 BOM) และ Copy & Paste ด่วนจาก Excel
- **🏃 จัดการโควต้า & กรีฑามาตรฐาน 20 รายการ:** รองรับ `Sort_Order`, `Is_Active`, เลื่อนลำดับ `⬆️`/`⬇️`, คัดลอกรุ่น และปุ่มเพิ่มรายการกรีฑามาตรฐาน 20 รายการอัตโนมัติ
- **📗 ส่งออก Excel ตารางรวมผลคะแนน 3 ชีต (`.xls`):** ครบทั้ง *สรุปเหรียญและคะแนนรวม (ทอง=5, เงิน=3, ทองแดง=1)*, *ตารางคะแนนแบ่งสาย* และ *ผลแข่งขันรายคู่และอันดับ*
- **👑 ระบบบทบาทโรงเรียนเจ้าภาพ (Host Admin) & Auto-Advance:** แต่งตั้งโรงเรียนเจ้าภาพใน `Host_Admin_Schools` (ล็อกสิทธิ์บัญชี รหัสผ่าน รับสมัครหลัก เกียรติบัตรหลัก และล้างระบบไว้เฉพาะ Super Admin) และจัดสายแบ่งกลุ่ม 2–3–4 สาย ผูกรอบรองฯ/ชิงฯ + ซิงก์เหรียญอัตโนมัติ
- **🌙 โหมดมืด / ☀️ โหมดสว่าง & ชื่ออ่านง่าย:** รองรับ Dark/Light Mode ทั้งระบบ (พิมพ์ A4 พื้นขาวเสมอ) พร้อมตัดคำนำหน้าชื่อโรงเรียน/บุคคลบน UI

## 📁 โครงสร้างไฟล์
- `รหัส.js` — Backend Google Apps Script (API, Auth, Host Admin, CacheService, Group+Playoff Bracket, Bulk Import, Athletics 20, Onsite Edit)
- `Index.html` — Frontend UI & Client Logic (Split View, Mobile Card View, 1080x1080 Share Canvas, Bulk Import, Excel 3-Sheet Export, Certificate Studio)
- `Stylesheet.html` — Responsive Split View CSS, Mobile Field UI & Slate Dark Mode
- `appsscript.json` — Google Apps Script Manifest (`Asia/Bangkok`)
- `docs/` — คู่มือการใช้งานสำหรับโรงเรียน (`02_คู่มือการใช้งานสำหรับโรงเรียน_v3.9.pdf`)

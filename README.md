# ⚡ SMART SPORTS AI (v4.0 — Full Field & Track 4-Lane Edition)

ระบบบริหารจัดการแข่งขันกีฬาเครือข่ายโรงเรียน พัฒนาบน **Google Apps Script + Google Sheets + Google Drive + GitHub Pages (Dual-Mode)**

## ✨ ฟีเจอร์หลักในเวอร์ชัน v4.0
- **🏃 กรีฑาลู่วิ่ง 4 ลู่ (4-Lane Track):** สุ่มจัดฮีทคัดเลือกและรอบชิงชนะเลิศอัตโนมัติ (≤4 ทีมชิงทันที, 5–8 ทีมแบ่ง 2 ฮีท+ชิง, 9 ทีมแบ่ง 3 ฮีทคัดชิงหรือจับเวลารวม), กรอกอันดับ 1–4 และเวลา (วินาที), ส่งชื่อเข้ารอบชิง 4 ลู่ + ซิงก์เหรียญ ทอง/เงิน/ทองแดง อัตโนมัติ, การ์ดลู่วิ่ง 2×2 และแชร์ภาพ 1080×1080 px
- **🌐 Dual-Mode ความเร็วสูง (`github.io` + GAS `/exec`):** เปิดใช้งานผ่าน GitHub Pages ได้ทันทีด้วย Universal Bridge + JSON API Router (`doGet`/`doPost`) พร้อมโหลดหน้าแรกรอบเดียวติด
- **🗂️ ข้อมูลหลัก (Master Lists) & Cascading Dropdown 2 ช่อง:** จัดการ `Master_Sports`, `Master_Categories`, `Master_Referee_Positions` ใน `System_Config`, แยกตัวกรอง/ฟอร์มเป็น `[1. ชนิดกีฬา]` → `[2. ประเภท/รุ่น]`, รองรับโควต้า `0` (`ไม่จำกัด/รอกำหนด`) และใช้คำศัพท์มาตรฐาน `เบอร์เสื้อ` / `รายการกีฬา`
- **🎲 จับคู่แข่งขันเอง & สุ่มสายไม่ลบกรรมการ:** เพิ่มฟอร์ม `➕ เพิ่มคู่แข่งขันเอง`, ลบรายคู่, คง `Referee_Name` เดิมเมื่อสุ่มสายใหม่, เรียงแมตช์ `รอแข่งขัน` ขึ้นบนสุดตามวัน-เวลา และสลับมุมมอง `[🗂️ การ์ดแข่งขัน]` | `[📋 สรุปผลรายการ]`
- **⚖️ กรรมการหลายกีฬา & โรงเรียนลงชื่อกรรมการเอง:** กรรมการ 1 คนเลือกได้หลายชนิดกีฬา และโรงเรียนติ๊กเลือก/เอาออกเฉพาะกรรมการสังกัดตนเองลงแมตช์ได้เอง + ปุ่ม `📞 โทรโค้ช` สำหรับทุกบัญชีที่ Login
- **🔄 เปลี่ยนตัวนักกีฬา 2 โหมด & เกียรติบัตรคู่:** เลือกแก้คำผิด (ทับชื่อเดิม) หรือเปลี่ยนตัวสำรอง (เก็บคนเดิมติดป้าย `(เปลี่ยนออก)` + เพิ่มคนใหม่ `(เปลี่ยนแทน ...)` และออกเกียรติบัตรได้ครบทั้งคู่)
- **💾 สำรองฐานข้อมูลเข้า Drive & ความปลอดภัย:** แยกข้อมูลสาธารณะ/ส่วนบุคคล (`getAuthenticatedDetails`), ปุ่ม `💾 สำรองฐานข้อมูลทันที` (สิทธิ์ `PRIVATE`) และกันเผลอสุ่มสายทับผลแข่งที่เสร็จสิ้นแล้ว

## 📁 โครงสร้างไฟล์
- `รหัส.js` — Backend Google Apps Script (JSON API Router, 4-Lane Track, Master Lists, Host Admin, CacheService, Backup)
- `Index.html` — Frontend UI & Client Logic (Universal Bridge, 4-Lane Track UI, Cascading Dropdowns, 1080×1080 Share Canvas, Certificate Studio)
- `Stylesheet.html` — Responsive Split View CSS, Mobile Hybrid Grid & Slate Dark Mode
- `scripts/build-gh-pages.js` — Build static `index.html` สำหรับ GitHub Pages
- `appsscript.json` — Google Apps Script Manifest (`Asia/Bangkok`)
- `docs/` — คู่มือการใช้งานสำหรับโรงเรียน (`02_คู่มือการใช้งานสำหรับโรงเรียน_v4.0.pdf`)

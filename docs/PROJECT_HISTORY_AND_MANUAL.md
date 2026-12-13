# บันทึกประวัติการพัฒนาระบบและคู่มืออ้างอิงฉบับสมบูรณ์ — SMART SPORTS AI (v3.3)

---

## 1. ข้อมูลรหัสเชื่อมต่อระบบทั้งหมด (System Connection Reference)

| รายการ | ข้อมูลระบบปัจจุบัน |
| :--- | :--- |
| **ชื่อระบบ / เวอร์ชัน** | **SMART SPORTS AI** — `v3.3 (Multi-Template & UX Security Edition)` |
| **บัญชีเจ้าของระบบ (Ownership)** | `mpoungphoo@gmail.com` (Personal Google Account — Public `ANYONE_ANONYMOUS`) |
| **โฟลเดอร์หลักบน Google Drive** | `ระบบแข่งขันกีฬาเครือข่าย` (รวมไฟล์ Sheet, คู่มือ PDF และโฟลเดอร์ย่อยเอกสารทั้งหมด) |
| **Google Sheet ID (ฐานข้อมูล)** | `1qZdp6yhMoO3S2vTfQd62HVJqHQ9S5aRfkjum4dsxmbo` |
| **Google Sheet URL** | https://drive.google.com/open?id=1qZdp6yhMoO3S2vTfQd62HVJqHQ9S5aRfkjum4dsxmbo |
| **Apps Script ID** | `1I5EKW8EnpZHwUtTqAyMZHjS3P_3tn_Tn6A8ULA4v6nStZJ0W0XIoEbyg` |
| **Deployment ID (Production)** | `AKfycbw_pEAUJb3D_wqahQnLklxkf7-G1OwhrtaZ4_4-991YIvWgLSBSqlpgVYrN3oEZJXzt` |
| **Web App URL (Production)** | https://script.google.com/macros/s/AKfycbw_pEAUJb3D_wqahQnLklxkf7-G1OwhrtaZ4_4-991YIvWgLSBSqlpgVYrN3oEZJXzt/exec |
| **หน้าเว็บหลัก (Google Sites)** | https://sites.google.com/view/sk1-games/home |
| **TimeZone & Web App Access** | `Asia/Bangkok` \| `executeAs: USER_DEPLOYING` \| `access: ANYONE_ANONYMOUS` |

---

## 2. ตารางบัญชีผู้ใช้งานและรหัสผ่านเริ่มต้นทั้ง 10 บัญชี

| ลำดับ | Username | Password (เริ่มต้น) | สิทธิ์ (Role) | ชื่อโรงเรียน / หน่วยงาน |
| :---: | :--- | :---: | :---: | :--- |
| 1 | `admin` | `admin1234` | `Admin` | ศูนย์ประสานงานเครือข่ายโรงเรียน |
| 2 | `nongwa` | `1234` | `School` | โรงเรียนบ้านหนองหว้า |
| 3 | `khlongthammachat` | `1234` | `School` | โรงเรียนบ้านคลองธรรมชาติ |
| 4 | `khaodin` | `1234` | `School` | โรงเรียนบ้านเขาดิน |
| 5 | `sapmanao` | `1234` | `School` | โรงเรียนบ้านซับมะนาว |
| 6 | `khaonoi` | `1234` | `School` | โรงเรียนบ้านเขาน้อยสามัคคี |
| 7 | `khlongnangam` | `1234` | `School` | โรงเรียนบ้านคลองนางาม |
| 8 | `thannopphakao` | `1234` | `School` | โรงเรียนบ้านธารนพเก้า |
| 9 | `nongkathah` | `1234` | `School` | โรงเรียนบ้านหนองกะทะ |
| 10 | `khlongcharoen` | `1234` | `School` | โรงเรียนบ้านคลองเจริญ |

---

## 3. ประวัติการอัปเดตและฟีเจอร์ทั้งหมด (v1.0 – v3.3)

### v3.3 (Multi-Template & UX Security Edition) — 13 ธ.ค. 2569
- **Multi-Template Certificate Studio:** ชีต `Cert_Template` รองรับหลายรูปแบบ (`Template_ID`, `Template_Name`, `Assigned_School`) สร้าง/แก้ไข/ลบ และผูกเฉพาะโรงเรียนได้ (School User ดึงตามโรงเรียนอัตโนมัติ หรือ `ALL`)
- **Batch Print All Mode:** ปุ่ม `🖨️ พิมพ์เกียรติบัตรทั้งหมดรวดเดียว` สร้างหน้า A4 แนวนอนเรียงต่อกันใบละ 1 หน้า (`page-break-after: always`)
- **Confirmation & Admin Password Guard:** Confirm Popup พร้อมรายละเอียดทุกการลบ/แก้ไข และบังคับกรอกรหัสผ่าน Admin ก่อนล้างข้อมูลทดสอบ/รีเซ็ตระบบ
- **Full-Screen Loading Overlay:** ฟรีซหน้าจอพร้อมตัวหมุน Spinner ระหว่างรีเฟรช/บันทึกข้อมูลสำคัญ
- **Registration UX 3 แท็บย่อยด้านบนสุด:** `[➕ กรอกลงทะเบียนนักกีฬา] | [🧑‍⚖️ ลงทะเบียนกรรมการตัดสิน] | [📊 สถานะการส่งรายชื่อ]` กรอกได้ทันทีไม่ต้องเลื่อนลงล่าง

### v3.2 (Smart Logistics & Field Operations) — 13 ธ.ค. 2569
- **Duplicate Athlete Check:** ตรวจสอบชื่อนักกีฬาซ้ำซ้อนอัตโนมัติทั้งในทีมเดียวกันและข้ามรายการ/ต่างรุ่น
- **Catering & Budget Summary:** หน้าจอ `🍱 สรุปยอดอาหาร & งบประมาณ` นับนักกีฬา (ไม่ซ้ำคน), ผู้ฝึกสอน, กรรมการ แยก 9 โรงเรียน คำนวณงบ Real-time พร้อมพิมพ์ A4 และส่งออก Excel (.csv)
- **QR Match Sheet Verification:** ฝัง QR Code มุมขวาบนของใบส่งตัว A4 สแกนตรวจสอบข้อมูลคู่แข่งขันและรายชื่อนักกีฬาตัวจริงจากฐานข้อมูลได้ทันที
- **Reset Test Data:** ปุ่มล้างข้อมูลทดสอบ (`Athletes`, `Referees`, `Brackets_Matches`, `Medals_Result`) โดยคงบัญชีผู้ใช้และโควต้ากีฬาไว้ครบถ้วน

### v3.0 – v3.1 (School Revision, Security & UI Polish)
- ครูผู้ฝึกสอนมากกว่า 1 คน, Clean Light Theme (`#F8FAFC`), Centered Modal Notifications, Mobile-First UX, ล็อกสิทธิ์ทำเนียบนักกีฬา/เกียรติบัตร/รายงานเฉพาะโรงเรียน, และระบบลงทะเบียนกรรมการตัดสินรายโรงเรียน

### v1.0 – v2.1 (Core System, Super Admin & Drive PDF)
- ฐานข้อมูล 8 ชีตหลัก, Auto Bracket & Draw, Match Sheet A4, Real-time Score & Medals, PDF Document Manager (จัดเก็บในโฟลเดอร์หลัก `ระบบแข่งขันกีฬาเครือข่าย`), Certificate Studio, และศูนย์คู่มือออนไลน์

---

## 4. ขั้นตอนการดูแลรักษาระบบและทำสำเนาสำหรับปีการศึกษาถัดไป

1. **การอัปเดตโค้ดขึ้นระบบ (`clasp`):**
   ```bash
   clasp push -f
   clasp deploy --deploymentId "AKfycbw_pEAUJb3D_wqahQnLklxkf7-G1OwhrtaZ4_4-991YIvWgLSBSqlpgVYrN3oEZJXzt" --description "Update"
   ```
2. **การสำรองข้อมูลสิ้นปีการศึกษา:** ล็อกอิน `admin` → แท็บ **🏅 เกียรติบัตร** → Export CSV ทั้ง 4 รายการ (นักกีฬา, กรรมการ, ผลแข่ง, เหรียญรางวัล) และทำสำเนา Google Sheets เก็บไว้ในโฟลเดอร์ `ระบบแข่งขันกีฬาเครือข่าย`
3. **การล้างข้อมูลเพื่อเปิดรับสมัครปีการศึกษาใหม่:** ล็อกอิน `admin` → **👑 Super Admin Control Panel** → กด **🧹 ล้างข้อมูลทดสอบทั้งหมด (เตรียมเปิดรับสมัครจริง)** → ยืนยัน 2 ชั้นพร้อมรหัสผ่าน Admin (บัญชี 9 โรงเรียนและโควต้ากีฬาจะยังอยู่ครบ)

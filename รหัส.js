/**
 * ระบบบริหารจัดการแข่งขันกีฬาเครือข่ายโรงเรียน (Smart Sports AI)
 * Backend: Google Apps Script + Google Sheets + Google Drive
 */

const SPREADSHEET_ID = '1qZdp6yhMoO3S2vTfQd62HVJqHQ9S5aRfkjum4dsxmbo';
const APP_VERSION = 'v4.0 (Full Field & Track 4-Lane Edition)';
const APP_BUILD = '4.0.4';
const APP_LAST_UPDATED = '18 ธ.ค. 2569';
const APP_CACHE_KEY_PREFIX = 'sk1_init_v39_';
const APP_CERT_CACHE_PREFIX = 'sk1_cert_v39_';
const APP_CACHE_TTL_SEC = 60;
const APP_CACHE_CHUNK_SIZE = 90000;

function getChunkedCache_(keyPrefix) {
  try {
    const cache = CacheService.getScriptCache();
    const metaRaw = cache.get(keyPrefix + 'meta');
    if (!metaRaw) return null;
    const meta = JSON.parse(metaRaw);
    if (!meta || !meta.chunks) return null;
    const keys = [];
    for (let i = 0; i < meta.chunks; i++) keys.push(keyPrefix + 'c_' + i);
    const map = cache.getAll(keys);
    let joined = '';
    for (let i = 0; i < meta.chunks; i++) {
      if (typeof map[keyPrefix + 'c_' + i] !== 'string') return null;
      joined += map[keyPrefix + 'c_' + i];
    }
    return JSON.parse(joined);
  } catch (e) {
    return null;
  }
}

function setChunkedCache_(keyPrefix, dataObj, ttlSeconds) {
  try {
    const cache = CacheService.getScriptCache();
    const raw = JSON.stringify(dataObj);
    const chunks = [];
    for (let i = 0; i < raw.length; i += APP_CACHE_CHUNK_SIZE) {
      chunks.push(raw.slice(i, i + APP_CACHE_CHUNK_SIZE));
    }
    const entries = {};
    entries[keyPrefix + 'meta'] = JSON.stringify({ chunks: chunks.length, ts: Date.now() });
    chunks.forEach((chunk, i) => {
      entries[keyPrefix + 'c_' + i] = chunk;
    });
    cache.putAll(entries, ttlSeconds || APP_CACHE_TTL_SEC);
  } catch (e) { }
}

function clearAppCache_() {
  try {
    const cache = CacheService.getScriptCache();
    const keys = [APP_CACHE_KEY_PREFIX + 'meta', APP_CERT_CACHE_PREFIX + 'meta'];
    for (let i = 0; i < 30; i++) {
      keys.push(APP_CACHE_KEY_PREFIX + 'c_' + i);
      keys.push(APP_CERT_CACHE_PREFIX + 'c_' + i);
    }
    cache.removeAll(keys);
  } catch (e) { }
}

const DRIVE_ROOT_FOLDER = 'ระบบแข่งขันกีฬาเครือข่าย';
const DRIVE_SUBFOLDER_RULES = '01_ระเบียบการแข่งขัน';
const DRIVE_SUBFOLDER_MAPS = '02_แผนผังสนามและเอกสารอื่นๆ';
const DRIVE_SUBFOLDER_ASSETS = '03_assets_เกียรติบัตร';

const SHEET_NAMES = {
  USERS: 'Users',
  CONFIG: 'System_Config',
  QUOTA: 'Sports_Quota',
  ATHLETES: 'Athletes',
  MATCHES: 'Brackets_Matches',
  REFEREES: 'Referees',
  MEDALS: 'Medals_Result',
  CERT: 'Cert_Template',
  DOCS: 'Documents_List'
};

let _ssCache = null;

/**
 * เชื่อมต่อตรงกับไฟล์ Google Sheets ของระบบ (Memoized ต่อ 1 execution)
 */
function getSpreadsheet_() {
  if (!_ssCache) {
    _ssCache = SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  return _ssCache;
}

/**
 * Whitelist ฟังก์ชันที่อนุญาตให้เรียกผ่าน JSON API (doPost) สำหรับโหมด Dual-Mode (GitHub Pages)
 */
const API_WHITELIST_ = {
  getInitialData: () => getInitialData(),
  getAuthenticatedDetails: (auth) => getAuthenticatedDetails(auth),
  getCertTemplatesData: () => getCertTemplatesData(),
  loginUser: (u, p) => loginUser(u, p),
  saveMasterLists: (m, auth) => saveMasterLists(m, auth),
  renameMasterListItem: (p, auth) => renameMasterListItem(p, auth),
  createDatabaseBackup: (auth) => createDatabaseBackup(auth),
  uploadPdfDocument: (b, t, c, auth) => uploadPdfDocument(b, t, c, auth),
  setMainPdfUrl: (t, u, auth) => setMainPdfUrl(t, u, auth),
  deletePdfDocument: (id, auth) => deletePdfDocument(id, auth),
  saveAthleteRegistration: (p, auth) => saveAthleteRegistration(p, auth),
  deleteAthleteRegistration: (id, auth) => deleteAthleteRegistration(id, auth),
  updateSystemConfig: (c, auth) => updateSystemConfig(c, auth),
  getAdminUsers: (auth) => getAdminUsers(auth),
  saveUserAccount: (u, auth) => saveUserAccount(u, auth),
  deleteUserAccount: (u, auth) => deleteUserAccount(u, auth),
  toggleOnsiteEditSchool: (s, auth) => toggleOnsiteEditSchool(s, auth),
  toggleHostAdminSchool: (s, auth) => toggleHostAdminSchool(s, auth),
  onsiteReplaceAthlete: (p, auth) => onsiteReplaceAthlete(p, auth),
  onsiteReplaceReferee: (p, auth) => onsiteReplaceReferee(p, auth),
  saveReferee: (r, auth) => saveReferee(r, auth),
  deleteReferee: (id, auth) => deleteReferee(id, auth),
  saveSportQuota: (q, auth) => saveSportQuota(q, auth),
  moveSportQuotaOrder: (s, c, d, auth) => moveSportQuotaOrder(s, c, d, auth),
  toggleSportQuotaActive: (s, c, auth) => toggleSportQuotaActive(s, c, auth),
  deleteSportQuota: (s, c, auth) => deleteSportQuota(s, c, auth),
  addStandardAthleticsQuotas: (auth) => addStandardAthleticsQuotas(auth),
  bulkImportAthletes: (items, auth) => bulkImportAthletes(items, auth),
  generateBracketDraw: (p, auth) => generateBracketDraw(p, auth),
  createManualMatch: (m, auth) => createManualMatch(m, auth),
  deleteMatchById: (id, auth) => deleteMatchById(id, auth),
  updateMatchSchoolReferees: (p, auth) => updateMatchSchoolReferees(p, auth),
  updateMatchSchedule: (m, auth) => updateMatchSchedule(m, auth),
  recordMatchScore: (s, auth) => recordMatchScore(s, auth),
  recordTrackHeatResult: (p, auth) => recordTrackHeatResult(p, auth),
  saveMedalsResult: (m, auth) => saveMedalsResult(m, auth),
  saveCertTemplate: (c, auth) => saveCertTemplate(c, auth),
  deleteCertTemplate: (id, auth) => deleteCertTemplate(id, auth),
  resetCertTemplate: (auth) => resetCertTemplate(auth),
  resetAndInitCleanSystem: (auth) => resetAndInitCleanSystem(auth),
  resetTestDataOnly: (auth) => resetTestDataOnly(auth)
};

/**
 * แสดงผลหน้าเว็บแอปพลิเคชัน หรือ JSON API (เมื่อ ?api=1&action=getInitialData)
 */
function doGet(e) {
  if (e && e.parameter && e.parameter.api === '1' && e.parameter.action === 'getInitialData') {
    return ContentService
      .createTextOutput(JSON.stringify(getInitialData()))
      .setMimeType(ContentService.MimeType.TEXT);
  }
  const tpl = HtmlService.createTemplateFromFile('Index');
  tpl.verifyMatchId = (e && e.parameter && e.parameter.verifyMatch) ? String(e.parameter.verifyMatch) : '';
  return tpl
    .evaluate()
    .setTitle('⚡ SMART SPORTS AI - ระบบแข่งขันกีฬาเครือข่ายโรงเรียน')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * JSON API Router สำหรับการเรียกใช้งานจาก GitHub Pages (Dual-Mode Bridge)
 */
function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);
    const action = String(payload.action || '').trim();
    const args = Array.isArray(payload.args) ? payload.args : [];
    if (!action || action.endsWith('_') || !Object.prototype.hasOwnProperty.call(API_WHITELIST_, action)) {
      return ContentService
        .createTextOutput(JSON.stringify({ success: false, message: 'Action not allowed: ' + action }))
        .setMimeType(ContentService.MimeType.TEXT);
    }
    const result = API_WHITELIST_[action](...args);
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.TEXT);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, message: err.message }))
      .setMimeType(ContentService.MimeType.TEXT);
  }
}

/**
 * นำเข้าไฟล์ HTML ย่อย (เช่น Stylesheet)
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * ค่าเริ่มต้นของเทมเพลตเกียรติบัตรมาตรฐาน
 */
function getDefaultCertTemplate_() {
  return {
    templateId: 'TPL-DEFAULT',
    templateName: 'ต้นฉบับมาตรฐาน (Official Default)',
    assignedSchool: 'ALL',
    networkName: 'เครือข่ายพัฒนาคุณภาพการศึกษา',
    eventTitle: 'การแข่งขันกีฬาเครือข่ายโรงเรียน ประจำปีการศึกษา 2569',
    dateText: 'ให้ไว้ ณ วันที่ 16 ธันวาคม พ.ศ. 2569',
    signerName: 'นายสมชาย ใจดี',
    signerPosition: 'ประธานเครือข่ายพัฒนาคุณภาพการศึกษา',
    bgImageUrl: '',
    signatureImageUrl: '',
    textColor: '#0F172A',
    accentColor: '#B45309'
  };
}

/**
 * โครงสร้างชีตหลักและข้อมูลเริ่มต้นของระบบ
 */
function getSystemSchemas_() {
  const defCert = getDefaultCertTemplate_();
  return [
    {
      name: SHEET_NAMES.USERS,
      headers: ['Username', 'Password', 'Role', 'School_Name'],
      sample: [
        ['admin', 'admin1234', 'Admin', 'ศูนย์ประสานงานเครือข่ายโรงเรียน'],
        ['nongwa', '1234', 'School', 'โรงเรียนบ้านหนองหว้า'],
        ['khlongthammachat', '1234', 'School', 'โรงเรียนบ้านคลองธรรมชาติ'],
        ['khaodin', '1234', 'School', 'โรงเรียนบ้านเขาดิน'],
        ['sapmanao', '1234', 'School', 'โรงเรียนบ้านซับมะนาว'],
        ['khaonoi', '1234', 'School', 'โรงเรียนบ้านเขาน้อยสามัคคี'],
        ['khlongnangam', '1234', 'School', 'โรงเรียนบ้านคลองนางาม'],
        ['thannopphakao', '1234', 'School', 'โรงเรียนบ้านธารนพเก้า'],
        ['nongkathah', '1234', 'School', 'โรงเรียนบ้านหนองกะทะ'],
        ['khlongcharoen', '1234', 'School', 'โรงเรียนบ้านคลองเจริญ']
      ]
    },
    {
      name: SHEET_NAMES.CONFIG,
      headers: [
        'Registration_Open', 'Urgent_News', 'Rules_PDF_Url', 'Map_PDF_Url',
        'Version', 'Last_Updated', 'Changelog_Text', 'Manual_PDF_Url',
        'Onsite_Edit_Schools', 'Host_Admin_Schools',
        'Master_Sports', 'Master_Categories', 'Master_Referee_Positions'
      ],
      sample: [
        [
          'TRUE',
          '📢 ยินดีต้อนรับสู่การแข่งขันกีฬาเครือข่ายโรงเรียน ประจำปีการศึกษา 2569! กรุณาส่งรายชื่อนักกีฬาให้ครบถ้วนภายในกำหนดเวลา',
          '',
          '',
          APP_VERSION,
          APP_LAST_UPDATED,
          getDefaultChangelogText_(),
          'https://drive.google.com/file/d/1m5Ha92ZWCkzauRTgOsCLok9v2R9XBuXM/view?usp=drivesdk',
          '[]',
          '[]',
          '[]',
          '[]',
          '[]'
        ]
      ]
    },
    {
      name: SHEET_NAMES.QUOTA,
      headers: ['Sport', 'Category', 'Min_Players', 'Max_Players', 'Format', 'Sort_Order', 'Is_Active'],
      sample: [
        ['ฟุตบอล', 'ป.4-6 ชาย', 7, 12, 'แบ่งสายพบกันหมด', 1, 'TRUE'],
        ['วอลเลย์บอล', 'ป.4-6 หญิง', 6, 12, 'แพ้คัดออก', 2, 'TRUE'],
        ['เซปักตะกร้อ', 'ป.4-6 ชาย', 3, 5, 'แบ่งสายพบกันหมด', 3, 'TRUE'],
        ['เปตอง', 'ผสม', 2, 4, 'แพ้คัดออก', 4, 'TRUE'],
        ['กรีฑา 100 เมตร', 'ป.1-3 ชาย', 1, 2, 'ชิงชนะเลิศ', 5, 'TRUE'],
        ['กรีฑา 100 เมตร', 'ป.1-3 หญิง', 1, 2, 'ชิงชนะเลิศ', 6, 'TRUE']
      ]
    },
    {
      name: SHEET_NAMES.ATHLETES,
      headers: ['Reg_ID', 'Timestamp', 'School_Name', 'Sport', 'Category', 'Coach_Name', 'Coach_Phone', 'Players_JSON', 'Player_Count'],
      sample: []
    },
    {
      name: SHEET_NAMES.MATCHES,
      headers: [
        'Match_ID', 'Sport', 'Category', 'Round_Group', 'Date_Time',
        'Venue', 'Team_A', 'Team_B', 'Score_A', 'Score_B',
        'Points_A', 'Points_B', 'Winner', 'Status', 'Referee_Name'
      ],
      sample: []
    },
    {
      name: SHEET_NAMES.REFEREES,
      headers: ['Ref_ID', 'Full_Name', 'Position', 'Sport', 'School_Name', 'Phone'],
      sample: []
    },
    {
      name: SHEET_NAMES.MEDALS,
      headers: ['Sport', 'Category', 'Gold_School', 'Silver_School', 'Bronze_School'],
      sample: []
    },
    {
      name: SHEET_NAMES.CERT,
      headers: [
        'Template_ID', 'Template_Name', 'Assigned_School',
        'Network_Name', 'Event_Title', 'Date_Text', 'Signer_Name',
        'Signer_Position', 'Bg_Image_Base64_Or_Url', 'Signature_Image_Base64_Or_Url',
        'Text_Color', 'Accent_Color'
      ],
      sample: [
        [
          defCert.templateId,
          defCert.templateName,
          defCert.assignedSchool,
          defCert.networkName,
          defCert.eventTitle,
          defCert.dateText,
          defCert.signerName,
          defCert.signerPosition,
          defCert.bgImageUrl,
          defCert.signatureImageUrl,
          defCert.textColor,
          defCert.accentColor
        ]
      ]
    },
    {
      name: SHEET_NAMES.DOCS,
      headers: ['Doc_ID', 'Title', 'Category', 'File_ID', 'File_Url', 'Uploaded_At'],
      sample: []
    }
  ];
}

/**
 * Helper: เติมหัวตารางและข้อมูลตัวอย่างลงในชีต
 */
function populateSheetSchema_(sheet, schema) {
  sheet.clear();
  sheet.getRange(1, 1, 1, schema.headers.length).setValues([schema.headers]);
  sheet.getRange(1, 1, 1, schema.headers.length)
    .setFontWeight('bold')
    .setBackground('#0F172A')
    .setFontColor('#38BDF8');
  sheet.setFrozenRows(1);
  if (schema.sample && schema.sample.length > 0) {
    sheet.getRange(2, 1, schema.sample.length, schema.headers.length).setValues(schema.sample);
  }
}

/**
 * สร้างฐานข้อมูล Google Sheets ครบทุกชีต พร้อมลบชีตเก่าที่ไม่เกี่ยวข้อง (ป้องกันการสร้างซ้ำ)
 */
function initFullSystem() {
  const ss = getSpreadsheet_();
  const schemas = getSystemSchemas_();
  const validNames = new Set(schemas.map(s => s.name));
  const created = [];
  const skipped = [];

  schemas.forEach(schema => {
    let sheet = ss.getSheetByName(schema.name);
    if (!sheet) {
      sheet = ss.insertSheet(schema.name);
      populateSheetSchema_(sheet, schema);
      created.push(schema.name);
    } else if (sheet.getLastRow() === 0) {
      populateSheetSchema_(sheet, schema);
      created.push(schema.name + ' (เติมข้อมูลเริ่มต้น)');
    } else {
      skipped.push(schema.name);
    }
  });

  const deletedSheets = [];
  ss.getSheets().forEach(sheet => {
    const name = sheet.getName();
    if (!validNames.has(name)) {
      ss.deleteSheet(sheet);
      deletedSheets.push(name);
    }
  });

  // อัปเดต Version, Last_Updated, Changelog_Text, Manual_PDF_Url โดยไม่ลบข้อมูลตั้งค่าอื่น
  syncSystemVersionConfig();

  return {
    success: true,
    message: `ตรวจสอบและเตรียมฐานข้อมูลเรียบร้อย (สร้างใหม่: ${created.length} ชีต, มีอยู่แล้ว: ${skipped.length} ชีต, ลบชีตเก่า: ${deletedSheets.length} ชีต)`,
    created: created,
    skipped: skipped,
    deletedSheets: deletedSheets
  };
}

/**
 * อัปเดตข้อมูล Version, Last_Updated, Changelog_Text และ Manual_PDF_Url ใน System_Config โดยตรง (ไม่ลบข้อมูลอื่น)
 */
function syncSystemVersionConfig() {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  if (!sheet) return { success: false, message: 'ไม่พบชีต System_Config' };

  const headers = [
    'Registration_Open', 'Urgent_News', 'Rules_PDF_Url', 'Map_PDF_Url',
    'Version', 'Last_Updated', 'Changelog_Text', 'Manual_PDF_Url', 'Onsite_Edit_Schools', 'Host_Admin_Schools',
    'Master_Sports', 'Master_Categories', 'Master_Referee_Positions'
  ];
  ensureSheetColumns_(sheet, headers.length);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  const versionStr = APP_VERSION;
  const lastUpdatedStr = APP_LAST_UPDATED;
  const changelogStr = getDefaultChangelogText_();
  const manualUrl = 'https://drive.google.com/file/d/1m5Ha92ZWCkzauRTgOsCLok9v2R9XBuXM/view?usp=drivesdk';

  if (sheet.getLastRow() < 2) {
    sheet.appendRow([
      'TRUE',
      '📢 ยินดีต้อนรับสู่การแข่งขันกีฬาเครือข่ายโรงเรียน ประจำปีการศึกษา 2569!',
      '', '', versionStr, lastUpdatedStr, changelogStr, manualUrl, '[]', '[]', '[]', '[]', '[]'
    ]);
  } else {
    sheet.getRange(2, 5, 1, 4).setValues([[versionStr, lastUpdatedStr, changelogStr, manualUrl]]);
  }
  clearAppCache_();
  return { success: true, message: 'อัปเดต Version & Changelog ใน System_Config เรียบร้อยแล้ว' };
}

/**
 * ลบชีตเก่าที่ไม่ใช่ชีตหลักทั้งหมด และรีเซ็ต/สร้างฐานข้อมูลให้สะอาดพร้อมข้อมูลเริ่มต้น
 */
function resetAndInitCleanSystem(auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    if (auth !== undefined) {
      verifyAuth_(auth, true);
    }

    const ss = getSpreadsheet_();
    const schemas = getSystemSchemas_();
    const validNames = new Set(schemas.map(s => s.name));

    schemas.forEach(schema => {
      if (!ss.getSheetByName(schema.name)) {
        ss.insertSheet(schema.name);
      }
    });

    const deletedSheets = [];
    ss.getSheets().forEach(sheet => {
      const name = sheet.getName();
      if (!validNames.has(name)) {
        ss.deleteSheet(sheet);
        deletedSheets.push(name);
      }
    });

    schemas.forEach((schema, idx) => {
      const sheet = ss.getSheetByName(schema.name);
      populateSheetSchema_(sheet, schema);
      ss.setActiveSheet(sheet);
      ss.moveActiveSheet(idx + 1);
    });

    return {
      success: true,
      message: `รีเซ็ตและจัดระเบียบฐานข้อมูลเรียบร้อย! (ลบชีตเก่าออก ${deletedSheets.length} ชีต)`,
      deletedSheets: deletedSheets
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: ล้างข้อมูลทดสอบทั้งหมด (เฉพาะ Athletes, Referees, Brackets_Matches, Medals_Result) โดยไม่ลบ Users, Quotas, Config, Cert
 */
function resetTestDataOnly(auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, true);
    const ss = getSpreadsheet_();
    const targetSheets = [
      SHEET_NAMES.ATHLETES,
      SHEET_NAMES.REFEREES,
      SHEET_NAMES.MATCHES,
      SHEET_NAMES.MEDALS
    ];
    let clearedCount = 0;
    targetSheets.forEach(name => {
      const sheet = ss.getSheetByName(name);
      if (sheet && sheet.getLastRow() > 1) {
        sheet.deleteRows(2, sheet.getLastRow() - 1);
        clearedCount++;
      }
    });
    return {
      success: true,
      message: `🧹 ล้างข้อมูลทดสอบเรียบร้อยแล้ว! (ล้างข้อมูลใน ${clearedCount} ชีต โดยคงบัญชีผู้ใช้ โควต้ากีฬา และการตั้งค่าไว้ครบถ้วน)`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Helper: อ่านข้อมูลชีตเป็น Array of Objects
 */
function readSheetAsObjects_(sheetName) {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    initFullSystem();
    sheet = ss.getSheetByName(sheetName);
  }
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0].map(h => String(h).trim());
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every(cell => cell === '' || cell === null)) continue;
    const obj = { _rowIndex: i + 1 };
    headers.forEach((h, idx) => {
      let val = row[idx];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
      }
      obj[h] = val;
    });
    rows.push(obj);
  }
  return rows;
}

/**
 * Helper: ตรวจสอบสิทธิ์ผู้ใช้จากฐานข้อมูลจริง
 */
function verifyAuth_(auth, requireAdmin) {
  if (!auth || !auth.username) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนดำเนินการ');
  }
  const users = readSheetAsObjects_(SHEET_NAMES.USERS);
  const found = users.find(u => String(u.Username).trim() === String(auth.username).trim());
  if (!found) {
    throw new Error('ไม่พบบัญชีผู้ใช้ในระบบ');
  }
  if (String(found.Password) !== String(auth.password)) {
    throw new Error('รหัสผ่านไม่ถูกต้องหรือเซสชันหมดอายุ');
  }
  const hostList = getSystemConfigObj_().Host_Admin_Schools || [];
  const isSuper = String(found.Role) === 'Admin';
  const isHost = hostList.includes(String(found.School_Name));
  if (requireAdmin === 'host') {
    if (!isSuper && !isHost) {
      throw new Error('สิทธิ์ไม่เพียงพอ (เฉพาะ Super Admin หรือโรงเรียนเจ้าภาพเท่านั้น)');
    }
  } else if (requireAdmin && !isSuper) {
    throw new Error('สิทธิ์ไม่เพียงพอ (เฉพาะ Super Admin เท่านั้น)');
  }
  return {
    username: String(found.Username),
    role: String(found.Role),
    schoolName: String(found.School_Name),
    isHostAdmin: isSuper || isHost
  };
}

/**
 * ข้อความบันทึกการอัปเดตเริ่มต้น (Release Notes / Changelog)
 */
function getDefaultChangelogText_() {
  return [
    'v4.0 (Full Field & Track 4-Lane Edition) — 18 ธ.ค. 2569',
    '• กรีฑาลู่วิ่ง 4 ลู่ (4-Lane Track): สุ่มจัดฮีทคัดเลือก/รอบชิงอัตโนมัติ (<=4 ทีมชิงทันที, 5-8 ทีมแบ่ง 2 ฮีท+ชิง, 9 ทีมแบ่ง 3 ฮีทคัดชิงหรือจับเวลารวม), กรอกอันดับ 1-4 & เวลา พร้อมส่งเข้าชิงและซิงก์เหรียญอัตโนมัติ + แชร์ภาพ 1080x1080',
    '• จับคู่แข่งขันเอง & สุ่มสายไม่ลบกรรมการ: เพิ่มฟอร์มสร้างแมตช์เอง, ลบรายคู่, คงชื่อกรรมการเดิมเมื่อสุ่มสายใหม่ และเรียงแมตช์รอแข่งขึ้นบนสุด + มุมมองสรุปผลรายการ',
    '• กรรมการหลายกีฬา & ลงชื่อกรรมการในแมตช์: กรรมการ 1 คนตัดสินได้หลายกีฬา และโรงเรียนติ๊กเลือกกรรมการตนเองผูกเข้าแมตช์ได้เอง + ปุ่มโทรโค้ชทุกโรงเรียนที่ Login',
    '• เปลี่ยนตัวนักกีฬา 2 โหมด & Master Lists: โหมดแก้คำผิด vs เปลี่ยนตัวสำรอง (ได้เกียรติบัตรทั้งคนเก่า-คนใหม่), หน้าข้อมูลหลัก Master Lists + Cascading Dropdown 2 ช่อง + โควต้า 0 + คำศัพท์เบอร์เสื้อ/รายการกีฬา',
    '• Dual-Mode ความเร็วสูง: เปิดใช้งานได้ทั้ง Google Apps Script และ GitHub Pages (github.io) พร้อมโหลดหน้าแรกรอบเดียวติด',
    '',
    'v3.9 (Mobile Field & Speed Edition) — 15 ธ.ค. 2569',
    '• CacheService & Lazy Load + Snapshot: โหลดหน้าแรกไวขึ้นมาก ลดปัญหาข้อมูลหายเมื่อเข้าพร้อมกัน พร้อม Auto-Retry',
    '• แยกเมนู Guest: แสดง [🏆 เหรียญรางวัล] | [📅 ตารางแข่ง] | [⚔️ ผลแข่ง] ชัดเจนทั้งคอมและมือถือ',
    '• แชร์ผลแข่งเป็นภาพกราฟิก 1080x1080 px ตามชนิดกีฬา: บันทึก PNG, คัดลอกรูป, แชร์แอปมือถือ, LINE และ Facebook',
    '• กรรมการผูกแมตช์ + ปุ่มโทร [📞 โทร], นำเข้ารายชื่อ Excel/CSV/Copy-Paste, เพิ่มรายการกรีฑา 20 รายการอัตโนมัติ, ส่งออก Excel ตารางรวมผลคะแนน 3 ชีต (.xls)',
    '• ระบบบทบาทโรงเรียนเจ้าภาพ (Host Admin) และจัดสายแบ่งกลุ่ม 2-3-4 สาย ผูกรอบรองฯ/ชิงฯ + ซิงก์เหรียญอัตโนมัติ',
    '',
    'v3.8 (Mobile Field Edition) — 14 ธ.ค. 2569',
    '• Mobile 100dvh & Floating Bottom Dock: ล็อกความสูง 100dvh กันเมนูล่างจมขอบ iframe Google Sites พร้อมปุ่ม "🔆 เพิ่มความชัด" (High-Contrast) มุมขวาบน',
    '• Mobile Drill-Down & Card View: หน้า ⚔️ แมตช์แข่ง, 📝 ลงทะเบียน, ⚙️ Admin ใช้การ์ดหมวดหมู่ 16px กดเข้าหน้าย่อยพร้อมปุ่ม "‹ ย้อนกลับ" มุมซ้ายบน และช่อง "🔍 ค้นหาด่วน" (Real-time Filter)',
    '• ฟีเจอร์หน้าสนาม & Touch Form: ช่องกรอก 48px ฟอนต์ 16px, Quick Add จำค่ากีฬาเดิม, Double-Tap Guard ("⏳ กำลังบันทึก..."), ปุ่ม "📤 แชร์ผล" ให้ทุกคน และ "✅ เช็กชื่อนักกีฬา" + "📞 โทรโค้ช" เฉพาะ Admin',
    '',
    'v3.7 (Mobile One-Page & Touch UI) — 14 ธ.ค. 2569',
    '• รองรับ iPhone ทุกรุ่น (375px–430px) บนหน้าจอ < 768px แบบ No Horizontal Scroll (ปลดล็อก 100vh และ Split-View เรียงแนวตั้ง 100%)',
    '• Mobile Card View: แปลงตารางอันดับเหรียญ ตารางคะแนนสายแข่ง และทำเนียบรายชื่อ (กรรมการ/นักกีฬา/ทีม) เป็นการ์ดแนวตั้งเต็มความกว้าง อ่านจบในกรอบเดียว',
    '• Touch-Friendly Form & Quick Add: ช่องกรอก 1 คอลัมน์เต็มจอ สูง 48px ฟอนต์ 16px ป้องกัน iOS ซูมอัตโนมัติ พร้อม inputmode="numeric" และ Quick Add คงค่ากีฬา/รุ่นอายุเดิมหลังบันทึก',
    '• Bottom Tab Bar & Safe Area: ย้ายแถบเมนูหลักลงขอบล่างบนมือถือ (position: fixed; bottom: 0; padding-bottom: env(safe-area-inset-bottom)) กดง่ายด้วยนิ้วโป้งมือเดียว',
    '',
    'v3.6 — 13 ธ.ค. 2569',
    '• ปรับปรุงหน้าจอเป็น Zero-Scroll One-Page Split View (โทนขาว Clean Light UI, ล็อกความสูง 100vh เลื่อนเฉพาะในกรอบตาราง)',
    '• หน้า 🏆 เหรียญรางวัล (ซ้าย 35% / ขวา 65%): อันดับเหรียญรวม 9 โรงเรียนฝั่งซ้าย และสลับดูสรุปเหรียญแยกกีฬา / ทำเนียบกรรมการฝั่งขวา',
    '• หน้า 📅 สายและผลแข่ง & 📊 สถานะการลงทะเบียน (Unified Dashboard ซ้าย 35% / ขวา 65%): คลิกการ์ดกีฬาฝั่งซ้ายเพื่อกรองสายแข่งฝั่งขวา พร้อมปุ่มดูรายชื่อโรงเรียน และแก้ตัวกรองกีฬาให้ดึงจาก Sports_Quota ครบถ้วน',
    '',
    'v3.4 (Clean Navigation & v3.3 UI) — 13 ธ.ค. 2569',
    '• แยกเมนู "📊 สถานะการลงทะเบียน" ออกมาเป็นแท็บหลักแยกต่างหาก ไม่แสดงซ้อนบนหน้าอื่น',
    '• ซ่อนเมนู "🏅 เกียรติบัตร" เมื่อยังไม่ได้เข้าสู่ระบบ (Guest เห็นเฉพาะ เหรียญรางวัล | สถานะการลงทะเบียน | สายและผลแข่ง | คู่มือ)',
    '',
    'v3.3 (Multi-Template & UX Security Edition) — 13 ธ.ค. 2569',
    '• Certificate Studio รองรับหลาย Template: สร้าง/แก้ไข/ลบหลายรูปแบบและผูกเฉพาะโรงเรียนได้ (ดึงตามโรงเรียนอัตโนมัติ หรือใช้ค่าเริ่มต้น ALL)',
    '• โหมดพิมพ์เกียรติบัตรทั้งหมดรวดเดียว (Batch Print All Mode): สั่งพิมพ์ A4 แนวนอนเรียงต่อกันครบทุกคนตามตัวกรองในคลิกเดียว',
    '• ระบบยืนยันความปลอดภัย: Confirm Modal พร้อมรายละเอียดทุกการลบ/แก้ไข และบังคับกรอกรหัสผ่าน Admin ก่อนล้างข้อมูลระบบ',
    '• Full-Screen Loading Overlay: ล็อกหน้าจอและแสดง Spinner ระหว่างซิงก์/บันทึกข้อมูล ป้องกันการกดปุ่มซ้ำซ้อน',
    '• จัดเรียงหน้าลงทะเบียน 3 แท็บย่อยด้านบนสุด ([➕ กรอกลงทะเบียนนักกีฬา] | [🧑‍⚖️ ลงทะเบียนกรรมการตัดสิน] | [📊 สถานะการส่งรายชื่อ]) กรอกได้ทันทีไม่ต้องเลื่อนลงล่าง',
    '',
    'v3.2 (Smart Logistics & Field Operations) — 13 ธ.ค. 2569',
    '• ระบบแจ้งเตือนการลงทะเบียนนักกีฬาซ้ำซ้อนอัตโนมัติ (ตรวจสอบทั้งในทีมเดียวกันและข้ามรายการ/ต่างรุ่น)',
    '• หน้าจอ "🍱 สรุปยอดอาหาร น้ำดื่ม และงบประมาณ" นับจำนวนนักกีฬา (ไม่ซ้ำคน) ครูผู้ฝึกสอน กรรมการ แยก 9 โรงเรียน คำนวณงบ Real-time พร้อมพิมพ์ A4 และส่งออก CSV',
    '• ระบบ QR Code ประจำใบส่งตัวหน้าสนาม (Match Sheet A4) สแกนตรวจสอบรายชื่อนักกีฬาและคู่แข่งขันจริงจากฐานข้อมูลได้ทันที',
    '• ปุ่ม "🧹 ล้างข้อมูลทดสอบทั้งหมด" (ยืนยัน 2 ชั้น) สำหรับล้างเฉพาะ Athletes/Referees/Matches/Medals เตรียมเปิดรับสมัครจริง',
    '',
    'v3.1 (Security & UI Polish) — 13 ธ.ค. 2569',
    '• ปรับดีไซน์การ์ดสถานะการลงทะเบียนหน้าแรกใหม่ (แสดงนักกีฬา X คน / ผู้ฝึกสอน Y คน สำหรับโรงเรียน และจำนวนโรงเรียนที่สมัครสำหรับ Guest)',
    '• นำป้ายเวอร์ชันส่วนบน (Hero) ออก ให้แสดงเฉพาะส่วน Footer เพื่อความสะอาดตา',
    '• ซ่อมปุ่ม "🔄 รีเฟรช" ให้ดึงข้อมูลล่าสุดพร้อมแสดงสถานะกำลังโหลดและแจ้งเตือนกลางหน้าจอ',
    '• ล็อกสิทธิ์ทำเนียบนักกีฬา เกียรติบัตรออนไลน์ และการส่งออกรายงาน (ต้องล็อกอิน และเข้าถึง/ส่งออกได้เฉพาะข้อมูลของโรงเรียนตนเองเท่านั้น)',
    '• เพิ่มระบบลงทะเบียนกรรมการตัดสินรายโรงเรียน (เลือกกีฬาจาก Sports_Quota, ล็อกชื่อโรงเรียนอัตโนมัติ, เชื่อมต่อเกียรติบัตรอัตโนมัติ)',
    '',
    'v3.0 (School Revision Edition) — 13 ธ.ค. 2569',
    '• รองรับการเพิ่มครูผู้ฝึกสอนได้มากกว่า 1 คน (+ เพิ่มครูผู้ฝึกสอน) พร้อมแสดงในใบส่งตัว A4 และเกียรติบัตร',
    '• จัดเรียงแถบเมนูหลักด้านบนใหม่ให้ชัดเจน 7 เมนูหลัก',
    '• ยกระดับความปลอดภัยเกียรติบัตร: ยกเลิกการพิมพ์ชื่ออิสระ ดึงจากฐานข้อมูลเท่านั้น + กรองตามกีฬา/รุ่น',
    '• ปรับโทนสีเป็น Clean White & Light Gray (#F8FAFC) ตัดน้ำเงินเข้ม-ทอง และ Mobile-First UX',
    '• เปลี่ยนการแจ้งเตือน Alert/Confirm ทั้งหมดเป็น Popup กลางหน้าจอ (Centered Modal)',
    '',
    'v2.1 (Super Admin Edition) — 13 ธ.ค. 2569',
    '• เพิ่มศูนย์คู่มือการใช้งานบนหน้าเว็บ พร้อมสั่งพิมพ์ A4 PDF และป้ายแสดง Version / Changelog',
    '',
    'v2.0 (Super Admin, PDF Manager & Certificate Studio) — 13 ธ.ค. 2569',
    '• เพิ่มระบบอัปโหลดไฟล์ PDF ลง Google Drive แยกโฟลเดอร์อัตโนมัติ และ Certificate Studio',
    '',
    'v1.0 - v1.5 (Core System & 9 Network Schools) — 13 ธ.ค. 2569',
    '• เปิดตัวระบบ SMART SPORTS AI บนบัญชีสาธารณะ (ANYONE_ANONYMOUS) พร้อมบัญชี Admin และ 9 โรงเรียนในเครือข่าย'
  ].join('\n');
}

function deriveDefaultMasterLists_() {
  const quotas = readSheetAsObjects_(SHEET_NAMES.QUOTA);
  const refs = readSheetAsObjects_(SHEET_NAMES.REFEREES);
  const sports = Array.from(new Set(quotas.map(q => String(q.Sport || '').trim()).filter(Boolean)));
  const cats = Array.from(new Set(quotas.map(q => String(q.Category || '').trim()).filter(Boolean)));
  const positions = Array.from(new Set([
    ...refs.map(r => String(r.Position || '').trim()).filter(Boolean),
    'ผู้ตัดสิน', 'ผู้ตัดสินชี้ขาด', 'ผู้ช่วยผู้ตัดสิน', 'กรรมการจับเวลา', 'กรรมการบันทึกคะแนน'
  ]));
  return {
    sports: sports.length > 0 ? sports : ['ฟุตบอล', 'วอลเลย์บอล', 'เซปักตะกร้อ', 'เปตอง', 'กรีฑา 100 เมตร'],
    categories: cats.length > 0 ? cats : ['ป.1-3 ชาย', 'ป.1-3 หญิง', 'ป.4-6 ชาย', 'ป.4-6 หญิง', 'ป.1-6 ชาย', 'ป.1-6 หญิง', 'ผสม'],
    refereePositions: positions
  };
}

function parseJsonArrayField_(raw, fallbackArr) {
  try {
    const s = String(raw || '').trim();
    if (s.startsWith('[')) {
      const arr = JSON.parse(s);
      if (Array.isArray(arr) && arr.length > 0) return arr.map(x => String(x || '').trim()).filter(Boolean);
    } else if (s) {
      const arr = s.split(',').map(x => x.trim()).filter(Boolean);
      if (arr.length > 0) return arr;
    }
  } catch (e) { }
  return fallbackArr;
}

function ensureSheetColumns_(sheet, minCols) {
  if (!sheet) return;
  const maxCols = sheet.getMaxColumns();
  if (maxCols < minCols) {
    sheet.insertColumnsAfter(maxCols, minCols - maxCols);
  }
}

/**
 * Helper: อ่าน System_Config
 */
function getSystemConfigObj_() {
  const rows = readSheetAsObjects_(SHEET_NAMES.CONFIG);
  const defChangelog = getDefaultChangelogText_();
  const defManualUrl = 'https://drive.google.com/file/d/1m5Ha92ZWCkzauRTgOsCLok9v2R9XBuXM/view?usp=drivesdk';
  const defMasters = deriveDefaultMasterLists_();
  if (rows.length === 0) {
    return {
      Registration_Open: true,
      Urgent_News: '',
      Rules_PDF_Url: '',
      Map_PDF_Url: '',
      Version: APP_VERSION,
      Last_Updated: APP_LAST_UPDATED,
      Changelog_Text: defChangelog,
      Manual_PDF_Url: defManualUrl,
      Onsite_Edit_Schools: [],
      Host_Admin_Schools: [],
      Master_Sports: defMasters.sports,
      Master_Categories: defMasters.categories,
      Master_Referee_Positions: defMasters.refereePositions
    };
  }
  const c = rows[0];
  const regOpen = String(c.Registration_Open).toUpperCase() === 'TRUE' || c.Registration_Open === true;
  let onsiteSchools = [];
  try {
    const rawOnsite = String(c.Onsite_Edit_Schools || '').trim();
    if (rawOnsite.startsWith('[')) onsiteSchools = JSON.parse(rawOnsite);
    else if (rawOnsite) onsiteSchools = rawOnsite.split(',').map(s => s.trim()).filter(Boolean);
  } catch (e) { onsiteSchools = []; }
  let hostSchools = [];
  try {
    const rawHost = String(c.Host_Admin_Schools || '').trim();
    if (rawHost.startsWith('[')) hostSchools = JSON.parse(rawHost);
    else if (rawHost) hostSchools = rawHost.split(',').map(s => s.trim()).filter(Boolean);
  } catch (e) { hostSchools = []; }
  return {
    Registration_Open: regOpen,
    Urgent_News: String(c.Urgent_News || ''),
    Rules_PDF_Url: String(c.Rules_PDF_Url || ''),
    Map_PDF_Url: String(c.Map_PDF_Url || ''),
    Version: String(c.Version || APP_VERSION),
    Last_Updated: String(c.Last_Updated || APP_LAST_UPDATED),
    Changelog_Text: String(c.Changelog_Text || defChangelog),
    Manual_PDF_Url: String(c.Manual_PDF_Url || defManualUrl),
    Onsite_Edit_Schools: Array.isArray(onsiteSchools) ? onsiteSchools : [],
    Host_Admin_Schools: Array.isArray(hostSchools) ? hostSchools : [],
    Master_Sports: parseJsonArrayField_(c.Master_Sports, defMasters.sports),
    Master_Categories: parseJsonArrayField_(c.Master_Categories, defMasters.categories),
    Master_Referee_Positions: parseJsonArrayField_(c.Master_Referee_Positions, defMasters.refereePositions)
  };
}

/**
 * Helper: หาโฟลเดอร์หลักของโปรเจกต์ ("ระบบแข่งขันกีฬาเครือข่าย") ที่เก็บไฟล์ Google Sheet
 */
function getMainProjectFolder_() {
  const parents = DriveApp.getFileById(SPREADSHEET_ID).getParents();
  if (parents.hasNext()) {
    return parents.next();
  }
  return getOrCreateDriveFolder_(null, DRIVE_ROOT_FOLDER);
}

/**
 * Helper: หาหรือสร้างโฟลเดอร์ใน Google Drive
 */
function getOrCreateDriveFolder_(parent, folderName) {
  const iter = parent ? parent.getFoldersByName(folderName) : DriveApp.getFoldersByName(folderName);
  if (iter.hasNext()) {
    return iter.next();
  }
  return parent ? parent.createFolder(folderName) : DriveApp.createFolder(folderName);
}

/**
 * Helper: อัปโหลดรูปภาพ Base64 ลง Drive (กรณีไฟล์ใหญ่เกินขีดจำกัด 50,000 ตัวอักษรต่อเซลล์ของ Google Sheets)
 */
function persistImageForSheet_(rawInput, fileNamePrefix) {
  const val = String(rawInput || '').trim();
  if (!val) return '';
  if (!val.startsWith('data:image/') || val.length <= 45000) {
    return val;
  }

  const parts = val.split(',');
  const mimeMatch = parts[0].match(/data:(image\/[a-zA-Z0-9+.-]+);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
  const ext = mimeType.indexOf('jpeg') !== -1 || mimeType.indexOf('jpg') !== -1 ? 'jpg' : 'png';
  const bytes = Utilities.base64Decode(parts[1]);

  const rootFolder = getMainProjectFolder_();
  const assetsFolder = getOrCreateDriveFolder_(rootFolder, DRIVE_SUBFOLDER_ASSETS);
  const blob = Utilities.newBlob(bytes, mimeType, `${fileNamePrefix}_${Date.now()}.${ext}`);
  const file = assetsFolder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1600';
}

/**
 * ดึงข้อมูลเริ่มต้นทั้งหมดสำหรับหน้าเว็บ
 */
function getInitialData() {
  try {
    const cached = getChunkedCache_(APP_CACHE_KEY_PREFIX);
    if (cached && cached.success) {
      return cached;
    }

    const ss = getSpreadsheet_();
    if (!ss.getSheetByName(SHEET_NAMES.USERS)) {
      initFullSystem();
    }

    const config = getSystemConfigObj_();
    if (config.Version !== APP_VERSION || config.Last_Updated !== APP_LAST_UPDATED) {
      try {
        syncSystemVersionConfig();
      } catch (e) { }
    }
    config.Version = APP_VERSION;
    config.Last_Updated = APP_LAST_UPDATED;
    const allQuotas = readSheetAsObjects_(SHEET_NAMES.QUOTA).map((q, idx) => ({
      sport: String(q.Sport),
      category: String(q.Category),
      minPlayers: (q.Min_Players === '' || q.Min_Players === undefined || q.Min_Players === null || isNaN(Number(q.Min_Players))) ? 0 : Math.max(0, Number(q.Min_Players)),
      maxPlayers: (q.Max_Players === '' || q.Max_Players === undefined || q.Max_Players === null || isNaN(Number(q.Max_Players))) ? 0 : Math.max(0, Number(q.Max_Players)),
      format: String(q.Format || 'แพ้คัดออก'),
      sortOrder: (q.Sort_Order !== undefined && q.Sort_Order !== '') ? Number(q.Sort_Order) : (idx + 1),
      isActive: String(q.Is_Active === undefined || q.Is_Active === '' ? 'TRUE' : q.Is_Active).toUpperCase() !== 'FALSE'
    })).sort((a, b) => a.sortOrder - b.sortOrder);
    const quotas = allQuotas.filter(q => q.isActive);

    const athletes = readSheetAsObjects_(SHEET_NAMES.ATHLETES).map(a => {
      let players = [];
      try {
        players = JSON.parse(a.Players_JSON || '[]');
      } catch (e) {
        players = [];
      }
      const cNames = String(a.Coach_Name || '').split('|').map(s => s.trim()).filter(Boolean);
      const coaches = cNames.map(name => ({ name: name, phone: '' }));
      return {
        regId: String(a.Reg_ID),
        timestamp: String(a.Timestamp),
        schoolName: String(a.School_Name),
        sport: String(a.Sport),
        category: String(a.Category),
        coachName: cNames.join(', '),
        coachPhone: '',
        coaches: coaches,
        players: [],
        playerCount: Number(a.Player_Count) || players.length,
        isPrivateMasked: true
      };
    });

    const matches = readSheetAsObjects_(SHEET_NAMES.MATCHES).map(m => ({
      matchId: String(m.Match_ID),
      sport: String(m.Sport),
      category: String(m.Category),
      roundGroup: String(m.Round_Group),
      dateTime: String(m.Date_Time || ''),
      venue: String(m.Venue || ''),
      teamA: String(m.Team_A || ''),
      teamB: String(m.Team_B || ''),
      scoreA: m.Score_A === '' ? '' : Number(m.Score_A),
      scoreB: m.Score_B === '' ? '' : Number(m.Score_B),
      pointsA: m.Points_A === '' ? '' : Number(m.Points_A),
      pointsB: m.Points_B === '' ? '' : Number(m.Points_B),
      winner: String(m.Winner || ''),
      status: String(m.Status || 'รอแข่งขัน'),
      refereeName: String(m.Referee_Name || '')
    }));

    const referees = readSheetAsObjects_(SHEET_NAMES.REFEREES).map(r => ({
      refId: String(r.Ref_ID),
      fullName: String(r.Full_Name),
      position: String(r.Position),
      sport: String(r.Sport),
      schoolName: String(r.School_Name),
      phone: ''
    }));

    const medalsRaw = readSheetAsObjects_(SHEET_NAMES.MEDALS).map(m => ({
      sport: String(m.Sport),
      category: String(m.Category),
      gold: String(m.Gold_School || ''),
      silver: String(m.Silver_School || ''),
      bronze: String(m.Bronze_School || '')
    }));

    const documents = readSheetAsObjects_(SHEET_NAMES.DOCS).map(d => ({
      docId: String(d.Doc_ID),
      title: String(d.Title),
      category: String(d.Category),
      fileId: String(d.File_ID),
      fileUrl: String(d.File_Url),
      uploadedAt: String(d.Uploaded_At)
    })).reverse();

    const users = readSheetAsObjects_(SHEET_NAMES.USERS);
    const schoolSet = new Set();
    users.forEach(u => {
      if (String(u.Role) === 'School' && u.School_Name) {
        schoolSet.add(String(u.School_Name).trim());
      }
    });
    medalsRaw.forEach(m => {
      if (m.gold) schoolSet.add(m.gold);
      if (m.silver) schoolSet.add(m.silver);
      if (m.bronze) schoolSet.add(m.bronze);
    });

    const defCert = getDefaultCertTemplate_();
    const result = {
      success: true,
      appBuild: APP_BUILD,
      config: config,
      quotas: quotas,
      allQuotas: allQuotas,
      athletes: athletes,
      matches: matches,
      referees: referees,
      medals: medalsRaw,
      documents: documents,
      schools: Array.from(schoolSet).sort(),
      certTemplate: defCert,
      certTemplates: [],
      defaultCertTemplate: defCert,
      certsLoaded: false,
      serverTime: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss')
    };
    setChunkedCache_(APP_CACHE_KEY_PREFIX, result, APP_CACHE_TTL_SEC);
    return result;
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * ดึงข้อมูลส่วนบุคคลเต็มรูปแบบ (รายชื่อนักกีฬา, เบอร์โทรผู้ฝึกสอน, เบอร์โทรกรรมการ) เฉพาะผู้ที่ล็อกอินแล้ว
 */
function getAuthenticatedDetails(auth) {
  try {
    const user = verifyAuth_(auth, false);
    const athletes = readSheetAsObjects_(SHEET_NAMES.ATHLETES)
      .filter(a => user.isHostAdmin || String(a.School_Name).trim() === user.schoolName)
      .map(a => {
        let players = [];
        try {
          players = JSON.parse(a.Players_JSON || '[]');
        } catch (e) {
          players = [];
        }
        const cNames = String(a.Coach_Name || '').split('|').map(s => s.trim()).filter(Boolean);
        const cPhones = String(a.Coach_Phone || '').split('|').map(s => s.trim());
        const coaches = cNames.map((name, idx) => ({
          name: name,
          phone: cPhones[idx] || cPhones[0] || ''
        }));
        return {
          regId: String(a.Reg_ID),
          timestamp: String(a.Timestamp),
          schoolName: String(a.School_Name),
          sport: String(a.Sport),
          category: String(a.Category),
          coachName: cNames.join(', '),
          coachPhone: cPhones.filter(Boolean).join(', '),
          coaches: coaches,
          players: players,
          playerCount: Number(a.Player_Count) || players.length,
          isPrivateMasked: false
        };
      });

    const referees = readSheetAsObjects_(SHEET_NAMES.REFEREES).map(r => ({
      refId: String(r.Ref_ID),
      fullName: String(r.Full_Name),
      position: String(r.Position),
      sport: String(r.Sport),
      schoolName: String(r.School_Name),
      phone: String(r.Phone || r.Tel || '')
    }));

    return {
      success: true,
      athletes: athletes,
      referees: referees,
      isHostAdmin: user.isHostAdmin,
      schoolName: user.schoolName
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * Super Admin: สำรองฐานข้อมูล Google Sheet ทั้งฉบับลงโฟลเดอร์ย่อย "99_สำรองฐานข้อมูล_Backup" (สิทธิ์ PRIVATE)
 */
function createDatabaseBackup(auth) {
  try {
    verifyAuth_(auth, true);
    const rootFolder = getMainProjectFolder_();
    const backupFolder = getOrCreateDriveFolder_(rootFolder, '99_สำรองฐานข้อมูล_Backup');
    const ts = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd_HH-mm-ss');
    const copyName = `Backup_SmartSportsAI_${ts}`;
    const copy = DriveApp.getFileById(SPREADSHEET_ID).makeCopy(copyName, backupFolder);
    copy.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    return {
      success: true,
      message: `สำรองฐานข้อมูล "${copyName}" เรียบร้อยแล้ว`,
      fileUrl: copy.getUrl(),
      fileName: copy.getName()
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * Lazy Load: ดึงเทมเพลตเกียรติบัตร (Base64) เฉพาะเมื่อเปิดหน้าเกียรติบัตรหรือ Admin
 */
function getCertTemplatesData() {
  try {
    const cached = getChunkedCache_(APP_CERT_CACHE_PREFIX);
    if (cached && cached.success) {
      return cached;
    }
    const defCert = getDefaultCertTemplate_();
    const certRows = readSheetAsObjects_(SHEET_NAMES.CERT);
    const certTemplates = certRows.length > 0
      ? certRows.map((certRow, idx) => ({
        templateId: String(certRow.Template_ID || (idx === 0 ? 'TPL-DEFAULT' : 'TPL-' + (idx + 1))),
        templateName: String(certRow.Template_Name || (idx === 0 ? 'ต้นฉบับมาตรฐาน (Official Default)' : 'รูปแบบที่ ' + (idx + 1))),
        assignedSchool: String(certRow.Assigned_School || 'ALL'),
        networkName: String(certRow.Network_Name || certRow.Org_Name || defCert.networkName),
        eventTitle: String(certRow.Event_Title || defCert.eventTitle),
        dateText: String(certRow.Date_Text || defCert.dateText),
        signerName: String(certRow.Signer_Name || defCert.signerName),
        signerPosition: String(certRow.Signer_Position || certRow.Signer_Title || defCert.signerPosition),
        bgImageUrl: String(certRow.Bg_Image_Base64_Or_Url || certRow.Bg_Image_Url || ''),
        signatureImageUrl: String(certRow.Signature_Image_Base64_Or_Url || ''),
        textColor: String(certRow.Text_Color || defCert.textColor),
        accentColor: String(certRow.Accent_Color || defCert.accentColor)
      }))
      : [defCert];
    const certTemplate = certTemplates.find(t => t.assignedSchool === 'ALL') || certTemplates[0];
    const result = {
      success: true,
      certTemplate: certTemplate,
      certTemplates: certTemplates,
      defaultCertTemplate: defCert
    };
    setChunkedCache_(APP_CERT_CACHE_PREFIX, result, APP_CACHE_TTL_SEC);
    return result;
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * เข้าสู่ระบบ (Admin / School)
 */
function loginUser(username, password) {
  try {
    const users = readSheetAsObjects_(SHEET_NAMES.USERS);
    const found = users.find(
      u => String(u.Username).trim() === String(username || '').trim() &&
        String(u.Password) === String(password || '')
    );
    if (!found) {
      return { success: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
    }
    return {
      success: true,
      user: {
        username: String(found.Username).trim(),
        password: String(found.Password),
        role: String(found.Role).trim(),
        schoolName: String(found.School_Name).trim()
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * Admin: อัปโหลดไฟล์ PDF ลง Google Drive พร้อมแยกโฟลเดอร์อัตโนมัติและเปิดสิทธิ์ Anyone with link
 */
function uploadPdfDocument(base64Data, customTitle, docCategory, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');

    const titleClean = String(customTitle || '').trim().replace(/\.pdf$/i, '');
    if (!titleClean) throw new Error('กรุณาระบุชื่อเอกสาร');
    if (!base64Data) throw new Error('กรุณาเลือกไฟล์ PDF ที่ต้องการอัปโหลด');

    const categoryFolderName = docCategory === DRIVE_SUBFOLDER_RULES
      ? DRIVE_SUBFOLDER_RULES
      : DRIVE_SUBFOLDER_MAPS;

    const cleanBase64 = String(base64Data).includes(',')
      ? String(base64Data).split(',')[1]
      : String(base64Data);
    const bytes = Utilities.base64Decode(cleanBase64);
    const fileName = titleClean + '.pdf';
    const blob = Utilities.newBlob(bytes, 'application/pdf', fileName);

    const rootFolder = getMainProjectFolder_();
    const subFolder = getOrCreateDriveFolder_(rootFolder, categoryFolderName);
    const file = subFolder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    const fileId = file.getId();
    const fileUrl = 'https://drive.google.com/file/d/' + fileId + '/view?usp=sharing';
    const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
    const docId = 'DOC-' + (Math.floor(Date.now() / 1000) % 100000);

    const ss = getSpreadsheet_();
    let docSheet = ss.getSheetByName(SHEET_NAMES.DOCS);
    if (!docSheet) {
      initFullSystem();
      docSheet = ss.getSheetByName(SHEET_NAMES.DOCS);
    }
    docSheet.appendRow([docId, titleClean, categoryFolderName, fileId, fileUrl, nowStr]);

    // อัปเดตลิงก์หลักใน System_Config ให้อัตโนมัติตามหมวดหมู่
    const cfgSheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
    if (cfgSheet && cfgSheet.getLastRow() >= 2) {
      if (categoryFolderName === DRIVE_SUBFOLDER_RULES) {
        cfgSheet.getRange(2, 3).setValue(fileUrl);
      } else {
        cfgSheet.getRange(2, 4).setValue(fileUrl);
      }
    }

    return {
      success: true,
      message: `อัปโหลด "${fileName}" ไปยังโฟลเดอร์ "${categoryFolderName}" สำเร็จ!`,
      doc: { docId, title: titleClean, category: categoryFolderName, fileId, fileUrl, uploadedAt: nowStr }
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: ตั้งค่าไฟล์ PDF จากคลังเป็นเอกสารหลักหน้าเว็บ (ระเบียบการ / แผนผัง)
 */
function setMainPdfUrl(docType, fileUrl, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const cfgSheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.CONFIG);
    if (!cfgSheet || cfgSheet.getLastRow() < 2) throw new Error('ไม่พบชีต System_Config');
    const col = docType === 'rules' ? 3 : 4;
    cfgSheet.getRange(2, col).setValue(String(fileUrl || ''));
    return {
      success: true,
      message: docType === 'rules' ? 'ตั้งเป็นลิงก์ระเบียบการหลักหน้าเว็บแล้ว' : 'ตั้งเป็นลิงก์แผนผังสนามหลักหน้าเว็บแล้ว'
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: ลบไฟล์ PDF ออกจาก Drive และชีต Documents_List
 */
function deletePdfDocument(docId, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const existing = readSheetAsObjects_(SHEET_NAMES.DOCS);
    const target = existing.find(d => String(d.Doc_ID) === String(docId));
    if (!target) throw new Error('ไม่พบข้อมูลเอกสารที่ต้องการลบ');

    if (target.File_ID) {
      try {
        DriveApp.getFileById(String(target.File_ID)).setTrashed(true);
      } catch (e) {
        // กรณีไฟล์ถูกลบจาก Drive ไปก่อนหน้าแล้ว
      }
    }

    getSpreadsheet_().getSheetByName(SHEET_NAMES.DOCS).deleteRow(target._rowIndex);
    return { success: true, message: `ลบเอกสาร "${target.Title}" เรียบร้อยแล้ว` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * ลงทะเบียน / แก้ไขรายชื่อนักกีฬา (School / Admin)
 */
function saveAthleteRegistration(payload, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const user = verifyAuth_(auth, false);
    const config = getSystemConfigObj_();
    if (config.Version !== APP_VERSION || config.Last_Updated !== APP_LAST_UPDATED) {
      try {
        syncSystemVersionConfig();
      } catch (e) { }
    }
    config.Version = APP_VERSION;
    config.Last_Updated = APP_LAST_UPDATED;

    if (!config.Registration_Open && !user.isHostAdmin) {
      throw new Error('ขณะนี้ระบบปิดรับสมัครชั่วคราว ไม่สามารถเพิ่มหรือแก้ไขข้อมูลได้');
    }

    const schoolName = user.isHostAdmin
      ? String(payload.schoolName || '').trim()
      : user.schoolName;

    if (!schoolName) throw new Error('กรุณาระบุชื่อโรงเรียน');
    const sport = String(payload.sport || '').trim();
    const category = String(payload.category || '').trim();
    const coachesInput = Array.isArray(payload.coaches) && payload.coaches.length > 0
      ? payload.coaches
      : [{ name: String(payload.coachName || '').trim(), phone: String(payload.coachPhone || '').trim() }];

    const validCoaches = coachesInput
      .map(c => ({ name: String(c.name || '').trim(), phone: String(c.phone || '').trim() }))
      .filter(c => c.name);

    if (!sport || !category) throw new Error('กรุณาเลือกชนิดกีฬาและรุ่นอายุ');
    if (validCoaches.length === 0) throw new Error('กรุณากรอกชื่อครูผู้ฝึกสอนอย่างน้อย 1 คน');
    if (validCoaches.some(c => !c.phone)) throw new Error('กรุณากรอกเบอร์โทรศัพท์ของครูผู้ฝึกสอนให้ครบทุกคน');

    const coachName = validCoaches.map(c => c.name).join(' | ');
    const coachPhone = validCoaches.map(c => c.phone).join(' | ');
    const players = Array.isArray(payload.players) ? payload.players : [];

    const quotas = readSheetAsObjects_(SHEET_NAMES.QUOTA);
    const quota = quotas.find(q => String(q.Sport) === sport && String(q.Category) === category);
    if (!quota) throw new Error('ไม่พบข้อมูลโควต้าของรายการกีฬานี้');

    const minP = (quota.Min_Players === '' || quota.Min_Players === undefined || isNaN(Number(quota.Min_Players))) ? 0 : Math.max(0, Number(quota.Min_Players));
    const maxP = (quota.Max_Players === '' || quota.Max_Players === undefined || isNaN(Number(quota.Max_Players))) ? 0 : Math.max(0, Number(quota.Max_Players));
    if ((minP > 0 && players.length < minP) || (maxP > 0 && players.length > maxP)) {
      const rangeText = maxP > 0 ? `${minP} ถึง ${maxP} คน` : `อย่างน้อย ${minP} คน`;
      throw new Error(`จำนวนนักกีฬาต้องอยู่ระหว่าง ${rangeText} (ปัจจุบัน ${players.length} คน)`);
    }

    players.forEach((p, idx) => {
      if (!String(p.name || '').trim()) {
        throw new Error(`กรุณากรอกชื่อนักกีฬาคนที่ ${idx + 1}`);
      }
    });

    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_NAMES.ATHLETES);
    const existing = readSheetAsObjects_(SHEET_NAMES.ATHLETES);
    const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');

    // ตรวจสอบรายชื่อนักกีฬาซ้ำซ้อน (ทั้งภายในทีมเดียวกันและกับรายการอื่นในชีต Athletes)
    const normName = s => String(s || '').trim().replace(/\s+/g, ' ');
    const seenInTeam = new Set();
    players.forEach(p => {
      const pName = normName(p.name);
      if (seenInTeam.has(pName)) {
        throw new Error(`⚠️ พบรายชื่อนักกีฬา ${pName} ซ้ำกันภายในทีมเดียวกัน`);
      }
      seenInTeam.add(pName);

      for (let i = 0; i < existing.length; i++) {
        const rec = existing[i];
        if (payload.regId && String(rec.Reg_ID) === String(payload.regId)) continue;
        let recPlayers = [];
        try { recPlayers = JSON.parse(rec.Players_JSON || '[]'); } catch (e) { recPlayers = []; }
        const dupPlayer = recPlayers.find(rp => normName(rp.name) === pName);
        if (dupPlayer) {
          throw new Error(`⚠️ พบรายชื่อนักกีฬา ${pName} ลงทะเบียนไว้แล้วในรายการ ${rec.Sport} (${rec.Category}) สังกัด ${rec.School_Name}`);
        }
      }
    });

    if (payload.regId) {
      const target = existing.find(r => String(r.Reg_ID) === String(payload.regId));
      if (!target) throw new Error('ไม่พบข้อมูลทีมที่ต้องการแก้ไข');
      if (!user.isHostAdmin && String(target.School_Name) !== user.schoolName) {
        throw new Error('คุณไม่มีสิทธิ์แก้ไขข้อมูลของโรงเรียนอื่น');
      }
      const rowValues = [
        target.Reg_ID,
        nowStr,
        schoolName,
        sport,
        category,
        coachName,
        coachPhone,
        JSON.stringify(players),
        players.length
      ];
      sheet.getRange(target._rowIndex, 1, 1, 9).setValues([rowValues]);
      return { success: true, message: `อัปเดตข้อมูลทีม ${schoolName} (${sport} - ${category}) เรียบร้อยแล้ว` };
    } else {
      const dup = existing.find(
        r => String(r.School_Name) === schoolName && String(r.Sport) === sport && String(r.Category) === category
      );
      if (dup) {
        throw new Error(`โรงเรียน "${schoolName}" ได้ลงทะเบียนรายการ "${sport} (${category})" ไว้แล้ว กรุณาใช้ปุ่มแก้ไขแทน`);
      }
      const newId = 'REG-' + (1000 + existing.length + Math.floor(Math.random() * 900 + 100));
      sheet.appendRow([
        newId,
        nowStr,
        schoolName,
        sport,
        category,
        coachName,
        coachPhone,
        JSON.stringify(players),
        players.length
      ]);
      return { success: true, message: `ลงทะเบียนทีม ${schoolName} (${sport} - ${category}) สำเร็จ!` };
    }
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * ลบทีมที่ลงทะเบียน (School / Admin)
 */
function deleteAthleteRegistration(regId, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const user = verifyAuth_(auth, false);
    const config = getSystemConfigObj_();
    if (config.Version !== APP_VERSION || config.Last_Updated !== APP_LAST_UPDATED) {
      try {
        syncSystemVersionConfig();
      } catch (e) { }
    }
    config.Version = APP_VERSION;
    config.Last_Updated = APP_LAST_UPDATED;
    if (!config.Registration_Open && !user.isHostAdmin) {
      throw new Error('ขณะนี้ระบบปิดรับสมัครชั่วคราว ไม่สามารถลบข้อมูลได้');
    }

    const existing = readSheetAsObjects_(SHEET_NAMES.ATHLETES);
    const target = existing.find(r => String(r.Reg_ID) === String(regId));
    if (!target) throw new Error('ไม่พบข้อมูลทีมที่ต้องการลบ');
    if (!user.isHostAdmin && String(target.School_Name) !== user.schoolName) {
      throw new Error('คุณไม่มีสิทธิ์ลบข้อมูลของโรงเรียนอื่น');
    }

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.ATHLETES);
    sheet.deleteRow(target._rowIndex);
    return { success: true, message: 'ลบรายชื่อทีมเรียบร้อยแล้ว' };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: อัปเดตการตั้งค่าระบบ (เปิด/ปิดรับสมัคร, ประกาศด่วน, URL PDF)
 */
function updateSystemConfig(configData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const caller = verifyAuth_(auth, 'host');
    const curCfg = getSystemConfigObj_();
    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.CONFIG);
    const headers = [
      'Registration_Open', 'Urgent_News', 'Rules_PDF_Url', 'Map_PDF_Url',
      'Version', 'Last_Updated', 'Changelog_Text', 'Manual_PDF_Url',
      'Onsite_Edit_Schools', 'Host_Admin_Schools',
      'Master_Sports', 'Master_Categories', 'Master_Referee_Positions'
    ];
    ensureSheetColumns_(sheet, headers.length);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

    const regOpenVal = caller.role === 'Admin' ? !!configData.Registration_Open : !!curCfg.Registration_Open;
    const regOpenStr = regOpenVal ? 'TRUE' : 'FALSE';
    const rowValues = [
      regOpenStr,
      String(configData.Urgent_News || ''),
      String(configData.Rules_PDF_Url || ''),
      String(configData.Map_PDF_Url || ''),
      String(configData.Version || APP_VERSION),
      String(configData.Last_Updated || APP_LAST_UPDATED),
      String(configData.Changelog_Text || getDefaultChangelogText_()),
      String(configData.Manual_PDF_Url || ''),
      JSON.stringify(curCfg.Onsite_Edit_Schools || []),
      JSON.stringify(curCfg.Host_Admin_Schools || []),
      JSON.stringify(curCfg.Master_Sports || []),
      JSON.stringify(curCfg.Master_Categories || []),
      JSON.stringify(curCfg.Master_Referee_Positions || [])
    ];
    if (sheet.getLastRow() < 2) {
      sheet.appendRow(rowValues);
    } else {
      sheet.getRange(2, 1, 1, headers.length).setValues([rowValues]);
    }
    return { success: true, message: 'บันทึกการตั้งค่าระบบและเวอร์ชันเรียบร้อยแล้ว' };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Super Admin / Host Admin: บันทึกข้อมูลหลัก Master Lists (ชนิดกีฬา, รุ่นอายุ, ตำแหน่งกรรมการ)
 */
function saveMasterLists(masterData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const curCfg = getSystemConfigObj_();
    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.CONFIG);
    const headers = [
      'Registration_Open', 'Urgent_News', 'Rules_PDF_Url', 'Map_PDF_Url',
      'Version', 'Last_Updated', 'Changelog_Text', 'Manual_PDF_Url',
      'Onsite_Edit_Schools', 'Host_Admin_Schools',
      'Master_Sports', 'Master_Categories', 'Master_Referee_Positions'
    ];
    ensureSheetColumns_(sheet, headers.length);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

    const cleanArr = (arr, fallback) => {
      if (!Array.isArray(arr)) return fallback;
      return Array.from(new Set(arr.map(x => String(x || '').trim()).filter(Boolean)));
    };
    const sports = cleanArr(masterData && masterData.sports, curCfg.Master_Sports || []);
    const categories = cleanArr(masterData && masterData.categories, curCfg.Master_Categories || []);
    const positions = cleanArr(masterData && masterData.refereePositions, curCfg.Master_Referee_Positions || []);

    if (sheet.getLastRow() < 2) {
      sheet.appendRow([
        curCfg.Registration_Open ? 'TRUE' : 'FALSE',
        curCfg.Urgent_News || '',
        curCfg.Rules_PDF_Url || '',
        curCfg.Map_PDF_Url || '',
        curCfg.Version || APP_VERSION,
        curCfg.Last_Updated || APP_LAST_UPDATED,
        curCfg.Changelog_Text || getDefaultChangelogText_(),
        curCfg.Manual_PDF_Url || '',
        JSON.stringify(curCfg.Onsite_Edit_Schools || []),
        JSON.stringify(curCfg.Host_Admin_Schools || []),
        JSON.stringify(sports),
        JSON.stringify(categories),
        JSON.stringify(positions)
      ]);
    } else {
      sheet.getRange(2, 11, 1, 3).setValues([[
        JSON.stringify(sports),
        JSON.stringify(categories),
        JSON.stringify(positions)
      ]]);
    }
    return {
      success: true,
      message: 'บันทึกข้อมูลหลัก (Master Lists) เรียบร้อยแล้ว',
      masterLists: { sports, categories, refereePositions: positions }
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Super Admin / Host Admin: แก้ไขชื่อรายการใน Master Lists พร้อม Cascade Rename ทุกชีตที่เกี่ยวข้อง
 */
function renameMasterListItem(payload, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const type = String((payload && payload.type) || '').trim();
    const oldName = String((payload && payload.oldName) || '').trim();
    const newName = String((payload && payload.newName) || '').trim();

    if (!['sports', 'categories', 'refereePositions'].includes(type)) {
      throw new Error('ประเภทข้อมูลหลักไม่ถูกต้อง');
    }
    if (!oldName || !newName) throw new Error('กรุณาระบุชื่อเดิมและชื่อใหม่');
    if (oldName === newName) throw new Error('ชื่อใหม่ต้องไม่ซ้ำกับชื่อเดิม');

    const curCfg = getSystemConfigObj_();
    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.CONFIG);
    const headers = [
      'Registration_Open', 'Urgent_News', 'Rules_PDF_Url', 'Map_PDF_Url',
      'Version', 'Last_Updated', 'Changelog_Text', 'Manual_PDF_Url',
      'Onsite_Edit_Schools', 'Host_Admin_Schools',
      'Master_Sports', 'Master_Categories', 'Master_Referee_Positions'
    ];
    ensureSheetColumns_(sheet, headers.length);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

    const replaceInList = arr => Array.from(new Set(
      (arr || []).map(x => String(x || '').trim() === oldName ? newName : String(x || '').trim()).filter(Boolean)
    ));

    const sports = type === 'sports' ? replaceInList(curCfg.Master_Sports) : (curCfg.Master_Sports || []);
    const categories = type === 'categories' ? replaceInList(curCfg.Master_Categories) : (curCfg.Master_Categories || []);
    const positions = type === 'refereePositions' ? replaceInList(curCfg.Master_Referee_Positions) : (curCfg.Master_Referee_Positions || []);

    if (sheet.getLastRow() < 2) {
      sheet.appendRow([
        curCfg.Registration_Open ? 'TRUE' : 'FALSE',
        curCfg.Urgent_News || '',
        curCfg.Rules_PDF_Url || '',
        curCfg.Map_PDF_Url || '',
        curCfg.Version || APP_VERSION,
        curCfg.Last_Updated || APP_LAST_UPDATED,
        curCfg.Changelog_Text || getDefaultChangelogText_(),
        curCfg.Manual_PDF_Url || '',
        JSON.stringify(curCfg.Onsite_Edit_Schools || []),
        JSON.stringify(curCfg.Host_Admin_Schools || []),
        JSON.stringify(sports),
        JSON.stringify(categories),
        JSON.stringify(positions)
      ]);
    } else {
      sheet.getRange(2, 11, 1, 3).setValues([[
        JSON.stringify(sports),
        JSON.stringify(categories),
        JSON.stringify(positions)
      ]]);
    }

    const ss = getSpreadsheet_();
    let updatedRows = 0;
    const renameCol = (sheetName, fieldName, colIdx) => {
      const sh = ss.getSheetByName(sheetName);
      if (!sh || sh.getLastRow() < 2) return;
      readSheetAsObjects_(sheetName).forEach(r => {
        if (String(r[fieldName] || '').trim() === oldName) {
          sh.getRange(r._rowIndex, colIdx).setValue(newName);
          updatedRows++;
        }
      });
    };

    if (type === 'sports') {
      renameCol(SHEET_NAMES.QUOTA, 'Sport', 1);
      renameCol(SHEET_NAMES.ATHLETES, 'Sport', 4);
      renameCol(SHEET_NAMES.MATCHES, 'Sport', 2);
      renameCol(SHEET_NAMES.MEDALS, 'Sport', 1);
      const refSh = ss.getSheetByName(SHEET_NAMES.REFEREES);
      if (refSh && refSh.getLastRow() >= 2) {
        readSheetAsObjects_(SHEET_NAMES.REFEREES).forEach(r => {
          const parts = String(r.Sport || '').split(',').map(s => s.trim()).filter(Boolean);
          if (parts.includes(oldName)) {
            const nextParts = Array.from(new Set(parts.map(s => s === oldName ? newName : s)));
            refSh.getRange(r._rowIndex, 4).setValue(nextParts.join(', '));
            updatedRows++;
          }
        });
      }
    } else if (type === 'categories') {
      renameCol(SHEET_NAMES.QUOTA, 'Category', 2);
      renameCol(SHEET_NAMES.ATHLETES, 'Category', 5);
      renameCol(SHEET_NAMES.MATCHES, 'Category', 3);
      renameCol(SHEET_NAMES.MEDALS, 'Category', 2);
    } else if (type === 'refereePositions') {
      renameCol(SHEET_NAMES.REFEREES, 'Position', 3);
    }

    return {
      success: true,
      message: `แก้ไข "${oldName}" เป็น "${newName}" และซิงก์ข้อมูล (${updatedRows} แถว) เรียบร้อยแล้ว`,
      updatedRows: updatedRows,
      masterLists: { sports, categories, refereePositions: positions }
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: ดึงรายชื่อบัญชีผู้ใช้ทั้งหมด
 */
function getAdminUsers(auth) {
  try {
    verifyAuth_(auth, true);
    const users = readSheetAsObjects_(SHEET_NAMES.USERS).map(u => ({
      username: String(u.Username),
      password: String(u.Password),
      role: String(u.Role),
      schoolName: String(u.School_Name)
    }));
    return { success: true, users: users };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * Admin: เพิ่ม/แก้ไข/รีเซ็ตรหัสผ่านบัญชีผู้ใช้
 */
function saveUserAccount(userData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, true);
    const username = String(userData.username || '').trim();
    const password = String(userData.password || '').trim();
    const role = String(userData.role || 'School').trim();
    const schoolName = String(userData.schoolName || '').trim();

    if (!username || !password || !schoolName) {
      throw new Error('กรุณากรอก Username, Password และชื่อโรงเรียนให้ครบถ้วน');
    }

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.USERS);
    const existing = readSheetAsObjects_(SHEET_NAMES.USERS);
    const found = existing.find(u => String(u.Username) === username);

    if (found) {
      sheet.getRange(found._rowIndex, 1, 1, 4).setValues([[username, password, role, schoolName]]);
      return { success: true, message: `อัปเดตบัญชี "${username}" เรียบร้อยแล้ว` };
    } else {
      sheet.appendRow([username, password, role, schoolName]);
      return { success: true, message: `เพิ่มบัญชี "${username}" สำเร็จ` };
    }
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: ลบบัญชีผู้ใช้
 */
function deleteUserAccount(username, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const admin = verifyAuth_(auth, true);
    if (String(username) === admin.username) {
      throw new Error('ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้');
    }
    const existing = readSheetAsObjects_(SHEET_NAMES.USERS);
    const found = existing.find(u => String(u.Username) === String(username));
    if (!found) throw new Error('ไม่พบบัญชีที่ต้องการลบ');

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.USERS);
    sheet.deleteRow(found._rowIndex);
    return { success: true, message: `ลบบัญชี "${username}" เรียบร้อยแล้ว` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: สลับสิทธิ์แก้ชื่อหน้างาน (Onsite_Edit_Schools) ให้แต่ละโรงเรียน
 */
function toggleOnsiteEditSchool(schoolName, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, true);
    const targetSchool = String(schoolName || '').trim();
    if (!targetSchool) throw new Error('ไม่พบชื่อโรงเรียน');

    const cfgSheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.CONFIG);
    if (!cfgSheet) throw new Error('ไม่พบชีต System_Config');
    if (String(cfgSheet.getRange(1, 9).getValue() || '').trim() !== 'Onsite_Edit_Schools') {
      cfgSheet.getRange(1, 9).setValue('Onsite_Edit_Schools');
    }

    const config = getSystemConfigObj_();
    let list = Array.isArray(config.Onsite_Edit_Schools) ? config.Onsite_Edit_Schools.slice() : [];
    const idx = list.indexOf(targetSchool);
    let enabled = false;
    if (idx >= 0) {
      list.splice(idx, 1);
      enabled = false;
    } else {
      list.push(targetSchool);
      enabled = true;
    }

    if (cfgSheet.getLastRow() < 2) {
      syncSystemVersionConfig();
    }
    cfgSheet.getRange(2, 9).setValue(JSON.stringify(list));

    return {
      success: true,
      enabled: enabled,
      onsiteSchools: list,
      message: enabled
        ? `เปิดสิทธิ์แก้ชื่อหน้างานให้ "${targetSchool}" แล้ว`
        : `ปิดสิทธิ์แก้ชื่อหน้างานของ "${targetSchool}" แล้ว`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Super Admin: สลับสิทธิ์โรงเรียนเจ้าภาพ (Host_Admin_Schools)
 */
function toggleHostAdminSchool(schoolName, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, true);
    const targetSchool = String(schoolName || '').trim();
    if (!targetSchool) throw new Error('ไม่พบชื่อโรงเรียน');

    const cfgSheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.CONFIG);
    if (!cfgSheet) throw new Error('ไม่พบชีต System_Config');
    if (String(cfgSheet.getRange(1, 10).getValue() || '').trim() !== 'Host_Admin_Schools') {
      cfgSheet.getRange(1, 10).setValue('Host_Admin_Schools');
    }

    const config = getSystemConfigObj_();
    let list = Array.isArray(config.Host_Admin_Schools) ? config.Host_Admin_Schools.slice() : [];
    const idx = list.indexOf(targetSchool);
    let enabled = false;
    if (idx >= 0) {
      list.splice(idx, 1);
      enabled = false;
    } else {
      list.push(targetSchool);
      enabled = true;
    }

    if (cfgSheet.getLastRow() < 2) {
      syncSystemVersionConfig();
    }
    cfgSheet.getRange(2, 10).setValue(JSON.stringify(list));

    return {
      success: true,
      enabled: enabled,
      hostSchools: list,
      message: enabled
        ? `ตั้งค่า "${targetSchool}" เป็นโรงเรียนเจ้าภาพ (Host Admin) แล้ว`
        : `ยกเลิกสิทธิ์โรงเรียนเจ้าภาพของ "${targetSchool}" แล้ว`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * เปลี่ยนตัวนักกีฬาหน้างาน (ใช้ได้แม้ระบบปิดรับสมัคร สำหรับ Admin, Host Admin หรือโรงเรียนใน Onsite_Edit_Schools)
 */
function onsiteReplaceAthlete(payload, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const user = verifyAuth_(auth, false);
    const config = getSystemConfigObj_();
    const allowedSchools = config.Onsite_Edit_Schools || [];
    if (!user.isHostAdmin && !allowedSchools.includes(user.schoolName)) {
      throw new Error('โรงเรียนของท่านยังไม่ได้รับสิทธิ์แก้ชื่อหน้างาน');
    }

    const regId = String(payload.regId || '').trim();
    const playerIndex = Number(payload.playerIndex);
    const newName = String(payload.name || '').trim();
    const newGrade = String(payload.grade || '').trim();
    const newStudentId = String(payload.studentId || '').trim();

    if (!regId || isNaN(playerIndex) || playerIndex < 0) throw new Error('ข้อมูลรายการไม่ถูกต้อง');
    if (!newName) throw new Error('กรุณากรอกชื่อ-สกุลนักกีฬาใหม่');

    const rows = readSheetAsObjects_(SHEET_NAMES.ATHLETES);
    const target = rows.find(r => String(r.Reg_ID) === regId);
    if (!target) throw new Error('ไม่พบข้อมูลทีมนักกีฬา');
    if (!user.isHostAdmin && String(target.School_Name) !== user.schoolName) {
      throw new Error('คุณไม่มีสิทธิ์แก้ไขรายชื่อของโรงเรียนอื่น');
    }

    let players = [];
    try { players = JSON.parse(target.Players_JSON || '[]'); } catch (e) { players = []; }
    if (!players[playerIndex]) throw new Error('ไม่พบลำดับนักกีฬาที่ต้องการเปลี่ยนตัว');

    const mode = String(payload.mode || 'overwrite');
    if (mode === 'sub') {
      const origName = String(players[playerIndex].name || '').trim();
      players[playerIndex] = Object.assign({}, players[playerIndex], { subOut: true });
      players.push({
        name: newName,
        grade: newGrade,
        studentId: newStudentId,
        subInFor: origName
      });
    } else {
      players[playerIndex] = {
        name: newName,
        grade: newGrade,
        studentId: newStudentId
      };
    }

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.ATHLETES);
    sheet.getRange(target._rowIndex, 8, 1, 2).setValues([[JSON.stringify(players), players.length]]);

    return {
      success: true,
      message: mode === 'sub'
        ? `บันทึกการเปลี่ยนตัวสำรอง "${newName}" (แทน ${players[playerIndex].name}) เรียบร้อยแล้ว`
        : `เปลี่ยนตัวนักกีฬาเป็น "${newName}" เรียบร้อยแล้ว (ซิงก์เกียรติบัตรอัตโนมัติ)`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * เปลี่ยนตัวกรรมการหน้างาน (ใช้ได้แม้ระบบปิดรับสมัคร สำหรับ Admin หรือโรงเรียนใน Onsite_Edit_Schools)
 */
function onsiteReplaceReferee(payload, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const user = verifyAuth_(auth, false);
    const config = getSystemConfigObj_();
    const allowedSchools = config.Onsite_Edit_Schools || [];
    if (!user.isHostAdmin && !allowedSchools.includes(user.schoolName)) {
      throw new Error('โรงเรียนของท่านยังไม่ได้รับสิทธิ์แก้ชื่อหน้างาน');
    }

    const refId = String(payload.refId || '').trim();
    const fullName = String(payload.fullName || '').trim();
    const position = String(payload.position || '').trim();
    const sport = String(payload.sport || '').trim();

    if (!refId || !fullName) throw new Error('กรุณากรอกชื่อ-สกุลกรรมการใหม่');

    const rows = readSheetAsObjects_(SHEET_NAMES.REFEREES);
    const target = rows.find(r => String(r.Ref_ID) === refId);
    if (!target) throw new Error('ไม่พบข้อมูลกรรมการ');
    if (!user.isHostAdmin && String(target.School_Name) !== user.schoolName) {
      throw new Error('คุณไม่มีสิทธิ์แก้ไขรายชื่อของโรงเรียนอื่น');
    }

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.REFEREES);
    sheet.getRange(target._rowIndex, 2, 1, 3).setValues([[
      fullName,
      position || String(target.Position || 'กรรมการผู้ตัดสิน'),
      sport || String(target.Sport || '')
    ]]);

    return {
      success: true,
      message: `เปลี่ยนตัวกรรมการเป็น "${fullName}" เรียบร้อยแล้ว (ซิงก์เกียรติบัตรอัตโนมัติ)`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin / School: เพิ่มหรือแก้ไขกรรมการตัดสิน (School ล็อกชื่อโรงเรียนอัตโนมัติ)
 */
function saveReferee(refData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const user = verifyAuth_(auth, false);
    const fullName = String(refData.fullName || '').trim();
    const position = String(refData.position || '').trim();
    const sport = String(refData.sport || '').trim();
    const phone = String(refData.phone || '').trim();
    const schoolName = user.isHostAdmin
      ? String(refData.schoolName || '').trim()
      : user.schoolName;

    if (!fullName || !position || !sport || !schoolName) {
      throw new Error('กรุณากรอกชื่อกรรมการ ตำแหน่ง ชนิดกีฬา และโรงเรียนให้ครบถ้วน');
    }

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.REFEREES);
    const existing = readSheetAsObjects_(SHEET_NAMES.REFEREES);
    if (String(sheet.getRange(1, 6).getValue() || '').trim() !== 'Phone') {
      sheet.getRange(1, 6).setValue('Phone');
    }

    if (refData.refId) {
      const found = existing.find(r => String(r.Ref_ID) === String(refData.refId));
      if (!found) throw new Error('ไม่พบข้อมูลกรรมการ');
      if (!user.isHostAdmin && String(found.School_Name) !== user.schoolName) {
        throw new Error('คุณไม่มีสิทธิ์แก้ไขกรรมการของโรงเรียนอื่น');
      }
      sheet.getRange(found._rowIndex, 1, 1, 6).setValues([[found.Ref_ID, fullName, position, sport, schoolName, phone]]);
      return { success: true, message: 'อัปเดตข้อมูลกรรมการเรียบร้อยแล้ว' };
    } else {
      const newId = 'REF-' + String(existing.length + 1).padStart(2, '0') + Math.floor(Math.random() * 90 + 10);
      sheet.appendRow([newId, fullName, position, sport, schoolName, phone]);
      return { success: true, message: `เพิ่มรายชื่อกรรมการตัดสิน "${fullName}" สำเร็จ` };
    }
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin / School: ลบกรรมการตัดสิน (School ลบได้เฉพาะของโรงเรียนตนเอง)
 */
function deleteReferee(refId, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const user = verifyAuth_(auth, false);
    const existing = readSheetAsObjects_(SHEET_NAMES.REFEREES);
    const found = existing.find(r => String(r.Ref_ID) === String(refId));
    if (!found) throw new Error('ไม่พบข้อมูลกรรมการ');
    if (!user.isHostAdmin && String(found.School_Name) !== user.schoolName) {
      throw new Error('คุณไม่มีสิทธิ์ลบกรรมการของโรงเรียนอื่น');
    }
    getSpreadsheet_().getSheetByName(SHEET_NAMES.REFEREES).deleteRow(found._rowIndex);
    return { success: true, message: 'ลบรายชื่อกรรมการเรียบร้อยแล้ว' };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: เพิ่ม/แก้ไขรายการกีฬาและโควต้า
 */
function cascadeRenameSportInSheet_(sheetName, sportCol, catCol, origSport, origCat, newSport, newCat) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return;
  const rows = readSheetAsObjects_(sheetName);
  rows.forEach(r => {
    const curSport = String(r.Sport || '').trim();
    const curCat = catCol ? String(r.Category || '').trim() : '';
    const matchSport = curSport === origSport;
    const matchCat = !catCol || curCat === origCat;
    if (matchSport && matchCat) {
      if (origSport !== newSport) sheet.getRange(r._rowIndex, sportCol).setValue(newSport);
      if (catCol && origCat !== newCat) sheet.getRange(r._rowIndex, catCol).setValue(newCat);
    }
  });
}

function saveSportQuota(quotaData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const sport = String(quotaData.sport || '').trim();
    const category = String(quotaData.category || '').trim();
    const rawMin = quotaData.minPlayers;
    const rawMax = quotaData.maxPlayers;
    const minP = (rawMin === '' || rawMin === undefined || rawMin === null || isNaN(Number(rawMin))) ? 0 : Math.max(0, Number(rawMin));
    const maxP = (rawMax === '' || rawMax === undefined || rawMax === null || isNaN(Number(rawMax))) ? 0 : Math.max(0, Number(rawMax));
    const format = String(quotaData.format || 'แพ้คัดออก').trim();
    const isActiveStr = quotaData.isActive === false || String(quotaData.isActive).toUpperCase() === 'FALSE' ? 'FALSE' : 'TRUE';

    if (!sport || !category) throw new Error('กรุณากรอกชนิดกีฬาและรุ่นอายุ');
    if (maxP > 0 && minP > maxP) throw new Error('จำนวนนักกีฬาต่ำสุดต้องไม่มากกว่าสูงสุด');

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.QUOTA);
    if (String(sheet.getRange(1, 6).getValue() || '').trim() !== 'Sort_Order') {
      sheet.getRange(1, 6).setValue('Sort_Order');
    }
    if (String(sheet.getRange(1, 7).getValue() || '').trim() !== 'Is_Active') {
      sheet.getRange(1, 7).setValue('Is_Active');
    }

    const existing = readSheetAsObjects_(SHEET_NAMES.QUOTA);
    const origSport = String(quotaData.origSport || sport).trim();
    const origCat = String(quotaData.origCategory || category).trim();
    const found = existing.find(q => String(q.Sport) === origSport && String(q.Category) === origCat);
    const sortOrder = (quotaData.sortOrder !== undefined && quotaData.sortOrder !== '' && Number(quotaData.sortOrder) > 0)
      ? Number(quotaData.sortOrder)
      : (found && Number(found.Sort_Order) > 0 ? Number(found.Sort_Order) : (existing.length + 1));

    if (found) {
      sheet.getRange(found._rowIndex, 1, 1, 7).setValues([[sport, category, minP, maxP, format, sortOrder, isActiveStr]]);
      if (origSport !== sport || origCat !== category) {
        cascadeRenameSportInSheet_(SHEET_NAMES.ATHLETES, 4, 5, origSport, origCat, sport, category);
        cascadeRenameSportInSheet_(SHEET_NAMES.MATCHES, 2, 3, origSport, origCat, sport, category);
        cascadeRenameSportInSheet_(SHEET_NAMES.MEDALS, 1, 2, origSport, origCat, sport, category);
        if (origSport !== sport) {
          cascadeRenameSportInSheet_(SHEET_NAMES.REFEREES, 4, 0, origSport, origCat, sport, category);
        }
      }
      return { success: true, message: `อัปเดตโควต้า ${sport} (${category}) เรียบร้อย` };
    } else {
      sheet.appendRow([sport, category, minP, maxP, format, sortOrder, isActiveStr]);
      return { success: true, message: `เพิ่มรายการ ${sport} (${category}) สำเร็จ` };
    }
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: เลื่อนลำดับการแสดงผลชนิดกีฬา (Sort_Order) ขึ้น/ลง
 */
function moveSportQuotaOrder(sport, category, direction, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.QUOTA);
    if (String(sheet.getRange(1, 6).getValue() || '').trim() !== 'Sort_Order') {
      sheet.getRange(1, 6).setValue('Sort_Order');
    }
    if (String(sheet.getRange(1, 7).getValue() || '').trim() !== 'Is_Active') {
      sheet.getRange(1, 7).setValue('Is_Active');
    }

    const rows = readSheetAsObjects_(SHEET_NAMES.QUOTA).map((q, idx) => ({
      rowIndex: q._rowIndex,
      sport: String(q.Sport),
      category: String(q.Category),
      sortOrder: (q.Sort_Order !== undefined && q.Sort_Order !== '') ? Number(q.Sort_Order) : (idx + 1)
    })).sort((a, b) => a.sortOrder - b.sortOrder);

    rows.forEach((r, i) => { r.sortOrder = i + 1; });
    const pos = rows.findIndex(r => r.sport === String(sport) && r.category === String(category));
    if (pos < 0) throw new Error('ไม่พบรายการกีฬา');

    const swapPos = direction === 'up' ? pos - 1 : pos + 1;
    if (swapPos >= 0 && swapPos < rows.length) {
      const tmp = rows[pos].sortOrder;
      rows[pos].sortOrder = rows[swapPos].sortOrder;
      rows[swapPos].sortOrder = tmp;
    }

    rows.forEach(r => {
      sheet.getRange(r.rowIndex, 6).setValue(r.sortOrder);
    });
    return { success: true, message: 'อัปเดตลำดับการแสดงผลเรียบร้อย' };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: เปิด/ปิดสถานะการแสดงผลรายการกีฬา (Is_Active)
 */
function toggleSportQuotaActive(sport, category, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.QUOTA);
    if (String(sheet.getRange(1, 7).getValue() || '').trim() !== 'Is_Active') {
      sheet.getRange(1, 7).setValue('Is_Active');
    }
    const existing = readSheetAsObjects_(SHEET_NAMES.QUOTA);
    const found = existing.find(q => String(q.Sport) === String(sport) && String(q.Category) === String(category));
    if (!found) throw new Error('ไม่พบรายการกีฬา');
    const curActive = String(found.Is_Active === undefined || found.Is_Active === '' ? 'TRUE' : found.Is_Active).toUpperCase() !== 'FALSE';
    const nextVal = curActive ? 'FALSE' : 'TRUE';
    sheet.getRange(found._rowIndex, 7).setValue(nextVal);
    return {
      success: true,
      isActive: nextVal === 'TRUE',
      message: `${nextVal === 'TRUE' ? 'เปิด' : 'ปิด'}การใช้งาน ${sport} (${category}) แล้ว`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: ลบรายการกีฬาและโควต้า
 */
function deleteSportQuota(sport, category, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const existing = readSheetAsObjects_(SHEET_NAMES.QUOTA);
    const found = existing.find(q => String(q.Sport) === String(sport) && String(q.Category) === String(category));
    if (!found) throw new Error('ไม่พบรายการกีฬาที่ต้องการลบ');
    getSpreadsheet_().getSheetByName(SHEET_NAMES.QUOTA).deleteRow(found._rowIndex);
    return { success: true, message: `ลบรายการ ${sport} (${category}) เรียบร้อยแล้ว` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: เพิ่มรายการกรีฑามาตรฐาน 20 รายการอัตโนมัติ (ข้ามรายการที่มีอยู่แล้ว)
 */
function addStandardAthleticsQuotas(auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.QUOTA);
    if (!sheet) throw new Error('ไม่พบชีต Sports_Quota');
    if (String(sheet.getRange(1, 6).getValue() || '').trim() !== 'Sort_Order') {
      sheet.getRange(1, 6).setValue('Sort_Order');
    }
    if (String(sheet.getRange(1, 7).getValue() || '').trim() !== 'Is_Active') {
      sheet.getRange(1, 7).setValue('Is_Active');
    }

    const standard20 = [
      ['วิ่ง 80 เมตร', 'ช่วงชั้นที่ 1 ชาย', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 1, 'TRUE'],
      ['วิ่ง 80 เมตร', 'ช่วงชั้นที่ 1 หญิง', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 2, 'TRUE'],
      ['วิ่ง 100 เมตร', 'ช่วงชั้นที่ 2 ชาย', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 3, 'TRUE'],
      ['วิ่ง 100 เมตร', 'ช่วงชั้นที่ 2 หญิง', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 4, 'TRUE'],
      ['วิ่ง 100 เมตร', 'ช่วงชั้นที่ 3 ชาย', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 5, 'TRUE'],
      ['วิ่ง 100 เมตร', 'ช่วงชั้นที่ 3 หญิง', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 6, 'TRUE'],
      ['วิ่ง 4x100 เมตร', 'ช่วงชั้นที่ 1 ชาย', 4, 6, 'กรีฑาลู่วิ่ง 4 ลู่', 7, 'TRUE'],
      ['วิ่ง 4x100 เมตร', 'ช่วงชั้นที่ 1 หญิง', 4, 6, 'กรีฑาลู่วิ่ง 4 ลู่', 8, 'TRUE'],
      ['วิ่ง 4x100 เมตร', 'ช่วงชั้นที่ 2 ชาย', 4, 6, 'กรีฑาลู่วิ่ง 4 ลู่', 9, 'TRUE'],
      ['วิ่ง 4x100 เมตร', 'ช่วงชั้นที่ 2 หญิง', 4, 6, 'กรีฑาลู่วิ่ง 4 ลู่', 10, 'TRUE'],
      ['วิ่ง 4x100 เมตร', 'ช่วงชั้นที่ 3 ชาย', 4, 6, 'กรีฑาลู่วิ่ง 4 ลู่', 11, 'TRUE'],
      ['วิ่ง 4x100 เมตร', 'ช่วงชั้นที่ 3 หญิง', 4, 6, 'กรีฑาลู่วิ่ง 4 ลู่', 12, 'TRUE'],
      ['วิ่ง 200 เมตร', 'ช่วงชั้นที่ 2 ชาย', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 13, 'TRUE'],
      ['วิ่ง 200 เมตร', 'ช่วงชั้นที่ 2 หญิง', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 14, 'TRUE'],
      ['วิ่ง 200 เมตร', 'ช่วงชั้นที่ 3 ชาย', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 15, 'TRUE'],
      ['วิ่ง 200 เมตร', 'ช่วงชั้นที่ 3 หญิง', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 16, 'TRUE'],
      ['วิ่ง 4x200 เมตร', 'ช่วงชั้นที่ 3 ชาย', 4, 6, 'กรีฑาลู่วิ่ง 4 ลู่', 17, 'TRUE'],
      ['วิ่ง 4x200 เมตร', 'ช่วงชั้นที่ 3 หญิง', 4, 6, 'กรีฑาลู่วิ่ง 4 ลู่', 18, 'TRUE'],
      ['วิ่ง 400 เมตร', 'ช่วงชั้นที่ 3 ชาย', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 19, 'TRUE'],
      ['วิ่ง 400 เมตร', 'ช่วงชั้นที่ 3 หญิง', 1, 2, 'กรีฑาลู่วิ่ง 4 ลู่', 20, 'TRUE']
    ];

    const existing = readSheetAsObjects_(SHEET_NAMES.QUOTA);
    const existingSet = new Set(existing.map(q => `${String(q.Sport).trim()}|||${String(q.Category).trim()}`));
    const toAppend = standard20.filter(row => !existingSet.has(`${row[0]}|||${row[1]}`));

    if (toAppend.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, toAppend.length, 7).setValues(toAppend);
    }

    return {
      success: true,
      added: toAppend.length,
      skipped: standard20.length - toAppend.length,
      message: `เพิ่มรายการกรีฑามาตรฐานสำเร็จ ${toAppend.length} รายการ (ข้ามที่มีอยู่แล้ว ${standard20.length - toAppend.length} รายการ)`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * นำเข้ารายชื่อนักกีฬาและผู้ฝึกสอนแบบกลุ่ม (Bulk Import)
 */
function bulkImportAthletes(items, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const user = verifyAuth_(auth, false);
    const config = getSystemConfigObj_();
    if (!config.Registration_Open && !user.isHostAdmin) {
      throw new Error('ขณะนี้ระบบปิดรับสมัครชั่วคราว ไม่สามารถนำเข้าข้อมูลได้');
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('ไม่พบรายการที่จะนำเข้า');
    }

    const quotas = readSheetAsObjects_(SHEET_NAMES.QUOTA);
    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.ATHLETES);
    const existing = readSheetAsObjects_(SHEET_NAMES.ATHLETES);
    const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
    const normName = s => String(s || '').trim().replace(/\s+/g, ' ');

    const prepared = items.map(item => {
      const schoolName = user.isHostAdmin ? String(item.schoolName || '').trim() : user.schoolName;
      const sport = String(item.sport || '').trim();
      const category = String(item.category || '').trim();
      const coaches = Array.isArray(item.coaches) ? item.coaches.filter(c => c && String(c.name || '').trim()) : [];
      const players = Array.isArray(item.players) ? item.players.filter(p => p && String(p.name || '').trim()).map(p => ({
        name: normName(p.name),
        grade: String(p.grade || '').trim(),
        studentId: String(p.studentId || '').trim()
      })) : [];

      if (!schoolName || !sport || !category) throw new Error('ข้อมูลโรงเรียน/ชนิดกีฬา/รุ่นอายุไม่ครบถ้วน');
      if (players.length === 0) throw new Error(`ไม่พบรายชื่อนักกีฬาในรายการ ${sport} (${category})`);

      const q = quotas.find(x => String(x.Sport).trim() === sport && String(x.Category).trim() === category);
      if (q) {
        const minP = (q.Min_Players === '' || q.Min_Players === undefined || isNaN(Number(q.Min_Players))) ? 0 : Math.max(0, Number(q.Min_Players));
        const maxP = (q.Max_Players === '' || q.Max_Players === undefined || isNaN(Number(q.Max_Players))) ? 0 : Math.max(0, Number(q.Max_Players));
        if ((minP > 0 && players.length < minP) || (maxP > 0 && players.length > maxP)) {
          const rangeText = maxP > 0 ? `${minP}-${maxP}` : `>= ${minP}`;
          throw new Error(`${sport} (${category}) ต้องมีนักกีฬา ${rangeText} คน (พบ ${players.length} คน)`);
        }
      }

      const found = existing.find(r =>
        String(r.School_Name).trim() === schoolName &&
        String(r.Sport).trim() === sport &&
        String(r.Category).trim() === category
      );

      return {
        schoolName,
        sport,
        category,
        coachName: coaches.map(c => String(c.name || '').trim()).join(' | ') || '-',
        coachPhone: coaches.map(c => String(c.phone || '').trim()).join(' | ') || '-',
        players,
        found
      };
    });

    const updatingRegIds = new Set(prepared.filter(p => p.found).map(p => String(p.found.Reg_ID)));
    const seenInBatch = new Map();

    prepared.forEach(entry => {
      const seenInTeam = new Set();
      const entryLabel = `${entry.sport} (${entry.category}) - ${entry.schoolName}`;
      entry.players.forEach(p => {
        const pName = normName(p.name);
        if (seenInTeam.has(pName)) {
          throw new Error(`⚠️ พบรายชื่อนักกีฬา ${pName} ซ้ำกันภายในทีมเดียวกัน (${entryLabel})`);
        }
        seenInTeam.add(pName);

        if (seenInBatch.has(pName)) {
          throw new Error(`⚠️ พบรายชื่อนักกีฬา ${pName} ซ้ำกันในชุดข้อมูลนำเข้า (${entryLabel} กับ ${seenInBatch.get(pName)})`);
        }
        seenInBatch.set(pName, entryLabel);

        for (let i = 0; i < existing.length; i++) {
          const rec = existing[i];
          if (updatingRegIds.has(String(rec.Reg_ID))) continue;
          let recPlayers = [];
          try { recPlayers = JSON.parse(rec.Players_JSON || '[]'); } catch (e) { recPlayers = []; }
          const dupPlayer = recPlayers.find(rp => normName(rp.name) === pName);
          if (dupPlayer) {
            throw new Error(`⚠️ พบรายชื่อนักกีฬา ${pName} ลงทะเบียนไว้แล้วในรายการ ${rec.Sport} (${rec.Category}) สังกัด ${rec.School_Name}`);
          }
        }
      });
    });

    let updatedCount = 0;
    let addedCount = 0;

    prepared.forEach(entry => {
      if (entry.found) {
        sheet.getRange(entry.found._rowIndex, 2, 1, 8).setValues([[
          nowStr,
          entry.schoolName,
          entry.sport,
          entry.category,
          entry.coachName,
          entry.coachPhone,
          JSON.stringify(entry.players),
          entry.players.length
        ]]);
        updatedCount++;
      } else {
        const newRegId = 'REG-' + Date.now().toString().slice(-5) + Math.floor(Math.random() * 900 + 100);
        sheet.appendRow([
          newRegId,
          nowStr,
          entry.schoolName,
          entry.sport,
          entry.category,
          entry.coachName,
          entry.coachPhone,
          JSON.stringify(entry.players),
          entry.players.length
        ]);
        addedCount++;
      }
    });

    return {
      success: true,
      message: `นำเข้ารายชื่อสำเร็จ! เพิ่มใหม่ ${addedCount} ทีม / อัปเดต ${updatedCount} ทีม`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: สุ่มจับสลากจัดสายการแข่งขันอัตโนมัติ (แบ่งสายพบกันหมด / แพ้คัดออกพร้อมบาย / ชิงชนะเลิศ)
 */
function generateBracketDraw(params, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const sport = String(params.sport || '').trim();
    const category = String(params.category || '').trim();
    const startDateTime = String(params.startDateTime || '15/12/2569 09:00').trim();
    const venue = String(params.venue || 'สนามกลาง').trim();
    const clearExisting = params.clearExisting !== false;
    const reqGroups = Number(params.groupCount) || 0;
    const thirdPlaceMode = String(params.thirdPlaceMode || 'match');
    const threeGroupRule = String(params.threeGroupRule || 'best_second');

    if (!sport || !category) throw new Error('กรุณาเลือกชนิดกีฬาและรุ่นอายุ');

    const athletes = readSheetAsObjects_(SHEET_NAMES.ATHLETES);
    const teams = athletes
      .filter(a => String(a.Sport) === sport && String(a.Category) === category)
      .map(a => String(a.School_Name));

    if (teams.length < 2) {
      throw new Error(`ต้องมีทีมสมัครอย่างน้อย 2 ทีมจึงจะจัดสายได้ (ปัจจุบันมี ${teams.length} ทีม)`);
    }

    const quotas = readSheetAsObjects_(SHEET_NAMES.QUOTA);
    const quota = quotas.find(q => String(q.Sport) === sport && String(q.Category) === category);
    const format = String(params.formatOverride || (quota ? quota.Format : 'แพ้คัดออก'));

    const shuffled = teams.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = temp;
    }

    const ss = getSpreadsheet_();
    const matchSheet = ss.getSheetByName(SHEET_NAMES.MATCHES);

    let preservedRefs = [];
    if (clearExisting) {
      const existingMatches = readSheetAsObjects_(SHEET_NAMES.MATCHES);
      const matchingExisting = existingMatches.filter(m => String(m.Sport) === sport && String(m.Category) === category);
      preservedRefs = matchingExisting.map(m => String(m.Referee_Name || ''));
      for (let i = existingMatches.length - 1; i >= 0; i--) {
        if (String(existingMatches[i].Sport) === sport && String(existingMatches[i].Category) === category) {
          matchSheet.deleteRow(existingMatches[i]._rowIndex);
        }
      }
    }

    const baseNum = Math.floor(Date.now() / 1000) % 10000;
    let seq = 1;
    const newRows = [];

    if (format === 'แบ่งสายพบกันหมด') {
      let numGroups = reqGroups >= 2 && reqGroups <= 4 ? reqGroups : (shuffled.length >= 6 ? 2 : 1);
      if (numGroups > Math.floor(shuffled.length / 2)) {
        numGroups = Math.max(1, Math.floor(shuffled.length / 2));
      }
      const groups = Array.from({ length: numGroups }, () => []);
      shuffled.forEach((team, idx) => {
        groups[idx % numGroups].push(team);
      });

      const groupNames = ['A', 'B', 'C', 'D', 'E', 'F'];
      groups.forEach((grpTeams, gIdx) => {
        const grpLabel = `สาย ${groupNames[gIdx] || (gIdx + 1)}`;
        for (let i = 0; i < grpTeams.length; i++) {
          for (let j = i + 1; j < grpTeams.length; j++) {
            const matchId = `M-${baseNum}-${seq}`;
            newRows.push([
              matchId, sport, category, `คู่ที่ ${seq++} • ${grpLabel}`, startDateTime, venue,
              grpTeams[i], grpTeams[j], '', '', '', '', '', 'รอแข่งขัน'
            ]);
          }
        }
      });

      const finalSuffix = thirdPlaceMode === 'shared' ? ' (ทองแดงร่วม)' : '';
      if (numGroups === 2) {
        newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบรองชนะเลิศ 1`, startDateTime, venue, 'ที่ 1 สาย A', 'ที่ 2 สาย B', '', '', '', '', '', 'รอแข่งขัน']);
        newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบรองชนะเลิศ 2`, startDateTime, venue, 'ที่ 2 สาย A', 'ที่ 1 สาย B', '', '', '', '', '', 'รอแข่งขัน']);
        if (thirdPlaceMode === 'match') {
          newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงอันดับ 3`, startDateTime, venue, 'ผู้แพ้ คู่รองฯ 1', 'ผู้แพ้ คู่รองฯ 2', '', '', '', '', '', 'รอแข่งขัน']);
        }
        newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงชนะเลิศ${finalSuffix}`, startDateTime, venue, 'ผู้ชนะ คู่รองฯ 1', 'ผู้ชนะ คู่รองฯ 2', '', '', '', '', '', 'รอแข่งขัน']);
      } else if (numGroups === 4) {
        newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบรองชนะเลิศ 1`, startDateTime, venue, 'ที่ 1 สาย A', 'ที่ 1 สาย B', '', '', '', '', '', 'รอแข่งขัน']);
        newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบรองชนะเลิศ 2`, startDateTime, venue, 'ที่ 1 สาย C', 'ที่ 1 สาย D', '', '', '', '', '', 'รอแข่งขัน']);
        if (thirdPlaceMode === 'match') {
          newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงอันดับ 3`, startDateTime, venue, 'ผู้แพ้ คู่รองฯ 1', 'ผู้แพ้ คู่รองฯ 2', '', '', '', '', '', 'รอแข่งขัน']);
        }
        newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงชนะเลิศ${finalSuffix}`, startDateTime, venue, 'ผู้ชนะ คู่รองฯ 1', 'ผู้ชนะ คู่รองฯ 2', '', '', '', '', '', 'รอแข่งขัน']);
      } else if (numGroups === 3) {
        if (threeGroupRule === 'round_robin_final') {
          newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงชนะเลิศ (พบกันหมด 1)`, startDateTime, venue, 'ที่ 1 สาย A', 'ที่ 1 สาย B', '', '', '', '', '', 'รอแข่งขัน']);
          newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงชนะเลิศ (พบกันหมด 2)`, startDateTime, venue, 'ที่ 1 สาย A', 'ที่ 1 สาย C', '', '', '', '', '', 'รอแข่งขัน']);
          newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงชนะเลิศ (พบกันหมด 3)`, startDateTime, venue, 'ที่ 1 สาย B', 'ที่ 1 สาย C', '', '', '', '', '', 'รอแข่งขัน']);
        } else {
          newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบรองชนะเลิศ 1`, startDateTime, venue, 'ที่ 1 สาย A', 'ที่ 2 ดีที่สุด', '', '', '', '', '', 'รอแข่งขัน']);
          newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบรองชนะเลิศ 2`, startDateTime, venue, 'ที่ 1 สาย B', 'ที่ 1 สาย C', '', '', '', '', '', 'รอแข่งขัน']);
          if (thirdPlaceMode === 'match') {
            newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงอันดับ 3`, startDateTime, venue, 'ผู้แพ้ คู่รองฯ 1', 'ผู้แพ้ คู่รองฯ 2', '', '', '', '', '', 'รอแข่งขัน']);
          }
          newRows.push([`M-${baseNum}-${seq}`, sport, category, `คู่ที่ ${seq++} • รอบชิงชนะเลิศ${finalSuffix}`, startDateTime, venue, 'ผู้ชนะ คู่รองฯ 1', 'ผู้ชนะ คู่รองฯ 2', '', '', '', '', '', 'รอแข่งขัน']);
        }
      }
    } else if (format === 'กรีฑาลู่วิ่ง 4 ลู่') {
      const track9Mode = String(params.track9Mode || 'final');
      const makeTrackRow = (roundLabel, lanesArr, mode) => {
        const matchId = `M-${baseNum}-${seq}`;
        const summary = 'ลู่วิ่ง 4 ลู่: ' + lanesArr.map(l => `ลู่${l.lane} ${l.school}`).join(' | ');
        const payload = 'TRACK4:' + JSON.stringify({ mode: mode, lanes: lanesArr });
        return [
          matchId, sport, category, `คู่ที่ ${seq++} • ${roundLabel}`, startDateTime, venue,
          summary, payload, '', '', '', '', '', 'รอแข่งขัน'
        ];
      };
      const toLanes = arr => arr.map((sch, i) => ({ lane: i + 1, school: sch, rank: '', time: '' }));
      if (shuffled.length <= 4) {
        newRows.push(makeTrackRow('รอบชิงชนะเลิศ (4 ลู่)', toLanes(shuffled), 'final'));
      } else if (shuffled.length <= 8) {
        const h1Count = Math.ceil(shuffled.length / 2);
        newRows.push(makeTrackRow('รอบคัดเลือก ฮีทที่ 1', toLanes(shuffled.slice(0, h1Count)), 'final'));
        newRows.push(makeTrackRow('รอบคัดเลือก ฮีทที่ 2', toLanes(shuffled.slice(h1Count)), 'final'));
        newRows.push(makeTrackRow('รอบชิงชนะเลิศ (4 ลู่)', toLanes(['ที่ 1 ฮีท 1', 'ที่ 1 ฮีท 2', 'ที่ 2 ฮีท 1', 'ที่ 2 ฮีท 2']), 'final'));
      } else {
        const h1 = shuffled.slice(0, 3);
        const h2 = shuffled.slice(3, 6);
        const h3 = shuffled.slice(6);
        newRows.push(makeTrackRow('รอบคัดเลือก ฮีทที่ 1', toLanes(h1), track9Mode));
        newRows.push(makeTrackRow('รอบคัดเลือก ฮีทที่ 2', toLanes(h2), track9Mode));
        newRows.push(makeTrackRow('รอบคัดเลือก ฮีทที่ 3', toLanes(h3), track9Mode));
        if (track9Mode === 'final') {
          newRows.push(makeTrackRow('รอบชิงชนะเลิศ (4 ลู่)', toLanes(['ที่ 1 ฮีท 1', 'ที่ 1 ฮีท 2', 'ที่ 1 ฮีท 3', 'อันดับ 2 เวลาดีสุด']), 'final'));
        }
      }
    } else if (format === 'ชิงชนะเลิศ') {
      const matchId = `M-${baseNum}-${seq}`;
      newRows.push([
        matchId, sport, category, `คู่ที่ ${seq++} • รอบชิงชนะเลิศ`, startDateTime, venue,
        shuffled[0], shuffled[1], '', '', '', '', '', 'รอแข่งขัน'
      ]);
    } else {
      let bracketSize = 2;
      while (bracketSize < shuffled.length) {
        bracketSize *= 2;
      }
      const byeCount = bracketSize - shuffled.length;
      const roundLabel = bracketSize === 2
        ? 'รอบชิงชนะเลิศ'
        : bracketSize === 4
          ? 'รอบรองชนะเลิศ'
          : `รอบ ${bracketSize} ทีม`;

      const byeTeams = shuffled.slice(0, byeCount);
      const playTeams = shuffled.slice(byeCount);

      byeTeams.forEach(team => {
        const matchId = `M-${baseNum}-${seq}`;
        newRows.push([
          matchId, sport, category, `คู่ที่ ${seq++} • ${roundLabel} (ชนะบาย)`, startDateTime, venue,
          team, 'BYE (ชนะบาย)', 0, 0, 0, 0, team, 'ชนะบาย'
        ]);
      });

      for (let i = 0; i < playTeams.length; i += 2) {
        const matchId = `M-${baseNum}-${seq}`;
        newRows.push([
          matchId, sport, category, `คู่ที่ ${seq++} • ${roundLabel}`, startDateTime, venue,
          playTeams[i], playTeams[i + 1], '', '', '', '', '', 'รอแข่งขัน'
        ]);
      }
    }

    if (newRows.length > 0) {
      const rows15 = newRows.map((row, idx) => {
        const r = row.slice(0, 15);
        while (r.length < 14) r.push('');
        r[14] = preservedRefs[idx] || '';
        return r;
      });
      matchSheet.getRange(matchSheet.getLastRow() + 1, 1, rows15.length, 15).setValues(rows15);
    }

    return {
      success: true,
      message: `สุ่มจับสลากจัดสาย "${sport} (${category})" รูปแบบ ${format} สำเร็จ! สร้างทั้งหมด ${newRows.length} คู่`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Helper: คำนวณตารางคะแนนของกลุ่มหรือชุดแมตช์ (คะแนน -> ต่างได้เสีย -> ลูกได้ -> H2H)
 */
function rankMatchesStandings_(subsetMatches) {
  const stats = {};
  subsetMatches.forEach(m => {
    const a = String(m.Team_A || '');
    const b = String(m.Team_B || '');
    if (!a || !b || a.indexOf('BYE') !== -1 || b.indexOf('BYE') !== -1) return;
    if (!stats[a]) stats[a] = { team: a, pts: 0, gf: 0, ga: 0 };
    if (!stats[b]) stats[b] = { team: b, pts: 0, gf: 0, ga: 0 };
    if (String(m.Status) === 'เสร็จสิ้น') {
      const sa = Number(m.Score_A) || 0;
      const sb = Number(m.Score_B) || 0;
      const pa = m.Points_A !== '' ? Number(m.Points_A) : (sa > sb ? 3 : sa === sb ? 1 : 0);
      const pb = m.Points_B !== '' ? Number(m.Points_B) : (sb > sa ? 3 : sa === sb ? 1 : 0);
      stats[a].pts += pa; stats[b].pts += pb;
      stats[a].gf += sa; stats[a].ga += sb;
      stats[b].gf += sb; stats[b].ga += sa;
    }
  });
  return Object.values(stats).sort((x, y) => {
    if (y.pts !== x.pts) return y.pts - x.pts;
    const gdY = y.gf - y.ga;
    const gdX = x.gf - x.ga;
    if (gdY !== gdX) return gdY - gdX;
    if (y.gf !== x.gf) return y.gf - x.gf;
    const h2h = subsetMatches.find(m =>
      String(m.Status) === 'เสร็จสิ้น' &&
      ((String(m.Team_A) === x.team && String(m.Team_B) === y.team) ||
        (String(m.Team_A) === y.team && String(m.Team_B) === x.team))
    );
    if (h2h && String(h2h.Winner) === y.team) return 1;
    if (h2h && String(h2h.Winner) === x.team) return -1;
    return 0;
  });
}

/**
 * Helper: Auto-Advance ส่งทีมจริงเข้ารอบรองฯ / ชิงที่ 3 / ชิงชนะเลิศ เมื่อสายแข่งครบ
 */
function autoAdvanceGroupBrackets_(ss, sport, category) {
  const allMatches = readSheetAsObjects_(SHEET_NAMES.MATCHES)
    .filter(m => String(m.Sport) === String(sport) && String(m.Category) === String(category));
  if (allMatches.length === 0) return '';

  const matchSheet = ss.getSheetByName(SHEET_NAMES.MATCHES);
  const groupRankings = {};
  ['A', 'B', 'C', 'D'].forEach(letter => {
    const gMatches = allMatches.filter(m => String(m.Round_Group).indexOf(`สาย ${letter}`) !== -1);
    if (gMatches.length > 0 && gMatches.every(m => String(m.Status) === 'เสร็จสิ้น' || String(m.Status) === 'ชนะบาย')) {
      groupRankings[letter] = rankMatchesStandings_(gMatches);
    }
  });

  const replacements = {};
  ['A', 'B', 'C', 'D'].forEach(letter => {
    const rk = groupRankings[letter];
    if (rk && rk[0]) replacements[`ที่ 1 สาย ${letter}`] = rk[0].team;
    if (rk && rk[1]) replacements[`ที่ 2 สาย ${letter}`] = rk[1].team;
  });

  let bestSecondGroup = '';
  if (groupRankings['A'] && groupRankings['B'] && groupRankings['C']) {
    const seconds = ['A', 'B', 'C']
      .map(l => groupRankings[l][1] ? Object.assign({ group: l }, groupRankings[l][1]) : null)
      .filter(Boolean)
      .sort((x, y) => (y.pts - x.pts) || ((y.gf - y.ga) - (x.gf - x.ga)) || (y.gf - x.gf));
    if (seconds.length > 0) {
      replacements['ที่ 2 ดีที่สุด'] = seconds[0].team;
      bestSecondGroup = seconds[0].group;
    }
  }

  const sf1 = allMatches.find(m => String(m.Round_Group).indexOf('รอบรองชนะเลิศ 1') !== -1);
  const sf2 = allMatches.find(m => String(m.Round_Group).indexOf('รอบรองชนะเลิศ 2') !== -1);
  if (sf1 && String(sf1.Status) === 'เสร็จสิ้น' && String(sf1.Winner) && String(sf1.Winner) !== 'เสมอ') {
    replacements['ผู้ชนะ คู่รองฯ 1'] = String(sf1.Winner);
    replacements['ผู้แพ้ คู่รองฯ 1'] = String(sf1.Winner) === String(sf1.Team_A) ? String(sf1.Team_B) : String(sf1.Team_A);
  }
  if (sf2 && String(sf2.Status) === 'เสร็จสิ้น' && String(sf2.Winner) && String(sf2.Winner) !== 'เสมอ') {
    replacements['ผู้ชนะ คู่รองฯ 2'] = String(sf2.Winner);
    replacements['ผู้แพ้ คู่รองฯ 2'] = String(sf2.Winner) === String(sf2.Team_A) ? String(sf2.Team_B) : String(sf2.Team_A);
  }

  // 3-group rule: avoid best 2nd meeting its own group champion in SF1
  if (bestSecondGroup === 'A' && sf1 && sf2 && replacements['ที่ 1 สาย A'] && replacements['ที่ 1 สาย B']) {
    if (String(sf1.Team_A) === 'ที่ 1 สาย A' && String(sf1.Team_B) === 'ที่ 2 ดีที่สุด' && String(sf2.Team_A) === 'ที่ 1 สาย B') {
      const tmp = replacements['ที่ 1 สาย A'];
      replacements['ที่ 1 สาย A'] = replacements['ที่ 1 สาย B'];
      replacements['ที่ 1 สาย B'] = tmp;
    }
  }

  let updated = 0;
  allMatches.forEach(m => {
    if (String(m.Status) !== 'รอแข่งขัน') return;
    const tA = String(m.Team_A);
    const tB = String(m.Team_B);
    const newA = replacements[tA] || tA;
    const newB = replacements[tB] || tB;
    if (newA !== tA || newB !== tB) {
      matchSheet.getRange(m._rowIndex, 7, 1, 2).setValues([[newA, newB]]);
      updated++;
    }
  });
  return updated > 0 ? ` (ส่งทีมเข้ารอบถัดไปอัตโนมัติ ${updated} คู่)` : '';
}

/**
 * Admin / Host Admin: เพิ่มคู่แข่งขันแบบจับคู่เอง
 */
function createManualMatch(matchData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const sport = String(matchData.sport || '').trim();
    const category = String(matchData.category || '').trim();
    const roundGroup = String(matchData.roundGroup || 'รอบคัดเลือก').trim();
    const teamA = String(matchData.teamA || '').trim();
    const teamB = String(matchData.teamB || '').trim();
    const dateTime = String(matchData.dateTime || '').trim();
    const venue = String(matchData.venue || '').trim();
    const refereeName = String(matchData.refereeName || '').trim();

    if (!sport || !category || !teamA || !teamB) {
      throw new Error('กรุณาเลือกชนิดกีฬา รุ่นอายุ และทีม A / ทีม B ให้ครบถ้วน');
    }
    if (teamA === teamB) {
      throw new Error('ทีม A และ ทีม B ต้องไม่เป็นโรงเรียนเดียวกัน');
    }

    const matchSheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.MATCHES);
    const baseNum = Math.floor(Date.now() / 1000) % 10000;
    const rand = Math.floor(Math.random() * 90 + 10);
    const matchId = `M-${baseNum}-${rand}`;
    matchSheet.appendRow([
      matchId, sport, category, roundGroup, dateTime, venue,
      teamA, teamB, '', '', '', '', '', 'รอแข่งขัน', refereeName
    ]);
    return { success: true, message: `เพิ่มคู่แข่งขัน ${matchId} (${sport} - ${category}) เรียบร้อยแล้ว` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin / Host Admin: ลบคู่แข่งขันรายคู่
 */
function deleteMatchById(matchId, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const id = String(matchId || '').trim();
    if (!id) throw new Error('ไม่พบรหัสแมตช์ที่ต้องการลบ');
    const matches = readSheetAsObjects_(SHEET_NAMES.MATCHES);
    const found = matches.find(m => String(m.Match_ID) === id);
    if (!found) throw new Error('ไม่พบข้อมูลแมตช์ในฐานข้อมูล');
    getSpreadsheet_().getSheetByName(SHEET_NAMES.MATCHES).deleteRow(found._rowIndex);
    return { success: true, message: `ลบคู่แข่งขัน ${id} เรียบร้อยแล้ว` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * School / Admin / Host Admin: โรงเรียนลงชื่อกรรมการสังกัดตนเองเข้าแมตช์ (คงกรรมการโรงเรียนอื่นไว้ครบ)
 */
function updateMatchSchoolReferees(payload, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const user = verifyAuth_(auth, false);
    const matchId = String(payload.matchId || '').trim();
    const selectedNames = Array.isArray(payload.selectedNames)
      ? payload.selectedNames.map(s => String(s || '').trim()).filter(Boolean)
      : [];
    if (!matchId) throw new Error('ไม่พบรหัสแมตช์');

    const matches = readSheetAsObjects_(SHEET_NAMES.MATCHES);
    const match = matches.find(m => String(m.Match_ID) === matchId);
    if (!match) throw new Error('ไม่พบข้อมูลแมตช์');

    const matchSheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.MATCHES);
    if (String(matchSheet.getRange(1, 15).getValue() || '').trim() !== 'Referee_Name') {
      matchSheet.getRange(1, 15).setValue('Referee_Name');
    }

    let finalNames = [];
    if (user.isHostAdmin) {
      finalNames = Array.from(new Set(selectedNames));
    } else {
      const allRefs = readSheetAsObjects_(SHEET_NAMES.REFEREES);
      const mySchoolRefNames = new Set(
        allRefs.filter(r => String(r.School_Name).trim() === user.schoolName).map(r => String(r.Full_Name).trim())
      );
      const matchSport = String(match.Sport || '').trim();
      const allowedSelected = selectedNames.filter(name => {
        const refObj = allRefs.find(r =>
          String(r.Full_Name).trim() === name && String(r.School_Name).trim() === user.schoolName
        );
        if (!refObj) return false;
        const sports = String(refObj.Sport || '').split(',').map(s => s.trim()).filter(Boolean);
        return sports.includes(matchSport);
      });
      const existingNames = String(match.Referee_Name || '').split(',').map(s => s.trim()).filter(Boolean);
      const otherSchoolNames = existingNames.filter(name => !mySchoolRefNames.has(name));
      finalNames = Array.from(new Set([...otherSchoolNames, ...allowedSelected]));
    }

    matchSheet.getRange(match._rowIndex, 15).setValue(finalNames.join(', '));
    return {
      success: true,
      message: 'บันทึกการลงชื่อกรรมการประจำแมตช์เรียบร้อยแล้ว',
      refereeName: finalNames.join(', ')
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: แก้ไขวัน/เวลา/สนาม/คู่แข่งขัน
 */
function updateMatchSchedule(matchData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const existing = readSheetAsObjects_(SHEET_NAMES.MATCHES);
    const target = existing.find(m => String(m.Match_ID) === String(matchData.matchId));
    if (!target) throw new Error('ไม่พบข้อมูลคู่แข่งขัน');

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.MATCHES);
    sheet.getRange(target._rowIndex, 4, 1, 5).setValues([[
      String(matchData.roundGroup || target.Round_Group),
      String(matchData.dateTime || ''),
      String(matchData.venue || ''),
      String(matchData.teamA || target.Team_A),
      String(matchData.teamB || target.Team_B)
    ]]);
    if (matchData.refereeName !== undefined) {
      if (String(sheet.getRange(1, 15).getValue() || '').trim() !== 'Referee_Name') {
        sheet.getRange(1, 15).setValue('Referee_Name');
      }
      sheet.getRange(target._rowIndex, 15).setValue(String(matchData.refereeName || '').trim());
    }

    clearAppCache_();
    return { success: true, message: `อัปเดตตารางแข่งขัน ${target.Match_ID} เรียบร้อย` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin / Host Admin: บันทึกผลกรีฑาลู่วิ่ง 4 ลู่ (อันดับ 1-4 + เวลาวินาที) พร้อมส่งเข้ารอบชิง & ซิงก์เหรียญอัตโนมัติ
 */
function recordTrackHeatResult(payload, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const matchId = String(payload.matchId || '').trim();
    const lanesIn = Array.isArray(payload.lanes) ? payload.lanes : [];
    if (!matchId || lanesIn.length === 0) throw new Error('ข้อมูลลู่วิ่งไม่ครบถ้วน');

    const ss = getSpreadsheet_();
    const matchSheet = ss.getSheetByName(SHEET_NAMES.MATCHES);
    const allRows = readSheetAsObjects_(SHEET_NAMES.MATCHES);
    const match = allRows.find(m => String(m.Match_ID) === matchId);
    if (!match) throw new Error('ไม่พบข้อมูลฮีทการแข่งขัน');

    let trackObj = { mode: 'final', lanes: [] };
    const rawB = String(match.Team_B || '');
    if (rawB.startsWith('TRACK4:')) {
      try { trackObj = JSON.parse(rawB.slice(7)); } catch (e) { }
    }

    const cleanLanes = lanesIn.map((l, idx) => ({
      lane: Number(l.lane) || (idx + 1),
      school: String(l.school || '').trim(),
      rank: l.rank !== '' && l.rank !== undefined ? Number(l.rank) : '',
      time: String(l.time || '').trim()
    })).filter(l => l.school);

    trackObj.lanes = cleanLanes;
    const winLane = cleanLanes.find(l => l.rank === 1);
    const winner = winLane ? winLane.school : '';
    const summary = 'ลู่วิ่ง 4 ลู่: ' + cleanLanes.map(l => `ลู่${l.lane} ${l.school}`).join(' | ');
    const dt = payload.dateTime !== undefined ? String(payload.dateTime) : String(match.Date_Time || '');
    const vn = payload.venue !== undefined ? String(payload.venue) : String(match.Venue || '');
    const refName = payload.refereeName !== undefined ? String(payload.refereeName) : String(match.Referee_Name || '');

    matchSheet.getRange(match._rowIndex, 5, 1, 2).setValues([[dt, vn]]);
    matchSheet.getRange(match._rowIndex, 7, 1, 2).setValues([[summary, 'TRACK4:' + JSON.stringify(trackObj)]]);
    matchSheet.getRange(match._rowIndex, 13, 1, 3).setValues([[winner, 'เสร็จสิ้น', refName]]);

    const sport = String(match.Sport);
    const category = String(match.Category);
    const catMatches = readSheetAsObjects_(SHEET_NAMES.MATCHES)
      .filter(m => String(m.Sport) === sport && String(m.Category) === category);

    let extraMsg = '';
    const finalMatch = catMatches.find(m => String(m.Round_Group).indexOf('รอบชิงชนะเลิศ (4 ลู่)') !== -1);
    const heats = catMatches.filter(m => String(m.Round_Group).indexOf('รอบคัดเลือก ฮีทที่') !== -1);

    if (finalMatch && heats.length > 0 && heats.every(h => String(h.Status) === 'เสร็จสิ้น')) {
      const repl = {};
      const rank2Candidates = [];
      heats.forEach((h, hIdx) => {
        const hNum = hIdx + 1;
        const hRaw = String(h.Team_B || '');
        if (!hRaw.startsWith('TRACK4:')) return;
        try {
          const hObj = JSON.parse(hRaw.slice(7));
          const r1 = (hObj.lanes || []).find(l => Number(l.rank) === 1);
          const r2 = (hObj.lanes || []).find(l => Number(l.rank) === 2);
          if (r1) repl[`ที่ 1 ฮีท ${hNum}`] = r1.school;
          if (r2) {
            repl[`ที่ 2 ฮีท ${hNum}`] = r2.school;
            rank2Candidates.push({ school: r2.school, time: parseFloat(r2.time) || 999999 });
          }
        } catch (e) { }
      });
      if (rank2Candidates.length > 0) {
        rank2Candidates.sort((a, b) => a.time - b.time);
        repl['อันดับ 2 เวลาดีสุด'] = rank2Candidates[0].school;
      }

      const fRaw = String(finalMatch.Team_B || '');
      if (fRaw.startsWith('TRACK4:') && String(finalMatch.Status) !== 'เสร็จสิ้น') {
        const fObj = JSON.parse(fRaw.slice(7));
        let changed = false;
        fObj.lanes = (fObj.lanes || []).map(l => {
          if (repl[l.school]) {
            changed = true;
            return Object.assign({}, l, { school: repl[l.school] });
          }
          return l;
        });
        if (changed) {
          const fSummary = 'ลู่วิ่ง 4 ลู่: ' + fObj.lanes.map(l => `ลู่${l.lane} ${l.school}`).join(' | ');
          matchSheet.getRange(finalMatch._rowIndex, 7, 1, 2).setValues([[fSummary, 'TRACK4:' + JSON.stringify(fObj)]]);
          extraMsg += ' (ส่งนักกีฬาเข้ารอบชิง 4 ลู่อัตโนมัติแล้ว!)';
        }
      }
    }

    if (String(match.Round_Group).indexOf('รอบชิงชนะเลิศ') !== -1) {
      const g = (cleanLanes.find(l => l.rank === 1) || {}).school || '';
      const s = (cleanLanes.find(l => l.rank === 2) || {}).school || '';
      const b = (cleanLanes.find(l => l.rank === 3) || {}).school || '';
      if (g || s || b) {
        upsertMedalResult_(ss, sport, category, g, s, b);
        extraMsg += ' (ซิงก์เหรียญ ทอง/เงิน/ทองแดง อัตโนมัติ!)';
      }
    } else if (trackObj.mode === 'timed' && heats.length > 0 && heats.every(h => String(h.Status) === 'เสร็จสิ้น')) {
      const allRunners = [];
      heats.forEach(h => {
        const hRaw = String(h.Team_B || '');
        if (!hRaw.startsWith('TRACK4:')) return;
        try {
          const hObj = JSON.parse(hRaw.slice(7));
          (hObj.lanes || []).forEach(l => {
            allRunners.push({
              school: l.school,
              time: parseFloat(l.time) || 999999,
              rank: Number(l.rank) || 99
            });
          });
        } catch (e) { }
      });
      allRunners.sort((a, b) => (a.time - b.time) || (a.rank - b.rank));
      const g = allRunners[0] ? allRunners[0].school : '';
      const s = allRunners[1] ? allRunners[1].school : '';
      const b = allRunners[2] ? allRunners[2].school : '';
      if (g || s || b) {
        upsertMedalResult_(ss, sport, category, g, s, b);
        extraMsg += ' (จัดอันดับเวลารวม 3 ฮีท & ซิงก์เหรียญอัตโนมัติ!)';
      }
    }

    return { success: true, message: `บันทึกผลลู่วิ่ง ${matchId} สำเร็จ!${extraMsg}` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: บันทึกสกอร์รายคู่ คำนวณแต้ม (ชนะ 3, เสมอ 1, แพ้ 0) และอัปเดตเหรียญรางวัลอัตโนมัติ
 */
function recordMatchScore(scoreData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const existing = readSheetAsObjects_(SHEET_NAMES.MATCHES);
    const target = existing.find(m => String(m.Match_ID) === String(scoreData.matchId));
    if (!target) throw new Error('ไม่พบคู่แข่งขันที่ต้องการบันทึกสกอร์');

    const scoreA = Number(scoreData.scoreA);
    const scoreB = Number(scoreData.scoreB);
    if (isNaN(scoreA) || isNaN(scoreB) || scoreA < 0 || scoreB < 0) {
      throw new Error('กรุณากรอกคะแนนเป็นตัวเลขที่ถูกต้อง (0 ขึ้นไป)');
    }

    const teamA = String(target.Team_A);
    const teamB = String(target.Team_B);
    let pointsA = 0;
    let pointsB = 0;
    let winner = '';

    if (scoreA > scoreB) {
      pointsA = 3;
      pointsB = 0;
      winner = teamA;
    } else if (scoreB > scoreA) {
      pointsA = 0;
      pointsB = 3;
      winner = teamB;
    } else {
      if (scoreData.tieBreakerWinner && (scoreData.tieBreakerWinner === teamA || scoreData.tieBreakerWinner === teamB)) {
        winner = scoreData.tieBreakerWinner;
        pointsA = winner === teamA ? 3 : 0;
        pointsB = winner === teamB ? 3 : 0;
      } else {
        pointsA = 1;
        pointsB = 1;
        winner = 'เสมอ';
      }
    }

    const ss = getSpreadsheet_();
    const matchSheet = ss.getSheetByName(SHEET_NAMES.MATCHES);
    matchSheet.getRange(target._rowIndex, 9, 1, 6).setValues([[
      scoreA, scoreB, pointsA, pointsB, winner, 'เสร็จสิ้น'
    ]]);

    const roundStr = String(target.Round_Group);
    let medalMsg = '';
    const advanceMsg = autoAdvanceGroupBrackets_(ss, target.Sport, target.Category);

    if (roundStr.indexOf('พบกันหมด') !== -1 && roundStr.indexOf('รอบชิงชนะเลิศ') !== -1) {
      const rrFinals = readSheetAsObjects_(SHEET_NAMES.MATCHES).filter(m =>
        String(m.Sport) === String(target.Sport) &&
        String(m.Category) === String(target.Category) &&
        String(m.Round_Group).indexOf('รอบชิงชนะเลิศ') !== -1 &&
        String(m.Round_Group).indexOf('พบกันหมด') !== -1
      );
      if (rrFinals.length > 0 && rrFinals.every(m => String(m.Status) === 'เสร็จสิ้น')) {
        const rk = rankMatchesStandings_(rrFinals);
        const gold = rk[0] ? rk[0].team : '';
        const silver = rk[1] ? rk[1].team : '';
        const bronze = rk[2] ? rk[2].team : '';
        const medalSheet = ss.getSheetByName(SHEET_NAMES.MEDALS);
        const medals = readSheetAsObjects_(SHEET_NAMES.MEDALS);
        const existingMedal = medals.find(
          m => String(m.Sport) === String(target.Sport) && String(m.Category) === String(target.Category)
        );
        if (existingMedal) {
          medalSheet.getRange(existingMedal._rowIndex, 3, 1, 3).setValues([[gold, silver, bronze]]);
        } else {
          medalSheet.appendRow([target.Sport, target.Category, gold, silver, bronze]);
        }
        medalMsg = ` (อัปเดตเหรียญ 3 ทีมพบกันหมด: 🥇${gold} 🥈${silver} 🥉${bronze}!)`;
      }
    } else if (winner !== 'เสมอ' && (roundStr.indexOf('ชิงชนะเลิศ') !== -1 || roundStr.indexOf('ชิงอันดับ 3') !== -1)) {
      const medalSheet = ss.getSheetByName(SHEET_NAMES.MEDALS);
      const medals = readSheetAsObjects_(SHEET_NAMES.MEDALS);
      const existingMedal = medals.find(
        m => String(m.Sport) === String(target.Sport) && String(m.Category) === String(target.Category)
      );

      let gold = existingMedal ? String(existingMedal.Gold_School || '') : '';
      let silver = existingMedal ? String(existingMedal.Silver_School || '') : '';
      let bronze = existingMedal ? String(existingMedal.Bronze_School || '') : '';

      if (roundStr.indexOf('ชิงชนะเลิศ') !== -1) {
        gold = winner;
        silver = winner === teamA ? teamB : teamA;
        if (roundStr.indexOf('ทองแดงร่วม') !== -1) {
          const allM = readSheetAsObjects_(SHEET_NAMES.MATCHES).filter(m =>
            String(m.Sport) === String(target.Sport) && String(m.Category) === String(target.Category)
          );
          const sfLosers = [];
          ['รอบรองชนะเลิศ 1', 'รอบรองชนะเลิศ 2'].forEach(lbl => {
            const sf = allM.find(m => String(m.Round_Group).indexOf(lbl) !== -1 && String(m.Status) === 'เสร็จสิ้น');
            if (sf && sf.Winner && sf.Winner !== 'เสมอ') {
              sfLosers.push(String(sf.Winner) === String(sf.Team_A) ? String(sf.Team_B) : String(sf.Team_A));
            }
          });
          if (sfLosers.length > 0) bronze = sfLosers.join(', ');
        }
        medalMsg = ` (อัปเดตเหรียญทอง: ${gold}, เหรียญเงิน: ${silver}${bronze ? ', ทองแดง: ' + bronze : ''} อัตโนมัติ!)`;
      } else if (roundStr.indexOf('ชิงอันดับ 3') !== -1) {
        bronze = winner;
        medalMsg = ` (อัปเดตเหรียญทองแดง: ${bronze} อัตโนมัติ!)`;
      }

      if (existingMedal) {
        medalSheet.getRange(existingMedal._rowIndex, 3, 1, 3).setValues([[gold, silver, bronze]]);
      } else {
        medalSheet.appendRow([target.Sport, target.Category, gold, silver, bronze]);
      }
    }

    return {
      success: true,
      message: `บันทึกผล ${teamA} ${scoreA} - ${scoreB} ${teamB} เรียบร้อย${advanceMsg}${medalMsg}`
    };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: บันทึก/แก้ไขสรุปเหรียญรางวัล (อันดับ 1-3)
 */
function saveMedalsResult(medalData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, 'host');
    const sport = String(medalData.sport || '').trim();
    const category = String(medalData.category || '').trim();
    const gold = String(medalData.gold || '').trim();
    const silver = String(medalData.silver || '').trim();
    const bronze = String(medalData.bronze || '').trim();

    if (!sport || !category) throw new Error('กรุณาเลือกชนิดกีฬาและรุ่นอายุ');

    const sheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.MEDALS);
    const existing = readSheetAsObjects_(SHEET_NAMES.MEDALS);
    const found = existing.find(m => String(m.Sport) === sport && String(m.Category) === category);

    if (found) {
      sheet.getRange(found._rowIndex, 1, 1, 5).setValues([[sport, category, gold, silver, bronze]]);
    } else {
      sheet.appendRow([sport, category, gold, silver, bronze]);
    }
    return { success: true, message: `บันทึกผลเหรียญรางวัล ${sport} (${category}) เรียบร้อยแล้ว` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: บันทึก/สร้าง/แก้ไขเทมเพลตเกียรติบัตรหลายรูปแบบ (Multi-Template Certificate Studio)
 */
function saveCertTemplate(certData, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, true);
    const ss = getSpreadsheet_();
    let sheet = ss.getSheetByName(SHEET_NAMES.CERT);
    if (!sheet) {
      initFullSystem();
      sheet = ss.getSheetByName(SHEET_NAMES.CERT);
    }

    const headers = [
      'Template_ID', 'Template_Name', 'Assigned_School',
      'Network_Name', 'Event_Title', 'Date_Text', 'Signer_Name',
      'Signer_Position', 'Bg_Image_Base64_Or_Url', 'Signature_Image_Base64_Or_Url',
      'Text_Color', 'Accent_Color'
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

    const bgUrl = persistImageForSheet_(certData.bgImageUrl, 'cert_bg');
    const sigUrl = persistImageForSheet_(certData.signatureImageUrl, 'cert_sig');

    const existing = readSheetAsObjects_(SHEET_NAMES.CERT);
    let templateId = String(certData.templateId || '').trim();
    const found = templateId ? existing.find(r => String(r.Template_ID) === templateId) : null;
    if (!templateId) {
      templateId = 'TPL-' + (Math.floor(Date.now() / 1000) % 100000);
    }

    const templateName = String(certData.templateName || 'รูปแบบเกียรติบัตรใหม่').trim();
    const assignedSchool = String(certData.assignedSchool || 'ALL').trim() || 'ALL';

    const rowValues = [
      templateId,
      templateName,
      assignedSchool,
      String(certData.networkName || '').trim(),
      String(certData.eventTitle || '').trim(),
      String(certData.dateText || '').trim(),
      String(certData.signerName || '').trim(),
      String(certData.signerPosition || '').trim(),
      bgUrl,
      sigUrl,
      String(certData.textColor || '#0F172A').trim(),
      String(certData.accentColor || '#B45309').trim()
    ];

    if (found) {
      sheet.getRange(found._rowIndex, 1, 1, headers.length).setValues([rowValues]);
      return { success: true, message: `อัปเดตรูปแบบเกียรติบัตร "${templateName}" เรียบร้อยแล้ว` };
    } else {
      sheet.appendRow(rowValues);
      return { success: true, message: `สร้างรูปแบบเกียรติบัตร "${templateName}" สำเร็จ!` };
    }
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: ลบรูปแบบเกียรติบัตร
 */
function deleteCertTemplate(templateId, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    verifyAuth_(auth, true);
    if (String(templateId) === 'TPL-DEFAULT') {
      throw new Error('ไม่สามารถลบเทมเพลตต้นฉบับมาตรฐาน (TPL-DEFAULT) ได้');
    }
    const existing = readSheetAsObjects_(SHEET_NAMES.CERT);
    if (existing.length <= 1) {
      throw new Error('ต้องมีรูปแบบเกียรติบัตรอย่างน้อย 1 รูปแบบในระบบ');
    }
    const found = existing.find(r => String(r.Template_ID) === String(templateId));
    if (!found) throw new Error('ไม่พบรูปแบบเกียรติบัตรที่ต้องการลบ');
    getSpreadsheet_().getSheetByName(SHEET_NAMES.CERT).deleteRow(found._rowIndex);
    return { success: true, message: `ลบรูปแบบเกียรติบัตร "${found.Template_Name}" เรียบร้อยแล้ว` };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    clearAppCache_();
    lock.releaseLock();
  }
}

/**
 * Admin: รีเซ็ตเทมเพลตเกียรติบัตรกลับเป็นต้นฉบับมาตรฐาน
 */
function resetCertTemplate(auth) {
  return saveCertTemplate(getDefaultCertTemplate_(), auth);
}

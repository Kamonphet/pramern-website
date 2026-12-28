/**
 * ============================================================================
 * Google Apps Script (Code.gs) - ระบบฐานข้อมูล "นักสืบเว็บไซต์ ป.6" (ไม่จำกัดแถว!)
 * ============================================================================
 *
 * วิธีติดตั้งใช้งานกับ Google Sheets (ใช้เวลาประมาณ 2 นาที):
 * 1. สร้างไฟล์ Google Sheets ใหม่ที่ https://sheets.new
 * 2. ไปที่เมนู "ส่วนขยาย (Extensions)" -> "Apps Script"
 * 3. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดไฟล์นี้ลงไปแทนที่ กดบันทึก (Ctrl+S)
 * 4. เลือกฟังก์ชัน `setupDatabase` ด้านบน แล้วกดปุ่ม "เรียกใช้ (Run)" 1 ครั้ง
 *    (ระบบจะสร้างชีต Questions, Scores, Settings พร้อมใส่โจทย์เริ่มต้นทั้ง 10 เว็บให้อัตโนมัติ!)
 * 5. กดปุ่ม "การทำให้ใช้งานได้ (Deploy)" -> "การทำให้ใช้งานได้ใหม่ (New deployment)"
 *    - เลือกประเภท: "เว็บแอป (Web app)"
 *    - ดำเนินการในฐานะ: "ฉัน (Me)"
 *    - ผู้มีสิทธิ์เข้าถึง: "ทุกคน (Anyone)"  <-- สำคัญมาก เพื่อให้นักเรียนส่งคะแนนได้ทุกเครื่อง
 * 6. คัดลอก "URL ของเว็บแอป (Web App URL)" ไปวางในแท็บ "สำหรับครู -> เชื่อมต่อ Google Sheets" บนหน้าเว็บแอป
 */

const SHEET_QUESTIONS = 'Questions';
const SHEET_SCORES = 'Scores';
const SHEET_SETTINGS = 'Settings';

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. สร้างชีตคลังโจทย์เว็บไซต์ (Questions)
  let qSheet = ss.getSheetByName(SHEET_QUESTIONS);
  if (!qSheet) qSheet = ss.insertSheet(SHEET_QUESTIONS);
  if (qSheet.getLastRow() === 0) {
    const qHeaders = [
      'ID',
      'ชื่อชุดคำถาม / เว็บไซต์',
      'URL เว็บไซต์',
      '1.โดเมน (เฉลย)',
      '2.ผู้เขียน (เฉลย)',
      '3.วันที่ (เฉลย)',
      '4.แหล่งอ้างอิง (เฉลย)',
      '5.วัตถุประสงค์ (เฉลย)',
      'คำอธิบายเพิ่มเติม (Notes_JSON)'
    ];
    qSheet.appendRow(qHeaders);
    qSheet.getRange(1, 1, 1, qHeaders.length)
      .setBackground('#0284C7')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
    qSheet.setFrozenRows(1);
    seedDefaultQuestions(qSheet);
  }

  // 2. สร้างชีตผลคะแนนนักเรียน (Scores)
  let sSheet = ss.getSheetByName(SHEET_SCORES);
  if (!sSheet) sSheet = ss.insertSheet(SHEET_SCORES);
  if (sSheet.getLastRow() === 0) {
    const sHeaders = [
      'Session_ID',
      'วันเวลาล่าสุด',
      'ชั้นเรียน',
      'เลขที่',
      'ชื่อ-นามสกุล',
      'จำนวนเว็บที่ทำ',
      'จำนวนเว็บเป้าหมาย',
      'คะแนนรวม',
      'คะแนนเต็ม',
      'ร้อยละ (%)',
      'สถานะ',
      'รายละเอียดรายข้อ (Items_JSON)'
    ];
    sSheet.appendRow(sHeaders);
    sSheet.getRange(1, 1, 1, sHeaders.length)
      .setBackground('#059669')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
    sSheet.setFrozenRows(1);
  }

  // 3. สร้างชีตตั้งค่าระบบ (Settings)
  let cfgSheet = ss.getSheetByName(SHEET_SETTINGS);
  if (!cfgSheet) cfgSheet = ss.insertSheet(SHEET_SETTINGS);
  if (cfgSheet.getLastRow() === 0) {
    cfgSheet.appendRow(['Key', 'Value']);
    cfgSheet.appendRow(['questionsPerRound', '5']);
    cfgSheet.appendRow(['adminPin', '1234']);
    cfgSheet.getRange(1, 1, 1, 2)
      .setBackground('#4F46E5')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
    cfgSheet.setFrozenRows(1);
  }
}

function ensureSheetsExist() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const names = [SHEET_QUESTIONS, SHEET_SCORES, SHEET_SETTINGS];
  const allReady = names.every((name) => {
    const sh = ss.getSheetByName(name);
    return sh && sh.getLastRow() > 0;
  });
  if (!allReady) {
    setupDatabase();
  }
}

function verifyAdminPin(providedPin) {
  const expected = String(readSettings().adminPin || '1234').trim();
  return String(providedPin || '').trim() === expected;
}

function doGet(e) {
  try {
    ensureSheetsExist();
    const action = (e.parameter && e.parameter.action) || 'ping';

    if (action === 'ping') {
      return jsonOut({ status: 'success', message: 'P6 Website Credibility API Ready!' });
    }

    if (action === 'getInitData' || action === 'getPublicData') {
      const cfg = readSettings();
      return jsonOut({
        status: 'success',
        data: {
          questions: readQuestions(),
          settings: {
            questionsPerRound: cfg.questionsPerRound
          }
        }
      });
    }

    return jsonOut({ status: 'error', message: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut({ status: 'error', message: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    ensureSheetsExist();
    const payload = JSON.parse((e.postData && e.postData.contents) || '{}');
    const action = payload.action || '';

    const adminActions = [
      'getAdminData',
      'saveQuestion',
      'deleteQuestion',
      'resetQuestions',
      'saveSettings',
      'deleteSession'
    ];

    if (adminActions.indexOf(action) !== -1) {
      if (!verifyAdminPin(payload.adminPin)) {
        return jsonOut({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: 'รหัสผ่านครูไม่ถูกต้อง'
        });
      }
    }

    if (action === 'getAdminData') {
      const cfg = readSettings();
      return jsonOut({
        status: 'success',
        data: {
          questions: readQuestions(),
          sessions: readSessions(),
          settings: {
            questionsPerRound: cfg.questionsPerRound
          }
        }
      });
    }

    if (action === 'saveQuestion') {
      upsertQuestionRow(payload.data);
      return jsonOut({ status: 'success' });
    }

    if (action === 'deleteQuestion') {
      deleteRowByFirstCol(SHEET_QUESTIONS, payload.id);
      return jsonOut({ status: 'success' });
    }

    if (action === 'resetQuestions') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const qSheet = ss.getSheetByName(SHEET_QUESTIONS);
      if (qSheet.getLastRow() > 1) {
        qSheet.deleteRows(2, qSheet.getLastRow() - 1);
      }
      if (Array.isArray(payload.data) && payload.data.length > 0) {
        payload.data.forEach((q) => upsertQuestionRow(q));
      } else {
        seedDefaultQuestions(qSheet);
      }
      return jsonOut({ status: 'success' });
    }

    if (action === 'saveSettings') {
      writeSettings(payload.data || {});
      return jsonOut({ status: 'success' });
    }

    if (action === 'upsertSession') {
      const s = payload.data;
      if (!s || !s.session_id || !s.student_name || !Array.isArray(s.items)) {
        return jsonOut({ status: 'error', message: 'ข้อมูลผลการประเมินไม่ครบถ้วน' });
      }
      if (String(s.session_id).length > 80 || String(s.student_name).length > 120 || s.items.length > 50) {
        return jsonOut({ status: 'error', message: 'ขนาดข้อมูลผลการประเมินเกินขอบเขตที่กำหนด' });
      }
      upsertSessionRow(s);
      return jsonOut({ status: 'success' });
    }

    if (action === 'deleteSession') {
      deleteRowByFirstCol(SHEET_SCORES, payload.session_id);
      return jsonOut({ status: 'success' });
    }

    return jsonOut({ status: 'error', message: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonOut({ status: 'error', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function readQuestions() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_QUESTIONS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  return rows
    .filter((r) => r[0])
    .map((r) => {
      let notes = {};
      try { notes = r[8] ? JSON.parse(r[8]) : {}; } catch (_) {}
      return {
        id: String(r[0]),
        question_title: String(r[1] || ''),
        website_url: String(r[2] || ''),
        domain_correct_answer: String(r[3] || ''),
        author_correct_answer: String(r[4] || ''),
        date_correct_answer: String(r[5] || ''),
        source_correct_answer: String(r[6] || ''),
        purpose_correct_answer: String(r[7] || ''),
        notes: notes
      };
    });
}

function upsertQuestionRow(q) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_QUESTIONS);
  const lastRow = sheet.getLastRow();
  const rowValues = [
    q.id,
    q.question_title || '',
    q.website_url || '',
    q.domain_correct_answer || '',
    q.author_correct_answer || '',
    q.date_correct_answer || '',
    q.source_correct_answer || '',
    q.purpose_correct_answer || '',
    JSON.stringify(q.notes || {})
  ];

  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(q.id)) {
        sheet.getRange(i + 2, 1, 1, rowValues.length).setValues([rowValues]);
        return;
      }
    }
  }
  sheet.appendRow(rowValues);
}

function readSessions() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SCORES);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, 12).getValues();
  return rows
    .filter((r) => r[0])
    .map((r) => {
      let items = [];
      try { items = r[11] ? JSON.parse(r[11]) : []; } catch (_) {}
      return {
        session_id: String(r[0]),
        updated_at: String(r[1] || ''),
        student_class: String(r[2] || ''),
        student_number: String(r[3] || ''),
        student_name: String(r[4] || ''),
        target_count: Number(r[6]) || 5,
        status: String(r[10] || 'in_progress'),
        items: items
      };
    });
}

function upsertSessionRow(s) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SCORES);
  const items = Array.isArray(s.items) ? s.items : [];
  const doneCount = items.length;
  const targetCount = Number(s.target_count) || doneCount || 5;
  const maxScore = targetCount * 5;
  const totalScore = items.reduce((sum, it) => sum + (Number(it.total_score) || 0), 0);
  const pct = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  const rowValues = [
    s.session_id,
    s.updated_at || new Date().toISOString(),
    s.student_class || '',
    s.student_number || '',
    s.student_name || '',
    doneCount,
    targetCount,
    totalScore,
    maxScore,
    pct,
    s.status || 'in_progress',
    JSON.stringify(items)
  ];

  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(s.session_id)) {
        sheet.getRange(i + 2, 1, 1, rowValues.length).setValues([rowValues]);
        return;
      }
    }
  }
  sheet.appendRow(rowValues);
}

function readSettings() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SETTINGS);
  const lastRow = sheet.getLastRow();
  const out = { questionsPerRound: 5, adminPin: '1234' };
  if (lastRow <= 1) return out;
  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  rows.forEach((r) => {
    if (r[0] === 'questionsPerRound') out.questionsPerRound = Number(r[1]) || 5;
    if (r[0] === 'adminPin') out.adminPin = String(r[1] || '1234');
  });
  return out;
}

function writeSettings(cfg) {
  const current = readSettings();
  const merged = {
    questionsPerRound: (cfg && cfg.questionsPerRound !== undefined && cfg.questionsPerRound !== '')
      ? (Number(cfg.questionsPerRound) || 5)
      : current.questionsPerRound,
    adminPin: (cfg && cfg.adminPin !== undefined && String(cfg.adminPin).trim() !== '')
      ? String(cfg.adminPin).trim()
      : current.adminPin
  };
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SETTINGS);
  if (sheet.getLastRow() > 1) {
    sheet.deleteRows(2, sheet.getLastRow() - 1);
  }
  sheet.appendRow(['questionsPerRound', String(merged.questionsPerRound || 5)]);
  sheet.appendRow(['adminPin', String(merged.adminPin || '1234')]);
}

function deleteRowByFirstCol(sheetName, idVal) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(idVal)) {
      sheet.deleteRow(i + 2);
    }
  }
}

function seedDefaultQuestions(sheet) {
  const defaults = [
    ['q_01_thairath', 'เว็บไซต์ข่าวไทยรัฐ (ข่าวกีฬา)', 'https://www.thairath.co.th/sport/others/2897702', 'น้อย', 'มี', 'ทันสมัย', 'ไม่มี', 'อื่น ๆ', JSON.stringify({
      domain: 'นามสกุล .co.th เป็นของบริษัทเอกชนเชิงพาณิชย์ แม้เป็นสำนักข่าวที่คุ้นชื่อ แต่ตามเกณฑ์นามสกุลโดเมนจึงจัดอยู่ในระดับ "น้อย"',
      author: 'บริเวณหัวข่าวระบุชื่อทีมข่าว/ผู้เขียนเจ้าของเนื้อหาไว้ชัดเจน',
      date: 'มีระบุวันเดือนปีและเวลาที่เผยแพร่ข่าวชัดเจนและเป็นข่าวช่วงไม่เกิน 2–3 ปี',
      source: 'เป็นรายงานข่าวทั่วไป ท้ายบทความไม่มีส่วนระบุรายการบรรณานุกรมหรือแหล่งอ้างอิงวิชาการ',
      purpose: 'มุ่งรายงานข่าวสารเหตุการณ์กีฬาให้ผู้อ่านทราบ จึงจัดเป็น "อื่น ๆ (ข่าวสาร/ประชาสัมพันธ์)"'
    })],
    ['q_02_school', 'เว็บไซต์โรงเรียนสตรีวิทยา ๓', 'https://satriwit3.ac.th/?p=1530', 'มาก', 'มี', 'ทันสมัย', 'ไม่มี', 'เกี่ยวกับการศึกษา', JSON.stringify({
      domain: 'นามสกุล .ac.th เป็นโดเมนของสถาบันการศึกษาในประเทศไทย จึงมีความน่าเชื่อถือระดับ "มาก"',
      author: 'มีการระบุผู้โพสต์/หน่วยงานภายในโรงเรียนผู้รับผิดชอบเนื้อหาไว้บนหน้าเว็บ',
      date: 'ระบุวันที่เผยแพร่ข้อมูลในยุคปัจจุบัน ไม่เกินเกณฑ์ 2–3 ปี',
      source: 'เป็นข่าว/ข้อมูลจากทางโรงเรียนโดยตรง ไม่ได้ใส่หัวข้อเอกสารอ้างอิงท้ายหน้า',
      purpose: 'เป็นเนื้อหาของสถานศึกษาที่เผยแพร่ข้อมูลด้านการเรียนและกิจกรรมทางการศึกษา'
    })],
    ['q_03_wikipedia', 'สารานุกรมวิกิพีเดีย: ลิซ่า (แร็ปเปอร์)', 'https://th.wikipedia.org/wiki/ลิซ่า_(แร็ปเปอร์)', 'ปานกลาง', 'ไม่มี', 'ทันสมัย', 'มี', 'อื่น ๆ', JSON.stringify({
      domain: 'นามสกุล .org เป็นขององค์กรไม่แสวงผลกำไร แต่วิกิพีเดียเปิดให้คนทั่วไปร่วมแก้ไขได้ จึงมีความน่าเชื่อถือระดับ "ปานกลาง"',
      author: 'บนหน้าบทความไม่ปรากฏชื่อ-นามสกุลผู้เขียนคนใดคนหนึ่งชัดเจน เพราะเขียนร่วมกันหลายคน',
      date: 'มีการอัปเดตข้อมูลและระบุวันแก้ไขล่าสุดท้ายหน้าอย่างสม่ำเสมอ ทันสมัย',
      source: 'ด้านล่างบทความมีหัวข้อ "อ้างอิง" รวบรวมลิงก์ข่าวและแหล่งข้อมูลต้นทางจำนวนมาก',
      purpose: 'เป็นการรวบรวมประวัติศิลปินและข้อมูลทั่วไปในวงการบันเทิง จึงจัดอยู่ในหมวด "อื่น ๆ"'
    })],
    ['q_04_depa', 'โครงการ depa ESPORTS', 'https://www.depa.or.th/th/article-view/20241105_01', 'ปานกลาง', 'ไม่มี', 'ทันสมัย', 'ไม่มี', 'อื่น ๆ', JSON.stringify({
      domain: 'นามสกุล .or.th เป็นองค์กรไม่แสวงหากำไร/องค์การมหาชน ตามเกณฑ์นามสกุลโดเมนจึงจัดอยู่ในระดับ "ปานกลาง"',
      author: 'ในหน้าบทความไม่ได้ระบุชื่อ-นามสกุลผู้เขียนบทความเป็นรายบุคคล',
      date: 'ระบุวันที่เผยแพร่ช่วงปลายปี 2024 (พ.ศ. 2567) ซึ่งยังทันสมัย ไม่เกิน 2–3 ปี',
      source: 'เป็นข่าวประชาสัมพันธ์โครงการของหน่วยงานเอง ไม่มีส่วนอ้างอิงแหล่งข้อมูลอื่นท้ายบทความ',
      purpose: 'มุ่งประชาสัมพันธ์ข่าวสารและกิจกรรมโครงการให้บุคคลทั่วไปทราบ จึงตอบ "อื่น ๆ"'
    })],
    ['q_05_cofact', 'เจาะลึกประเด็น Generative AI และข่าวลวง', 'https://blog.cofact.org/th/gen-ai-670117/', 'ปานกลาง', 'ไม่มี', 'ทันสมัย', 'มี', 'อื่น ๆ', JSON.stringify({
      domain: 'นามสกุล .org เป็นขององค์กรภาคประชาสังคมไม่แสวงหากำไร (Cofact) จัดอยู่ในระดับ "ปานกลาง"',
      author: 'ไม่ได้ระบุชื่อ-นามสกุลผู้เขียนบทความรายบุคคลชัดเจน (แสดงเพียงนามแฝงระบบ/กองบรรณาธิการ)',
      date: 'เผยแพร่เมื่อปี 2024 (พ.ศ. 2567) ข้อมูลยังมีความทันสมัย',
      source: 'มีการแนบลิงก์ที่มาและอ้างอิงแหล่งข่าวต่างประเทศไว้ในเนื้อหา/ท้ายบทความชัดเจน',
      purpose: 'เป็นการสรุปข่าวสารและรณรงค์รู้เท่าทันสื่อในประเด็นสาธารณะ จึงจัดอยู่ในกลุ่ม "อื่น ๆ"'
    })],
    ['q_06_thematter', 'บทความเรื่องการเรียนประวัติศาสตร์', 'https://thematter.co/social/history-learning-thongchai-winichakul/80130', 'น้อย', 'มี', 'ล้าสมัย', 'มี', 'เกี่ยวกับการศึกษา', JSON.stringify({
      domain: 'นามสกุล .co เป็นโดเมนเชิงพาณิชย์ของสื่อเอกชน จึงจัดอยู่ในระดับความน่าเชื่อถือโดเมน "น้อย"',
      author: 'ระบุชื่อผู้เขียนบทความพร้อมประวัติความเชี่ยวชาญไว้ชัดเจนมาก',
      date: 'บทความเผยแพร่มาหลายปีแล้ว (เกินเกณฑ์ 2–3 ปี) จึงจัดว่า "ล้าสมัย"',
      source: 'ท้ายบทความมีการอ้างอิงเอกสารและแหล่งข้อมูลประกอบ',
      purpose: 'เนื้อหาอธิบายแนวคิดและมุมมองด้านการจัดการเรียนการสอนวิชาประวัติศาสตร์ จึงตอบ "เกี่ยวกับการศึกษา"'
    })],
    ['q_07_expedia', 'เที่ยวกรุงเทพ มหานครแห่งสีสัน', 'https://www.expedia.co.th/stories/read-all/15021/', 'น้อย', 'ไม่มี', 'ล้าสมัย', 'ไม่มี', 'อื่น ๆ', JSON.stringify({
      domain: 'นามสกุล .co.th เป็นเว็บไซต์บริษัทเอกชน (Expedia) จึงจัดอยู่ในระดับ "น้อย"',
      author: 'ไม่ปรากฏชื่อ-นามสกุลผู้เขียนบทความชัดเจน',
      date: 'เป็นบทความเก่าสะสมมานานหลายปี (หรือไม่มีวันที่อัปเดตปัจจุบัน) จึงจัดว่า "ล้าสมัย"',
      source: 'ไม่มีการอ้างอิงแหล่งข้อมูลที่มาท้ายบทความ',
      purpose: 'เป็นบทความแนะนำสถานที่ท่องเที่ยวและไลฟ์สไตล์ทั่วไป จึงจัดเป็น "อื่น ๆ"'
    })],
    ['q_08_sanook', 'วิวัฒนาการของ iPhone', 'https://www.sanook.com/hitech/1401905/', 'น้อย', 'ไม่มี', 'ล้าสมัย', 'ไม่มี', 'เกี่ยวกับการค้าขาย', JSON.stringify({
      domain: 'นามสกุล .com เป็นโดเมนเชิงพาณิชย์ทั่วไป จึงจัดอยู่ในระดับ "น้อย"',
      author: 'ไม่ระบุชื่อ-นามสกุลจริงของผู้เขียนรายบุคคล',
      date: 'บทความเผยแพร่ไว้นานเกิน 3 ปี ข้อมูลรุ่น iPhone ไม่ใช่ปัจจุบันแล้ว จึงจัดว่า "ล้าสมัย"',
      source: 'ไม่มีส่วนระบุรายการเอกสารหรือแหล่งอ้างอิงที่มาชัดเจน',
      purpose: 'เป็นบทความแนะนำผลิตภัณฑ์สินค้าไอทีเชิงพาณิชย์ จึงจัดเป็น "เกี่ยวกับการค้าขาย"'
    })],
    ['q_09_moph', 'สบยช. เตือนสุราส่งผลต่อร่างกายของเด็ก', 'https://pr.moph.go.th/online/index/news/306528', 'มาก', 'มี', 'ทันสมัย', 'ไม่มี', 'อื่น ๆ', JSON.stringify({
      domain: 'นามสกุล .go.th เป็นเว็บไซต์ทางการของหน่วยงานรัฐบาล (กระทรวงสาธารณสุข) มีความน่าเชื่อถือ "มาก"',
      author: 'ระบุชื่อผู้ให้ข้อมูล (รองอธิบดี/ผู้อำนวยการสถาบัน) และสำนักสารนิเทศผู้จัดทำข่าวชัดเจน',
      date: 'ระบุวันเดือนปีที่เผยแพร่ข่าวสารในยุคปัจจุบัน ไม่เกิน 2–3 ปี',
      source: 'เป็นประกาศข่าวประชาสัมพันธ์จากหน่วยงานต้นสังกัดโดยตรง ไม่มีส่วนบรรณานุกรมแยกท้ายข่าว',
      purpose: 'เป็นการแจ้งข่าวประชาสัมพันธ์และเตือนภัยสุขภาพประชาชน จึงจัดอยู่ในหมวด "อื่น ๆ"'
    })],
    ['q_10_ihavecpu', 'ฮาร์ดดิสก์โน๊ตบุ๊คคืออะไร', 'https://ihavecpu.com/blog/1453', 'น้อย', 'ไม่มี', 'ทันสมัย', 'ไม่มี', 'เกี่ยวกับการศึกษา', JSON.stringify({
      domain: 'นามสกุล .com เป็นเว็บไซต์ร้านค้าเอกชน จึงจัดระดับความน่าเชื่อถือจากโดเมนเป็น "น้อย"',
      author: 'ไม่ปรากฏชื่อ-นามสกุลผู้เขียนบทความชัดเจน',
      date: 'วันที่เผยแพร่บทความยังอยู่ในเกณฑ์ปัจจุบัน ไม่เกิน 2–3 ปี',
      source: 'ท้ายบทความไม่มีการระบุแหล่งอ้างอิงหรือเอกสารวิชาการที่มา',
      purpose: 'ตัวเนื้อหาบทความเน้นอธิบายความรู้พื้นฐานว่าฮาร์ดดิสก์คืออะไรและทำงานอย่างไร จึงตอบ "เกี่ยวกับการศึกษา"'
    })]
  ];
  defaults.forEach((r) => sheet.appendRow(r));
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

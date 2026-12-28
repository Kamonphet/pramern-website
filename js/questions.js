/**
 * questions.js - คลังโจทย์เว็บไซต์มาตรฐานทั้ง 10 ชุด (กู้คืนจากระบบเดิมครบ 100%)
 * พร้อมตัวช่วยแยกส่วน URL และสร้างคำอธิบายเฉลยรายข้อสำหรับนักเรียน ป.6
 */

const DEFAULT_QUESTIONS = [
  {
    id: 'q_01_thairath',
    question_title: 'เว็บไซต์ข่าวไทยรัฐ (ข่าวกีฬา)',
    website_url: 'https://www.thairath.co.th/sport/others/2897702',
    domain_correct_answer: 'น้อย',
    author_correct_answer: 'มี',
    date_correct_answer: 'ทันสมัย',
    source_correct_answer: 'ไม่มี',
    purpose_correct_answer: 'อื่น ๆ',
    notes: {
      domain: 'นามสกุล .co.th เป็นของบริษัทเอกชนเชิงพาณิชย์ แม้เป็นสำนักข่าวที่คุ้นชื่อ แต่ตามเกณฑ์นามสกุลโดเมนจึงจัดอยู่ในระดับ "น้อย"',
      author: 'บริเวณหัวข่าวระบุชื่อทีมข่าว/ผู้เขียนเจ้าของเนื้อหาไว้ชัดเจน',
      date: 'มีระบุวันเดือนปีและเวลาที่เผยแพร่ข่าวชัดเจนและเป็นข่าวช่วงไม่เกิน 2–3 ปี',
      source: 'เป็นรายงานข่าวทั่วไป ท้ายบทความไม่มีส่วนระบุรายการบรรณานุกรมหรือแหล่งอ้างอิงวิชาการ',
      purpose: 'มุ่งรายงานข่าวสารเหตุการณ์กีฬาให้ผู้อ่านทราบ จึงจัดเป็น "อื่น ๆ (ข่าวสาร/ประชาสัมพันธ์)"'
    }
  },
  {
    id: 'q_02_school',
    question_title: 'เว็บไซต์โรงเรียนสตรีวิทยา ๓',
    website_url: 'https://satriwit3.ac.th/?p=1530',
    domain_correct_answer: 'มาก',
    author_correct_answer: 'มี',
    date_correct_answer: 'ทันสมัย',
    source_correct_answer: 'ไม่มี',
    purpose_correct_answer: 'เกี่ยวกับการศึกษา',
    notes: {
      domain: 'นามสกุล .ac.th เป็นโดเมนของสถาบันการศึกษาในประเทศไทย จึงมีความน่าเชื่อถือระดับ "มาก"',
      author: 'มีการระบุผู้โพสต์/หน่วยงานภายในโรงเรียนผู้รับผิดชอบเนื้อหาไว้บนหน้าเว็บ',
      date: 'ระบุวันที่เผยแพร่ข้อมูลในยุคปัจจุบัน ไม่เกินเกณฑ์ 2–3 ปี',
      source: 'เป็นข่าว/ข้อมูลจากทางโรงเรียนโดยตรง ไม่ได้ใส่หัวข้อเอกสารอ้างอิงท้ายหน้า',
      purpose: 'เป็นเนื้อหาของสถานศึกษาที่เผยแพร่ข้อมูลด้านการเรียนและกิจกรรมทางการศึกษา'
    }
  },
  {
    id: 'q_03_wikipedia',
    question_title: 'สารานุกรมวิกิพีเดีย: ลิซ่า (แร็ปเปอร์)',
    website_url: 'https://th.wikipedia.org/wiki/ลิซ่า_(แร็ปเปอร์)',
    domain_correct_answer: 'ปานกลาง',
    author_correct_answer: 'ไม่มี',
    date_correct_answer: 'ทันสมัย',
    source_correct_answer: 'มี',
    purpose_correct_answer: 'อื่น ๆ',
    notes: {
      domain: 'นามสกุล .org เป็นขององค์กรไม่แสวงผลกำไร แต่วิกิพีเดียเปิดให้คนทั่วไปร่วมแก้ไขได้ จึงมีความน่าเชื่อถือระดับ "ปานกลาง"',
      author: 'บนหน้าบทความไม่ปรากฏชื่อ-นามสกุลผู้เขียนคนใดคนหนึ่งชัดเจน เพราะเขียนร่วมกันหลายคน',
      date: 'มีการอัปเดตข้อมูลและระบุวันแก้ไขล่าสุดท้ายหน้าอย่างสม่ำเสมอ ทันสมัย',
      source: 'ด้านล่างบทความมีหัวข้อ "อ้างอิง" รวบรวมลิงก์ข่าวและแหล่งข้อมูลต้นทางจำนวนมาก',
      purpose: 'เป็นการรวบรวมประวัติศิลปินและข้อมูลทั่วไปในวงการบันเทิง จึงจัดอยู่ในหมวด "อื่น ๆ"'
    }
  },
  {
    id: 'q_04_depa',
    question_title: 'โครงการ depa ESPORTS',
    website_url: 'https://www.depa.or.th/th/article-view/20241105_01',
    domain_correct_answer: 'ปานกลาง',
    author_correct_answer: 'ไม่มี',
    date_correct_answer: 'ทันสมัย',
    source_correct_answer: 'ไม่มี',
    purpose_correct_answer: 'อื่น ๆ',
    notes: {
      domain: 'นามสกุล .or.th เป็นองค์กรไม่แสวงหากำไร/องค์การมหาชน ตามเกณฑ์นามสกุลโดเมนจึงจัดอยู่ในระดับ "ปานกลาง"',
      author: 'ในหน้าบทความไม่ได้ระบุชื่อ-นามสกุลผู้เขียนบทความเป็นรายบุคคล',
      date: 'ระบุวันที่เผยแพร่ช่วงปลายปี 2024 (พ.ศ. 2567) ซึ่งยังทันสมัย ไม่เกิน 2–3 ปี',
      source: 'เป็นข่าวประชาสัมพันธ์โครงการของหน่วยงานเอง ไม่มีส่วนอ้างอิงแหล่งข้อมูลอื่นท้ายบทความ',
      purpose: 'มุ่งประชาสัมพันธ์ข่าวสารและกิจกรรมโครงการให้บุคคลทั่วไปทราบ จึงตอบ "อื่น ๆ"'
    }
  },
  {
    id: 'q_05_cofact',
    question_title: 'เจาะลึกประเด็น Generative AI และข่าวลวง',
    website_url: 'https://blog.cofact.org/th/gen-ai-670117/',
    domain_correct_answer: 'ปานกลาง',
    author_correct_answer: 'ไม่มี',
    date_correct_answer: 'ทันสมัย',
    source_correct_answer: 'มี',
    purpose_correct_answer: 'อื่น ๆ',
    notes: {
      domain: 'นามสกุล .org เป็นขององค์กรภาคประชาสังคมไม่แสวงหากำไร (Cofact) จัดอยู่ในระดับ "ปานกลาง"',
      author: 'ไม่ได้ระบุชื่อ-นามสกุลผู้เขียนบทความรายบุคคลชัดเจน (แสดงเพียงนามแฝงระบบ/กองบรรณาธิการ)',
      date: 'เผยแพร่เมื่อปี 2024 (พ.ศ. 2567) ข้อมูลยังมีความทันสมัย',
      source: 'มีการแนบลิงก์ที่มาและอ้างอิงแหล่งข่าวต่างประเทศไว้ในเนื้อหา/ท้ายบทความชัดเจน',
      purpose: 'เป็นการสรุปข่าวสารและรณรงค์รู้เท่าทันสื่อในประเด็นสาธารณะ จึงจัดอยู่ในกลุ่ม "อื่น ๆ"'
    }
  },
  {
    id: 'q_06_thematter',
    question_title: 'บทความเรื่องการเรียนประวัติศาสตร์',
    website_url: 'https://thematter.co/social/history-learning-thongchai-winichakul/80130',
    domain_correct_answer: 'น้อย',
    author_correct_answer: 'มี',
    date_correct_answer: 'ล้าสมัย',
    source_correct_answer: 'มี',
    purpose_correct_answer: 'เกี่ยวกับการศึกษา',
    notes: {
      domain: 'นามสกุล .co เป็นโดเมนเชิงพาณิชย์ของสื่อเอกชน จึงจัดอยู่ในระดับความน่าเชื่อถือโดเมน "น้อย"',
      author: 'ระบุชื่อผู้เขียนบทความพร้อมประวัติความเชี่ยวชาญไว้ชัดเจนมาก',
      date: 'บทความเผยแพร่มาหลายปีแล้ว (เกินเกณฑ์ 2–3 ปี) จึงจัดว่า "ล้าสมัย"',
      source: 'ท้ายบทความมีการอ้างอิงเอกสารและแหล่งข้อมูลประกอบ',
      purpose: 'เนื้อหาอธิบายแนวคิดและมุมมองด้านการจัดการเรียนการสอนวิชาประวัติศาสตร์ จึงตอบ "เกี่ยวกับการศึกษา"'
    }
  },
  {
    id: 'q_07_expedia',
    question_title: 'เที่ยวกรุงเทพ มหานครแห่งสีสัน',
    website_url: 'https://www.expedia.co.th/stories/read-all/15021/',
    domain_correct_answer: 'น้อย',
    author_correct_answer: 'ไม่มี',
    date_correct_answer: 'ล้าสมัย',
    source_correct_answer: 'ไม่มี',
    purpose_correct_answer: 'อื่น ๆ',
    notes: {
      domain: 'นามสกุล .co.th เป็นเว็บไซต์บริษัทเอกชน (Expedia) จึงจัดอยู่ในระดับ "น้อย"',
      author: 'ไม่ปรากฏชื่อ-นามสกุลผู้เขียนบทความชัดเจน',
      date: 'เป็นบทความเก่าสะสมมานานหลายปี (หรือไม่มีวันที่อัปเดตปัจจุบัน) จึงจัดว่า "ล้าสมัย"',
      source: 'ไม่มีการอ้างอิงแหล่งข้อมูลที่มาท้ายบทความ',
      purpose: 'เป็นบทความแนะนำสถานที่ท่องเที่ยวและไลฟ์สไตล์ทั่วไป จึงจัดเป็น "อื่น ๆ"'
    }
  },
  {
    id: 'q_08_sanook',
    question_title: 'วิวัฒนาการของ iPhone',
    website_url: 'https://www.sanook.com/hitech/1401905/',
    domain_correct_answer: 'น้อย',
    author_correct_answer: 'ไม่มี',
    date_correct_answer: 'ล้าสมัย',
    source_correct_answer: 'ไม่มี',
    purpose_correct_answer: 'เกี่ยวกับการค้าขาย',
    notes: {
      domain: 'นามสกุล .com เป็นโดเมนเชิงพาณิชย์ทั่วไป จึงจัดอยู่ในระดับ "น้อย"',
      author: 'ไม่ระบุชื่อ-นามสกุลจริงของผู้เขียนรายบุคคล',
      date: 'บทความเผยแพร่ไว้นานเกิน 3 ปี ข้อมูลรุ่น iPhone ไม่ใช่ปัจจุบันแล้ว จึงจัดว่า "ล้าสมัย"',
      source: 'ไม่มีส่วนระบุรายการเอกสารหรือแหล่งอ้างอิงที่มาชัดเจน',
      purpose: 'เป็นบทความแนะนำผลิตภัณฑ์สินค้าไอทีเชิงพาณิชย์ จึงจัดเป็น "เกี่ยวกับการค้าขาย"'
    }
  },
  {
    id: 'q_09_moph',
    question_title: 'สบยช. เตือนสุราส่งผลต่อร่างกายของเด็ก',
    website_url: 'https://pr.moph.go.th/online/index/news/306528',
    domain_correct_answer: 'มาก',
    author_correct_answer: 'มี',
    date_correct_answer: 'ทันสมัย',
    source_correct_answer: 'ไม่มี',
    purpose_correct_answer: 'อื่น ๆ',
    notes: {
      domain: 'นามสกุล .go.th เป็นเว็บไซต์ทางการของหน่วยงานรัฐบาล (กระทรวงสาธารณสุข) มีความน่าเชื่อถือ "มาก"',
      author: 'ระบุชื่อผู้ให้ข้อมูล (รองอธิบดี/ผู้อำนวยการสถาบัน) และสำนักสารนิเทศผู้จัดทำข่าวชัดเจน',
      date: 'ระบุวันเดือนปีที่เผยแพร่ข่าวสารในยุคปัจจุบัน ไม่เกิน 2–3 ปี',
      source: 'เป็นประกาศข่าวประชาสัมพันธ์จากหน่วยงานต้นสังกัดโดยตรง ไม่มีส่วนบรรณานุกรมแยกท้ายข่าว',
      purpose: 'เป็นการแจ้งข่าวประชาสัมพันธ์และเตือนภัยสุขภาพประชาชน จึงจัดอยู่ในหมวด "อื่น ๆ"'
    }
  },
  {
    id: 'q_10_ihavecpu',
    question_title: 'ฮาร์ดดิสก์โน๊ตบุ๊คคืออะไร',
    website_url: 'https://ihavecpu.com/blog/1453',
    domain_correct_answer: 'น้อย',
    author_correct_answer: 'ไม่มี',
    date_correct_answer: 'ทันสมัย',
    source_correct_answer: 'ไม่มี',
    purpose_correct_answer: 'เกี่ยวกับการศึกษา',
    notes: {
      domain: 'นามสกุล .com เป็นเว็บไซต์ร้านค้าเอกชน จึงจัดระดับความน่าเชื่อถือจากโดเมนเป็น "น้อย"',
      author: 'ไม่ปรากฏชื่อ-นามสกุลผู้เขียนบทความชัดเจน',
      date: 'วันที่เผยแพร่บทความยังอยู่ในเกณฑ์ปัจจุบัน ไม่เกิน 2–3 ปี',
      source: 'ท้ายบทความไม่มีการระบุแหล่งอ้างอิงหรือเอกสารวิชาการที่มา',
      purpose: 'ตัวเนื้อหาบทความเน้นอธิบายความรู้พื้นฐานว่าฮาร์ดดิสก์คืออะไรและทำงานอย่างไร จึงตอบ "เกี่ยวกับการศึกษา"'
    }
  }
];

/**
 * กรอง URL ให้รองรับเฉพาะโปรโตคอล http:// และ https:// (ป้องกัน javascript: XSS)
 */
function sanitizeHttpUrl(rawUrl) {
  const clean = (rawUrl || '').trim();
  if (!clean) return '';
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(clean);
  const candidate = hasScheme ? clean : `https://${clean}`;
  try {
    const u = new URL(candidate);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return '';
    }
    return u.href;
  } catch (_) {
    return '';
  }
}

/**
 * แยกองค์ประกอบ URL เพื่อนำมาแสดงผลไฮไลต์นามสกุลโดเมนในแถบเบราว์เซอร์จำลอง
 */
function parseUrlParts(rawUrl) {
  const clean = (rawUrl || '').trim();
  if (!clean) {
    return {
      fullUrl: 'https://example.com',
      protocol: 'https://',
      hostBeforeTld: 'example',
      tld: '.com',
      path: ''
    };
  }
  const safeUrl = sanitizeHttpUrl(clean);
  if (!safeUrl) {
    return {
      fullUrl: '',
      protocol: 'https://',
      hostBeforeTld: clean,
      tld: '',
      path: ''
    };
  }
  try {
    const u = new URL(safeUrl);
    const host = u.hostname;
    const multiPartTlds = ['.ac.th', '.go.th', '.or.th', '.co.th', '.in.th', '.mi.th', '.net.th', '.edu.au', '.co.uk'];
    let matchedTld = '';
    const lowerHost = host.toLowerCase();
    for (const mp of multiPartTlds) {
      if (lowerHost.endsWith(mp)) {
        matchedTld = host.slice(host.length - mp.length);
        break;
      }
    }
    if (!matchedTld) {
      const lastDot = host.lastIndexOf('.');
      matchedTld = lastDot !== -1 ? host.slice(lastDot) : '';
    }
    const hostBeforeTld = matchedTld ? host.slice(0, host.length - matchedTld.length) : host;
    let decodedPath = u.pathname + u.search + u.hash;
    try {
      decodedPath = decodeURIComponent(decodedPath);
    } catch (_) {}
    if (decodedPath === '/') decodedPath = '';

    return {
      fullUrl: safeUrl,
      protocol: `${u.protocol}//`,
      hostBeforeTld,
      tld: matchedTld,
      path: decodedPath
    };
  } catch (_) {
    return {
      fullUrl: '',
      protocol: 'https://',
      hostBeforeTld: clean,
      tld: '',
      path: ''
    };
  }
}

/**
 * สร้างคำอธิบายเฉลยรายข้ออัตโนมัติ (ใช้ข้อมูลเฉพาะของโจทย์ถ้ามี หรือสร้างให้อัตโนมัติสำหรับโจทย์ที่ครูเพิ่มใหม่)
 */
function getCriterionExplanation(question, criterionKey) {
  if (question.notes && question.notes[criterionKey]) {
    return question.notes[criterionKey];
  }
  const parts = parseUrlParts(question.website_url);
  const tldText = parts.tld ? `นามสกุล ${parts.tld}` : 'โดเมนของเว็บไซต์นี้';

  switch (criterionKey) {
    case 'domain': {
      const ans = question.domain_correct_answer;
      if (ans === 'มาก') {
        return `${tldText} เป็นโดเมนของหน่วยงานภาครัฐหรือสถาบันการศึกษาที่ต้องจดทะเบียนยืนยันตัวตน จึงมีความน่าเชื่อถือระดับ "มาก"`;
      }
      if (ans === 'ปานกลาง') {
        return `${tldText} เป็นโดเมนขององค์กรไม่แสวงหากำไร จึงมีความน่าเชื่อถือระดับ "ปานกลาง" ควรดูข้อมูลอื่นประกอบ`;
      }
      return `${tldText} เป็นโดเมนเชิงพาณิชย์หรือบุคคลทั่วไปจดทะเบียนได้ง่าย จึงจัดความน่าเชื่อถือของโดเมนระดับ "น้อย"`;
    }
    case 'author':
      return question.author_correct_answer === 'มี'
        ? 'หน้าเว็บนี้มีการระบุชื่อผู้เขียนหรือหน่วยงานผู้รับผิดชอบเนื้อหาไว้ชัดเจน'
        : 'หน้าเว็บนี้ไม่ได้ระบุชื่อ-นามสกุลผู้เขียนรายบุคคลไว้ชัดเจน';
    case 'date':
      return question.date_correct_answer === 'ทันสมัย'
        ? 'มีการระบุวันเดือนปีที่เผยแพร่หรืออัปเดตไม่เกิน 2–3 ปี ข้อมูลยังทันสมัย'
        : 'ข้อมูลเผยแพร่มานานเกิน 2–3 ปี หรือไม่ระบุวันที่อัปเดต จึงจัดว่าล้าสมัย';
    case 'source':
      return question.source_correct_answer === 'มี'
        ? 'ท้ายบทความหรือในเนื้อหามีการระบุแหล่งอ้างอิง/ที่มาของข้อมูลอย่างชัดเจน'
        : 'ไม่มีการระบุหัวข้อแหล่งอ้างอิงหรือที่มาของข้อมูลรองรับท้ายบทความ';
    case 'purpose': {
      const p = question.purpose_correct_answer;
      if (p === 'เกี่ยวกับการค้าขาย') {
        return 'เนื้อหามุ่งเน้นแนะนำสินค้า โปรโมชัน หรือจูงใจในเชิงพาณิชย์และการค้าขาย';
      }
      if (p === 'เกี่ยวกับการศึกษา') {
        return 'เนื้อหามุ่งเน้นอธิบายความรู้ หลักการ หรือเนื้อหาเพื่อการเรียนรู้เป็นหลัก';
      }
      return 'เนื้อหามุ่งเน้นแจ้งข่าวสาร ประชาสัมพันธ์กิจกรรม ท่องเที่ยว หรือเรื่องทั่วไป จึงจัดเป็น "อื่น ๆ"';
    }
    default:
      return '';
  }
}

window.DEFAULT_QUESTIONS = DEFAULT_QUESTIONS;
window.sanitizeHttpUrl = sanitizeHttpUrl;
window.parseUrlParts = parseUrlParts;
window.getCriterionExplanation = getCriterionExplanation;

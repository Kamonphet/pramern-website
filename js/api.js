/**
 * api.js - ระบบจัดการข้อมูลแบบ Hybrid (LocalStorage + Google Sheets Cloud Sync)
 * ทำงานได้ทันทีแม้ยังไม่ได้ต่อ Google Sheets และซิงก์ออนไลน์ข้ามเครื่องได้ทันทีเมื่อใส่ Web App URL
 */

class CredibilityStorageApi {
  constructor() {
    this.KEYS = {
      API_URL: 'p6_pramern_gas_url_v1',
      QUESTIONS: 'p6_pramern_questions_v1',
      SESSIONS: 'p6_pramern_sessions_v1',
      SETTINGS: 'p6_pramern_settings_v1'
    };

    this.apiUrl = (localStorage.getItem(this.KEYS.API_URL) || '').trim();
    this.isCloudConnected = false;
    this.statusListeners = [];
  }

  onStatusChange(fn) {
    if (typeof fn === 'function') this.statusListeners.push(fn);
  }

  notifyStatus() {
    const mode = this.hasApiUrl()
      ? (this.isCloudConnected ? 'cloud_online' : 'cloud_error')
      : 'local_only';
    this.statusListeners.forEach((fn) => fn(mode, this.apiUrl));
  }

  hasApiUrl() {
    return /^https:\/\/script\.google\.com\/macros\/s\//i.test(this.apiUrl) || /^https?:\/\//i.test(this.apiUrl);
  }

  getApiUrl() {
    return this.apiUrl;
  }

  setApiUrl(url) {
    this.apiUrl = (url || '').trim();
    localStorage.setItem(this.KEYS.API_URL, this.apiUrl);
    if (!this.apiUrl) {
      this.isCloudConnected = false;
    }
    this.notifyStatus();
  }

  // -----------------------------
  // Local Storage Helpers
  // -----------------------------
  getLocalSettings() {
    try {
      const raw = localStorage.getItem(this.KEYS.SETTINGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          questionsPerRound: Number(parsed.questionsPerRound) || 5,
          adminPin: String(parsed.adminPin || '1234')
        };
      }
    } catch (_) {}
    return { questionsPerRound: 5, adminPin: '1234' };
  }

  saveLocalSettings(settings) {
    const merged = { ...this.getLocalSettings(), ...settings };
    localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(merged));
    return merged;
  }

  getLocalQuestions() {
    try {
      const raw = localStorage.getItem(this.KEYS.QUESTIONS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (_) {}
    // เริ่มต้นด้วยโจทย์มาตรฐานทั้ง 10 เว็บไซต์จากระบบเดิม
    const initial = JSON.parse(JSON.stringify(window.DEFAULT_QUESTIONS || []));
    localStorage.setItem(this.KEYS.QUESTIONS, JSON.stringify(initial));
    return initial;
  }

  saveLocalQuestions(questions) {
    localStorage.setItem(this.KEYS.QUESTIONS, JSON.stringify(questions));
    return questions;
  }

  getLocalSessions() {
    try {
      const raw = localStorage.getItem(this.KEYS.SESSIONS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  }

  saveLocalSessions(sessions) {
    localStorage.setItem(this.KEYS.SESSIONS, JSON.stringify(sessions));
    return sessions;
  }

  upsertLocalSession(sessionObj) {
    const list = this.getLocalSessions();
    const idx = list.findIndex((s) => s.session_id === sessionObj.session_id);
    if (idx >= 0) {
      list[idx] = sessionObj;
    } else {
      list.push(sessionObj);
    }
    this.saveLocalSessions(list);
    return list;
  }

  // -----------------------------
  // Cloud Sync (Google Apps Script)
  // -----------------------------
  async testConnection(customUrl = null) {
    const targetUrl = (customUrl !== null ? customUrl : this.apiUrl).trim();
    if (!targetUrl) {
      this.isCloudConnected = false;
      this.notifyStatus();
      return { ok: false, message: 'กรุณาวางลิงก์ Google Apps Script Web App URL ก่อนทดสอบ' };
    }

    try {
      const sep = targetUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${targetUrl}${sep}action=ping&t=${Date.now()}`, {
        method: 'GET',
        mode: 'cors'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json && json.status === 'success') {
        this.isCloudConnected = true;
        this.notifyStatus();
        return { ok: true, message: 'เชื่อมต่อฐานข้อมูล Google Sheets สำเร็จพร้อมใช้งาน!' };
      }
      throw new Error(json.message || 'รูปแบบข้อมูลตอบกลับไม่ถูกต้อง');
    } catch (err) {
      this.isCloudConnected = false;
      this.notifyStatus();
      return {
        ok: false,
        message: `เชื่อมต่อไม่สำเร็จ (${err.message}) — ตรวจสอบว่าตั้งค่าสิทธิ์เข้าถึงเป็น "ทุกคน (Anyone)" แล้ว`
      };
    }
  }

  async syncInitialData() {
    const localData = {
      questions: this.getLocalQuestions(),
      sessions: this.getLocalSessions(),
      settings: this.getLocalSettings()
    };

    if (!this.hasApiUrl()) {
      this.isCloudConnected = false;
      this.notifyStatus();
      return localData;
    }

    try {
      const sep = this.apiUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${this.apiUrl}${sep}action=getInitData&t=${Date.now()}`, {
        method: 'GET',
        mode: 'cors'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.status === 'success' && json.data) {
        this.isCloudConnected = true;
        if (Array.isArray(json.data.questions) && json.data.questions.length > 0) {
          localData.questions = this.saveLocalQuestions(json.data.questions);
        }
        if (Array.isArray(json.data.sessions)) {
          localData.sessions = this.saveLocalSessions(json.data.sessions);
        }
        if (json.data.settings) {
          localData.settings = this.saveLocalSettings(json.data.settings);
        }
        this.notifyStatus();
        return localData;
      }
    } catch (err) {
      console.warn('Cloud sync fallback to local storage:', err);
      this.isCloudConnected = false;
      this.notifyStatus();
    }
    return localData;
  }

  async postCloud(payload) {
    if (!this.hasApiUrl()) return { ok: false, localOnly: true };
    try {
      const res = await fetch(this.apiUrl, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.status === 'success') {
        this.isCloudConnected = true;
        this.notifyStatus();
        return { ok: true, data: json.data };
      }
      throw new Error(json.message || 'Cloud error');
    } catch (err) {
      console.warn('Cloud POST error:', err);
      this.isCloudConnected = false;
      this.notifyStatus();
      return { ok: false, error: err.message };
    }
  }

  // -----------------------------
  // Operations: Questions, Settings, Sessions
  // -----------------------------
  async upsertQuestion(questionObj) {
    const list = this.getLocalQuestions();
    const q = { ...questionObj };
    if (!q.id) {
      q.id = `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    }
    const idx = list.findIndex((item) => item.id === q.id);
    if (idx >= 0) {
      list[idx] = q;
    } else {
      list.push(q);
    }
    this.saveLocalQuestions(list);
    const cloudRes = await this.postCloud({ action: 'saveQuestion', data: q });
    return { questions: list, cloudOk: cloudRes.ok, localOnly: cloudRes.localOnly };
  }

  async removeQuestion(questionId) {
    const list = this.getLocalQuestions().filter((q) => q.id !== questionId);
    this.saveLocalQuestions(list);
    const cloudRes = await this.postCloud({ action: 'deleteQuestion', id: questionId });
    return { questions: list, cloudOk: cloudRes.ok };
  }

  async resetToDefaultQuestions() {
    const defaults = JSON.parse(JSON.stringify(window.DEFAULT_QUESTIONS || []));
    this.saveLocalQuestions(defaults);
    const cloudRes = await this.postCloud({ action: 'resetQuestions', data: defaults });
    return { questions: defaults, cloudOk: cloudRes.ok };
  }

  async updateSettings(newSettings) {
    const merged = this.saveLocalSettings(newSettings);
    const cloudRes = await this.postCloud({ action: 'saveSettings', data: merged });
    return { settings: merged, cloudOk: cloudRes.ok };
  }

  async saveStudentSession(sessionObj) {
    this.upsertLocalSession(sessionObj);
    const cloudRes = await this.postCloud({ action: 'upsertSession', data: sessionObj });
    return { sessions: this.getLocalSessions(), cloudOk: cloudRes.ok, localOnly: cloudRes.localOnly };
  }

  async deleteStudentSession(sessionId) {
    const list = this.getLocalSessions().filter((s) => s.session_id !== sessionId);
    this.saveLocalSessions(list);
    const cloudRes = await this.postCloud({ action: 'deleteSession', session_id: sessionId });
    return { sessions: list, cloudOk: cloudRes.ok };
  }

  /**
   * ส่งออกผลคะแนนเป็นไฟล์ CSV (UTF-8 BOM เปิดใน Microsoft Excel ภาษาไทยไม่เพี้ยน 100%)
   */
  exportSessionsToCsv(sessions) {
    const headers = [
      'วันเวลาที่ส่ง',
      'ชั้นเรียน',
      'เลขที่',
      'ชื่อ-นามสกุล',
      'จำนวนเว็บที่ทำ',
      'คะแนนรวมที่ได้',
      'คะแนนเต็ม',
      'คิดเป็นร้อยละ (%)',
      '1.โดเมน (คะแนน)',
      '2.ผู้เขียน (คะแนน)',
      '3.วันที่ (คะแนน)',
      '4.แหล่งอ้างอิง (คะแนน)',
      '5.วัตถุประสงค์ (คะแนน)',
      'สถานะ',
      'สรุปรายเว็บไซต์'
    ];

    const escapeCsv = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = sessions.map((s) => {
      const items = Array.isArray(s.items) ? s.items : [];
      const doneCount = items.length;
      const maxScore = (s.target_count || doneCount || 1) * 5;
      const totalScore = items.reduce((acc, it) => acc + (Number(it.total_score) || 0), 0);
      const pct = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

      const sumBy = (key) => items.reduce((acc, it) => acc + (Number(it[key]) || 0), 0);
      const detailSummary = items
        .map((it, i) => `${i + 1}.${it.question_title}(${it.total_score}/5)`)
        .join(' | ');

      const dt = s.updated_at || s.created_at || '';
      let formattedDate = dt;
      if (dt) {
        try {
          formattedDate = new Date(dt).toLocaleString('th-TH');
        } catch (_) {}
      }

      return [
        formattedDate,
        s.student_class || '',
        s.student_number || '',
        s.student_name || '',
        `${doneCount}/${s.target_count || doneCount}`,
        totalScore,
        maxScore,
        `${pct}%`,
        sumBy('domain_score'),
        sumBy('author_score'),
        sumBy('date_score'),
        sumBy('source_score'),
        sumBy('purpose_score'),
        s.status === 'finished' ? 'จบภารกิจ' : 'ทำบางส่วน',
        detailSummary
      ].map(escapeCsv).join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `คะแนนประเมินเว็บไซต์_ป6_${dateTag}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

window.storageApi = new CredibilityStorageApi();

/**
 * app.js - ลอจิกหลักของเว็บแอป "นักสืบเว็บไซต์รุ่นจิ๋ว (ป.6)"
 */

(function () {
  // -----------------------------
  // State
  // -----------------------------
  let questions = [];
  let sessions = [];
  let settings = { questionsPerRound: 5, adminPin: '1234' };
  let adminAuthenticated = false;

  // Active Student Quiz State
  const ACTIVE_QUIZ_DRAFT_KEY = 'p6_pramern_active_quiz_draft_v1';

  let activeQuiz = {
    session: null,
    queue: [],
    currentIndex: 0,
    answers: { domain: '', author: '', date: '', source: '', purpose: '' },
    checkedCurrent: false,
    openedRealSite: false,
    warnedNotOpened: false
  };

  function saveActiveQuizDraft() {
    try {
      if (!activeQuiz.session || activeQuiz.session.status === 'finished') {
        sessionStorage.removeItem(ACTIVE_QUIZ_DRAFT_KEY);
        return;
      }
      const draft = {
        session: activeQuiz.session,
        queue: activeQuiz.queue,
        currentIndex: activeQuiz.currentIndex,
        answers: activeQuiz.answers,
        checkedCurrent: activeQuiz.checkedCurrent,
        openedRealSite: activeQuiz.openedRealSite
      };
      sessionStorage.setItem(ACTIVE_QUIZ_DRAFT_KEY, JSON.stringify(draft));
    } catch (_) {}
  }

  function loadActiveQuizDraft() {
    try {
      const raw = sessionStorage.getItem(ACTIVE_QUIZ_DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !parsed.session ||
        parsed.session.status === 'finished' ||
        !Array.isArray(parsed.queue) ||
        parsed.queue.length === 0
      ) {
        return null;
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function clearActiveQuizDraft() {
    try {
      sessionStorage.removeItem(ACTIVE_QUIZ_DRAFT_KEY);
    } catch (_) {}
  }

  const CRITERIA_META = [
    { key: 'domain', num: 1, label: '1. โดเมนเว็บไซต์', correctField: 'domain_correct_answer' },
    { key: 'author', num: 2, label: '2. ผู้เขียนบทความ', correctField: 'author_correct_answer' },
    { key: 'date', num: 3, label: '3. วันที่เผยแพร่', correctField: 'date_correct_answer' },
    { key: 'source', num: 4, label: '4. แหล่งอ้างอิง', correctField: 'source_correct_answer' },
    { key: 'purpose', num: 5, label: '5. วัตถุประสงค์', correctField: 'purpose_correct_answer' }
  ];

  const ANATOMY_SPOTS = {
    '1': {
      title: '① จุดสังเกตโดเมนเว็บไซต์ (แถบ URL ด้านบนสุด)',
      where: 'มองที่แถบที่อยู่ (Address Bar) ด้านบนสุดของหน้าต่างเบราว์เซอร์',
      detail: 'ดูตัวอักษรท้ายชื่อเว็บไซต์ เช่น <strong>.go.th / .ac.th = มาก</strong>, <strong>.or.th / .org = ปานกลาง</strong>, และ <strong>.com / .co.th / .co = น้อย</strong> รวมถึงเช็กตัวสะกดไม่ให้เป็นเว็บปลอมเลียนแบบ'
    },
    '2': {
      title: '② จุดสังเกตชื่อผู้เขียน หรือ หน่วยงานผู้จัดทำ',
      where: 'มักอยู่ใต้หัวข้อข่าวด้านบน หรือ ท้ายสุดของเนื้อหาบทความ',
      detail: 'ตรวจดูว่ามีชื่อ-นามสกุลผู้เขียน ตำแหน่ง ความเชี่ยวชาญ หรือชื่อฝ่าย/หน่วยงานผู้รับผิดชอบเนื้อหาชัดเจนหรือไม่'
    },
    '3': {
      title: '③ จุดสังเกตวันที่เผยแพร่ / อัปเดตข้อมูล',
      where: 'มักวางคู่กับชื่อผู้เขียนใต้พาดหัวข่าว หรือ ท้ายบทความ',
      detail: 'ดูวันเดือนปีที่ลงข้อมูล หากไม่เกิน <strong>2–3 ปี</strong> ถือว่า <strong>"ทันสมัย"</strong> แต่ถ้าเก่าเกิน 3 ปี หรือไม่ระบุวันที่เลย ให้ตอบ <strong>"ล้าสมัย"</strong>'
    },
    '4': {
      title: '④ จุดสังเกตแหล่งอ้างอิงที่มา (References)',
      where: 'เลื่อนลงไปดูบริเวณส่วนท้ายสุดของบทความ',
      detail: 'มองหาหัวข้อ <strong>"อ้างอิง / ที่มา / References"</strong> ว่าอ้างอิงจากงานวิจัยหรือหน่วยงานน่าเชื่อถือหรือไม่ (ปุ่มแชร์โซเชียลหรือแบนเนอร์โฆษณาไม่นับเป็นแหล่งอ้างอิง)'
    },
    '5': {
      title: '⑤ จุดวิเคราะห์วัตถุประสงค์ของเนื้อหา',
      where: 'อ่านเนื้อหาหลักตรงกลางหน้าเว็บและดูองค์ประกอบโดยรวม',
      detail: 'ถามตัวเองว่าเว็บนี้ทำขึ้นเพื่ออะไร? <strong>การค้าขาย</strong> (เน้นขายสินค้า/โปรโมชัน), <strong>การศึกษา</strong> (สอนความรู้เป็นลำดับขั้น), หรือ <strong>อื่น ๆ</strong> (แจ้งข่าวสาร ประชาสัมพันธ์ ท่องเที่ยว บันเทิง)'
    }
  };

  // -----------------------------
  // Utility Helpers
  // -----------------------------
  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str === null || str === undefined ? '' : String(str);
    return div.innerHTML;
  }

  let toastTimer = null;
  function showToast(msg, icon = '✓') {
    const el = document.getElementById('global-toast');
    const iconEl = document.getElementById('global-toast-icon');
    const msgEl = document.getElementById('global-toast-msg');
    if (!el || !iconEl || !msgEl) return;

    iconEl.textContent = icon;
    msgEl.textContent = msg;
    el.classList.remove('hidden');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 2800);
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getEffectiveRoundCount() {
    const totalAvailable = questions.length || 1;
    const configured = Number(settings.questionsPerRound) || 5;
    return Math.min(configured, totalAvailable);
  }

  function updateRoundCountDisplays() {
    const count = getEffectiveRoundCount();
    const regCount = document.getElementById('reg-round-count-label');
    const regMax = document.getElementById('reg-max-score-label');
    const qBadge = document.getElementById('admin-q-count-badge');
    const roundSelect = document.getElementById('setting-round-count');

    if (regCount) regCount.textContent = String(count);
    if (regMax) regMax.textContent = String(count * 5);
    if (qBadge) qBadge.textContent = String(questions.length);
    if (roundSelect) roundSelect.value = String(settings.questionsPerRound || 5);
  }

  // -----------------------------
  // Header Controls & Main Tabs
  // -----------------------------
  function initHeaderAndTabs() {
    const soundBtn = document.getElementById('btn-sound-toggle');
    const syncSoundLabel = () => {
      if (!soundBtn) return;
      soundBtn.textContent = window.soundFX.enabled ? '🔊 เสียง: เปิด' : '🔇 เสียง: ปิด';
    };
    syncSoundLabel();

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        window.soundFX.toggle();
        syncSoundLabel();
      });
    }

    window.storageApi.onStatusChange((mode) => {
      const pill = document.getElementById('db-status-pill');
      const txt = document.getElementById('db-status-text');
      if (!pill || !txt) return;

      pill.classList.remove('online', 'local');
      if (mode === 'cloud_online') {
        pill.classList.add('online');
        txt.textContent = 'Google Sheets: ออนไลน์';
      } else if (mode === 'cloud_error') {
        pill.classList.add('local');
        txt.textContent = 'ออฟไลน์ (สำรองในเครื่อง)';
      } else {
        pill.classList.add('local');
        txt.textContent = 'โหมดบันทึกในเครื่อง';
      }
    });

    document.querySelectorAll('[data-main-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.soundFX.playClick();
        switchMainTab(btn.getAttribute('data-main-tab'));
      });
    });

    document.querySelectorAll('.go-to-test-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.soundFX.playPop();
        switchMainTab('test');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function switchMainTab(tabName) {
    const views = {
      learn: document.getElementById('view-learn'),
      test: document.getElementById('view-test'),
      admin: document.getElementById('view-admin')
    };

    Object.keys(views).forEach((k) => {
      if (views[k]) {
        views[k].classList.toggle('hidden', k !== tabName);
      }
    });

    document.querySelectorAll('[data-main-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-main-tab') === tabName);
    });

    if (tabName === 'admin' && adminAuthenticated) {
      renderAdminScores();
      renderAdminQuestions();
    }
  }

  // -----------------------------
  // TAB 1: Interactive Anatomy Explorer
  // -----------------------------
  function initAnatomyExplorer() {
    const selectSpot = (spotId) => {
      const info = ANATOMY_SPOTS[spotId];
      if (!info) return;

      document.querySelectorAll('.demo-Spot').forEach((el) => {
        el.classList.toggle('active-spot', el.getAttribute('data-spot') === spotId);
      });
      document.querySelectorAll('[data-spot-btn]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-spot-btn') === spotId);
      });

      const box = document.getElementById('spot-inspector-content');
      if (box) {
        box.innerHTML = `
          <h3 style="font-size:1.06rem; color:#0F172A; margin-bottom:6px;">${info.title}</h3>
          <p style="font-size:0.86rem; color:#0369A1; font-weight:600; margin-bottom:8px;">📍 ตำแหน่งบนเว็บจริง: ${info.where}</p>
          <p style="font-size:0.9rem; color:#334155; line-height:1.55;">${info.detail}</p>
        `;
      }
    };

    document.querySelectorAll('.demo-Spot').forEach((el) => {
      el.addEventListener('click', () => {
        window.soundFX.playClick();
        selectSpot(el.getAttribute('data-spot'));
      });
    });

    document.querySelectorAll('[data-spot-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.soundFX.playClick();
        selectSpot(btn.getAttribute('data-spot-btn'));
      });
    });

    selectSpot('1');
  }

  // -----------------------------
  // TAB 2: Student Quiz & Simulated Browser
  // -----------------------------
  function showQuizSubView(stepName) {
    const map = {
      register: document.getElementById('quiz-step-register'),
      play: document.getElementById('quiz-step-play'),
      summary: document.getElementById('quiz-step-summary')
    };
    Object.keys(map).forEach((k) => {
      if (map[k]) map[k].classList.toggle('hidden', k !== stepName);
    });
  }

  function initStudentQuiz() {
    const startForm = document.getElementById('student-start-form');
    if (startForm) {
      startForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('student-name').value.trim();
        const cls = document.getElementById('student-class').value.trim();
        const num = document.getElementById('student-number').value.trim();

        if (!name || !cls || !num) {
          showToast('กรุณากรอกชื่อ เลือกห้อง และเลขที่ให้ครบก่อนนะครับ', '⚠️');
          return;
        }
        if (!questions.length) {
          showToast('ยังไม่มีโจทย์เว็บไซต์ในระบบ กรุณาแจ้งคุณครู', '⚠️');
          return;
        }

        const roundCount = getEffectiveRoundCount();
        const picked = shuffleArray(questions).slice(0, roundCount);
        const nowIso = new Date().toISOString();

        activeQuiz.session = {
          session_id: `ses_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          student_name: name,
          student_class: cls,
          student_number: num,
          target_count: roundCount,
          status: 'in_progress',
          created_at: nowIso,
          updated_at: nowIso,
          items: []
        };
        activeQuiz.queue = picked;
        activeQuiz.currentIndex = 0;
        activeQuiz.answers = { domain: '', author: '', date: '', source: '', purpose: '' };
        activeQuiz.checkedCurrent = false;
        activeQuiz.openedRealSite = false;
        activeQuiz.warnedNotOpened = false;

        window.soundFX.playPop();
        showQuizSubView('play');
        loadCurrentQuizWebsite();
        saveActiveQuizDraft();
      });
    }

    // Open Real Website Buttons
    const openRealSite = () => {
      const q = activeQuiz.queue[activeQuiz.currentIndex];
      if (!q || !q.website_url) return;
      const safeUrl = window.sanitizeHttpUrl(q.website_url);
      if (!safeUrl) {
        showToast('ลิงก์เว็บไซต์ไม่ถูกต้องหรือไม่ปลอดภัย', '⚠️');
        return;
      }
      window.soundFX.playOpenWeb();
      window.open(safeUrl, '_blank', 'noopener,noreferrer');

      activeQuiz.openedRealSite = true;
      activeQuiz.warnedNotOpened = false;
      const statusEl = document.getElementById('opened-site-status');
      const topBtn = document.getElementById('btn-open-real-top');
      if (statusEl) {
        statusEl.textContent = '✓ เปิดดูเว็บไซต์จริงแล้ว';
        statusEl.style.color = '#059669';
      }
      if (topBtn) {
        topBtn.classList.remove('pulse-cta');
      }
      saveActiveQuizDraft();
    };

    document.getElementById('btn-open-real-top')?.addEventListener('click', openRealSite);
    document.getElementById('btn-open-real-bar')?.addEventListener('click', openRealSite);

    document.getElementById('btn-copy-url')?.addEventListener('click', async () => {
      const q = activeQuiz.queue[activeQuiz.currentIndex];
      if (!q) return;
      try {
        await navigator.clipboard.writeText(q.website_url || '');
        window.soundFX.playClick();
        showToast('คัดลอกลิงก์ URL เรียบร้อยแล้ว!', '📋');
      } catch (_) {
        showToast('สามารถคลิกปุ่มเปิดเว็บจริงได้เลยครับ', 'ℹ️');
      }
    });

    // Option Pill Selection inside Simulated Browser Zones
    document.querySelectorAll('.choice-pills-group').forEach((group) => {
      const criterion = group.getAttribute('data-criterion');
      group.querySelectorAll('.choice-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          if (activeQuiz.checkedCurrent) return;
          const val = pill.getAttribute('data-value');
          activeQuiz.answers[criterion] = val;
          window.soundFX.playClick();

          group.querySelectorAll('.choice-pill').forEach((p) => {
            p.classList.toggle('selected', p === pill);
          });

          const zoneCard = document.getElementById(`zone-card-${criterion}`);
          if (zoneCard) zoneCard.classList.add('zone-answered');

          const badge = document.getElementById(`badge-status-${criterion}`);
          if (badge) {
            badge.textContent = `✓ เลือก "${val}"`;
            badge.style.color = '#059669';
          }

          updateChecklistJumpChips();
          saveActiveQuizDraft();
        });
      });
    });

    // Jump Chips at Bottom Bar
    document.querySelectorAll('.check-jump-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.getAttribute('data-jump');
        scrollToZone(key);
      });
    });

    // Check Answers Button
    document.getElementById('btn-submit-website')?.addEventListener('click', handleCheckCurrentWebsite);

    // Next Website Button
    document.getElementById('btn-next-website')?.addEventListener('click', () => {
      window.soundFX.playPop();
      if (activeQuiz.currentIndex + 1 < activeQuiz.queue.length) {
        activeQuiz.currentIndex += 1;
        loadCurrentQuizWebsite();
        saveActiveQuizDraft();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        finalizeStudentMission();
      }
    });

    // Early Finish Button
    document.getElementById('btn-quit-early')?.addEventListener('click', () => {
      if (!activeQuiz.session) return;
      if (activeQuiz.session.items.length === 0) {
        if (confirm('ยังไม่ได้ส่งคำตอบเลย ต้องการกลับไปหน้าลงทะเบียนใช่ไหมครับ?')) {
          clearActiveQuizDraft();
          showQuizSubView('register');
        }
        return;
      }
      if (confirm('ต้องการจบภารกิจตอนนี้และดูสรุปคะแนนเท่าที่ทำไปแล้วใช่ไหมครับ?')) {
        finalizeStudentMission();
      }
    });

    // Play Again / Back to Learn
    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      window.soundFX.playPop();
      showQuizSubView('register');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.getElementById('btn-back-to-learn')?.addEventListener('click', () => {
      window.soundFX.playClick();
      switchMainTab('learn');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function scrollToZone(criterionKey) {
    const card = document.getElementById(`zone-card-${criterionKey}`);
    if (!card) return;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.add('zone-flash');
    setTimeout(() => card.classList.remove('zone-flash'), 1200);
  }

  function updateChecklistJumpChips() {
    document.querySelectorAll('.check-jump-chip').forEach((chip) => {
      const key = chip.getAttribute('data-jump');
      chip.classList.toggle('answered', Boolean(activeQuiz.answers[key]));
    });
  }

  function renderMissionHeaderProgress() {
    const s = activeQuiz.session;
    if (!s) return;

    const total = activeQuiz.queue.length;
    const idx = activeQuiz.currentIndex;
    const earnedSoFar = s.items.reduce((acc, it) => acc + (Number(it.total_score) || 0), 0);

    const badge = document.getElementById('active-student-badge');
    const progText = document.getElementById('mission-progress-text');
    const liveScore = document.getElementById('mission-live-score');
    const dotsWrap = document.getElementById('mission-step-dots');

    if (badge) badge.textContent = `🕵️ ${s.student_name} (${s.student_class} เลขที่ ${s.student_number})`;
    if (progText) progText.textContent = `ภารกิจเว็บไซต์ที่ ${idx + 1} จาก ${total}`;
    if (liveScore) liveScore.textContent = `⭐ คะแนนสะสม: ${earnedSoFar} / ${total * 5}`;

    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const dot = document.createElement('span');
        dot.className = 'mission-step-dot';
        if (i < s.items.length) {
          dot.classList.add('done');
          dot.textContent = '✓';
        } else if (i === idx) {
          dot.classList.add('current');
          dot.textContent = String(i + 1);
        } else {
          dot.textContent = String(i + 1);
        }
        dotsWrap.appendChild(dot);
      }
    }
  }

  function applyGradedZoneVisuals(q, answers) {
    let siteTotal = 0;
    const scoresMap = {};

    CRITERIA_META.forEach((meta) => {
      const studentAns = answers[meta.key];
      const correctAns = q[meta.correctField];
      const isRight = studentAns === correctAns;
      const pt = isRight ? 1 : 0;
      scoresMap[`${meta.key}_score`] = pt;
      siteTotal += pt;

      const card = document.getElementById(`zone-card-${meta.key}`);
      if (card) {
        card.classList.remove('zone-answered');
        card.classList.add(isRight ? 'zone-correct' : 'zone-wrong');
      }

      const badge = document.getElementById(`badge-status-${meta.key}`);
      if (badge) {
        badge.textContent = isRight ? '✅ ถูกต้อง (+1 คะแนน)' : `❌ เฉลยคือ "${correctAns}"`;
        badge.style.color = isRight ? '#15803D' : '#BE123C';
      }

      document.querySelectorAll(`.choice-pills-group[data-criterion="${meta.key}"] .choice-pill`).forEach((pill) => {
        pill.classList.add('locked');
        const val = pill.getAttribute('data-value');
        if (val === correctAns) {
          pill.classList.add('correct-answer-highlight');
        } else if (val === studentAns && !isRight) {
          pill.classList.add('wrong-selected-highlight');
        }
      });

      const fb = document.getElementById(`feedback-${meta.key}`);
      if (fb) {
        const explanation = window.getCriterionExplanation(q, meta.key);
        fb.innerHTML = `
          <strong>${isRight ? '🎯 เยี่ยมมาก!' : `💡 จุดสังเกต (เฉลย: ${escHtml(correctAns)}):`}</strong>
          ${escHtml(explanation)}
        `;
        fb.classList.remove('hidden');
      }
    });

    return { siteTotal, scoresMap };
  }

  function loadCurrentQuizWebsite(options = {}) {
    const preserveDraft = Boolean(options && options.preserveDraft);
    const q = activeQuiz.queue[activeQuiz.currentIndex];
    if (!q) return;

    if (!preserveDraft) {
      activeQuiz.answers = { domain: '', author: '', date: '', source: '', purpose: '' };
      activeQuiz.checkedCurrent = false;
      activeQuiz.openedRealSite = false;
    }
    activeQuiz.warnedNotOpened = false;

    renderMissionHeaderProgress();

    // Reset or restore open-site indicator
    const statusEl = document.getElementById('opened-site-status');
    const topBtn = document.getElementById('btn-open-real-top');
    if (statusEl) {
      if (activeQuiz.openedRealSite) {
        statusEl.textContent = '✓ เปิดดูเว็บไซต์จริงแล้ว';
        statusEl.style.color = '#059669';
      } else {
        statusEl.textContent = '(กดเปิดดูเว็บจริงก่อนตอบนะ!)';
        statusEl.style.color = '#B45309';
      }
    }
    if (topBtn) {
      topBtn.classList.toggle('pulse-cta', !activeQuiz.openedRealSite);
    }

    // Render Simulated Browser URL & Titles
    const urlParts = window.parseUrlParts(q.website_url);
    const tabTitle = document.getElementById('sim-tab-title');
    const urlDisplay = document.getElementById('sim-url-bar-display');
    const siteBrand = document.getElementById('sim-site-brand');
    const headline = document.getElementById('sim-article-headline');

    if (tabTitle) tabTitle.textContent = q.question_title || 'เว็บไซต์ตัวอย่าง';
    if (headline) headline.textContent = q.question_title || 'บทความเว็บไซต์';
    if (siteBrand) {
      siteBrand.textContent = `${urlParts.hostBeforeTld}${urlParts.tld}`.toUpperCase();
    }

    if (urlDisplay) {
      urlDisplay.innerHTML = `
        <span>🔒</span>
        <span class="url-proto">${escHtml(urlParts.protocol)}</span><span class="url-host">${escHtml(urlParts.hostBeforeTld)}</span>${urlParts.tld ? `<span class="url-tld-badge" title="นามสกุลโดเมน">${escHtml(urlParts.tld)}</span>` : ''}<span class="url-path">${escHtml(urlParts.path)}</span>
      `;
    }

    // Reset all 5 zones
    CRITERIA_META.forEach(({ key }) => {
      const card = document.getElementById(`zone-card-${key}`);
      if (card) {
        card.classList.remove('zone-answered', 'zone-correct', 'zone-wrong', 'zone-flash');
      }
      const badge = document.getElementById(`badge-status-${key}`);
      if (badge) {
        badge.textContent = 'รอเลือกคำตอบ';
        badge.style.color = '#64748B';
      }
      const fb = document.getElementById(`feedback-${key}`);
      if (fb) {
        fb.classList.add('hidden');
        fb.innerHTML = '';
      }
      document.querySelectorAll(`.choice-pills-group[data-criterion="${key}"] .choice-pill`).forEach((pill) => {
        pill.classList.remove('selected', 'locked', 'correct-answer-highlight', 'wrong-selected-highlight');
      });
    });

    if (preserveDraft) {
      CRITERIA_META.forEach(({ key }) => {
        const val = activeQuiz.answers[key];
        if (!val) return;
        document.querySelectorAll(`.choice-pills-group[data-criterion="${key}"] .choice-pill`).forEach((pill) => {
          pill.classList.toggle('selected', pill.getAttribute('data-value') === val);
        });
        const card = document.getElementById(`zone-card-${key}`);
        if (card) card.classList.add('zone-answered');
        const badge = document.getElementById(`badge-status-${key}`);
        if (badge) {
          badge.textContent = `✓ เลือก "${val}"`;
          badge.style.color = '#059669';
        }
      });
    }

    updateChecklistJumpChips();

    const callout = document.getElementById('round-score-callout');
    const submitBtn = document.getElementById('btn-submit-website');
    const nextBtn = document.getElementById('btn-next-website');
    const nextLabel = document.getElementById('btn-next-website-label');

    if (preserveDraft && activeQuiz.checkedCurrent) {
      const { siteTotal } = applyGradedZoneVisuals(q, activeQuiz.answers);
      const isLast = activeQuiz.currentIndex + 1 >= activeQuiz.queue.length;
      if (callout) {
        callout.textContent = `🎉 เว็บนี้ได้ ${siteTotal} / 5 คะแนน!`;
        callout.classList.remove('hidden');
      }
      submitBtn?.classList.add('hidden');
      if (nextBtn && nextLabel) {
        nextLabel.textContent = isLast
          ? 'ดูใบสรุปผลเกียรติบัตรนักสืบ!'
          : `ไปเว็บไซต์ถัดไป (${activeQuiz.currentIndex + 2}/${activeQuiz.queue.length})`;
        nextBtn.classList.remove('hidden');
      }
    } else {
      if (callout) callout.classList.add('hidden');
      submitBtn?.classList.remove('hidden');
      nextBtn?.classList.add('hidden');
    }
  }

  function restoreActiveQuizIfAny() {
    const draft = loadActiveQuizDraft();
    if (!draft) return;

    const safeIdx = Math.min(Math.max(0, Number(draft.currentIndex) || 0), draft.queue.length - 1);
    activeQuiz.session = draft.session;
    activeQuiz.queue = draft.queue;
    activeQuiz.currentIndex = safeIdx;
    activeQuiz.answers = draft.answers || { domain: '', author: '', date: '', source: '', purpose: '' };
    activeQuiz.checkedCurrent = Boolean(draft.checkedCurrent);
    activeQuiz.openedRealSite = Boolean(draft.openedRealSite);
    activeQuiz.warnedNotOpened = false;

    switchMainTab('test');
    showQuizSubView('play');
    loadCurrentQuizWebsite({ preserveDraft: true });
    showToast('กู้คืนภารกิจที่ทำค้างไว้เรียบร้อยแล้วครับ', '🔄');
  }

  async function handleCheckCurrentWebsite() {
    if (activeQuiz.checkedCurrent) return;
    const q = activeQuiz.queue[activeQuiz.currentIndex];
    if (!q || !activeQuiz.session) return;

    // Verify all 5 answered
    for (const meta of CRITERIA_META) {
      if (!activeQuiz.answers[meta.key]) {
        window.soundFX.playClick();
        showToast(`ยังไม่ได้ตอบจุดที่ ${meta.num} (${meta.label}) ครับ`, '👆');
        scrollToZone(meta.key);
        return;
      }
    }

    // Gentle reminder if real site wasn't opened yet
    if (!activeQuiz.openedRealSite && !activeQuiz.warnedNotOpened) {
      activeQuiz.warnedNotOpened = true;
      window.soundFX.playClick();
      const topBtn = document.getElementById('btn-open-real-top');
      if (topBtn) {
        topBtn.classList.add('pulse-cta');
        topBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      showToast('แนะนำให้กดเปิดดูเว็บไซต์จริงก่อนส่งนะครับ (กดส่งอีกครั้งเพื่อยืนยัน)', '🌐');
      return;
    }

    activeQuiz.checkedCurrent = true;
    const { siteTotal, scoresMap } = applyGradedZoneVisuals(q, activeQuiz.answers);

    window.soundFX.playCheckResult(siteTotal);

    // Record item in session
    const itemRecord = {
      question_id: q.id,
      question_title: q.question_title,
      website_url: q.website_url,
      domain_student_answer: activeQuiz.answers.domain,
      author_student_answer: activeQuiz.answers.author,
      date_student_answer: activeQuiz.answers.date,
      source_student_answer: activeQuiz.answers.source,
      purpose_student_answer: activeQuiz.answers.purpose,
      domain_correct_answer: q.domain_correct_answer,
      author_correct_answer: q.author_correct_answer,
      date_correct_answer: q.date_correct_answer,
      source_correct_answer: q.source_correct_answer,
      purpose_correct_answer: q.purpose_correct_answer,
      ...scoresMap,
      total_score: siteTotal
    };

    activeQuiz.session.items.push(itemRecord);
    activeQuiz.session.updated_at = new Date().toISOString();

    const isLast = activeQuiz.currentIndex + 1 >= activeQuiz.queue.length;
    if (isLast) {
      activeQuiz.session.status = 'finished';
    }

    renderMissionHeaderProgress();

    const callout = document.getElementById('round-score-callout');
    if (callout) {
      callout.textContent = `🎉 เว็บนี้ได้ ${siteTotal} / 5 คะแนน!`;
      callout.classList.remove('hidden');
    }

    document.getElementById('btn-submit-website')?.classList.add('hidden');
    const nextBtn = document.getElementById('btn-next-website');
    const nextLabel = document.getElementById('btn-next-website-label');
    if (nextBtn && nextLabel) {
      nextLabel.textContent = isLast
        ? 'ดูใบสรุปผลเกียรติบัตรนักสืบ!'
        : `ไปเว็บไซต์ถัดไป (${activeQuiz.currentIndex + 2}/${activeQuiz.queue.length})`;
      nextBtn.classList.remove('hidden');
    }

    // Persist progress immediately (no lost progress even if tab closes!)
    saveActiveQuizDraft();
    const saveRes = await window.storageApi.saveStudentSession(activeQuiz.session);
    sessions = saveRes.sessions;
    showToast(`ตรวจเรียบร้อย! ได้ ${siteTotal}/5 คะแนน ลองอ่านคำอธิบายในแต่ละจุดดูนะ`, '✨');
  }

  async function finalizeStudentMission() {
    if (!activeQuiz.session) return;
    activeQuiz.session.status = 'finished';
    activeQuiz.session.updated_at = new Date().toISOString();
    clearActiveQuizDraft();

    const saveRes = await window.storageApi.saveStudentSession(activeQuiz.session);
    sessions = saveRes.sessions;

    window.soundFX.playFanfare();
    renderCertificateSummary(activeQuiz.session, saveRes);
    showQuizSubView('summary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCertificateSummary(s, saveRes) {
    const items = s.items || [];
    const doneCount = items.length;
    const skillDenom = Math.max(doneCount, 1);
    const targetCount = Number(s.target_count) || skillDenom;
    const maxScore = targetCount * 5;
    const totalScore = items.reduce((acc, it) => acc + (Number(it.total_score) || 0), 0);
    const pct = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

    let rankIcon = '🌱';
    let rankTitle = 'นักสืบเว็บไซต์ฝึกหัดไฟแรง!';
    let stars = '⭐⭐';
    if (pct >= 80) {
      rankIcon = '🏆';
      rankTitle = 'สุดยอดนักสืบเว็บไซต์ระดับตำนาน!';
      stars = '⭐⭐⭐⭐⭐';
    } else if (pct >= 65) {
      rankIcon = '🕵️';
      rankTitle = 'นักสืบเว็บไซต์มือโปรช่างสังเกต!';
      stars = '⭐⭐⭐⭐';
    } else if (pct >= 50) {
      rankIcon = '🔍';
      rankTitle = 'นักสืบเว็บไซต์ดาวรุ่ง!';
      stars = '⭐⭐⭐';
    }

    document.getElementById('cert-rank-icon').textContent = rankIcon;
    document.getElementById('cert-stars').textContent = stars;
    document.getElementById('cert-rank-title').textContent = rankTitle;
    const progressNote = doneCount < targetCount ? ` • ทำไป ${doneCount}/${targetCount} เว็บ` : '';
    document.getElementById('cert-student-info').textContent =
      `${s.student_name} • ชั้น ${s.student_class} เลขที่ ${s.student_number}${progressNote}`;
    document.getElementById('cert-total-score').textContent = `${totalScore} / ${maxScore} คะแนน (${pct}%)`;

    const syncEl = document.getElementById('cert-sync-status');
    if (syncEl) {
      if (saveRes && saveRes.cloudOk) {
        syncEl.textContent = '☁️ ส่งคะแนนไปยัง Google Sheets ของคุณครูเรียบร้อยแล้ว!';
        syncEl.style.color = '#059669';
      } else {
        syncEl.textContent = '💾 บันทึกผลคะแนนในเครื่องเรียบร้อยแล้ว';
        syncEl.style.color = '#0284C7';
      }
    }

    // Skill bars
    const skillWrap = document.getElementById('cert-skill-bars');
    if (skillWrap) {
      skillWrap.innerHTML = CRITERIA_META.map((m) => {
        const got = items.reduce((acc, it) => acc + (Number(it[`${m.key}_score`]) || 0), 0);
        const skillPct = Math.round((got / skillDenom) * 100);
        const barColor = skillPct >= 75 ? '#10B981' : skillPct >= 50 ? '#F59E0B' : '#F43F5E';
        return `
          <div class="skill-stat-item">
            <div style="display:flex; justify-content:space-between; font-size:0.88rem; font-weight:700;">
              <span>${escHtml(m.label)}</span>
              <span>${got}/${skillDenom} (${skillPct}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${skillPct}%; background:${barColor};"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Per-website summary list
    const itemsWrap = document.getElementById('cert-items-list');
    if (itemsWrap) {
      itemsWrap.innerHTML = items.map((it, idx) => `
        <div style="background:#F8FAFC; border:2px solid var(--border-ink); border-radius:14px; padding:12px 16px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
          <div>
            <div style="font-weight:700; font-size:0.95rem;">${idx + 1}. ${escHtml(it.question_title)}</div>
            <div style="font-size:0.8rem; color:#64748B;">${escHtml(it.website_url)}</div>
          </div>
          <span style="background:${it.total_score >= 4 ? '#DCFCE7' : '#FEF9C3'}; border:2px solid var(--border-ink); border-radius:99px; padding:4px 14px; font-weight:700; font-size:0.9rem;">
            ได้ ${it.total_score} / 5 คะแนน
          </span>
        </div>
      `).join('');
    }
  }

  // -----------------------------
  // TAB 3: Teacher Admin Dashboard
  // -----------------------------
  function initAdminDashboard() {
    const loginForm = document.getElementById('admin-login-form');
    const pinInput = document.getElementById('admin-pin-input');
    const errEl = document.getElementById('admin-login-err');

    loginForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = (pinInput.value || '').trim();
      const submitBtn = loginForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await window.storageApi.verifyAdminAndFetch(val);
        if (res.ok) {
          adminAuthenticated = true;
          questions = res.data.questions;
          sessions = res.data.sessions;
          settings = res.data.settings;
          updateRoundCountDisplays();

          pinInput.value = '';
          errEl?.classList.add('hidden');
          document.getElementById('admin-login-box')?.classList.add('hidden');
          document.getElementById('admin-panel-box')?.classList.remove('hidden');
          window.soundFX.playPop();
          renderAdminScores();
          renderAdminQuestions();
          syncCloudTabInputs();
          if (res.offlineFallback) {
            showToast('เข้าสู่ระบบด้วยข้อมูลในเครื่อง (เชื่อมต่อ Cloud ไม่สำเร็จ)', 'ℹ️');
          }
        } else {
          if (errEl) {
            errEl.textContent = res.message || 'รหัสผ่านไม่ถูกต้อง กรุณาลองอีกครั้ง';
            errEl.classList.remove('hidden');
          }
          showToast(res.message || 'รหัสผ่านไม่ถูกต้อง', '❌');
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    document.getElementById('btn-admin-logout')?.addEventListener('click', () => {
      adminAuthenticated = false;
      window.storageApi.clearActiveAdminPin();
      window.storageApi.clearCachedSessionsIfCloud();
      if (window.storageApi.hasApiUrl()) {
        sessions = [];
        const tbody = document.getElementById('admin-scores-tbody');
        if (tbody) tbody.innerHTML = '';
      }
      document.getElementById('admin-panel-box')?.classList.add('hidden');
      document.getElementById('admin-login-box')?.classList.remove('hidden');
    });

    // Admin Subtabs
    document.querySelectorAll('.admin-subtab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = btn.getAttribute('data-admin-sub');
        window.soundFX.playClick();
        document.querySelectorAll('.admin-subtab-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('btn-yellow', active);
          b.classList.toggle('btn-white', !active);
        });
        document.getElementById('admin-sub-scores')?.classList.toggle('hidden', sub !== 'scores');
        document.getElementById('admin-sub-questions')?.classList.toggle('hidden', sub !== 'questions');
        document.getElementById('admin-sub-cloud')?.classList.toggle('hidden', sub !== 'cloud');
      });
    });

    // Filters & CSV Export
    ['filter-class', 'filter-search', 'filter-sort'].forEach((id) => {
      const el = document.getElementById(id);
      el?.addEventListener('input', renderAdminScores);
      el?.addEventListener('change', renderAdminScores);
    });

    document.getElementById('btn-refresh-cloud')?.addEventListener('click', async () => {
      showToast('กำลังซิงก์ข้อมูลล่าสุด...', '🔄');
      if (adminAuthenticated && window.storageApi.activeAdminPin) {
        const res = await window.storageApi.verifyAdminAndFetch(window.storageApi.activeAdminPin);
        if (res.ok) {
          questions = res.data.questions;
          sessions = res.data.sessions;
          settings = res.data.settings;
          updateRoundCountDisplays();
          renderAdminScores();
          renderAdminQuestions();
          showToast(res.offlineFallback ? 'แสดงข้อมูลในเครื่อง (Cloud ไม่ตอบสนอง)' : 'อัปเดตข้อมูลล่าสุดเรียบร้อย!', res.offlineFallback ? 'ℹ️' : '✓');
          return;
        }
        if (res.unauthorized) {
          adminAuthenticated = false;
          window.storageApi.clearActiveAdminPin();
          document.getElementById('admin-panel-box')?.classList.add('hidden');
          document.getElementById('admin-login-box')?.classList.remove('hidden');
          showToast('รหัสผ่านครูหมดอายุหรือไม่ตรง กรุณาเข้าสู่ระบบใหม่', '⚠️');
          return;
        }
      }
      const data = await window.storageApi.syncInitialData();
      questions = data.questions;
      sessions = data.sessions;
      settings = data.settings;
      updateRoundCountDisplays();
      renderAdminScores();
      renderAdminQuestions();
      showToast('อัปเดตข้อมูลล่าสุดเรียบร้อย!', '✓');
    });

    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      const filtered = getFilteredSessions();
      if (!filtered.length) {
        showToast('ยังไม่มีข้อมูลคะแนนสำหรับส่งออก', 'ℹ️');
        return;
      }
      window.storageApi.exportSessionsToCsv(filtered);
      showToast('ดาวน์โหลดไฟล์คะแนน Excel (.csv) เรียบร้อย!', '📥');
    });

    // Setting: Questions per round
    document.getElementById('setting-round-count')?.addEventListener('change', async (e) => {
      const count = Number(e.target.value) || 5;
      const res = await window.storageApi.updateSettings({ questionsPerRound: count });
      settings = res.settings;
      updateRoundCountDisplays();
      const label = count >= 999 ? 'ตั้งค่าสุ่มทุกเว็บไซต์ในคลังแล้ว' : `ตั้งค่าสุ่มรอบละ ${count} เว็บไซต์แล้ว`;
      showToast(label, '✓');
    });

    // Question CRUD Form
    document.getElementById('admin-question-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const editId = document.getElementById('q-edit-id').value.trim();
      const existing = editId ? questions.find((x) => x.id === editId) : null;
      const rawUrl = document.getElementById('q-url-input').value.trim();
      const safeUrl = window.sanitizeHttpUrl(rawUrl);
      if (!safeUrl) {
        showToast('กรุณากรอก URL ที่ขึ้นต้นด้วย http:// หรือ https:// เท่านั้น', '⚠️');
        return;
      }

      const qObj = {
        id: editId || '',
        question_title: document.getElementById('q-title-input').value.trim(),
        website_url: safeUrl,
        domain_correct_answer: document.getElementById('q-ans-domain').value,
        author_correct_answer: document.getElementById('q-ans-author').value,
        date_correct_answer: document.getElementById('q-ans-date').value,
        source_correct_answer: document.getElementById('q-ans-source').value,
        purpose_correct_answer: document.getElementById('q-ans-purpose').value,
        notes: existing && existing.notes ? { ...existing.notes } : {}
      };

      if (existing) {
        CRITERIA_META.forEach((meta) => {
          if (existing[meta.correctField] !== qObj[meta.correctField]) {
            delete qObj.notes[meta.key];
          }
        });
      }

      const res = await window.storageApi.upsertQuestion(qObj);
      questions = res.questions;
      resetAdminQuestionForm();
      updateRoundCountDisplays();
      renderAdminQuestions();
      showToast(editId ? 'แก้ไขโจทย์เว็บไซต์เรียบร้อย!' : 'เพิ่มโจทย์เว็บไซต์ใหม่เรียบร้อย!', '💾');
    });

    document.getElementById('btn-q-cancel-edit')?.addEventListener('click', resetAdminQuestionForm);

    document.getElementById('btn-reset-default-q')?.addEventListener('click', async () => {
      if (!confirm('ต้องการรีเซ็ตคลังโจทย์กลับเป็น 10 เว็บไซต์ต้นฉบับใช่หรือไม่?')) return;
      const res = await window.storageApi.resetToDefaultQuestions();
      questions = res.questions;
      updateRoundCountDisplays();
      renderAdminQuestions();
      showToast('คืนค่าโจทย์มาตรฐานทั้ง 10 เว็บเรียบร้อย!', '♻️');
    });

    // Cloud & PIN Settings
    document.getElementById('btn-save-test-gas')?.addEventListener('click', async () => {
      const url = document.getElementById('gas-url-input').value.trim();
      const resultText = document.getElementById('gas-test-result');
      if (url && !window.storageApi.isValidGasUrl(url)) {
        if (resultText) {
          resultText.textContent = 'URL ต้องเป็นลิงก์ Google Apps Script Web App (https://script.google.com/macros/s/.../exec) เท่านั้น';
          resultText.style.color = '#E11D48';
        }
        return;
      }
      window.storageApi.setApiUrl(url);
      if (resultText) {
        resultText.textContent = 'กำลังทดสอบการเชื่อมต่อ...';
        resultText.style.color = '#0284C7';
      }
      const res = await window.storageApi.testConnection(url);
      if (resultText) {
        resultText.textContent = res.message;
        resultText.style.color = res.ok ? '#059669' : '#E11D48';
      }
      if (res.ok) {
        if (adminAuthenticated && window.storageApi.activeAdminPin) {
          const adminSync = await window.storageApi.verifyAdminAndFetch(window.storageApi.activeAdminPin);
          if (adminSync.ok) {
            questions = adminSync.data.questions;
            sessions = adminSync.data.sessions;
            settings = adminSync.data.settings;
            updateRoundCountDisplays();
            renderAdminScores();
            renderAdminQuestions();
            return;
          }
          if (adminSync.unauthorized) {
            adminAuthenticated = false;
            window.storageApi.clearActiveAdminPin();
            document.getElementById('admin-panel-box')?.classList.add('hidden');
            document.getElementById('admin-login-box')?.classList.remove('hidden');
            showToast('เชื่อมต่อชีตแล้ว กรุณาเข้าสู่ระบบด้วยรหัสผ่านครูของชีตนี้', '🔑');
            return;
          }
        }
        const synced = await window.storageApi.syncInitialData();
        questions = synced.questions;
        sessions = synced.sessions;
        settings = synced.settings;
        updateRoundCountDisplays();
        renderAdminScores();
        renderAdminQuestions();
      }
    });

    document.getElementById('btn-copy-share-link')?.addEventListener('click', async () => {
      if (!window.storageApi.hasApiUrl()) {
        showToast('กรุณาวางและบันทึก Web App URL ก่อนคัดลอกลิงก์ครับ', '⚠️');
        return;
      }
      const shareUrl = window.storageApi.getShareableStudentUrl();
      if (!shareUrl) {
        showToast('ใช้งานได้เมื่อเปิดเว็บบน http:// หรือ https:// (เช่น GitHub Pages)', 'ℹ️');
        return;
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        window.soundFX.playClick();
        showToast('คัดลอกลิงก์แจกนักเรียน (เชื่อมชีตอัตโนมัติ) เรียบร้อย!', '📋');
      } catch (_) {
        prompt('คัดลอกลิงก์นี้ไปแจกนักเรียน:', shareUrl);
      }
    });

    document.getElementById('btn-clear-gas')?.addEventListener('click', () => {
      window.storageApi.setApiUrl('');
      document.getElementById('gas-url-input').value = '';
      const resultText = document.getElementById('gas-test-result');
      if (resultText) {
        resultText.textContent = 'สลับเป็นโหมดบันทึกข้อมูลในเครื่องเรียบร้อย';
        resultText.style.color = '#64748B';
      }
    });

    document.getElementById('btn-save-pin')?.addEventListener('click', async () => {
      const newPin = document.getElementById('new-admin-pin').value.trim();
      if (!newPin) {
        showToast('กรุณากรอกรหัสผ่านใหม่ก่อนบันทึก', '⚠️');
        return;
      }
      const res = await window.storageApi.updateSettings({ adminPin: newPin });
      settings = res.settings;
      document.getElementById('new-admin-pin').value = '';
      showToast('เปลี่ยนรหัสผ่านครูเรียบร้อยแล้ว!', '🔑');
    });

    // Modal close
    const modal = document.getElementById('student-detail-modal');
    document.getElementById('btn-close-modal')?.addEventListener('click', () => {
      modal?.classList.add('hidden');
    });
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }

  function syncCloudTabInputs() {
    const gasInput = document.getElementById('gas-url-input');
    if (gasInput) gasInput.value = window.storageApi.getApiUrl();
  }

  function getFilteredSessions() {
    const clsFilter = document.getElementById('filter-class')?.value || 'ALL';
    const search = (document.getElementById('filter-search')?.value || '').trim().toLowerCase();
    const sortMode = document.getElementById('filter-sort')?.value || 'latest';

    let list = sessions.filter((s) => {
      if (clsFilter !== 'ALL' && s.student_class !== clsFilter) return false;
      if (search) {
        const hay = `${s.student_name || ''} ${s.student_number || ''} ${s.student_class || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortMode === 'class_num') {
        const cCmp = String(a.student_class || '').localeCompare(String(b.student_class || ''), 'th');
        if (cCmp !== 0) return cCmp;
        return (Number(a.student_number) || 999) - (Number(b.student_number) || 999);
      }
      if (sortMode === 'score_desc') {
        const sa = (a.items || []).reduce((acc, it) => acc + (Number(it.total_score) || 0), 0);
        const sb = (b.items || []).reduce((acc, it) => acc + (Number(it.total_score) || 0), 0);
        return sb - sa;
      }
      return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
    });

    return list;
  }

  function renderAdminScores() {
    const filtered = getFilteredSessions();
    const kpiGrid = document.getElementById('admin-kpi-grid');
    const tbody = document.getElementById('admin-scores-tbody');

    // Compute KPIs across filtered list
    const totalStudents = filtered.length;
    let allItems = [];
    filtered.forEach((s) => {
      if (Array.isArray(s.items)) allItems = allItems.concat(s.items);
    });

    const avgPct = allItems.length
      ? Math.round((allItems.reduce((sum, it) => sum + (Number(it.total_score) || 0), 0) / (allItems.length * 5)) * 100)
      : 0;

    let weakestText = '-';
    if (allItems.length > 0) {
      const stats = CRITERIA_META.map((m) => {
        const pct = Math.round(
          (allItems.reduce((sum, it) => sum + (Number(it[`${m.key}_score`]) || 0), 0) / allItems.length) * 100
        );
        return { label: m.label, pct };
      }).sort((a, b) => a.pct - b.pct);
      weakestText = `${stats[0].label} (${stats[0].pct}%)`;
    }

    if (kpiGrid) {
      kpiGrid.innerHTML = `
        <div class="kpi-card" style="background:#ECFDF5;">
          <div style="font-size:0.82rem; color:#065F46; font-weight:600;">จำนวนผู้ส่งคำตอบ</div>
          <div style="font-size:1.6rem; font-weight:700; color:#047857;">${totalStudents} คน</div>
        </div>
        <div class="kpi-card" style="background:#E0F2FE;">
          <div style="font-size:0.82rem; color:#075985; font-weight:600;">คะแนนเฉลี่ยรวม</div>
          <div style="font-size:1.6rem; font-weight:700; color:#0369A1;">${avgPct}%</div>
        </div>
        <div class="kpi-card" style="background:#FEF9C3;">
          <div style="font-size:0.82rem; color:#854D0E; font-weight:600;">ประเด็นที่ควรย้ำเพิ่ม</div>
          <div style="font-size:1rem; font-weight:700; color:#713F12; margin-top:4px;">${escHtml(weakestText)}</div>
        </div>
      `;
    }

    if (!tbody) return;
    if (!filtered.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center; padding:26px; color:#64748B;">
            ยังไม่มีข้อมูลผลคะแนนนักเรียนในเงื่อนไขที่เลือก
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = '';
    filtered.forEach((s) => {
      const items = Array.isArray(s.items) ? s.items : [];
      const done = items.length;
      const target = Number(s.target_count) || done || 5;
      const maxPts = target * 5;
      const gotPts = items.reduce((acc, it) => acc + (Number(it.total_score) || 0), 0);
      const pct = maxPts > 0 ? Math.round((gotPts / maxPts) * 100) : 0;

      let timeStr = '-';
      if (s.updated_at) {
        try {
          timeStr = new Date(s.updated_at).toLocaleString('th-TH', {
            dateStyle: 'short',
            timeStyle: 'short'
          });
        } catch (_) {}
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${escHtml(s.student_class)}</strong></td>
        <td>${escHtml(s.student_number)}</td>
        <td><strong>${escHtml(s.student_name)}</strong></td>
        <td>${done} / ${target} เว็บ</td>
        <td><strong>${gotPts} / ${maxPts}</strong></td>
        <td>
          <span style="padding:2px 10px; border-radius:99px; font-weight:700; font-size:0.82rem; background:${pct >= 70 ? '#DCFCE7' : pct >= 50 ? '#FEF9C3' : '#FFE4E6'};">
            ${pct}%
          </span>
        </td>
        <td style="font-size:0.82rem; color:#64748B;">${escHtml(timeStr)}</td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn-cartoon btn-blue btn-sm btn-inspect-row" style="margin-right:4px;">ดูรายข้อ</button>
          <button type="button" class="btn-cartoon btn-rose btn-sm btn-delete-row">ลบ</button>
        </td>
      `;

      tr.querySelector('.btn-inspect-row')?.addEventListener('click', () => openStudentDetailModal(s));

      let confirmDel = false;
      const delBtn = tr.querySelector('.btn-delete-row');
      delBtn?.addEventListener('click', async () => {
        if (!confirmDel) {
          confirmDel = true;
          delBtn.textContent = 'ยืนยันลบ?';
          setTimeout(() => {
            confirmDel = false;
            if (delBtn.isConnected) delBtn.textContent = 'ลบ';
          }, 2500);
          return;
        }
        delBtn.disabled = true;
        const res = await window.storageApi.deleteStudentSession(s.session_id);
        sessions = res.sessions;
        renderAdminScores();
        showToast('ลบข้อมูลผลคะแนนเรียบร้อยแล้ว', '🗑️');
      });

      tbody.appendChild(tr);
    });
  }

  function openStudentDetailModal(s) {
    const modal = document.getElementById('student-detail-modal');
    const title = document.getElementById('modal-student-title');
    const body = document.getElementById('modal-student-body');
    if (!modal || !title || !body) return;

    title.textContent = `🕵️ ${s.student_name} (${s.student_class} เลขที่ ${s.student_number})`;
    const items = Array.isArray(s.items) ? s.items : [];

    body.innerHTML = items.map((it, idx) => {
      const rows = [
        ['1. โดเมน', it.domain_student_answer, it.domain_correct_answer, it.domain_score],
        ['2. ผู้เขียน', it.author_student_answer, it.author_correct_answer, it.author_score],
        ['3. วันที่', it.date_student_answer, it.date_correct_answer, it.date_score],
        ['4. แหล่งอ้างอิง', it.source_student_answer, it.source_correct_answer, it.source_score],
        ['5. วัตถุประสงค์', it.purpose_student_answer, it.purpose_correct_answer, it.purpose_score]
      ];
      return `
        <div style="border:2px solid var(--border-ink); border-radius:14px; padding:14px; background:#F8FAFC;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px;">
            <strong>ชุดที่ ${idx + 1}: ${escHtml(it.question_title)}</strong>
            <span style="background:#FEF08A; border:1.5px solid var(--border-ink); border-radius:99px; padding:2px 10px; font-weight:700; font-size:0.84rem;">
              ${it.total_score} / 5 คะแนน
            </span>
          </div>
          <div style="font-size:0.85rem; display:flex; flex-direction:column; gap:4px;">
            ${rows.map(([label, sAns, cAns, sc]) => `
              <div>
                ${sc ? '✅' : '❌'} <strong>${label}:</strong>
                นักเรียนตอบ "${escHtml(sAns)}"
                ${sc ? '' : `<span style="color:#BE123C;">(เฉลย: "${escHtml(cAns)}")</span>`}
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    modal.classList.remove('hidden');
  }

  function resetAdminQuestionForm() {
    document.getElementById('admin-question-form')?.reset();
    document.getElementById('q-edit-id').value = '';
    document.getElementById('q-form-heading').textContent = '➕ เพิ่มเว็บไซต์โจทย์ใหม่';
    document.getElementById('btn-q-cancel-edit')?.classList.add('hidden');
  }

  function renderAdminQuestions() {
    const wrap = document.getElementById('admin-questions-list');
    if (!wrap) return;

    if (!questions.length) {
      wrap.innerHTML = '<p style="color:#64748B;">ยังไม่มีเว็บไซต์ในคลัง กรุณาเพิ่มด้านบน หรือกดรีเซ็ตกลับเป็น 10 เว็บมาตรฐาน</p>';
      return;
    }

    wrap.innerHTML = '';
    questions.forEach((q, idx) => {
      const card = document.createElement('div');
      card.style = 'background:#FFFFFF; border:2px solid var(--border-ink); border-radius:14px; padding:13px 16px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px;';
      const safeHref = window.sanitizeHttpUrl(q.website_url);
      const openLinkHtml = safeHref
        ? `<a href="${escHtml(safeHref)}" target="_blank" rel="noopener noreferrer" class="btn-cartoon btn-white btn-sm">🌐 เปิดเว็บ</a>`
        : `<button type="button" class="btn-cartoon btn-white btn-sm" disabled title="URL ไม่ถูกต้อง">🌐 ลิงก์เสีย</button>`;

      card.innerHTML = `
        <div style="flex:1; min-width:240px;">
          <div style="font-weight:700; font-size:0.98rem;">${idx + 1}. ${escHtml(q.question_title)}</div>
          <div style="font-size:0.82rem; color:#0284C7; word-break:break-all; margin:2px 0 6px;">${escHtml(q.website_url)}</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; font-size:0.78rem;">
            <span style="background:#E0F2FE; padding:2px 8px; border-radius:99px; border:1px solid #7DD3FC;">1.โดเมน: <strong>${escHtml(q.domain_correct_answer)}</strong></span>
            <span style="background:#F3E8FF; padding:2px 8px; border-radius:99px; border:1px solid #D8B4FE;">2.ผู้เขียน: <strong>${escHtml(q.author_correct_answer)}</strong></span>
            <span style="background:#FEF3C7; padding:2px 8px; border-radius:99px; border:1px solid #FCD34D;">3.วันที่: <strong>${escHtml(q.date_correct_answer)}</strong></span>
            <span style="background:#DCFCE7; padding:2px 8px; border-radius:99px; border:1px solid #86EFAC;">4.อ้างอิง: <strong>${escHtml(q.source_correct_answer)}</strong></span>
            <span style="background:#FFE4E6; padding:2px 8px; border-radius:99px; border:1px solid #FDA4AF;">5.วัตถุประสงค์: <strong>${escHtml(q.purpose_correct_answer)}</strong></span>
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${openLinkHtml}
          <button type="button" class="btn-cartoon btn-yellow btn-sm btn-edit-q">แก้ไข</button>
          <button type="button" class="btn-cartoon btn-rose btn-sm btn-del-q">ลบ</button>
        </div>
      `;

      card.querySelector('.btn-edit-q')?.addEventListener('click', () => {
        document.getElementById('q-edit-id').value = q.id;
        document.getElementById('q-title-input').value = q.question_title || '';
        document.getElementById('q-url-input').value = q.website_url || '';
        document.getElementById('q-ans-domain').value = q.domain_correct_answer || 'น้อย';
        document.getElementById('q-ans-author').value = q.author_correct_answer || 'มี';
        document.getElementById('q-ans-date').value = q.date_correct_answer || 'ทันสมัย';
        document.getElementById('q-ans-source').value = q.source_correct_answer || 'มี';
        document.getElementById('q-ans-purpose').value = q.purpose_correct_answer || 'อื่น ๆ';
        document.getElementById('q-form-heading').textContent = `✏️ แก้ไขโจทย์: ${q.question_title}`;
        document.getElementById('btn-q-cancel-edit')?.classList.remove('hidden');
        document.getElementById('admin-question-form')?.scrollIntoView({ behavior: 'smooth' });
      });

      let confirmQDel = false;
      const delBtn = card.querySelector('.btn-del-q');
      delBtn?.addEventListener('click', async () => {
        if (!confirmQDel) {
          confirmQDel = true;
          delBtn.textContent = 'ยืนยันลบ?';
          setTimeout(() => {
            confirmQDel = false;
            if (delBtn.isConnected) delBtn.textContent = 'ลบ';
          }, 2500);
          return;
        }
        delBtn.disabled = true;
        const res = await window.storageApi.removeQuestion(q.id);
        questions = res.questions;
        updateRoundCountDisplays();
        renderAdminQuestions();
        showToast('ลบโจทย์เว็บไซต์เรียบร้อยแล้ว', '🗑️');
      });

      wrap.appendChild(card);
    });
  }

  // -----------------------------
  // Bootstrap App
  // -----------------------------
  async function boot() {
    initHeaderAndTabs();
    initAnatomyExplorer();
    initStudentQuiz();
    initAdminDashboard();

    const initial = await window.storageApi.syncInitialData();
    questions = initial.questions;
    sessions = initial.sessions;
    settings = initial.settings;
    updateRoundCountDisplays();
    restoreActiveQuizIfAny();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();

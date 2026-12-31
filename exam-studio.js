/**
 * TPS Smart Check — Custom Exam & Answer Sheet Studio (exam-studio.js)
 * ระบบออกแบบข้อสอบและกระดาษคำตอบแบบกำหนดเองอิสระ:
 * - แบ่งหลายตอนอิสระ (ผสมปรนัย 2–8 ตัวเลือก + ข้อสอบฝนตัวเลข 0–9 ทศนิยม)
 * - ข้อสอบหลายชุด (Set A / B / C / D) พร้อมสลับแท็บตั้งเฉลยและสแกนแยกชุดอัตโนมัติ
 * - เกณฑ์คะแนนข้อเขียนหลายพาร์ท + พิมพ์ช่องวงกลมฝนคะแนนสำหรับครูบนกระดาษคำตอบ
 * - เลือกรูปแบบรหัสนักเรียน (เลขที่ 2 หลัก / รหัสประจำตัว 5 หลัก / ทั้งคู่ / QR รายคน)
 * - รองรับกระดาษ A4 (หัวมาตรฐาน รร.ตากพิทยาคม & หัวกะทัดรัด Compact), A5 ครึ่งแผ่น (2 ใบ/หน้า), และ A6 การ์ดสอบย่อย (4 ใบ/หน้า)
 * - Live Preview ดูตัวอย่างกระดาษจริงแบบเรียลไทม์ + บันทึกแม่แบบส่วนตัว + วิเคราะห์ผลตามตอนและตัวชี้วัด (Blueprint Analytics)
 */

const STUDIO_CHOICE_OPTIONS = [
  ['eng4', '4 ตัวเลือก (A B C D)'],
  ['thai4', '4 ตัวเลือก (ก ข ค ง)'],
  ['num4', '4 ตัวเลือก (1 2 3 4)'],
  ['eng5', '5 ตัวเลือก (A B C D E)'],
  ['thai5', '5 ตัวเลือก (ก ข ค ง จ)'],
  ['num5', '5 ตัวเลือก (1 2 3 4 5)'],
  ['tf_en', '2 ตัวเลือก (T / F)'],
  ['tf_th', '2 ตัวเลือก (ถูก / ผิด)'],
  ['eng3', '3 ตัวเลือก (A B C)'],
  ['thai3', '3 ตัวเลือก (ก ข ค)'],
  ['num3', '3 ตัวเลือก (1 2 3)'],
  ['eng6', '6 ตัวเลือก (A – F)'],
  ['thai6', '6 ตัวเลือก (ก – ฉ)'],
  ['eng8', '8 ตัวเลือก จับคู่ (A – H)']
];

const SET_CODES = ['A', 'B', 'C', 'D'];
let studioPreviewTimer = null;
let studioPreviewTicket = 0;

function createDefaultStudioConfig(baseExam) {
  const qCount = Math.min(120, Math.max(1, Number(baseExam?.questionCount) || 30));
  const cType = baseExam?.choiceType || 'eng4';
  const pts = Number(baseExam?.defaultPoints ?? 1);
  return {
    enabled: true,
    headerStyle: 'tak_official',
    idMode: 'roll2',
    setCount: 1,
    rowsPerCol: 0,
    showSectionHeadersInGrid: true,
    showProctorBox: true,
    showCourseCodeBox: true,
    showInstructions: true,
    rubricOnSheet: false,
    rubrics: [],
    sections: [
      {
        id: 'sec_1',
        title: 'ตอนที่ 1: ปรนัย',
        topic: '',
        kind: 'choice',
        choiceType: cType,
        count: qCount,
        digits: 3,
        decDigits: 0,
        pts: pts
      }
    ],
    setKeys: {}
  };
}

function getQuestionChoiceLabels(examCfg, qIdx) {
  if (!examCfg) return CHOICE_LABELS_MAP.eng4;
  if (basic35(examCfg)) {
    const base = getChoiceLabels(examCfg.choiceType);
    return qIdx < 30 ? base.slice(0, 4) : base;
  }
  const rq = examCfg.questions && examCfg.questions[qIdx];
  if (rq && rq.kind === 'numeric') return ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const cType = (rq && rq.choiceType) || examCfg.choiceType || 'eng4';
  return getChoiceLabels(cType);
}

function persistStudioMetaLocal(exam) {
  if (!exam || !exam.id) return;
  if (exam.studio && exam.studio.enabled) {
    safeStorageSet('tps_studio_meta:' + exam.id, JSON.stringify({
      updatedMs: exam.updatedMs || Date.now(),
      paperMode: exam.paperMode,
      studio: exam.studio,
      questions: exam.questions
    }));
  } else {
    safeStorageRemove('tps_studio_meta:' + exam.id);
  }
}

function restoreStudioMetaLocal(exam) {
  if (!exam || !exam.id) return exam;
  if (exam.studio && exam.studio.enabled) return exam;
  try {
    const raw = safeStorageGet('tps_studio_meta:' + exam.id, '');
    if (!raw) return exam;
    const cached = JSON.parse(raw);
    if (cached && cached.studio && cached.studio.enabled) {
      exam.studio = cached.studio;
      if (cached.paperMode) exam.paperMode = cached.paperMode;
      if (Array.isArray(cached.questions) && cached.questions.length === exam.questionCount) {
        exam.questions = exam.questions.map((q, idx) => Object.assign({}, cached.questions[idx], q, {
          kind: cached.questions[idx].kind,
          choiceType: cached.questions[idx].choiceType,
          choiceCount: cached.questions[idx].choiceCount,
          digits: cached.questions[idx].digits,
          decDigits: cached.questions[idx].decDigits,
          ansText: cached.questions[idx].ansText,
          sectionId: cached.questions[idx].sectionId,
          topic: cached.questions[idx].topic,
          ans: (q.ans && q.ans.length) ? q.ans : (cached.questions[idx].ans || [])
        }));
      }
    }
  } catch (_) {}
  return exam;
}

function ensureStudioObject(ex, enableByDefault = false) {
  if (!ex) return null;
  if (!ex.studio || typeof ex.studio !== 'object') {
    const def = createDefaultStudioConfig(ex);
    def.enabled = Boolean(enableByDefault);
    ex.studio = def;
  }
  const st = ex.studio;
  if (!Array.isArray(st.sections) || !st.sections.length) {
    st.sections = createDefaultStudioConfig(ex).sections;
  }
  if (!Array.isArray(st.rubrics)) st.rubrics = [];
  if (!st.setKeys || typeof st.setKeys !== 'object') st.setKeys = {};
  st.setCount = Math.min(4, Math.max(1, Number(st.setCount) || 1));
  st.idMode = ['roll2', 'sid5', 'roll2_sid5', 'qr_only'].includes(st.idMode) ? st.idMode : 'roll2';
  st.headerStyle = st.headerStyle === 'compact' ? 'compact' : 'tak_official';
  st.rowsPerCol = [0, 10, 15, 20, 25, 30].includes(Number(st.rowsPerCol)) ? Number(st.rowsPerCol) : 0;
  return st;
}

function rebuildQuestionsFromStudioSections(ex) {
  const st = ensureStudioObject(ex);
  if (!st || !st.enabled) return;

  // Enforce paperMode constraints gently
  const hasNumeric = st.sections.some(sec => sec.kind === 'numeric');
  const maxSecChoices = st.sections.reduce((m, sec) => sec.kind === 'choice' ? Math.max(m, getChoiceLabels(sec.choiceType).length) : m, 4);
  if (hasNumeric && ex.paperMode !== 'tak_evalbee') {
    ex.paperMode = 'tak_evalbee';
    const pmSel = document.getElementById('omrPaperModeSelect');
    if (pmSel) pmSel.value = 'tak_evalbee';
    showToast('ตอนข้อสอบแบบฝนตัวเลข (0–9) ใช้พื้นที่แนวตั้ง ระบบปรับเป็นกระดาษ A4 อัตโนมัติ', 'warning');
  } else if (ex.paperMode === 'quiz_4up' && maxSecChoices > 5) {
    ex.paperMode = 'a5_2up';
    const pmSel = document.getElementById('omrPaperModeSelect');
    if (pmSel) pmSel.value = 'a5_2up';
    showToast('ตัวเลือกมากกว่า 5 ตัวเลือก ระบบปรับเป็นกระดาษ A5/A4 เพื่อให้วงกลมไม่เบียดกัน', 'warning');
  }

  const maxAllowedQ = ex.paperMode === 'quiz_4up' ? 20 : (ex.paperMode === 'a5_2up' ? 35 : 120);
  let runningTotal = 0;
  st.sections.forEach(sec => {
    sec.count = Math.max(1, Math.floor(Number(sec.count) || 1));
    if (runningTotal + sec.count > maxAllowedQ) {
      sec.count = Math.max(1, maxAllowedQ - runningTotal);
    }
    runningTotal += sec.count;
  });
  if (runningTotal > maxAllowedQ) {
    // Trim trailing sections if needed
    let acc = 0;
    st.sections = st.sections.filter(sec => {
      if (acc >= maxAllowedQ) return false;
      if (acc + sec.count > maxAllowedQ) sec.count = maxAllowedQ - acc;
      acc += sec.count;
      return sec.count > 0;
    });
  }

  const oldQs = Array.isArray(ex.questions) ? ex.questions : [];
  const nextQs = [];
  let cursor = 0;

  st.sections.forEach((sec, sIdx) => {
    sec.id = sec.id || ('sec_' + (sIdx + 1));
    const kind = sec.kind === 'numeric' ? 'numeric' : 'choice';
    const cType = sec.choiceType || ex.choiceType || 'eng4';
    const cCount = getChoiceLabels(cType).length;
    const digits = Math.min(4, Math.max(1, Math.floor(Number(sec.digits) || 3)));
    const decDigits = Math.min(2, Math.max(0, Math.floor(Number(sec.decDigits) || 0)));
    const pts = Math.max(0, Number(sec.pts ?? ex.defaultPoints ?? 1));

    for (let i = 0; i < sec.count; i++) {
      const prev = oldQs[cursor] || {};
      if (kind === 'numeric') {
        const bound = (digits + decDigits) * 10;
        const ansText = prev.kind === 'numeric' && prev.ansText !== undefined ? String(prev.ansText) : '';
        const encoded = ansText !== ''
          ? encodeNumericAnswerText(ansText, digits, decDigits)
          : (Array.isArray(prev.ans) && prev.kind === 'numeric' ? prev.ans.filter(n => n >= 0 && n < bound) : []);
        nextQs.push({
          kind: 'numeric',
          digits,
          decDigits,
          ansText: ansText || decodeNumericAnswerArray(encoded, digits, decDigits),
          ans: encoded,
          pts: prev.sectionId === sec.id && prev.pts !== undefined ? Number(prev.pts) : pts,
          free: Boolean(prev.free),
          sectionId: sec.id,
          topic: sec.topic || ''
        });
      } else {
        const validAns = Array.isArray(prev.ans) && prev.kind !== 'numeric'
          ? prev.ans.filter(c => Number.isInteger(c) && c >= 0 && c < cCount)
          : [0];
        nextQs.push({
          kind: 'choice',
          choiceType: cType,
          choiceCount: cCount,
          ans: validAns,
          pts: prev.sectionId === sec.id && prev.pts !== undefined ? Number(prev.pts) : pts,
          free: Boolean(prev.free),
          sectionId: sec.id,
          topic: sec.topic || ''
        });
      }
      cursor++;
    }
  });

  ex.questions = nextQs;
  ex.questionCount = nextQs.length;
  const firstChoiceSec = st.sections.find(s => s.kind !== 'numeric');
  if (firstChoiceSec) ex.choiceType = firstChoiceSec.choiceType;
  const maxBound = nextQs.reduce((m, q) => {
    const b = q.kind === 'numeric' ? (q.digits + q.decDigits) * 10 : (q.choiceCount || 4);
    return Math.max(m, b);
  }, 4);
  ex.choiceCount = maxBound;

  // Normalize extra Set keys (B, C, D)
  SET_CODES.slice(1).forEach(code => {
    if (SET_CODES.indexOf(code) >= st.setCount) {
      delete st.setKeys[code];
      return;
    }
    const curSet = Array.isArray(st.setKeys[code]) ? st.setKeys[code] : [];
    st.setKeys[code] = nextQs.map((q, idx) => {
      const bound = q.kind === 'numeric' ? (q.digits + q.decDigits) * 10 : (q.choiceCount || 4);
      const existing = Array.isArray(curSet[idx]) ? curSet[idx].filter(n => Number.isInteger(n) && n >= 0 && n < bound) : null;
      return existing && existing.length ? existing : [...(q.ans || [])];
    });
  });

  // Sync rubrics sum if rubrics exist
  if (ex.hasSubjective && st.rubrics.length > 0) {
    const sumRub = st.rubrics.reduce((s, r) => s + Math.max(0, Number(r.max) || 0), 0);
    if (sumRub > 0) {
      ex.subjectiveMax = Number(sumRub.toFixed(2));
      const subjInp = document.getElementById('omrSubjMaxInput');
      if (subjInp) subjInp.value = ex.subjectiveMax;
    }
  }
}

// ============================================================================
// 1. STUDIO UI CONTROLLER & TEMPLATES
// ============================================================================

function setOmrStudioMode(enable) {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, enable);
  if (enable && !st.enabled) {
    // Convert existing single-section questions into section 1 cleanly
    st.enabled = true;
    st.sections = [{
      id: 'sec_1',
      title: 'ตอนที่ 1: ปรนัย',
      topic: '',
      kind: 'choice',
      choiceType: ex.choiceType || 'eng4',
      count: ex.questionCount || 30,
      digits: 3,
      decDigits: 0,
      pts: ex.defaultPoints ?? 1
    }];
  } else if (!enable) {
    st.enabled = false;
  }
  populateOmrSetupForm(ex);
  onOmrFormChange();
}

function renderStudioModeUI(ex) {
  const st = ensureStudioObject(ex, false);
  const isStudio = Boolean(st && st.enabled);

  const bStudio = document.getElementById('omrModeBtnStudio');
  const bQuick = document.getElementById('omrModeBtnQuick');
  if (bStudio) bStudio.classList.toggle('active', isStudio);
  if (bQuick) bQuick.classList.toggle('active', !isStudio);

  const quickBox = document.getElementById('omrQuickSingleBox');
  const secCard = document.getElementById('omrStudioSectionsCard');
  const layCard = document.getElementById('omrStudioLayoutCard');
  const tplBar = document.getElementById('omrStudioTemplatesBar');
  if (quickBox) {
    quickBox.classList.toggle('hidden', isStudio);
    quickBox.style.display = isStudio ? 'none' : 'grid';
  }
  if (secCard) secCard.classList.toggle('hidden', !isStudio);
  if (layCard) layCard.classList.toggle('hidden', !isStudio);
  if (tplBar) tplBar.classList.toggle('hidden', !isStudio);

  if (isStudio) {
    document.getElementById('omrStudioIdModeSelect').value = st.idMode || 'roll2';
    document.getElementById('omrStudioSetCountSelect').value = String(st.setCount || 1);
    document.getElementById('omrHeaderStyleSelect').value = st.headerStyle || 'tak_official';
    document.getElementById('omrStudioRowsPerColSelect').value = String(st.rowsPerCol || 0);
    document.getElementById('omrShowSecHdrCheck').checked = st.showSectionHeadersInGrid !== false;
    document.getElementById('omrShowInstCheck').checked = st.showInstructions !== false;
    document.getElementById('omrRubricOnSheetCheck').checked = Boolean(st.rubricOnSheet);

    const isA4 = ex.paperMode === 'tak_evalbee';
    const a4Opts = document.getElementById('omrStudioA4LayoutOpts');
    const instWrap = document.getElementById('omrShowInstWrap');
    if (a4Opts) a4Opts.style.display = isA4 ? 'grid' : 'none';
    if (instWrap) instWrap.style.display = (isA4 && st.headerStyle !== 'compact') ? 'inline-flex' : 'none';

    renderStudioSectionsList(ex);
    renderStudioRubricsList(ex);
    refreshSavedStudioTemplatesDropdown();
  }
  scheduleStudioLivePreview();
}

function onOmrStudioLayoutChange() {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  st.enabled = true;
  st.idMode = document.getElementById('omrStudioIdModeSelect').value || 'roll2';
  st.setCount = Math.min(4, Math.max(1, Number(document.getElementById('omrStudioSetCountSelect').value) || 1));
  st.headerStyle = document.getElementById('omrHeaderStyleSelect').value === 'compact' ? 'compact' : 'tak_official';
  st.rowsPerCol = Number(document.getElementById('omrStudioRowsPerColSelect').value) || 0;
  st.showSectionHeadersInGrid = document.getElementById('omrShowSecHdrCheck').checked;
  st.showInstructions = document.getElementById('omrShowInstCheck').checked;
  st.rubricOnSheet = document.getElementById('omrRubricOnSheetCheck').checked;

  if (!SET_CODES.slice(0, st.setCount).includes(OMR_STATE.editingSet)) {
    OMR_STATE.editingSet = 'A';
  }
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
}

function renderStudioSectionsList(ex) {
  const wrap = document.getElementById('omrStudioSectionsList');
  const sumEl = document.getElementById('omrStudioSecSummary');
  if (!wrap || !ex) return;
  const st = ensureStudioObject(ex, true);

  let qCursor = 1;
  let totalPts = 0;
  st.sections.forEach(sec => { totalPts += (Number(sec.count) || 0) * (Number(sec.pts) || 0); });
  if (sumEl) {
    const scaleTxt = Number(ex.scaleObjTo) > 0 ? ` → แปลงสุทธิ ${ex.scaleObjTo} คะแนน` : '';
    sumEl.textContent = `${st.sections.length} ตอน • รวม ${ex.questionCount} ข้อ • คะแนนดิบ ${Number(totalPts.toFixed(2))} คะแนน${scaleTxt}`;
  }

  wrap.innerHTML = st.sections.map((sec, idx) => {
    const qStart = qCursor;
    const qEnd = qCursor + sec.count - 1;
    qCursor = qEnd + 1;
    const isNum = sec.kind === 'numeric';
    const choiceOptsHtml = STUDIO_CHOICE_OPTIONS.map(([val, lbl]) =>
      `<option value="${val}" ${sec.choiceType === val ? 'selected' : ''}>${escapeHtml(lbl)}</option>`
    ).join('');

    return `
      <div class="studio-sec-item">
        <div class="studio-sec-head">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="badge badge-primary">ข้อ ${qStart}${qEnd > qStart ? `–${qEnd}` : ''}</span>
            <input type="text" class="input" style="width:190px;padding:5px 9px;font-size:13px;font-weight:700;" value="${escapeHtml(sec.title || `ตอนที่ ${idx + 1}`)}" placeholder="ชื่อตอน" onchange="updateStudioSectionField(${idx}, 'title', this.value)" />
            <input type="text" class="input" style="width:165px;padding:5px 9px;font-size:12.5px;" value="${escapeHtml(sec.topic || '')}" placeholder="หัวข้อ/ตัวชี้วัด (ไม่บังคับ)" onchange="updateStudioSectionField(${idx}, 'topic', this.value)" />
          </div>
          <div style="display:flex;gap:4px;">
            ${idx > 0 ? `<button type="button" class="btn btn-sm btn-ghost" style="padding:3px 7px;" title="เลื่อนขึ้น" onclick="moveStudioSection(${idx}, -1)">↑</button>` : ''}
            ${idx < st.sections.length - 1 ? `<button type="button" class="btn btn-sm btn-ghost" style="padding:3px 7px;" title="เลื่อนลง" onclick="moveStudioSection(${idx}, 1)">↓</button>` : ''}
            <button type="button" class="btn btn-sm btn-ghost" style="padding:3px 7px;font-size:11.5px;" onclick="duplicateStudioSection(${idx})">ซ้ำ</button>
            ${st.sections.length > 1 ? `<button type="button" class="btn btn-sm btn-danger-soft" style="padding:3px 8px;font-size:11.5px;" onclick="removeStudioSection(${idx})">ลบ</button>` : ''}
          </div>
        </div>
        <div class="studio-sec-grid">
          <div class="field" style="margin:0;">
            <label style="font-size:11.5px;">ประเภทข้อสอบ</label>
            <select class="select" style="padding:6px 9px;font-size:12.5px;" onchange="updateStudioSectionField(${idx}, 'kind', this.value)">
              <option value="choice" ${!isNum ? 'selected' : ''}>ปรนัยตัวเลือก</option>
              <option value="numeric" ${isNum ? 'selected' : ''}>ฝนตัวเลขคำตอบ (0–9)</option>
            </select>
          </div>
          ${!isNum ? `
            <div class="field" style="margin:0;">
              <label style="font-size:11.5px;">ตัวเลือกบนกระดาษ</label>
              <select class="select" style="padding:6px 9px;font-size:12.5px;" onchange="updateStudioSectionField(${idx}, 'choiceType', this.value)">
                ${choiceOptsHtml}
              </select>
            </div>
          ` : `
            <div class="field" style="margin:0;">
              <label style="font-size:11.5px;">หลักจำนวนเต็ม</label>
              <select class="select" style="padding:6px 9px;font-size:12.5px;" onchange="updateStudioSectionField(${idx}, 'digits', Number(this.value))">
                ${[1, 2, 3, 4].map(d => `<option value="${d}" ${Number(sec.digits || 3) === d ? 'selected' : ''}>${d} หลัก</option>`).join('')}
              </select>
            </div>
            <div class="field" style="margin:0;">
              <label style="font-size:11.5px;">จุดทศนิยม</label>
              <select class="select" style="padding:6px 9px;font-size:12.5px;" onchange="updateStudioSectionField(${idx}, 'decDigits', Number(this.value))">
                <option value="0" ${Number(sec.decDigits || 0) === 0 ? 'selected' : ''}>ไม่มีทศนิยม</option>
                <option value="1" ${Number(sec.decDigits || 0) === 1 ? 'selected' : ''}>ทศนิยม 1 ตำแหน่ง (.X)</option>
                <option value="2" ${Number(sec.decDigits || 0) === 2 ? 'selected' : ''}>ทศนิยม 2 ตำแหน่ง (.XX)</option>
              </select>
            </div>
          `}
          <div class="field" style="margin:0;">
            <label style="font-size:11.5px;">จำนวนข้อ</label>
            <input type="number" min="1" max="120" class="input num-tab" style="padding:6px 9px;font-size:12.5px;" value="${sec.count}" onchange="updateStudioSectionField(${idx}, 'count', Number(this.value))" />
          </div>
          <div class="field" style="margin:0;">
            <label style="font-size:11.5px;">คะแนน/ข้อ</label>
            <input type="number" min="0" step="0.25" class="input num-tab" style="padding:6px 9px;font-size:12.5px;" value="${sec.pts}" onchange="updateStudioSectionField(${idx}, 'pts', Number(this.value))" />
          </div>
        </div>
      </div>`;
  }).join('');
}

function addStudioSection(kind = 'choice') {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  st.enabled = true;
  const maxAllowed = ex.paperMode === 'quiz_4up' ? 20 : (ex.paperMode === 'a5_2up' ? 35 : 120);
  if (ex.questionCount >= maxAllowed) {
    return showToast(`กระดาษรูปแบบนี้รองรับสูงสุด ${maxAllowed} ข้อ (เปลี่ยนเป็น A4 เพื่อเพิ่มถึง 120 ข้อ)`, 'warning');
  }
  const nextNum = st.sections.length + 1;
  st.sections.push({
    id: 'sec_' + Date.now().toString(36) + '_' + nextNum,
    title: kind === 'numeric' ? `ตอนที่ ${nextNum}: เติมตัวเลข` : `ตอนที่ ${nextNum}: ปรนัย`,
    topic: '',
    kind: kind,
    choiceType: ex.choiceType || 'eng4',
    count: kind === 'numeric' ? Math.min(3, maxAllowed - ex.questionCount) : Math.min(10, maxAllowed - ex.questionCount),
    digits: 3,
    decDigits: 0,
    pts: kind === 'numeric' ? 2 : (ex.defaultPoints ?? 1)
  });
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
}

function updateStudioSectionField(idx, field, val) {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  const sec = st.sections[idx];
  if (!sec) return;
  sec[field] = val;
  if (field === 'pts') {
    // Update all questions belonging to this section to the new pts
    const targetId = sec.id;
    (ex.questions || []).forEach(q => { if (q.sectionId === targetId) q.pts = Math.max(0, Number(val) || 0); });
  }
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
}

function moveStudioSection(idx, dir) {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  const target = idx + dir;
  if (target < 0 || target >= st.sections.length) return;
  const tmp = st.sections[idx];
  st.sections[idx] = st.sections[target];
  st.sections[target] = tmp;
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
}

function duplicateStudioSection(idx) {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  const src = st.sections[idx];
  if (!src) return;
  const copy = Object.assign({}, JSON.parse(JSON.stringify(src)), {
    id: 'sec_' + Date.now().toString(36),
    title: (src.title || 'ตอน') + ' (สำเนา)'
  });
  st.sections.splice(idx + 1, 0, copy);
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
}

function removeStudioSection(idx) {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  if (st.sections.length <= 1) return;
  st.sections.splice(idx, 1);
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
}

function renderStudioRubricsList(ex) {
  const wrap = document.getElementById('omrStudioRubricsList');
  if (!wrap || !ex) return;
  const st = ensureStudioObject(ex, false);
  const rubrics = st.rubrics || [];
  if (!rubrics.length) {
    wrap.innerHTML = '<div style="font-size:11.5px;color:var(--text-muted);">ไม่ได้แบ่งพาร์ทย่อย (ใช้คะแนนเต็มอัตนัยรวมช่องเดียว)</div>';
    return;
  }
  wrap.innerHTML = rubrics.map((rb, idx) => `
    <div style="display:flex;gap:6px;align-items:center;">
      <input type="text" class="input" style="flex:1;padding:5px 8px;font-size:12.5px;" value="${escapeHtml(rb.label)}" placeholder="ชื่อพาร์ท เช่น Writing 1" onchange="updateStudioRubricPart(${idx}, 'label', this.value)" />
      <input type="number" min="0.5" step="0.5" class="input num-tab" style="width:78px;padding:5px 8px;font-size:12.5px;" value="${rb.max}" title="คะแนนเต็มพาร์ทนี้" onchange="updateStudioRubricPart(${idx}, 'max', Number(this.value))" />
      <button type="button" class="btn btn-sm btn-danger-soft" style="padding:4px 8px;font-size:11px;" onclick="removeStudioRubricPart(${idx})">ลบ</button>
    </div>
  `).join('');
}

function addStudioRubricPart() {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  st.enabled = true;
  if (st.rubrics.length >= 6) return showToast('แบ่งพาร์ทข้อเขียนได้สูงสุด 6 พาร์ท', 'warning');
  const n = st.rubrics.length + 1;
  st.rubrics.push({ id: 'rb_' + Date.now().toString(36) + n, label: `ข้อเขียน ตอนที่ ${n}`, max: 5 });
  ex.hasSubjective = true;
  document.getElementById('omrHasSubjCheck').checked = true;
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
}

function updateStudioRubricPart(idx, field, val) {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  if (!st.rubrics[idx]) return;
  st.rubrics[idx][field] = field === 'max' ? Math.max(0.5, Number(val) || 5) : val;
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
}

function removeStudioRubricPart(idx) {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  st.rubrics.splice(idx, 1);
  rebuildQuestionsFromStudioSections(ex);
  renderStudioModeUI(ex);
  renderOmrKeyEditor();
}

// ===== Built-in Presets & User Saved Templates =====
function applyStudioPreset(presetKey) {
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const st = ensureStudioObject(ex, true);
  st.enabled = true;

  if (presetKey === 'std30') {
    ex.paperMode = 'tak_evalbee';
    ex.hasSubjective = false;
    ex.scaleObjTo = 0;
    Object.assign(st, {
      headerStyle: 'tak_official', idMode: 'roll2', setCount: 1, rowsPerCol: 15,
      showSectionHeadersInGrid: false, showInstructions: true, rubricOnSheet: false, rubrics: [],
      sections: [{ id: 'sec_1', title: 'ตอนที่ 1: ปรนัย 4 ตัวเลือก', topic: '', kind: 'choice', choiceType: 'eng4', count: 30, digits: 3, decDigits: 0, pts: 1 }]
    });
  } else if (presetKey === 'mixed_multi') {
    ex.paperMode = 'tak_evalbee';
    ex.hasSubjective = false;
    ex.scaleObjTo = 0;
    Object.assign(st, {
      headerStyle: 'tak_official', idMode: 'roll2', setCount: 2, rowsPerCol: 0,
      showSectionHeadersInGrid: true, showInstructions: true, rubricOnSheet: false, rubrics: [],
      sections: [
        { id: 'sec_1', title: 'ตอนที่ 1: ปรนัย A–D', topic: 'Vocabulary & Structure', kind: 'choice', choiceType: 'eng4', count: 15, digits: 3, decDigits: 0, pts: 1 },
        { id: 'sec_2', title: 'ตอนที่ 2: ถูก / ผิด', topic: 'Reading Comprehension', kind: 'choice', choiceType: 'tf_en', count: 5, digits: 3, decDigits: 0, pts: 1 },
        { id: 'sec_3', title: 'ตอนที่ 3: ปรนัย 5 ตัวเลือก', topic: 'Error Identification', kind: 'choice', choiceType: 'eng5', count: 10, digits: 3, decDigits: 0, pts: 1 }
      ]
    });
  } else if (presetKey === 'math_num') {
    ex.paperMode = 'tak_evalbee';
    ex.hasSubjective = false;
    ex.scaleObjTo = 0;
    Object.assign(st, {
      headerStyle: 'compact', idMode: 'sid5', setCount: 1, rowsPerCol: 0,
      showSectionHeadersInGrid: true, showInstructions: false, rubricOnSheet: false, rubrics: [],
      sections: [
        { id: 'sec_1', title: 'ตอนที่ 1: ปรนัย 4 ตัวเลือก', topic: 'แนวคิดพื้นฐาน', kind: 'choice', choiceType: 'thai4', count: 20, digits: 3, decDigits: 0, pts: 1 },
        { id: 'sec_2', title: 'ตอนที่ 2: ระบายคำตอบตัวเลข', topic: 'โจทย์ปัญหาคำนวณ', kind: 'numeric', choiceType: 'thai4', count: 4, digits: 3, decDigits: 0, pts: 2.5 }
      ]
    });
  } else if (presetKey === 'matching_plus') {
    ex.paperMode = 'tak_evalbee';
    ex.hasSubjective = true;
    ex.subjectiveMax = 10;
    ex.scaleObjTo = 0;
    Object.assign(st, {
      headerStyle: 'compact', idMode: 'roll2', setCount: 1, rowsPerCol: 0,
      showSectionHeadersInGrid: true, showInstructions: false, rubricOnSheet: true,
      rubrics: [
        { id: 'rb_1', label: 'ข้อเขียน ตอนที่ 1', max: 5 },
        { id: 'rb_2', label: 'ข้อเขียน ตอนที่ 2', max: 5 }
      ],
      sections: [
        { id: 'sec_1', title: 'ตอนที่ 1: จับคู่ A–H', topic: 'Matching', kind: 'choice', choiceType: 'eng8', count: 10, digits: 3, decDigits: 0, pts: 1 },
        { id: 'sec_2', title: 'ตอนที่ 2: ปรนัย A–D', topic: 'Multiple Choice', kind: 'choice', choiceType: 'eng4', count: 20, digits: 3, decDigits: 0, pts: 1 }
      ]
    });
  } else if (presetKey === 'quiz_4up') {
    ex.paperMode = 'quiz_4up';
    ex.hasSubjective = false;
    ex.scaleObjTo = 0;
    Object.assign(st, {
      headerStyle: 'compact', idMode: 'roll2', setCount: 1, rowsPerCol: 10,
      showSectionHeadersInGrid: false, showInstructions: false, rubricOnSheet: false, rubrics: [],
      sections: [
        { id: 'sec_1', title: 'Quiz ท้ายคาบ', topic: '', kind: 'choice', choiceType: 'eng4', count: 10, digits: 3, decDigits: 0, pts: 1 }
      ]
    });
  }

  ex.questions = [];
  rebuildQuestionsFromStudioSections(ex);
  populateOmrSetupForm(ex);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
  showToast('โหลดแม่แบบเรียบร้อย ปรับแก้จำนวนข้อและตัวเลือกต่อได้อย่างอิสระครับ', 'success');
}

function readSavedStudioTemplates() {
  try { return JSON.parse(safeStorageGet('tps_custom_omr_templates', '[]')) || []; } catch (_) { return []; }
}

function refreshSavedStudioTemplatesDropdown() {
  const sel = document.getElementById('omrSavedTemplateSelect');
  const delBtn = document.getElementById('btnDeleteStudioTpl');
  if (!sel) return;
  const list = readSavedStudioTemplates();
  const prev = sel.value;
  sel.innerHTML = '<option value="">— เลือกแม่แบบที่บันทึกไว้ (' + list.length + ') —</option>' +
    list.map((t, i) => `<option value="${i}">${escapeHtml(t.name)} (${t.questionCount} ข้อ)</option>`).join('');
  if (prev !== '' && list[Number(prev)]) sel.value = prev;
  if (delBtn) delBtn.classList.toggle('hidden', sel.value === '');
}

function saveCurrentAsStudioTemplate() {
  syncOmrSetupInputsToModel();
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  const name = prompt('ตั้งชื่อแม่แบบกระดาษคำตอบ (เช่น กลางภาค อังกฤษ 3 ตอน):', ex.title || 'แม่แบบของฉัน');
  if (!name || !name.trim()) return;
  const list = readSavedStudioTemplates();
  const tpl = {
    name: name.trim(),
    paperMode: ex.paperMode,
    questionCount: ex.questionCount,
    choiceType: ex.choiceType,
    defaultPoints: ex.defaultPoints,
    scaleObjTo: ex.scaleObjTo,
    roundingMode: ex.roundingMode,
    wrongPenalty: ex.wrongPenalty,
    multiAnswerMode: ex.multiAnswerMode,
    hasSubjective: ex.hasSubjective,
    subjectiveMax: ex.subjectiveMax,
    headerLang: ex.headerLang,
    schoolName: ex.schoolName,
    studio: JSON.parse(JSON.stringify(ensureStudioObject(ex, true)))
  };
  delete tpl.studio.setKeys;
  const existIdx = list.findIndex(x => x.name === tpl.name);
  if (existIdx >= 0) list[existIdx] = tpl;
  else list.unshift(tpl);
  safeStorageSet('tps_custom_omr_templates', JSON.stringify(list.slice(0, 30)));
  refreshSavedStudioTemplatesDropdown();
  showToast(`บันทึกแม่แบบ "${tpl.name}" เรียบร้อยแล้ว`, 'success');
}

function loadSavedStudioTemplate(idxStr) {
  const delBtn = document.getElementById('btnDeleteStudioTpl');
  if (delBtn) delBtn.classList.toggle('hidden', idxStr === '');
  if (idxStr === '') return;
  const list = readSavedStudioTemplates();
  const tpl = list[Number(idxStr)];
  if (!tpl || !OMR_STATE.activeExam) return;
  const ex = OMR_STATE.activeExam;
  Object.assign(ex, {
    paperMode: tpl.paperMode || 'tak_evalbee',
    choiceType: tpl.choiceType || 'eng4',
    defaultPoints: tpl.defaultPoints ?? 1,
    scaleObjTo: tpl.scaleObjTo || 0,
    roundingMode: tpl.roundingMode || 'exact2',
    wrongPenalty: tpl.wrongPenalty || 0,
    multiAnswerMode: tpl.multiAnswerMode || 'exact',
    hasSubjective: Boolean(tpl.hasSubjective),
    subjectiveMax: tpl.subjectiveMax || 0,
    headerLang: tpl.headerLang || ex.headerLang,
    schoolName: tpl.schoolName || ex.schoolName,
    studio: JSON.parse(JSON.stringify(tpl.studio)),
    questions: []
  });
  ex.studio.enabled = true;
  rebuildQuestionsFromStudioSections(ex);
  populateOmrSetupForm(ex);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
  showToast(`เรียกใช้แม่แบบ "${tpl.name}" แล้ว`, 'success');
}

function deleteSelectedStudioTemplate() {
  const sel = document.getElementById('omrSavedTemplateSelect');
  if (!sel || sel.value === '') return;
  const list = readSavedStudioTemplates();
  const idx = Number(sel.value);
  if (!list[idx] || !confirm(`ลบแม่แบบ "${list[idx].name}" ใช่หรือไม่?`)) return;
  list.splice(idx, 1);
  safeStorageSet('tps_custom_omr_templates', JSON.stringify(list));
  sel.value = '';
  refreshSavedStudioTemplatesDropdown();
  showToast('ลบแม่แบบแล้ว', 'success');
}

// ===== Real-time Live Answer Sheet Preview =====
function toggleStudioLiveSampleMode() {
  OMR_STATE.liveSampleMode = OMR_STATE.liveSampleMode === 'qr' ? 'master' : 'qr';
  const btn = document.getElementById('btnStudioLiveSampleMode');
  if (btn) btn.textContent = OMR_STATE.liveSampleMode === 'qr' ? 'ดูใบต้นฉบับ' : 'ดูใบพิมพ์รายคน';
  scheduleStudioLivePreview(true);
}

function scheduleStudioLivePreview(immediate = false) {
  clearTimeout(studioPreviewTimer);
  studioPreviewTimer = setTimeout(renderStudioLivePreviewNow, immediate ? 10 : 160);
}

async function renderStudioLivePreviewNow() {
  const box = document.getElementById('omrStudioLiveCanvasWrap');
  const specTxt = document.getElementById('omrStudioLiveSpecText');
  const warnBox = document.getElementById('omrStudioLiveWarn');
  const setupPane = document.getElementById('omrSub_setup');
  if (!box || !OMR_STATE.activeExam || (setupPane && setupPane.classList.contains('hidden'))) return;

  const ticket = ++studioPreviewTicket;
  const ex = OMR_STATE.activeExam;
  const termText = (STATE.systemConfig && STATE.systemConfig.termLabel) || 'คะแนนเก็บ 2/69';
  const isQrSample = OMR_STATE.liveSampleMode === 'qr';
  const sampleStu = isQrSample
    ? { isMaster: false, sheetName: '2/1', no: '8', studentId: '39125', fullName: 'เด็กชายตัวอย่าง ทดสอบระบบ' }
    : { isMaster: true };

  let targets = sampleStu;
  if (ex.paperMode === 'a5_2up') targets = [sampleStu, sampleStu];
  else if (ex.paperMode === 'quiz_4up') targets = [sampleStu, sampleStu, sampleStu, sampleStu];

  try {
    const canvas = await renderOmrA4PageCanvas(ex, targets, termText);
    if (ticket !== studioPreviewTicket) return;
    box.replaceChildren(canvas);
    OMR_STATE.lastStudioLiveCanvas = canvas;

    if (specTxt) {
      const modeName = ex.paperMode === 'quiz_4up' ? 'A6 (4 ใบ/แผ่น)' : (ex.paperMode === 'a5_2up' ? 'A5 (2 ใบ/แผ่น)' : 'A4 เต็มแผ่น');
      let colInfo = '';
      if (ex.paperMode === 'tak_evalbee' && ex.studio?.enabled) {
        const plan = buildStudioLatticePlan(ex);
        colInfo = ` • ${plan.numQCols} คอลัมน์คำตอบ (${plan.numFidCols}×${plan.numFidRows} มาร์กเกอร์)`;
      }
      const setInfo = ex.studio?.enabled && ex.studio.setCount > 1 ? ` • ${ex.studio.setCount} ชุด (A–${SET_CODES[ex.studio.setCount - 1]})` : '';
      specTxt.textContent = `${modeName}${colInfo} • ${ex.questionCount} ข้อ${setInfo}`;
    }
    if (warnBox) {
      if (ex.studio?.enabled && ex.studio.idMode === 'qr_only' && !isQrSample) {
        warnBox.textContent = 'คุณเลือก “ไม่ฝนรหัส (ใช้พิมพ์ QR รายคน)” — เวลาสั่งพิมพ์ให้เลือกโหมด “พิมพ์รายคน (พิมพ์ชื่อ + QR)” เพื่อระบุตัวตนนักเรียนอัตโนมัติ';
        warnBox.classList.remove('hidden');
      } else {
        warnBox.classList.add('hidden');
      }
    }
  } catch (err) {
    if (ticket === studioPreviewTicket) {
      box.innerHTML = `<div style="padding:18px;color:var(--rose);font-size:12.5px;">${escapeHtml(err.message)}</div>`;
    }
  }
}

async function downloadStudioLivePng() {
  if (!OMR_STATE.lastStudioLiveCanvas) await renderStudioLivePreviewNow();
  const c = OMR_STATE.lastStudioLiveCanvas;
  if (!c) return;
  const ex = OMR_STATE.activeExam;
  const a = document.createElement('a');
  a.download = `CustomSheet_${(ex?.title || 'TPS_Studio').replace(/[\\/:*?"<>|]/g, '_')}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
  showToast('ดาวน์โหลดภาพกระดาษคำตอบ PNG แล้ว', 'success');
}

// ============================================================================
// 2. MULTI-SECTION & NUMERIC GRID-IN LATTICE PLANNER (UNIFIED RENDER + SCAN)
// ============================================================================

function buildStudioLatticePlan(examCfg) {
  const st = ensureStudioObject(examCfg, false);
  const idMode = st.idMode || 'roll2';
  const setCount = Math.min(4, Math.max(1, Number(st.setCount) || 1));
  const hasRubricOnSheet = Boolean(examCfg.hasSubjective && st.rubricOnSheet);
  const hasLeftBlock = (idMode !== 'qr_only') || (setCount > 1) || hasRubricOnSheet;
  const qBlockStart = hasLeftBlock ? 1 : 0;

  const sections = (Array.isArray(st.sections) && st.sections.length)
    ? st.sections
    : createDefaultStudioConfig(examCfg).sections;

  let maxChoices = 4;
  let maxNumericCols = 0;
  sections.forEach(sec => {
    if (sec.kind === 'numeric') {
      maxNumericCols = Math.max(maxNumericCols, Math.min(6, Math.max(1, Number(sec.digits || 3) + Number(sec.decDigits || 0))));
    } else {
      maxChoices = Math.max(maxChoices, getChoiceLabels(sec.choiceType).length);
    }
  });

  let unitsPerBlockX = 8;
  if (maxChoices === 5) unitsPerBlockX = 9;
  else if (maxChoices === 6) unitsPerBlockX = 10;
  else if (maxChoices >= 7) unitsPerBlockX = 12;
  if (maxNumericCols >= 5) unitsPerBlockX = Math.max(unitsPerBlockX, 9);
  if (idMode === 'roll2_sid5') unitsPerBlockX = Math.max(unitsPerBlockX, 10);

  // Plan Block 0 (ID + Set + Teacher Rubric)
  let rollGrid = null;
  let sidGrid = null;
  let leftCursorK = 1;

  if (idMode === 'roll2') {
    rollGrid = { blockIdx: 0, label: examCfg.headerLang === 'th' ? 'เลขที่' : 'Number', colsU: [2.5, 3.5], boxK: 1.92, digitStartK: 3 };
    leftCursorK = 13.4;
  } else if (idMode === 'sid5') {
    sidGrid = { blockIdx: 0, label: examCfg.headerLang === 'th' ? 'รหัสนักเรียน' : 'Student ID', colsU: [1.85, 2.75, 3.65, 4.55, 5.45], boxK: 1.92, digitStartK: 3 };
    leftCursorK = 13.4;
  } else if (idMode === 'roll2_sid5') {
    rollGrid = { blockIdx: 0, label: examCfg.headerLang === 'th' ? 'เลขที่' : 'No.', colsU: [1.65, 2.50], boxK: 1.92, digitStartK: 3 };
    sidGrid = { blockIdx: 0, label: examCfg.headerLang === 'th' ? 'รหัสนักเรียน 5 หลัก' : 'Student ID', colsU: [3.85, 4.70, 5.55, 6.40, 7.25], boxK: 1.92, digitStartK: 3 };
    leftCursorK = 13.4;
  }

  let setBox = null;
  if (setCount > 1) {
    const labelK = idMode === 'qr_only' ? 1.3 : 14.0;
    const bubbleK = labelK + 1.15;
    const colsU = SET_CODES.slice(0, setCount).map((_, i) => 2.15 + i * 1.15);
    setBox = {
      blockIdx: 0,
      setCount,
      codes: SET_CODES.slice(0, setCount),
      labelK,
      bubbleK,
      colsU,
      frame: { u1: 1.35, u2: Math.min(unitsPerBlockX - 1.15, colsU[colsU.length - 1] + 0.85), k1: labelK - 0.55, k2: bubbleK + 0.72 }
    };
    leftCursorK = bubbleK + 1.2;
  }

  let rubricGrid = null;
  if (hasRubricOnSheet) {
    const topK = Math.ceil(leftCursorK + 0.4);
    const parts = Array.isArray(st.rubrics) ? st.rubrics : [];
    const useMultiPartCols = parts.length >= 2 && parts.length <= 3 && parts.every(p => Number(p.max) <= 9.5);
    if (useMultiPartCols) {
      const colsU = parts.map((_, i) => 2.1 + i * 1.65);
      rubricGrid = {
        mode: 'parts',
        blockIdx: 0,
        topK,
        digitStartK: topK + 1.4,
        halfK: topK + 11.4,
        colsU,
        parts: parts.map(p => ({ label: p.label, max: Number(p.max) })),
        maxK: topK + 12.1
      };
    } else {
      rubricGrid = {
        mode: 'total',
        blockIdx: 0,
        topK,
        digitStartK: topK + 1.4,
        tensU: 2.35,
        onesU: 3.50,
        halfU: 4.85,
        halfK: topK + 2.4,
        maxSubj: Number(examCfg.subjectiveMax || 10),
        maxK: topK + 11.0
      };
    }
    leftCursorK = rubricGrid.maxK;
  }

  // Estimate total vertical units for question columns to choose optimal rowsCapacity
  let estUnits = 0;
  sections.forEach(sec => {
    if (sec.kind === 'numeric') estUnits += sec.count * 12.5;
    else estUnits += sec.count + (st.showSectionHeadersInGrid !== false ? 1.3 : 0);
  });

  let rowsCapacity = Number(st.rowsPerCol) || 0;
  if (!rowsCapacity) {
    if (estUnits <= 32) rowsCapacity = 15;
    else if (estUnits <= 64) rowsCapacity = 20;
    else if (estUnits <= 104) rowsCapacity = 25;
    else rowsCapacity = 30;
  }
  if (maxNumericCols > 0) rowsCapacity = Math.max(rowsCapacity, 15);
  if (hasLeftBlock) rowsCapacity = Math.max(rowsCapacity, Math.ceil(leftCursorK - 1));

  const kLimit = 1 + rowsCapacity;
  const questionSlots = [];
  const columnHeaders = []; // { blockIdx, k, title, choiceLabels, u0, du }

  let curCol = 0;
  let curK = 1;
  let globalQ = 0;

  sections.forEach((sec, secIdx) => {
    const isNum = sec.kind === 'numeric';
    const labels = getChoiceLabels(sec.choiceType || examCfg.choiceType || 'eng4');
    const cCount = labels.length;
    const digits = Math.min(4, Math.max(1, Number(sec.digits || 3)));
    const decDigits = Math.min(2, Math.max(0, Number(sec.decDigits || 0)));
    const totalDigits = digits + decDigits;
    const showSecHdr = st.showSectionHeadersInGrid !== false;

    for (let i = 0; i < sec.count; i++) {
      if (isNum) {
        const needed = 12;
        if (curK > 1 && (curK + needed - 1) > kLimit) {
          curCol++;
          curK = 1;
        }
        const blockIdx = qBlockStart + curCol;
        if (i === 0 && showSecHdr) {
          columnHeaders.push({
            blockIdx,
            k: curK,
            isSectionTitle: true,
            title: sec.title || `ตอนที่ ${secIdx + 1}`,
            choiceLabels: []
          });
          curK += 1;
          if ((curK + needed - 1) > kLimit + 2) {
            curCol++;
            curK = 1;
          }
        }
        const bIdx = qBlockStart + curCol;
        const u0 = 2.15;
        const du = 0.96;
        questionSlots.push({
          qIndex: globalQ,
          qNum: globalQ + 1,
          kind: 'numeric',
          sectionIdx: secIdx,
          sectionTitle: sec.title || `ตอนที่ ${secIdx + 1}`,
          topic: sec.topic || '',
          blockIdx: bIdx,
          kLabel: curK,
          kBox: curK + 1.0,
          kDigit0: curK + 2.1,
          u0,
          du,
          digits,
          decDigits,
          totalDigits
        });
        curK += 12.2;
      } else {
        const needHeaderHere = (curK === 1) || (i === 0 && (showSecHdr || secIdx > 0));
        const rowsNeeded = (needHeaderHere ? (i === 0 && showSecHdr && curK > 1 ? 2.2 : 1) : 0) + 1;
        if (curK > 1 && (curK + rowsNeeded - 1) > kLimit) {
          curCol++;
          curK = 1;
        }
        const blockIdx = qBlockStart + curCol;
        if (curK === 1 || (i === 0 && (showSecHdr || secIdx > 0))) {
          if (curK > 1) curK += 0.35;
          columnHeaders.push({
            blockIdx,
            k: curK,
            isSectionTitle: i === 0 && showSecHdr,
            title: (i === 0 && showSecHdr) ? (sec.title || `ตอนที่ ${secIdx + 1}`) : '',
            choiceLabels: labels,
            u0: 2.45,
            du: 1.0
          });
          curK += 1.05;
        }
        questionSlots.push({
          qIndex: globalQ,
          qNum: globalQ + 1,
          kind: 'choice',
          sectionIdx: secIdx,
          sectionTitle: sec.title || `ตอนที่ ${secIdx + 1}`,
          topic: sec.topic || '',
          blockIdx,
          k: curK,
          u0: 2.45,
          du: 1.0,
          choiceLabels: labels,
          choiceCount: cCount
        });
        curK += 1.0;
      }
      globalQ++;
    }
  });

  let maxQuestionK = 12;
  questionSlots.forEach(sl => {
    if (sl.kind === 'numeric') maxQuestionK = Math.max(maxQuestionK, sl.kDigit0 + 9.4);
    else maxQuestionK = Math.max(maxQuestionK, sl.k + 0.6);
  });

  const maxUsedK = Math.max(hasLeftBlock ? leftCursorK : 0, maxQuestionK);
  const numFidRowIntervals = Math.max(3, Math.ceil((maxUsedK + 1.0) / 5));
  const numFidRows = numFidRowIntervals + 1;
  const numQCols = Math.max(1, curCol + 1);
  const numBlocks = (hasLeftBlock ? 1 : 0) + numQCols;
  const numFidCols = numBlocks + 1;

  return {
    qCount: globalQ,
    hasLeftBlock,
    qBlockStart,
    unitsPerBlockX,
    numQCols,
    numBlocks,
    numFidCols,
    numFidRowIntervals,
    numFidRows,
    totalUnitsX: numBlocks * unitsPerBlockX,
    totalUnitsY: numFidRowIntervals * 5,
    rollGrid,
    sidGrid,
    setBox,
    rubricGrid,
    columnHeaders,
    questionSlots
  };
}

// ============================================================================
// 3. CUSTOM STUDIO SHEET RENDERERS (A4 FULL/COMPACT, A5 2-UP, A6 QUIZ 4-UP)
// ============================================================================

async function renderStudioA4Sheet(examCfg, studentInfo) {
  await loadSavedOmrLogoImage();
  const st = ensureStudioObject(examCfg, true);
  const plan = buildStudioLatticePlan(examCfg);

  const canvas = document.createElement('canvas');
  const W = 1654, H = 2339;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const isMaster = !studentInfo || Boolean(studentInfo.isMaster);
  const isTh = examCfg.headerLang === 'th';
  const fontMain = 'inter, seed, sans-serif';

  let rawMaxObj = 0;
  (examCfg.questions || []).forEach(q => { rawMaxObj += Number(q.pts ?? examCfg.defaultPoints ?? 1); });
  const effObjPts = Number(examCfg.scaleObjTo) > 0 ? Number(examCfg.scaleObjTo) : Number((rawMaxObj || plan.qCount).toFixed(2));
  const totalMaxPts = Number((effObjPts + (examCfg.hasSubjective ? Number(examCfg.subjectiveMax || 0) : 0)).toFixed(2));

  let gridTopY = 1185;

  if (st.headerStyle === 'compact') {
    // Sleek Compact Studio Header -> maximizes answer grid space (up to 120 questions!)
    const hx = 68, hy = 132, hw = W - 136, hh = 264;
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
    drawRoundedRectPath(ctx, hx, hy, hw, hh, 18); ctx.stroke();

    drawSchoolEmblem(ctx, hx + 86, hy + 105, 48);
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = `700 28px ${fontMain}`;
    ctx.fillText(examCfg.schoolName || 'Takpittayakhom School', hx + 158, hy + 26);
    ctx.font = `700 24px ${fontMain}`;
    ctx.fillStyle = '#1e3a8a';
    ctx.fillText(`${examCfg.title || examCfg.subjectName || (isTh ? 'กระดาษคำตอบ' : 'Answer Sheet')}`, hx + 158, hy + 66);

    ctx.fillStyle = '#334155'; ctx.font = `500 19px ${fontMain}`;
    const metaParts = [
      examCfg.subjectName ? `${isTh ? 'วิชา' : 'Subject'}: ${examCfg.subjectName}` : '',
      examCfg.courseCode ? `${isTh ? 'รหัส' : 'Code'}: ${examCfg.courseCode}` : '',
      examCfg.semester ? `${isTh ? 'เทอม' : 'Sem'} ${examCfg.semester}/${examCfg.academicYear || ''}` : '',
      examCfg.examDate ? `${isTh ? 'วันที่' : 'Date'}: ${examCfg.examDate}` : '',
      `${plan.qCount} ${isTh ? 'ข้อ' : 'items'} (${totalMaxPts} ${isTh ? 'คะแนน' : 'pts'})`
    ].filter(Boolean);
    ctx.fillText(metaParts.join('  •  '), hx + 158, hy + 104);

    // Divider line for student info
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(hx + 24, hy + 154); ctx.lineTo(hx + hw - 24, hy + 154); ctx.stroke();

    ctx.fillStyle = '#0f172a'; ctx.font = `600 21px ${fontMain}`;
    if (!isMaster && studentInfo) {
      ctx.fillText(`${isTh ? 'ชื่อ-สกุล' : 'Name'}: ${studentInfo.fullName || '-'}`, hx + 32, hy + 172);
      ctx.fillText(`${isTh ? 'ห้อง' : 'Class'}: ${studentInfo.sheetName || '-'}    ${isTh ? 'เลขที่' : 'No.'}: ${studentInfo.no || '-'}    ${isTh ? 'รหัส' : 'ID'}: ${studentInfo.studentId || '-'}`, hx + 32, hy + 212);
    } else {
      ctx.fillText(isTh ? 'ชื่อ-สกุล: ........................................................................   ชั้น/ห้อง: ....................   เลขที่: ............' : 'Name: ........................................................................   Class: ....................   No.: ............', hx + 32, hy + 172);
      ctx.font = `400 17.5px ${fontMain}`; ctx.fillStyle = '#475569';
      ctx.fillText(isTh ? 'คำชี้แจง: ใช้ดินสอดำ 2B ขึ้นไประบายวงกลมให้เต็มวง ห้ามขีดเขียนทับสี่เหลี่ยมสีดำรอบตารางคำตอบ' : 'Instructions: Shade circles completely with 2B pencil. Keep black square markers clean.', hx + 32, hy + 216);
    }

    gridTopY = 446;
  } else {
    // Official Takpittayakhom 3-Column Header Table
    ctx.fillStyle = '#0f172a'; ctx.font = `600 26px ${fontMain}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(isTh ? 'กระดาษคำตอบ (ANSWER SHEET)' : 'ANSWER SHEET', W * 0.54, 134);

    const tblX = 66, tblY = 172, tblW = W - 132, tblH = 526;
    const col1W = Math.round(tblW * 0.362), col2W = Math.round(tblW * 0.436), col3W = tblW - col1W - col2W;
    const x1 = tblX, x2 = tblX + col1W, x3 = x2 + col2W, x4 = tblX + tblW;

    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
    ctx.strokeRect(tblX, tblY, tblW, tblH);
    ctx.beginPath();
    ctx.moveTo(x2, tblY); ctx.lineTo(x2, tblY + tblH);
    ctx.moveTo(x3, tblY); ctx.lineTo(x3, tblY + tblH);
    ctx.stroke();

    const leftSplitY = tblY + 220;
    const proctorSplitX = x1 + Math.round(col1W * 0.46);
    const proctorMidY = leftSplitY + Math.round((tblH - 220) * 0.54);
    const proctorHdrY = leftSplitY + 40;

    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x1, leftSplitY); ctx.lineTo(x2, leftSplitY);
    ctx.moveTo(proctorSplitX, leftSplitY); ctx.lineTo(proctorSplitX, tblY + tblH);
    ctx.moveTo(x1, proctorHdrY); ctx.lineTo(proctorSplitX, proctorHdrY);
    ctx.moveTo(x1, proctorMidY); ctx.lineTo(x2, proctorMidY);
    ctx.stroke();

    drawSchoolEmblem(ctx, x1 + col1W * 0.30, tblY + 86, 56);
    if (!OMR_STATE.customLogoImg) {
      ctx.fillStyle = '#1e293b'; ctx.textAlign = 'left';
      ctx.font = `700 15px ${fontMain}`; ctx.fillText('WORLD-CLASS', x1 + col1W * 0.50, tblY + 84);
      ctx.font = `600 13px ${fontMain}`; ctx.fillText('STANDARD SCHOOL', x1 + col1W * 0.50, tblY + 102);
    }
    ctx.fillStyle = '#0f172a'; ctx.font = `600 28px ${fontMain}`; ctx.textAlign = 'center';
    ctx.fillText((examCfg.schoolName || 'Takpittayakhom School').slice(0, 28), x1 + col1W / 2, tblY + 178);

    const pCenter = (x1 + proctorSplitX) / 2;
    ctx.font = `600 18px ${fontMain}`; ctx.fillText(isTh ? 'สำหรับผู้คุมสอบ' : 'Proctor (Shading)', pCenter, leftSplitY + 21);
    ctx.font = `500 18px ${fontMain}`; ctx.fillText(isTh ? 'ขาดสอบ' : 'Absent', pCenter, proctorHdrY + 24);
    ctx.font = `500 13px ${fontMain}`; ctx.fillText(isTh ? '(ไม่ได้เข้าสอบ)' : '(Did Not Sit)', pCenter, proctorHdrY + 48);
    drawLabeledCircle(ctx, pCenter, proctorHdrY + 90, 15, 'R', false);
    ctx.font = `500 17px ${fontMain}`; ctx.fillText(isTh ? 'ยกเลิกกระดาษ' : 'Cancelled', pCenter, proctorMidY + 34);
    drawLabeledCircle(ctx, pCenter, proctorMidY + 92, 15, 'C', false);

    ctx.textAlign = 'left'; ctx.font = `500 18px ${fontMain}`;
    ctx.fillText(isTh ? 'ลงชื่อ: ....................................' : 'Signature: ...................................', proctorSplitX + 18, proctorMidY - 58);
    ctx.fillText(isTh ? 'ลายมือชื่อผู้เข้าสอบ' : 'Signature of the Examinee', proctorSplitX + 18, proctorMidY - 22);
    ctx.fillText(isTh ? 'ลงชื่อ: ....................................' : 'Signature: ...................................', proctorSplitX + 18, tblY + tblH - 58);
    ctx.fillText(isTh ? 'ลายมือชื่อกรรมการคุมสอบ' : "Proctor's Signature", proctorSplitX + 18, tblY + tblH - 22);

    const gradeSplitY = tblY + 102;
    ctx.beginPath(); ctx.moveTo(x2, gradeSplitY); ctx.lineTo(x3, gradeSplitY); ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = `500 19px ${fontMain}`;
    ctx.fillText(isTh ? 'ระดับชั้นมัธยมศึกษาปีที่ (Grade)' : 'Grade: Matthayomsuksa', x2 + col2W / 2, tblY + 26);
    for (let g = 1; g <= 6; g++) {
      drawLabeledCircle(ctx, x2 + 125 + (g - 1) * 84, tblY + 68, 16, String(g), String(examCfg.gradeLevel || '') === String(g));
    }

    ctx.textAlign = 'left'; ctx.font = `500 22px ${fontMain}`;
    const mLeft = x2 + 22;
    ctx.fillStyle = '#0f172a'; ctx.fillText(isTh ? 'ชื่อ-สกุล:' : 'Name:', mLeft, gradeSplitY + 58);
    ctx.font = `400 19px ${fontMain}`; ctx.fillStyle = '#64748b';
    ctx.fillText('.........................................................................................', mLeft + 78, gradeSplitY + 60);
    if (!isMaster && studentInfo && studentInfo.fullName) {
      ctx.fillStyle = '#0f172a'; ctx.font = `700 22px ${fontMain}`;
      const roomTag = studentInfo.sheetName ? ` (${studentInfo.sheetName})` : '';
      ctx.fillText(`${studentInfo.fullName}${roomTag}`, mLeft + 86, gradeSplitY + 54);
    }

    ctx.fillStyle = '#0f172a'; ctx.font = `500 22px ${fontMain}`;
    const assY = gradeSplitY + 128;
    ctx.fillText(isTh ? 'การสอบ:' : 'Assessment:', mLeft, assY);
    drawLabeledCircle(ctx, mLeft + 158, assY - 3, 16, '', examCfg.assessmentType === 'midterm');
    ctx.fillText(isTh ? 'กลางภาค' : 'Midterm', mLeft + 186, assY);
    drawLabeledCircle(ctx, mLeft + 306, assY - 3, 16, '', examCfg.assessmentType === 'final');
    ctx.fillText(isTh ? 'ปลายภาค' : 'Final', mLeft + 334, assY);

    const semY = gradeSplitY + 190;
    ctx.fillText(isTh ? 'ภาคเรียนที่:' : 'Semester:', mLeft, semY);
    ctx.fillStyle = '#64748b'; ctx.fillText('.................', mLeft + 114, semY + 2);
    ctx.fillStyle = '#0f172a';
    if (examCfg.semester) { ctx.font = `700 23px ${fontMain}`; ctx.textAlign = 'center'; ctx.fillText(String(examCfg.semester), mLeft + 162, semY - 2); ctx.textAlign = 'left'; }
    ctx.font = `500 22px ${fontMain}`; ctx.fillText(isTh ? 'ปีการศึกษา:' : 'Academic Year:', mLeft + 234, semY);
    ctx.fillStyle = '#64748b'; ctx.fillText('......................', mLeft + 402, semY + 2);
    ctx.fillStyle = '#0f172a';
    if (examCfg.academicYear) { ctx.font = `700 23px ${fontMain}`; ctx.textAlign = 'center'; ctx.fillText(String(examCfg.academicYear), mLeft + 468, semY - 2); ctx.textAlign = 'left'; }

    const subY = gradeSplitY + 252;
    ctx.font = `500 22px ${fontMain}`; ctx.fillText(isTh ? 'รายวิชา:' : 'Subject:', mLeft, subY);
    ctx.fillStyle = '#64748b'; ctx.fillText('....................................................................................', mLeft + 92, subY + 2);
    ctx.fillStyle = '#0f172a';
    const subjTxt = examCfg.subjectName || examCfg.title || '';
    if (subjTxt) { ctx.font = `700 22px ${fontMain}`; ctx.fillText(subjTxt.slice(0, 36), mLeft + 115, subY - 3); }

    const dateY = gradeSplitY + 314;
    ctx.font = `500 22px ${fontMain}`; ctx.fillText(isTh ? 'วันที่สอบ:' : 'Examination Date:', mLeft, dateY);
    ctx.fillStyle = '#64748b'; ctx.fillText('......................................................................', mLeft + 196, dateY + 2);
    if (examCfg.examDate) { ctx.fillStyle = '#0f172a'; ctx.font = `600 21px ${fontMain}`; ctx.fillText(examCfg.examDate, mLeft + 215, dateY - 3); }

    // Right Column: Course Code
    const ccHdrY = tblY + 42, ccBoxY = tblY + 96;
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x3, ccHdrY); ctx.lineTo(x4, ccHdrY); ctx.moveTo(x3, ccBoxY); ctx.lineTo(x4, ccBoxY); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.font = `600 18px ${fontMain}`; ctx.textAlign = 'center';
    ctx.fillText(isTh ? 'รหัสวิชา (Course Code)' : 'Course Code', x3 + col3W / 2, tblY + 22);
    const ccColW = col3W / 6;
    const parsedCC = parseCourseCodeTokens(examCfg.courseCode, isTh ? 'th' : 'en');
    const prefixes = isTh ? COURSE_PREFIX_TH : COURSE_PREFIX_EN;
    for (let c = 0; c < 6; c++) {
      const cxCol = x3 + c * ccColW;
      if (c > 0) { ctx.beginPath(); ctx.moveTo(cxCol, ccHdrY); ctx.lineTo(cxCol, tblY + tblH); ctx.stroke(); }
      const midX = cxCol + ccColW / 2;
      const boxChar = c === 0 ? parsedCC.prefix : parsedCC.digits[c - 1];
      if (boxChar) { ctx.fillStyle = '#0f172a'; ctx.font = `700 20px ${fontMain}`; ctx.fillText(boxChar, midX, (ccHdrY + ccBoxY) / 2 + 2); }
      if (c === 0) {
        for (let p = 0; p < prefixes.length; p++) drawLabeledCircle(ctx, midX, ccBoxY + 28 + p * 41, 14.5, prefixes[p], parsedCC.prefixIndex === p);
      } else {
        const targetDigit = parsedCC.digits[c - 1];
        for (let d = 0; d <= 9; d++) drawLabeledCircle(ctx, midX, ccBoxY + 26 + d * 36.5, 13.5, String(d), targetDigit !== '' && Number(targetDigit) === d);
      }
    }

    // Summary line + optional instructions
    const secY = tblY + tblH + 54;
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left'; ctx.font = `700 24px ${fontMain}`;
    const secSummary = st.sections.map((s, idx) => `${s.title || ('ตอน ' + (idx + 1))} (${s.count} ข้อ)`).join('  •  ');
    const fullBanner = `${secSummary}  —  ${isTh ? 'รวม' : 'Total'} ${plan.qCount} ${isTh ? 'ข้อ' : 'items'} (${effObjPts}${examCfg.hasSubjective ? ` + ${isTh ? 'อัตนัย' : 'Subj.'} ${examCfg.subjectiveMax}` : ''} ${isTh ? 'คะแนน' : 'pts'})`;
    ctx.fillText(fullBanner.slice(0, 88), 86, secY);

    if (st.showInstructions !== false && plan.totalUnitsY <= 30) {
      const instY = secY + 46;
      ctx.font = `400 18px ${fontMain}`; ctx.fillStyle = '#334155';
      const lines = isTh
        ? [
            '• ใช้ดินสอดำ 2B ขึ้นไป (หรือปากกาดำ/น้ำเงินเข้ม) ระบายวงกลมให้เต็มวง หากแก้ไขให้ลบให้สะอาด',
            '• ห้ามขีดเขียนสัญลักษณ์หรือรอยเปื้อนบริเวณสี่เหลี่ยมสีดำรอบตารางคำตอบ'
          ]
        : [
            '• Use 2B pencil to shade circles completely. Erase cleanly before changing any answer.',
            '• Do not write or smudge near the solid black square alignment markers.'
          ];
      lines.forEach((l, i) => ctx.fillText(l, 96, instY + i * 32));
      gridTopY = instY + 86;
    } else {
      gridTopY = secY + 44;
    }
  }

  // Draw Multi-Fiducial Black-Square Lattice
  const gridMaxBottomY = 2235;
  const gridMaxW = W - 180;
  const pitchByH = (gridMaxBottomY - gridTopY) / plan.totalUnitsY;
  const pitchByW = gridMaxW / plan.totalUnitsX;
  const pitch = Math.min(40.0, pitchByH, pitchByW);

  const totalGridW = plan.totalUnitsX * pitch;
  const originX = Math.round((W - totalGridW) / 2);
  const originY = gridTopY;
  const gx = u => originX + u * pitch;
  const gy = k => originY + k * pitch;
  const fidSize = Math.round(pitch * 0.72);
  const bubbleR = pitch * 0.335;

  ctx.fillStyle = '#000000';
  for (let r = 0; r < plan.numFidRows; r++) {
    const ky = r * 5;
    for (let c = 0; c < plan.numFidCols; c++) {
      const ux = c * plan.unitsPerBlockX;
      ctx.fillRect(Math.round(gx(ux) - fidSize / 2), Math.round(gy(ky) - fidSize / 2), fidSize, fidSize);
    }
  }

  // Pre-filled digits for per-student print mode
  const preNoDigits = (!isMaster && studentInfo?.no)
    ? String(Math.max(0, Math.min(99, Number(studentInfo.no) || 0))).padStart(2, '0').split('').map(Number)
    : null;
  const preSidDigits = (!isMaster && studentInfo?.studentId && /^\d+$/.test(String(studentInfo.studentId)))
    ? String(studentInfo.studentId).slice(-5).padStart(5, '0').split('').map(Number)
    : null;

  function drawDigitColumnsGrid(gridSpec, preDigits) {
    if (!gridSpec) return;
    const cols = gridSpec.colsU;
    const midU = (cols[0] + cols[cols.length - 1]) / 2;
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${Math.round(pitch * 0.48)}px ${fontMain}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(gridSpec.label, gx(midU), gy(0.95));

    const boxS = pitch * 0.86;
    const boxY = gy(gridSpec.boxK) - boxS / 2;
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8;
    cols.forEach((cu, idx) => {
      ctx.strokeRect(gx(cu) - boxS / 2, boxY, boxS, boxS);
      if (preDigits && preDigits[idx] !== undefined) {
        ctx.font = `700 ${Math.round(pitch * 0.54)}px ${fontMain}`;
        ctx.fillText(String(preDigits[idx]), gx(cu), gy(gridSpec.boxK + 0.02));
      }
    });

    for (let d = 0; d <= 9; d++) {
      const ky = gridSpec.digitStartK + d;
      ctx.fillStyle = '#0f172a';
      ctx.font = `600 ${Math.round(pitch * 0.46)}px ${fontMain}`;
      ctx.textAlign = 'right';
      ctx.fillText(String(d), gx(cols[0] - 0.58), gy(ky));
      cols.forEach((cu, idx) => {
        const shaded = Boolean(preDigits && preDigits[idx] === d);
        drawEvalBeeAnswerCircle(ctx, gx(cu), gy(ky), bubbleR, shaded);
      });
    }
  }

  drawDigitColumnsGrid(plan.rollGrid, preNoDigits);
  drawDigitColumnsGrid(plan.sidGrid, preSidDigits);

  // Exam Set A/B/C/D Box
  if (plan.setBox) {
    const sb = plan.setBox;
    const fr = sb.frame;
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8;
    drawRoundedRectPath(ctx, gx(fr.u1), gy(fr.k1), (fr.u2 - fr.u1) * pitch, (fr.k2 - fr.k1) * pitch, 8);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${Math.round(pitch * 0.46)}px ${fontMain}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(isTh ? 'ชุดข้อสอบ (Set)' : 'Exam Set', gx((fr.u1 + fr.u2) / 2), gy(sb.labelK));

    sb.codes.forEach((code, idx) => {
      drawLabeledCircle(ctx, gx(sb.colsU[idx]), gy(sb.bubbleK), bubbleR * 1.04, code, false, '#0f172a');
    });
  }

  // Teacher Rubric Score Bubbles on Sheet
  if (plan.rubricGrid) {
    const rg = plan.rubricGrid;
    const uLeft = 1.25;
    const uRight = plan.unitsPerBlockX - 1.15;
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.6;
    drawRoundedRectPath(ctx, gx(uLeft), gy(rg.topK - 0.65), (uRight - uLeft) * pitch, (rg.maxK - rg.topK + 1.25) * pitch, 8);
    ctx.stroke();

    ctx.fillStyle = '#0369a1';
    ctx.font = `700 ${Math.round(pitch * 0.43)}px ${fontMain}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

    if (rg.mode === 'parts') {
      ctx.fillText(isTh ? 'สำหรับครู: คะแนนข้อเขียน' : 'Teacher Rubric', gx((uLeft + uRight) / 2), gy(rg.topK - 0.15));
      rg.colsU.forEach((cu, idx) => {
        ctx.font = `700 ${Math.round(pitch * 0.38)}px ${fontMain}`;
        ctx.fillText(`P${idx + 1}(${rg.parts[idx].max})`, gx(cu), gy(rg.topK + 0.55));
      });
      for (let d = 0; d <= 9; d++) {
        const ky = rg.digitStartK + d;
        ctx.fillStyle = '#334155'; ctx.font = `600 ${Math.round(pitch * 0.42)}px ${fontMain}`;
        ctx.textAlign = 'right'; ctx.fillText(String(d), gx(rg.colsU[0] - 0.52), gy(ky));
        rg.colsU.forEach(cu => {
          const maxAllowed = rg.parts[rg.colsU.indexOf(cu)].max;
          if (d <= Math.ceil(maxAllowed)) drawLabeledCircle(ctx, gx(cu), gy(ky), bubbleR * 0.94, String(d), false, '#475569');
        });
      }
      ctx.fillStyle = '#334155'; ctx.textAlign = 'right';
      ctx.fillText('.5', gx(rg.colsU[0] - 0.50), gy(rg.halfK));
      rg.colsU.forEach(cu => drawLabeledCircle(ctx, gx(cu), gy(rg.halfK), bubbleR * 0.94, '.5', false, '#475569'));
    } else {
      ctx.fillText(isTh ? `สำหรับครู: ข้อเขียน (${rg.maxSubj})` : `Teacher Score (${rg.maxSubj})`, gx((uLeft + uRight) / 2), gy(rg.topK - 0.1));
      ctx.font = `600 ${Math.round(pitch * 0.38)}px ${fontMain}`;
      ctx.fillText(isTh ? 'สิบ' : '10s', gx(rg.tensU), gy(rg.topK + 0.58));
      ctx.fillText(isTh ? 'หน่วย' : '1s', gx(rg.onesU), gy(rg.topK + 0.58));
      ctx.fillText('.5', gx(rg.halfU), gy(rg.topK + 0.58));
      const maxTens = Math.min(9, Math.floor(rg.maxSubj / 10));
      for (let d = 0; d <= 9; d++) {
        const ky = rg.digitStartK + d;
        ctx.fillStyle = '#334155'; ctx.font = `600 ${Math.round(pitch * 0.42)}px ${fontMain}`;
        ctx.textAlign = 'right'; ctx.fillText(String(d), gx(rg.tensU - 0.54), gy(ky));
        if (d <= maxTens && maxTens > 0) drawLabeledCircle(ctx, gx(rg.tensU), gy(ky), bubbleR * 0.94, String(d), false, '#475569');
        drawLabeledCircle(ctx, gx(rg.onesU), gy(ky), bubbleR * 0.94, String(d), false, '#475569');
      }
      drawLabeledCircle(ctx, gx(rg.halfU), gy(rg.halfK), bubbleR * 0.98, '.5', false, '#475569');
    }
  }

  // Draw Section & Choice Column Headers
  plan.columnHeaders.forEach(hdr => {
    const baseU = hdr.blockIdx * plan.unitsPerBlockX;
    if (hdr.title) {
      ctx.fillStyle = '#1e3a8a';
      ctx.font = `700 ${Math.round(pitch * 0.42)}px ${fontMain}`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const titleY = hdr.choiceLabels && hdr.choiceLabels.length ? gy(hdr.k - 0.46) : gy(hdr.k);
      ctx.fillText(hdr.title.slice(0, 22), gx(baseU + 1.25), titleY);
    }
    if (hdr.choiceLabels && hdr.choiceLabels.length) {
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 ${Math.round(pitch * 0.48)}px ${fontMain}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      hdr.choiceLabels.forEach((lbl, c) => {
        ctx.fillText(lbl, gx(baseU + hdr.u0 + c * hdr.du), gy(hdr.k + (hdr.title ? 0.12 : 0)));
      });
    }
  });

  // Draw Question Slots (Choice & Numeric Grid-in)
  plan.questionSlots.forEach(sl => {
    const baseU = sl.blockIdx * plan.unitsPerBlockX;
    if (sl.kind === 'numeric') {
      // Protective border frame around numeric question grid
      const u1 = baseU + 1.20;
      const u2 = baseU + sl.u0 + (sl.totalDigits - 1) * sl.du + 0.72;
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.4;
      drawRoundedRectPath(ctx, gx(u1), gy(sl.kLabel - 0.45), (u2 - u1) * pitch, 11.95 * pitch, 8);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 ${Math.round(pitch * 0.46)}px ${fontMain}`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`${isTh ? 'ข้อ' : 'Q'} ${sl.qNum}${sl.decDigits > 0 ? ` (${sl.digits}.${sl.decDigits} ${isTh ? 'หลัก' : 'dig'})` : ''}`, gx(baseU + 1.42), gy(sl.kLabel));

      const boxS = pitch * 0.80;
      const boxY = gy(sl.kBox) - boxS / 2;
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
      for (let p = 0; p < sl.totalDigits; p++) {
        const cu = baseU + sl.u0 + p * sl.du;
        ctx.strokeRect(gx(cu) - boxS / 2, boxY, boxS, boxS);
        if (sl.decDigits > 0 && p === sl.digits - 1) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(gx(cu + sl.du * 0.5), gy(sl.kBox + 0.28), Math.max(2.5, pitch * 0.09), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let d = 0; d <= 9; d++) {
        const ky = sl.kDigit0 + d;
        ctx.fillStyle = '#334155';
        ctx.font = `600 ${Math.round(pitch * 0.43)}px ${fontMain}`;
        ctx.textAlign = 'right';
        ctx.fillText(String(d), gx(baseU + sl.u0 - 0.52), gy(ky));
        for (let p = 0; p < sl.totalDigits; p++) {
          const cu = baseU + sl.u0 + p * sl.du;
          drawLabeledCircle(ctx, gx(cu), gy(ky), bubbleR * 0.94, String(d), false, '#334155');
        }
      }
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.font = `600 ${Math.round(pitch * 0.50)}px ${fontMain}`;
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(String(sl.qNum), gx(baseU + sl.u0 - 0.62), gy(sl.k));
      for (let c = 0; c < sl.choiceCount; c++) {
        const lbl = sl.choiceLabels[c];
        // Show light label inside circle when section mixes different choice formats!
        if (st.sections.length > 1) {
          drawLabeledCircle(ctx, gx(baseU + sl.u0 + c * sl.du), gy(sl.k), bubbleR, lbl, false, '#1e293b');
        } else {
          drawEvalBeeAnswerCircle(ctx, gx(baseU + sl.u0 + c * sl.du), gy(sl.k), bubbleR, false);
        }
      }
    }
  });

  await drawOmrQr(ctx, examCfg.id || 'PREVIEW', studentInfo, 28, 12, 118);
  return canvas;
}

// ===== Compact Quad Blueprint for A5 (2-up) & A6 Quiz Card (4-up) =====
function getQuiz4UpBlueprint(examCfg, isMasterSheet) {
  const qCount = Math.min(20, Math.max(1, Number(examCfg.questionCount) || 10));
  const st = ensureStudioObject(examCfg, false);
  const setCount = st.enabled ? Math.min(4, Math.max(1, Number(st.setCount) || 1)) : 1;
  const needNoGrid = Boolean(isMasterSheet) && (!st.enabled || st.idMode !== 'qr_only');
  const canonW = 760, canonH = 1080;
  const aspect = canonH / canonW;

  let setBubbles = null;
  if (setCount > 1) {
    setBubbles = SET_CODES.slice(0, setCount).map((code, i) => ({
      code,
      u: 0.24 + i * 0.105,
      v: 0.228,
      r: 0.0175
    }));
  }

  let studentNoGrid = null;
  if (needNoGrid) {
    const r = 0.0155;
    const tens = [], ones = [];
    for (let d = 0; d <= 9; d++) {
      const u = 0.215 + d * 0.073;
      tens.push({ digit: d, label: String(d), u, v: 0.335, r });
      ones.push({ digit: d, label: String(d), u, v: 0.398, r });
    }
    studentNoGrid = { box: { u: 0.05, v: 0.275, w: 0.90, h: 0.162 }, tens, ones };
  }

  const numCols = qCount <= 10 ? 1 : 2;
  const rowsPerCol = Math.ceil(qCount / numCols);
  const ansTop = needNoGrid ? 0.485 : 0.305;
  const ansBottom = 0.935;
  const ansLeft = 0.06, ansRight = 0.94;
  const colSpan = (ansRight - ansLeft) / numCols;

  const questions = [];
  for (let q = 0; q < qCount; q++) {
    const qLabels = getQuestionChoiceLabels(examCfg, q).slice(0, 5);
    const cCount = qLabels.length;
    const col = Math.floor(q / rowsPerCol), row = q % rowsPerCol;
    const cL = ansLeft + col * colSpan + 0.015;
    const cR = ansLeft + (col + 1) * colSpan - 0.015;
    const numU = cL + 0.042;
    const bStart = cL + 0.115;
    const bEnd = cR - 0.032;
    const stepV = rowsPerCol > 1 ? (ansBottom - ansTop - 0.04) / (rowsPerCol - 0.4) : 0;
    const v = ansTop + 0.032 + row * stepV;
    const rBubble = numCols === 1 ? 0.022 : 0.0175;
    const bubbles = [];
    for (let c = 0; c < cCount; c++) {
      bubbles.push({
        choiceIndex: c,
        label: qLabels[c],
        u: cCount === 1 ? bStart : bStart + c * ((bEnd - bStart) / (cCount - 1)),
        v,
        r: rBubble
      });
    }
    questions.push({ qIndex: q, qNum: q + 1, col, row, numPos: { u: numU, v }, bubbles });
  }

  return {
    isQuiz4Up: true,
    canonW, canonH, aspect, fidSizeNorm: 0.042,
    orientTop: { u: 0.50, v: 0.020 },
    orientBottom: { u: 0.50, v: 0.980 },
    masterMarker: { u: 0.026, v: 0.335 },
    qrRect: { u: 0.77, v: 0.055, w: 0.175, h: 0.175 / aspect },
    headerBox: { u: 0.05, v: 0.050, w: 0.90, h: setCount > 1 ? 0.210 : 0.195 },
    answerBox: { u: 0.05, v: needNoGrid ? 0.450 : 0.270, w: 0.90, h: needNoGrid ? 0.500 : 0.680 },
    setBubbles,
    studentNoGrid,
    numCols,
    rowsPerCol,
    questions
  };
}

async function renderSingleQuiz4UpFrame(ctx, originX, originY, frameW, frameH, examCfg, studentInfo) {
  const isMaster = !studentInfo || Boolean(studentInfo.isMaster);
  const bp = getQuiz4UpBlueprint(examCfg, isMaster);
  const pxX = u => originX + u * frameW;
  const pxY = v => originY + v * frameH;
  const pxR = r => r * frameW;
  const fontBase = 'inter, seed, sans-serif';

  const fidPx = bp.fidSizeNorm * frameW;
  ctx.fillStyle = '#000000';
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([cu, cv]) => {
    ctx.fillRect(Math.round(pxX(cu) - fidPx / 2), Math.round(pxY(cv) - fidPx / 2), Math.round(fidPx), Math.round(fidPx));
  });
  ctx.fillRect(Math.round(pxX(bp.orientTop.u) - fidPx * 0.62), Math.round(pxY(bp.orientTop.v) - fidPx * 0.18), Math.round(fidPx * 1.24), Math.round(fidPx * 0.36));
  if (isMaster && bp.masterMarker) {
    ctx.beginPath(); ctx.arc(pxX(bp.masterMarker.u), pxY(bp.masterMarker.v), fidPx * 0.24, 0, Math.PI * 2); ctx.fill();
  }

  const hb = bp.headerBox;
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
  drawRoundedRectPath(ctx, pxX(hb.u), pxY(hb.v), hb.w * frameW, hb.h * frameH, 10); ctx.stroke();

  const pad = frameW * 0.022;
  ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.font = `700 ${Math.round(frameW * 0.025)}px ${fontBase}`;
  ctx.fillText(String(examCfg.title || examCfg.subjectName || 'Quiz').slice(0, 26), pxX(hb.u) + pad, pxY(hb.v) + pad * 0.65);
  ctx.font = `500 ${Math.round(frameW * 0.020)}px ${fontBase}`;
  ctx.fillStyle = '#334155';
  if (!isMaster && studentInfo) {
    ctx.fillText(`${studentInfo.fullName || '-'}`, pxX(hb.u) + pad, pxY(hb.v) + frameH * 0.055);
    ctx.fillText(`ห้อง ${studentInfo.sheetName || '-'} • เลขที่ ${studentInfo.no || '-'}`, pxX(hb.u) + pad, pxY(hb.v) + frameH * 0.095);
  } else {
    ctx.fillText('ชื่อ: ....................................................', pxX(hb.u) + pad, pxY(hb.v) + frameH * 0.058);
    ctx.fillText('ห้อง: ................. เลขที่: .........', pxX(hb.u) + pad, pxY(hb.v) + frameH * 0.102);
  }

  function drawQuizBubble(u, v, rNorm, lbl) {
    const cx = pxX(u), cy = pxY(v), rad = pxR(rNorm);
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#64748b'; ctx.stroke();
    if (lbl) {
      ctx.fillStyle = '#475569'; ctx.font = `600 ${Math.round(rad * 1.08)}px ${fontBase}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, cx, cy + rad * 0.04);
    }
  }

  if (bp.setBubbles) {
    ctx.fillStyle = '#0f172a'; ctx.font = `700 ${Math.round(frameW * 0.020)}px ${fontBase}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('ชุดสอบ:', pxX(hb.u) + pad, pxY(bp.setBubbles[0].v));
    bp.setBubbles.forEach(b => drawQuizBubble(b.u, b.v, b.r, b.code));
  }

  if (bp.studentNoGrid) {
    const sb = bp.studentNoGrid.box;
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4;
    drawRoundedRectPath(ctx, pxX(sb.u), pxY(sb.v), sb.w * frameW, sb.h * frameH, 8); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(frameW * 0.019)}px ${fontBase}`;
    ctx.fillText('ฝนเลขที่ 2 หลัก (เช่น เลขที่ 5 ฝน 0 และ 5)', pxX(sb.u) + pad * 0.8, pxY(sb.v) + pad * 0.4);
    ctx.font = `600 ${Math.round(frameW * 0.018)}px ${fontBase}`; ctx.textBaseline = 'middle';
    ctx.fillText('สิบ', pxX(sb.u) + pad * 0.8, pxY(bp.studentNoGrid.tens[0].v));
    ctx.fillText('หน่วย', pxX(sb.u) + pad * 0.8, pxY(bp.studentNoGrid.ones[0].v));
    bp.studentNoGrid.tens.forEach(b => drawQuizBubble(b.u, b.v, b.r, b.label));
    bp.studentNoGrid.ones.forEach(b => drawQuizBubble(b.u, b.v, b.r, b.label));
  }

  const ab = bp.answerBox;
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
  drawRoundedRectPath(ctx, pxX(ab.u), pxY(ab.v), ab.w * frameW, ab.h * frameH, 10); ctx.stroke();
  if (bp.numCols === 2) {
    const midX = pxX(ab.u) + (ab.w * frameW) / 2;
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(midX, pxY(ab.v) + 8); ctx.lineTo(midX, pxY(ab.v) + ab.h * frameH - 8); ctx.stroke();
  }

  bp.questions.forEach(q => {
    const rPx = pxR(q.bubbles[0].r);
    ctx.fillStyle = '#0f172a'; ctx.font = `700 ${Math.round(rPx * 1.1)}px ${fontBase}`;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(`${q.qNum}.`, pxX(q.numPos.u) + rPx * 0.6, pxY(q.numPos.v));
    q.bubbles.forEach(b => drawQuizBubble(b.u, b.v, b.r, b.label));
  });

  await drawOmrQr(ctx, examCfg.id || 'PREVIEW', studentInfo, pxX(bp.qrRect.u), pxY(bp.qrRect.v), bp.qrRect.w * frameW);
}

// ============================================================================
// 4. CUSTOM STUDIO SCANNER & GRADER (MULTI-SECTION, NUMERIC, SET A-D, RUBRICS)
// ============================================================================

function gradeStudioLatticeSheet(sourceCanvas, lattice, activeExam) {
  const plan = buildStudioLatticePlan(activeExam);
  if (lattice.numBlocks !== plan.numBlocks || lattice.numRowIntervals !== plan.numFidRowIntervals) {
    return {
      found: false,
      error: `โครงสร้างตารางบนกระดาษ (${lattice.numBlocks}×${lattice.numRowIntervals}) ไม่ตรงกับชุดสอบนี้ (${plan.numBlocks}×${plan.numFidRowIntervals})`
    };
  }

  const cellW = 200, cellH = 125;
  const pitchY = cellH / 5;
  const bubbleRad = pitchY * 0.33;
  const unitsX = plan.unitsPerBlockX;

  const warped = warpEvalBeeLatticeCanvas(sourceCanvas.getContext('2d'), sourceCanvas.width, sourceCanvas.height, lattice, cellW, cellH);
  const { bin } = computeAdaptiveThreshold(warped.gray, warped.width, warped.height, 0.82);

  function mapToFullPage(blockIdx, uUnit, kGlobal) {
    const uInBlock = uUnit / unitsX;
    const rCell = Math.max(0, Math.min(lattice.numRowIntervals - 1, Math.floor(kGlobal / 5)));
    const vInCell = (kGlobal - rCell * 5) / 5;
    const bClamped = Math.max(0, Math.min(lattice.numBlocks - 1, blockIdx));
    const H = warped.cellHomographies[rCell][bClamped];
    if (!H) return null;
    const p = mapUnitToHomography(H, uInBlock, vInCell);
    const pRight = mapUnitToHomography(H, uInBlock + (bubbleRad / cellW), vInCell);
    return { x: p.x, y: p.y, r: Math.max(5.5, Math.hypot(pRight.x - p.x, pRight.y - p.y) * 1.32) };
  }

  function sampleBubble(blockIdx, uUnit, kGlobal) {
    const cx = (blockIdx + uUnit / unitsX) * cellW;
    const cy = kGlobal * pitchY;
    return measureDiskDarkness(warped.gray, bin, warped.width, warped.height, cx, cy, bubbleRad);
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = sourceCanvas.width; outCanvas.height = sourceCanvas.height;
  const outCtx = outCanvas.getContext('2d');
  outCtx.drawImage(sourceCanvas, 0, 0);

  lattice.grid.forEach(row => row.forEach(pt => {
    if (!pt) return;
    outCtx.beginPath(); outCtx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    outCtx.fillStyle = '#10b981'; outCtx.fill();
  }));

  function readVerticalDigits(gridSpec) {
    if (!gridSpec) return '';
    const digits = [];
    let anyMarked = false;
    for (let c = 0; c < gridSpec.colsU.length; c++) {
      const cu = gridSpec.colsU[c];
      const scores = [];
      for (let d = 0; d <= 9; d++) scores.push(sampleBubble(gridSpec.blockIdx, cu, gridSpec.digitStartK + d));
      const m = detectMarkedIndicesInGroup(scores, 0.24, 0.13);
      if (m.length === 1) {
        anyMarked = true;
        digits.push(m[0]);
        const pt = mapToFullPage(gridSpec.blockIdx, cu, gridSpec.digitStartK + m[0]);
        if (pt) { outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.strokeStyle = '#2563eb'; outCtx.lineWidth = 3; outCtx.stroke(); }
      } else {
        digits.push(null);
      }
    }
    if (!anyMarked || digits.some(x => x === null)) return '';
    return digits.join('');
  }

  // 1) Read Student Roll No & Student ID
  const rawRoll = readVerticalDigits(plan.rollGrid);
  const bubbledNo = rawRoll && Number(rawRoll) > 0 ? String(Number(rawRoll)) : '';
  const bubbledSid = readVerticalDigits(plan.sidGrid);

  // 2) Read Exam Set (A / B / C / D)
  const flagged = [];
  let examSet = 'A';
  if (plan.setBox) {
    const sb = plan.setBox;
    const setScores = sb.colsU.map(cu => sampleBubble(sb.blockIdx, cu, sb.bubbleK));
    const mSet = detectMarkedIndicesInGroup(setScores, 0.24, 0.13);
    if (mSet.length === 1) {
      examSet = sb.codes[mSet[0]];
      const pt = mapToFullPage(sb.blockIdx, sb.colsU[mSet[0]], sb.bubbleK);
      if (pt) { outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.strokeStyle = '#7c3aed'; outCtx.lineWidth = 3.2; outCtx.stroke(); }
    } else {
      flagged.push('SET');
    }
  }

  // 3) Read Teacher Rubric Score Bubbles (if printed on sheet)
  let bubbledSubj = null;
  let rubricScores = null;
  if (plan.rubricGrid) {
    const rg = plan.rubricGrid;
    if (rg.mode === 'parts') {
      const pVals = [];
      let anyRub = false;
      rg.colsU.forEach((cu, idx) => {
        const maxD = Math.min(9, Math.ceil(rg.parts[idx].max));
        const dScores = [];
        for (let d = 0; d <= maxD; d++) dScores.push(sampleBubble(rg.blockIdx, cu, rg.digitStartK + d));
        const mD = detectMarkedIndicesInGroup(dScores, 0.24, 0.13);
        const hScore = sampleBubble(rg.blockIdx, cu, rg.halfK);
        const hasHalf = hScore >= 0.30;
        if (mD.length === 1 || hasHalf) {
          anyRub = true;
          const v = Math.min(rg.parts[idx].max, (mD.length === 1 ? mD[0] : 0) + (hasHalf ? 0.5 : 0));
          pVals.push(v);
          if (mD.length === 1) {
            const pt = mapToFullPage(rg.blockIdx, cu, rg.digitStartK + mD[0]);
            if (pt) { outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.strokeStyle = '#0284c7'; outCtx.lineWidth = 3; outCtx.stroke(); }
          }
        } else {
          pVals.push(0);
        }
      });
      if (anyRub) {
        rubricScores = pVals;
        bubbledSubj = pVals.reduce((a, b) => a + b, 0);
      }
    } else {
      const maxTens = Math.min(9, Math.floor(rg.maxSubj / 10));
      const tScores = [];
      for (let d = 0; d <= maxTens; d++) tScores.push(maxTens > 0 ? sampleBubble(rg.blockIdx, rg.tensU, rg.digitStartK + d) : 0);
      const oScores = [];
      for (let d = 0; d <= 9; d++) oScores.push(sampleBubble(rg.blockIdx, rg.onesU, rg.digitStartK + d));
      const mT = maxTens > 0 ? detectMarkedIndicesInGroup(tScores, 0.24, 0.13) : [];
      const mO = detectMarkedIndicesInGroup(oScores, 0.24, 0.13);
      const hasHalf = sampleBubble(rg.blockIdx, rg.halfU, rg.halfK) >= 0.30;
      if (mO.length === 1 || mT.length === 1 || hasHalf) {
        const tVal = mT.length === 1 ? mT[0] : 0;
        const oVal = mO.length === 1 ? mO[0] : 0;
        bubbledSubj = Math.min(rg.maxSubj, tVal * 10 + oVal + (hasHalf ? 0.5 : 0));
        if (mT.length === 1) {
          const pt = mapToFullPage(rg.blockIdx, rg.tensU, rg.digitStartK + mT[0]);
          if (pt) { outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.strokeStyle = '#0284c7'; outCtx.lineWidth = 3; outCtx.stroke(); }
        }
        if (mO.length === 1) {
          const pt = mapToFullPage(rg.blockIdx, rg.onesU, rg.digitStartK + mO[0]);
          if (pt) { outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.strokeStyle = '#0284c7'; outCtx.lineWidth = 3; outCtx.stroke(); }
        }
      }
    }
  }

  // 4) Read & Grade All Question Slots
  const answers = [];
  const defaultPts = Number(activeExam.defaultPoints ?? 1);
  const wrongPen = Math.abs(Number(activeExam.wrongPenalty || 0));
  const multiMode = activeExam.multiAnswerMode === 'any' ? 'any' : 'exact';
  let correctCount = 0, wrongCount = 0, blankCount = 0, rawObjScore = 0, maxRawObjScore = 0;

  for (const sl of plan.questionSlots) {
    const q = sl.qIndex;
    const rule = (activeExam.questions && activeExam.questions[q]) || {};
    const pts = (rule.pts !== undefined && !isNaN(Number(rule.pts))) ? Number(rule.pts) : defaultPts;
    const isFree = Boolean(rule.free);
    const rawKey = getOmrQuestionKeyForSet(activeExam, q, examSet);
    const keyArr = Array.isArray(rawKey) ? rawKey.map(Number) : [];
    maxRawObjScore += pts;

    if (sl.kind === 'numeric') {
      const colMarks = [];
      let anyDigit = false, ambig = false;
      for (let p = 0; p < sl.totalDigits; p++) {
        const cu = sl.u0 + p * sl.du;
        const dScores = [];
        for (let d = 0; d <= 9; d++) dScores.push(sampleBubble(sl.blockIdx, cu, sl.kDigit0 + d));
        const m = detectMarkedIndicesInGroup(dScores, 0.24, 0.13);
        if (m.length === 1) {
          anyDigit = true;
          colMarks.push(m[0]);
        } else if (m.length > 1) {
          anyDigit = true;
          ambig = true;
          colMarks.push(m[0]);
        } else {
          colMarks.push(null);
        }
      }

      const encoded = [];
      if (anyDigit) {
        let seenFirst = false;
        for (let p = 0; p < sl.totalDigits; p++) {
          if (colMarks[p] !== null) {
            seenFirst = true;
            encoded.push(p * 10 + colMarks[p]);
          } else if (!seenFirst && p < sl.digits) {
            // Leading blank integer column treated as 0 (so bubbling _42 matches 042)
            encoded.push(p * 10 + 0);
          } else {
            ambig = true;
          }
        }
      }
      if (!anyDigit || ambig) flagged.push(q + 1);
      answers.push(encoded);

      if (isFree) {
        correctCount++; rawObjScore += pts;
        continue;
      }
      if (!encoded.length || !keyArr.length) {
        blankCount++;
        continue;
      }
      const isCorrect = (encoded.length === keyArr.length && keyArr.every(k => encoded.includes(k)));
      if (isCorrect) {
        correctCount++; rawObjScore += pts;
        colMarks.forEach((d, p) => {
          if (d === null) return;
          const pt = mapToFullPage(sl.blockIdx, sl.u0 + p * sl.du, sl.kDigit0 + d);
          if (pt) { outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.fillStyle = 'rgba(16,185,129,0.25)'; outCtx.fill(); outCtx.strokeStyle = '#059669'; outCtx.lineWidth = 3; outCtx.stroke(); }
        });
      } else {
        wrongCount++; rawObjScore -= wrongPen;
        colMarks.forEach((d, p) => {
          if (d === null) return;
          const pt = mapToFullPage(sl.blockIdx, sl.u0 + p * sl.du, sl.kDigit0 + d);
          if (pt) { outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.fillStyle = 'rgba(239,68,68,0.25)'; outCtx.fill(); outCtx.strokeStyle = '#dc2626'; outCtx.lineWidth = 3; outCtx.stroke(); }
        });
        keyArr.forEach(code => {
          const p = Math.floor(code / 10), d = code % 10;
          const pt = mapToFullPage(sl.blockIdx, sl.u0 + p * sl.du, sl.kDigit0 + d);
          if (pt) { outCtx.beginPath(); outCtx.setLineDash([4, 3]); outCtx.arc(pt.x, pt.y, pt.r * 1.05, 0, Math.PI * 2); outCtx.strokeStyle = '#10b981'; outCtx.lineWidth = 2.6; outCtx.stroke(); outCtx.setLineDash([]); }
        });
      }
      continue;
    }

    // Choice question slot
    const scores = [];
    for (let c = 0; c < sl.choiceCount; c++) {
      scores.push(sampleBubble(sl.blockIdx, sl.u0 + c * sl.du, sl.k));
    }
    const marked = detectMarkedIndicesInGroup(scores, 0.24, 0.13);
    const strength = Math.max(...scores);
    if (marked.length !== 1 || strength < 0.46 || scores.some((v, c) => v > 0.18 && !marked.includes(c))) flagged.push(q + 1);
    answers.push(marked);

    if (isFree) {
      correctCount++; rawObjScore += pts;
      const pFirst = mapToFullPage(sl.blockIdx, sl.u0, sl.k);
      if (pFirst) { outCtx.beginPath(); outCtx.arc(pFirst.x, pFirst.y, pFirst.r, 0, Math.PI * 2); outCtx.strokeStyle = '#10b981'; outCtx.lineWidth = 3; outCtx.stroke(); }
      continue;
    }
    if (!marked.length || !keyArr.length) {
      blankCount++;
      keyArr.forEach(kIdx => {
        const pt = mapToFullPage(sl.blockIdx, sl.u0 + kIdx * sl.du, sl.k);
        if (pt) { outCtx.beginPath(); outCtx.setLineDash([4, 3]); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.strokeStyle = '#f59e0b'; outCtx.lineWidth = 2.6; outCtx.stroke(); outCtx.setLineDash([]); }
      });
      continue;
    }

    const isCorrect = keyArr.length === 1
      ? (marked.length === 1 && marked[0] === keyArr[0])
      : (multiMode === 'any' ? marked.every(x => keyArr.includes(x)) : (marked.length === keyArr.length && keyArr.every(k => marked.includes(k))));

    if (isCorrect) {
      correctCount++; rawObjScore += pts;
      marked.forEach(mIdx => {
        const pt = mapToFullPage(sl.blockIdx, sl.u0 + mIdx * sl.du, sl.k);
        if (pt) { outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); outCtx.fillStyle = 'rgba(16,185,129,0.25)'; outCtx.fill(); outCtx.strokeStyle = '#059669'; outCtx.lineWidth = 3.2; outCtx.stroke(); }
      });
    } else {
      wrongCount++; rawObjScore -= wrongPen;
      marked.forEach(mIdx => {
        const pt = mapToFullPage(sl.blockIdx, sl.u0 + mIdx * sl.du, sl.k);
        if (!pt) return;
        const inKey = keyArr.includes(mIdx);
        outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        outCtx.fillStyle = inKey ? 'rgba(245,158,11,0.24)' : 'rgba(239,68,68,0.25)'; outCtx.fill();
        outCtx.strokeStyle = inKey ? '#d97706' : '#dc2626'; outCtx.lineWidth = 3.2; outCtx.stroke();
      });
      keyArr.forEach(kIdx => {
        const pt = mapToFullPage(sl.blockIdx, sl.u0 + kIdx * sl.du, sl.k);
        if (pt) { outCtx.beginPath(); outCtx.setLineDash([5, 3]); outCtx.arc(pt.x, pt.y, pt.r * 1.06, 0, Math.PI * 2); outCtx.strokeStyle = '#10b981'; outCtx.lineWidth = 2.8; outCtx.stroke(); outCtx.setLineDash([]); }
      });
    }
  }

  const clampedRawObj = Math.max(0, rawObjScore);
  const scaleTarget = Number(activeExam.scaleObjTo || 0) > 0 ? Number(activeExam.scaleObjTo) : 0;
  const effectiveMaxObj = scaleTarget > 0 ? scaleTarget : maxRawObjScore;
  const unroundedObj = (scaleTarget > 0 && maxRawObjScore > 0) ? (clampedRawObj / maxRawObjScore) * scaleTarget : clampedRawObj;
  const rMode = activeExam.roundingMode || 'exact2';
  const objScore = applyOmrRoundingClient(unroundedObj, rMode);
  const maxSubj = activeExam.hasSubjective ? Number(activeExam.subjectiveMax || 0) : 0;
  const subjScore = bubbledSubj !== null ? Math.min(maxSubj, Number(bubbledSubj.toFixed(2))) : 0;
  const totalScore = applyOmrRoundingClient(objScore + subjScore, rMode);
  const maxScore = Number((effectiveMaxObj + maxSubj).toFixed(2));

  // Overlay Summary Badge
  outCtx.save();
  const badgeW = 310, badgeH = 78, bx = outCanvas.width - badgeW - 24, by = 20;
  outCtx.fillStyle = 'rgba(15, 23, 42, 0.90)';
  drawRoundedRectPath(outCtx, bx, by, badgeW, badgeH, 14);
  outCtx.fill();
  outCtx.fillStyle = '#34d399';
  outCtx.font = '700 25px inter, seed, sans-serif';
  outCtx.textAlign = 'left'; outCtx.textBaseline = 'top';
  const setTag = plan.setBox ? ` [Set ${examSet}]` : '';
  outCtx.fillText(`Score: ${totalScore} / ${maxScore}${setTag}`, bx + 16, by + 11);
  outCtx.fillStyle = '#e2e8f0';
  outCtx.font = '600 13.5px inter, seed, sans-serif';
  const idTag = bubbledSid ? `ID ${bubbledSid} • ` : (bubbledNo ? `No.${bubbledNo} • ` : '');
  outCtx.fillText(`${idTag}✓ ${correctCount}  ✗ ${wrongCount}  ○ ${blankCount}${bubbledSubj !== null ? `  ✎ ${subjScore}` : ''}`, bx + 16, by + 46);
  outCtx.restore();

  return {
    found: true,
    flagged,
    annotatedDataUrl: outCanvas.toDataURL('image/jpeg', 0.86),
    qrMeta: readOmrQr(sourceCanvas.getContext('2d'), 0, 0, sourceCanvas.width, sourceCanvas.height),
    bubbledNo,
    bubbledSid,
    examSet,
    bubbledSubj,
    rubricScores,
    writtenSet: bubbledSubj !== null,
    answers,
    correctCount,
    wrongCount,
    blankCount,
    objScore,
    maxObjScore: Number(effectiveMaxObj.toFixed(2)),
    subjScore,
    maxSubjScore: maxSubj,
    totalScore,
    maxScore
  };
}

function gradeQuiz4UpQuadSheet(workCanvas, quad, activeExam) {
  const probeBp = getQuiz4UpBlueprint(activeExam, true);
  let warped = warpSingleQuad(workCanvas.getContext('2d'), workCanvas.width, workCanvas.height, quad, probeBp.canonW, probeBp.canonH);
  if (!warped) throw new Error('ปรับมุมมองภาพการ์ด A6 ไม่สำเร็จ');
  let { bin } = computeAdaptiveThreshold(warped.gray, warped.width, warped.height, 0.83);
  const W = warped.width, H = warped.height;

  const topBarDark = measureDiskDarkness(warped.gray, bin, W, H, probeBp.orientTop.u * W, probeBp.orientTop.v * H, W * 0.015);
  const botBarDark = measureDiskDarkness(warped.gray, bin, W, H, probeBp.orientBottom.u * W, probeBp.orientBottom.v * H, W * 0.015);
  if (botBarDark > topBarDark + 0.15) {
    const rotQuad = { tl: quad.br, tr: quad.bl, br: quad.tl, bl: quad.tr };
    const rewarped = warpSingleQuad(workCanvas.getContext('2d'), workCanvas.width, workCanvas.height, rotQuad, probeBp.canonW, probeBp.canonH);
    if (rewarped) {
      warped = rewarped;
      bin = computeAdaptiveThreshold(warped.gray, warped.width, warped.height, 0.83).bin;
    }
  }

  const qrMeta = readOmrQr(warped.ctx, Math.floor(W * 0.55), 0, Math.floor(W * 0.45), Math.floor(H * 0.34));
  const mmDark = measureDiskDarkness(warped.gray, bin, W, H, probeBp.masterMarker.u * W, probeBp.masterMarker.v * H, W * 0.011);
  const isMaster = qrMeta ? qrMeta.isMaster : (mmDark > 0.32);
  const bp = getQuiz4UpBlueprint(activeExam, isMaster);

  let bubbledNo = '';
  if (bp.studentNoGrid) {
    const tS = bp.studentNoGrid.tens.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W));
    const oS = bp.studentNoGrid.ones.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W));
    const mT = detectMarkedIndicesInGroup(tS, 0.23, 0.13), mO = detectMarkedIndicesInGroup(oS, 0.23, 0.13);
    if (mO.length === 1 && mT.length <= 1) {
      const nv = (mT.length === 1 ? mT[0] : 0) * 10 + mO[0];
      if (nv > 0) bubbledNo = String(nv);
    }
  }

  const flagged = [];
  let examSet = 'A';
  if (bp.setBubbles) {
    const sScores = bp.setBubbles.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W));
    const mSet = detectMarkedIndicesInGroup(sScores, 0.23, 0.13);
    if (mSet.length === 1) examSet = bp.setBubbles[mSet[0]].code;
    else flagged.push('SET');
  }

  let correctCount = 0, wrongCount = 0, blankCount = 0, rawObjScore = 0, maxRawObjScore = 0;
  const answers = [];
  const defaultPts = Number(activeExam.defaultPoints ?? 1), wrongPen = Math.abs(Number(activeExam.wrongPenalty || 0));
  const ctx = warped.ctx;

  bp.questions.forEach((qBp, q) => {
    const scores = qBp.bubbles.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W));
    const marked = detectMarkedIndicesInGroup(scores, 0.23, 0.13);
    const strength = Math.max(...scores);
    if (marked.length !== 1 || strength < 0.45 || scores.some((v, c) => v > 0.18 && !marked.includes(c))) flagged.push(q + 1);
    answers.push(marked);
    const rule = (activeExam.questions && activeExam.questions[q]) || {};
    const pts = (rule.pts !== undefined && !isNaN(Number(rule.pts))) ? Number(rule.pts) : defaultPts;
    const rawKey = getOmrQuestionKeyForSet(activeExam, q, examSet);
    const keyArr = Array.isArray(rawKey) ? rawKey.map(Number) : [];
    maxRawObjScore += pts;
    if (rule.free) { correctCount++; rawObjScore += pts; return; }
    if (!marked.length || !keyArr.length) { blankCount++; return; }
    const ok = keyArr.length === 1
      ? (marked.length === 1 && marked[0] === keyArr[0])
      : (activeExam.multiAnswerMode === 'any' ? marked.every(x => keyArr.includes(x)) : (marked.length === keyArr.length && keyArr.every(k => marked.includes(k))));
    if (ok) {
      correctCount++; rawObjScore += pts;
      marked.forEach(m => { const b = qBp.bubbles[m]; ctx.beginPath(); ctx.arc(b.u * W, b.v * H, b.r * W * 1.25, 0, Math.PI * 2); ctx.strokeStyle = '#059669'; ctx.lineWidth = 3; ctx.stroke(); });
    } else {
      wrongCount++; rawObjScore -= wrongPen;
      marked.forEach(m => { const b = qBp.bubbles[m]; ctx.beginPath(); ctx.arc(b.u * W, b.v * H, b.r * W * 1.25, 0, Math.PI * 2); ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3; ctx.stroke(); });
    }
  });

  const scaleTarget = Number(activeExam.scaleObjTo || 0) > 0 ? Number(activeExam.scaleObjTo) : 0;
  const effMaxObj = scaleTarget > 0 ? scaleTarget : maxRawObjScore;
  const unrounded = (scaleTarget > 0 && maxRawObjScore > 0) ? (Math.max(0, rawObjScore) / maxRawObjScore) * scaleTarget : Math.max(0, rawObjScore);
  const rMode = activeExam.roundingMode || 'exact2';
  const objScore = applyOmrRoundingClient(unrounded, rMode);
  const maxSubj = activeExam.hasSubjective ? Number(activeExam.subjectiveMax || 0) : 0;

  return {
    flagged,
    annotatedDataUrl: warped.canvas.toDataURL('image/jpeg', 0.86),
    qrMeta,
    bubbledNo,
    bubbledSid: '',
    examSet,
    bubbledSubj: null,
    answers,
    correctCount,
    wrongCount,
    blankCount,
    objScore,
    maxObjScore: Number(effMaxObj.toFixed(2)),
    subjScore: 0,
    maxSubjScore: maxSubj,
    totalScore: objScore,
    maxScore: Number((effMaxObj + maxSubj).toFixed(2))
  };
}

// ============================================================================
// 5. MULTI-SET ANSWER KEY EDITOR & BLUEPRINT TOPIC ANALYTICS
// ============================================================================

function switchEditingExamSet(setCode) {
  OMR_STATE.editingSet = SET_CODES.includes(setCode) ? setCode : 'A';
  renderOmrKeyEditor();
}

function copySetKeyFromA(targetSet) {
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.studio?.enabled || targetSet === 'A') return;
  if (!ex.studio.setKeys) ex.studio.setKeys = {};
  ex.studio.setKeys[targetSet] = ex.questions.map(q => [...(q.ans || [])]);
  renderOmrKeyEditor();
  School.saveKeyDraft();
  showToast(`คัดลอกเฉลยจากชุด A ไปยังชุด ${targetSet} เรียบร้อยแล้ว`, 'success');
}

function setNumericQuestionKey(qIdx, rawText) {
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.questions[qIdx]) return;
  const q = ex.questions[qIdx];
  const activeSet = (ex.studio?.enabled && ex.studio.setCount > 1) ? (OMR_STATE.editingSet || 'A') : 'A';
  const encoded = encodeNumericAnswerText(rawText, q.digits || 3, q.decDigits || 0);
  if (activeSet === 'A') {
    q.ansText = String(rawText ?? '').trim();
    q.ans = encoded;
  } else {
    if (!ex.studio.setKeys) ex.studio.setKeys = {};
    if (!Array.isArray(ex.studio.setKeys[activeSet])) ex.studio.setKeys[activeSet] = ex.questions.map(x => [...(x.ans || [])]);
    ex.studio.setKeys[activeSet][qIdx] = encoded;
  }
  renderOmrKeyEditor();
  School.saveKeyDraft();
}

function onOmrRevSetChange() {
  const review = OMR_STATE.pendingReview;
  const ex = OMR_STATE.activeExam;
  if (!review || !ex) return;
  const nextSet = document.getElementById('omrRevSetSelect').value || 'A';
  const sr = review.scanRes;
  sr.examSet = nextSet;
  if (Array.isArray(sr.flagged)) sr.flagged = sr.flagged.filter(f => f !== 'SET');
  Object.assign(sr, scoreReview(ex, sr.answers, sr.subjScore, nextSet));
  document.getElementById('omrRevScoreBig').textContent = `${sr.totalScore} / ${sr.maxScore}`;
  document.getElementById('omrRevBreakdown').textContent =
    `ชุด ${nextSet} • ถูก ${sr.correctCount} • ผิด ${sr.wrongCount} • ไม่ฝน ${sr.blankCount}` +
    (ex.hasSubjective ? ` • ปรนัย ${sr.objScore} + อัตนัย ${sr.subjScore}` : '');
  School.editor();
  if (review.batchIndex >= 0 && OMR_STATE.batchQueue[review.batchIndex]) {
    OMR_STATE.batchQueue[review.batchIndex].saved = false;
    renderOmrBatchQueue();
  }
}

function onOmrRevRubricPartInput() {
  const review = OMR_STATE.pendingReview;
  const ex = OMR_STATE.activeExam;
  if (!review || !ex) return;
  const inputs = Array.from(document.querySelectorAll('#omrRevRubricsInputs input[data-rb-idx]'));
  if (!inputs.length) return;
  const vals = inputs.map(inp => {
    const max = Number(inp.dataset.rbMax || 100);
    return Math.min(max, Math.max(0, Number(inp.value) || 0));
  });
  review.scanRes.rubricScores = vals;
  const sum = Number(vals.reduce((a, b) => a + b, 0).toFixed(2));
  const subjInp = document.getElementById('omrRevSubjInput');
  if (subjInp) {
    subjInp.value = sum;
    onOmrRevSubjChange();
  }
}

function renderOmrBlueprintTopicAnalytics(ex, results) {
  const card = document.getElementById('omrBlueprintAnalysisCard');
  const wrap = document.getElementById('omrBlueprintAnalysisWrap');
  if (!card || !wrap) return;

  if (!ex || !results.length || !ex.studio?.enabled || (!ex.studio.sections?.some(s => s.topic) && (ex.studio.sections?.length || 0) <= 1)) {
    card.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }

  card.classList.remove('hidden');
  const st = ex.studio;
  let cursor = 0;
  const rowsHtml = st.sections.map((sec, idx) => {
    const qStart = cursor;
    const qEnd = cursor + sec.count;
    cursor = qEnd;
    let totalEarned = 0, totalPossiblePerStu = 0;
    for (let q = qStart; q < qEnd; q++) {
      const rule = (ex.questions && ex.questions[q]) || {};
      const pts = Number(rule.pts ?? sec.pts ?? ex.defaultPoints ?? 1);
      totalPossiblePerStu += pts;
      results.forEach(r => {
        const setKey = getOmrQuestionKeyForSet(ex, q, r.examSet);
        const ev = scoreReview({ ...ex, questionCount: 1, scaleObjTo: 0, wrongPenalty: 0, hasSubjective: false, questions: [{ ...rule, ans: setKey, pts }] }, [r.answers?.[q] || []], 0, 'A');
        totalEarned += ev.objScore;
      });
    }
    const meanPts = results.length > 0 ? totalEarned / results.length : 0;
    const pct = totalPossiblePerStu > 0 ? Math.round((meanPts / totalPossiblePerStu) * 100) : 0;
    const barCls = pct >= 70 ? 'emerald' : (pct >= 45 ? 'amber' : 'rose');
    return `
      <tr>
        <td style="font-weight:700;">${escapeHtml(sec.title || `ตอนที่ ${idx + 1}`)} <span style="font-size:11.5px;color:var(--text-muted);">(${sec.count} ข้อ)</span></td>
        <td>${sec.topic ? `<span class="badge badge-primary">${escapeHtml(sec.topic)}</span>` : '<span style="color:var(--text-muted);font-size:12px;">-</span>'}</td>
        <td class="c num-tab" style="font-weight:700;">${meanPts.toFixed(2)} / ${Number(totalPossiblePerStu.toFixed(2))}</td>
        <td style="min-width:160px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="bar-track" style="flex:1;height:8px;"><div class="bar-fill ${barCls}" style="width:${pct}%"></div></div>
            <span class="num-tab" style="font-weight:800;font-size:12px;min-width:38px;text-align:right;">${pct}%</span>
          </div>
        </td>
      </tr>`;
  }).join('');

  wrap.innerHTML = `
    <div style="overflow-x:auto;">
      <table class="clean-table">
        <thead>
          <tr>
            <th>ตอนข้อสอบ</th>
            <th>หัวข้อ / ตัวชี้วัด</th>
            <th class="c">คะแนนเฉลี่ยของห้อง</th>
            <th class="c">ความแม่นยำเฉลี่ย</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>`;
}

/**
 * TPS Smart Check — Takpittayakhom School & EvalBee-Compatible OMR Engine (omr.js)
 * รองรับ:
 * 1) กระดาษคำตอบมาตรฐาน โรงเรียนตากพิทยาคม (EvalBee Multi-Fiducial Lattice Grid) — ใช้ตรวจกระดาษคำตอบเดิมที่มีอยู่ได้ทันที!
 * 2) โหมดประหยัดกระดาษ A5 ครึ่งแผ่น (2 ใบใน 1 หน้า A4)
 * 3) อัปโหลดไฟล์ PDF หลายหน้า (จากเครื่องสแกนเอกสาร ADF) / รูปภาพหลายใบ / สแกนสดผ่านกล้องมือถือ
 * 4) แปลงสัดส่วนคะแนนเต็มอัตโนมัติ (เช่น 30 ข้อ = 10 คะแนน) + ปัดเศษ + เฉลยหลายคำตอบ + ฟรีคะแนน + คะแนนอัตนัย
 * 5) ภาพผลตรวจ Overlay วงเขียว/แดง บนใบกระดาษคำตอบเต็มแผ่นสไตล์ EvalBee + ซิงก์ลง Google Sheet + วิเคราะห์สถิติรายข้อ
 */

const CHOICE_LABELS_MAP = {
  tf_en: ['T', 'F'],
  tf_th: ['ถูก', 'ผิด'],
  eng3: ['A', 'B', 'C'],
  thai3: ['ก', 'ข', 'ค'],
  num3: ['1', '2', '3'],
  eng4: ['A', 'B', 'C', 'D'],
  thai4: ['ก', 'ข', 'ค', 'ง'],
  eng5: ['A', 'B', 'C', 'D', 'E'],
  thai5: ['ก', 'ข', 'ค', 'ง', 'จ'],
  num4: ['1', '2', '3', '4'],
  num5: ['1', '2', '3', '4', '5'],
  eng6: ['A', 'B', 'C', 'D', 'E', 'F'],
  thai6: ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ'],
  eng8: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
};

const COURSE_PREFIX_EN = ['T', 'M', 'SC', 'SO', 'HE', 'AR', 'OC', 'E'];
const COURSE_PREFIX_TH = ['ท', 'ค', 'ว', 'ส', 'พ', 'ศ', 'ก', 'อ'];

const OMR_STATE = {
  extraRooms: [],
  exams: [],
  resultCounts: {},
  activeExamId: '',
  activeExam: null,
  subTab: 'setup', // 'setup' | 'key' | 'sheets' | 'scan' | 'results'
  results: [],
  sheetPrintMode: 'master', // 'master' | 'qr' (individual pre-filled)
  sheetRoom: '',
  sheetClassData: null,
  sheetSelectedIds: new Set(),
  scanRoom: '',
  scanClassData: null,
  scanRosterCache: new Map(),
  camStream: null,
  camActive: false,
  camLoopId: null,
  steadyFrames: 0,
  lastAutoCaptureAt: 0,
  isProcessingScan: false,
  pendingReview: null,
  batchQueue: [],
  activeBatchIndex: -1,
  customLogoImg: null,
  editingSet: 'A',
  liveSampleMode: 'master',
  lastStudioLiveCanvas: null
};

function getChoiceLabels(choiceType) {
  return CHOICE_LABELS_MAP[choiceType] || CHOICE_LABELS_MAP.eng4;
}

function resetOmrClientState() {
  stopOmrCamera();
  OMR_STATE.exams = [];
  OMR_STATE.resultCounts = {};
  OMR_STATE.activeExamId = '';
  OMR_STATE.activeExam = null;
  OMR_STATE.results = [];
  OMR_STATE.sheetRoom = '';
  OMR_STATE.sheetClassData = null;
  OMR_STATE.sheetSelectedIds = new Set();
  OMR_STATE.extraRooms = [];
  OMR_STATE.scanRoom = '';
  OMR_STATE.scanClassData = null;
  OMR_STATE.scanRosterCache.clear();
  OMR_STATE.pendingReview = null;
  OMR_STATE.batchQueue = [];
  OMR_STATE.activeBatchIndex = -1;
}

function applyOmrRoundingClient(val, mode) {
  if (mode === 'int') return Math.round(val);
  if (mode === 'half') return Math.round(val * 2) / 2;
  return Number(val.toFixed(2));
}

function createDefaultOmrExam() {
  const qCount = 30;
  const questions = Array.from({ length: qCount }, () => ({ ans: [0], pts: 1, free: false }));
  return {
    id: '',
    title: '',
    paperMode: 'tak_evalbee', // 'tak_evalbee' | 'a5_2up' | 'quiz_4up'
    studentIdMode: 'both',
    questionCount: qCount,
    choiceType: 'eng4',
    choiceCount: 4,
    defaultPoints: 1,
    scaleObjTo: 0,
    roundingMode: 'exact2',
    wrongPenalty: 0,
    multiAnswerMode: 'exact',
    hasSubjective: false,
    subjectiveMax: 10,
    schoolName: 'Takpittayakhom School',
    headerLang: 'th',
    gradeLevel: '',
    courseCode: '',
    assessmentType: 'midterm',
    semester: '2',
    academicYear: '2026',
    subjectName: '',
    examDate: '',
    defaultSyncMode: 'none',
    defaultSyncSection: 'กลางภาค',
    defaultSyncColTitle: '',
    studio: {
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
        { id: 'sec_1', title: 'ตอนที่ 1: ปรนัย', topic: '', kind: 'choice', choiceType: 'eng4', count: qCount, digits: 3, decDigits: 0, pts: 1 }
      ],
      setKeys: {}
    },
    questions: questions
  };
}

// Load persisted custom school logo if uploaded previously
function loadSavedOmrLogoImage() {
  const raw = safeStorageGet('tps_omr_school_logo', '');
  const clearBtn = document.getElementById('btnClearOmrLogo');
  if (!raw) {
    OMR_STATE.customLogoImg = null;
    if (clearBtn) clearBtn.classList.add('hidden');
    return Promise.resolve(null);
  }
  if (clearBtn) clearBtn.classList.remove('hidden');
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => { OMR_STATE.customLogoImg = img; resolve(img); };
    img.onerror = () => { OMR_STATE.customLogoImg = null; resolve(null); };
    img.src = raw;
  });
}

function handleOmrLogoUpload(event) {
  const file = event.target && event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    const c = document.createElement('canvas');
    const img = new Image();
    img.onload = async () => {
      const maxS = 260;
      const sc = Math.min(1, maxS / Math.max(img.width, img.height));
      c.width = Math.round(img.width * sc);
      c.height = Math.round(img.height * sc);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      safeStorageSet('tps_omr_school_logo', c.toDataURL('image/png'));
      await loadSavedOmrLogoImage();
      showToast('บันทึกตราโรงเรียนสำหรับหัวกระดาษคำตอบแล้ว', 'success');
      if (OMR_STATE.subTab === 'sheets') renderOmrSheetPreview();
      if (typeof scheduleStudioLivePreview === 'function') scheduleStudioLivePreview(true);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function clearOmrCustomLogo() {
  safeStorageRemove('tps_omr_school_logo');
  OMR_STATE.customLogoImg = null;
  const clearBtn = document.getElementById('btnClearOmrLogo');
  if (clearBtn) clearBtn.classList.add('hidden');
  showToast('รีเซ็ตกลับไปใช้ตรามาตรฐานแล้ว', 'success');
  if (OMR_STATE.subTab === 'sheets') renderOmrSheetPreview();
  if (typeof scheduleStudioLivePreview === 'function') scheduleStudioLivePreview(true);
}

// ============================================================================
// 1. EVALBEE / TAKPITTAYAKHOM MULTI-FIDUCIAL LATTICE SPECIFICATION
// ============================================================================

/**
 * คำนวณโครงสร้างตารางมาร์กเกอร์สี่เหลี่ยมดำ (EvalBee Standard Lattice)
 * - ทุกๆ 1 ช่วงมาร์กเกอร์แนวตั้ง = 5 แถววงกลม (k = 0, 5, 10, 15, 20...)
 * - บล็อกที่ 0 (ซ้ายสุด): Number (เลขที่ 2 หลัก 00–99, แถว 0..9 อยู่ที่ k = 3..12, คอลัมน์วงกลม u = 3/unitsX, 4/unitsX)
 * - บล็อกที่ 1..numQCols: ข้อสอบปรนัย (แถวข้อที่ r=0..rowsPerCol-1 อยู่ที่ k = 2 + r, วงกลมตัวเลือก c อยู่ที่ u = (3 + c)/unitsX)
 */
// Printed midterm form E22102. Persist with the existing exam fields.
function basic35(ex){
  return !ex?.studio?.enabled && ex?.courseCode==='E22102'&&Number(ex.questionCount)===35&&ex.choiceType==='eng5'&&ex.paperMode==='tak_evalbee'
}
async function importBasicEnglish(input){
  const file=input.files[0];input.value='';
  if(!file)return;
  try{
    const k=JSON.parse(await file.text());
    if(Smart.activeSubject()?.code!=='E22102')throw Error('เลือกวิชาภาษาอังกฤษพื้นฐานก่อน');
    if(k.course!=='E22102'||!Array.isArray(k.groups)||k.groups.length!==5||
       k.groups.some((g,i)=>typeof g!=='string'||g.length!==(i<2?10:5)||!(i===4?/^[A-E]+$/:/^[A-D]+$/).test(g)))throw Error('ไฟล์ไม่ตรงกับ E22102 แบบ 35 ข้อ');
    const s=OMR_STATE;
    if(s.isProcessingScan||s.savingBatch||s.batchQueue.some(x=>!x.saved)||!Smart.canLeave())throw Error('บันทึกงานสแกนที่ค้างก่อน');
    if(!confirm('เปิดชุดใหม่ E22102 ปรนัย 35 ข้อ 17.5 คะแนน ข้อเขียน 2.5 คะแนน ตรวจเฉลยก่อนบันทึก ชุดปัจจุบันที่ยังไม่บันทึกจะถูกปิด'))return;
    startCreateNewOmrExam();
    const ex=s.activeExam;
    Object.assign(ex,{title:'Basic English E22102 • Midterm 2/2569',courseCode:k.course,subjectName:'Basic English',choiceType:'eng5',choiceCount:5,questionCount:35,defaultPoints:0.5,scaleObjTo:17.5,hasSubjective:true,subjectiveMax:2.5,studio:{enabled:false},questions:Array.from(k.groups.join(''),v=>({ans:['ABCDE'.indexOf(v)],pts:0.5,free:false}))});
    populateOmrSetupForm(ex);renderOmrKeyEditor();updateOmrHeaderSummary();switchOmrSubTab('key');
  }catch(e){showToast(e.message,'error')}
}
function basic35Slot(q){
  if(q<20)return [1+Math.floor(q/10),2+q%10];
  if(q<25)return [3,2+q%5];
  return [q<30?1:2,15+q%5]
}
function getEvalBeeLatticeSpec(examCfg) {
  const qCount = Math.min(100, Math.max(5, Number(examCfg.questionCount) || 30));
  const labels = getChoiceLabels(examCfg.choiceType);
  const cCount = labels.length;

  let rowsPerCol = 15;
  let numQCols = 2;
  if (qCount <= 30) {
    rowsPerCol = 15;
    numQCols = Math.max(1, Math.ceil(qCount / 15));
  } else if (qCount <= 45) {
    rowsPerCol = 15;
    numQCols = 3;
  } else if (qCount <= 60) {
    rowsPerCol = 20;
    numQCols = 3;
  } else if (qCount <= 80) {
    rowsPerCol = 20;
    numQCols = 4;
  } else {
    rowsPerCol = 25;
    numQCols = 4;
  }

  // จำนวนช่วงมาร์กเกอร์แนวตั้ง (เช่น 15 ข้อ -> k_max = 16 -> ใช้ 4 ช่วง คือ k = 0, 5, 10, 15, 20 = 5 แถวมาร์กเกอร์)
  const numFidRowIntervals = Math.floor((rowsPerCol + 1) / 5) + 1; // 15->4 (5 rows), 20->5 (6 rows), 25->6 (7 rows)
  const numFidRows = numFidRowIntervals + 1;
  const numBlocks = 1 + numQCols; // Block 0 = Number, Block 1..numQCols = Questions
  const numFidCols = numBlocks + 1;
  const unitsPerBlockX = basic35(examCfg)||cCount <= 4 ? 8 : 9;

  return {
    qCount,
    choiceLabels: labels,
    choiceCount: cCount,
    rowsPerCol,
    numQCols,
    numBlocks,
    numFidCols,
    numFidRows,
    numFidRowIntervals,
    totalUnitsY: numFidRowIntervals * 5,
    unitsPerBlockX,
    totalUnitsX: numBlocks * unitsPerBlockX
  };
}

function parseCourseCodeTokens(rawCode, lang) {
  const prefixes = lang === 'th' ? COURSE_PREFIX_TH : COURSE_PREFIX_EN;
  const clean = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) return { prefix: '', prefixIndex: -1, digits: ['', '', '', '', ''] };

  // Try matching 2-char prefixes first (SC, SO, HE, AR, OC) then 1-char (T, M, E or Thai)
  let matchedPrefix = '';
  let matchedIdx = -1;
  const sorted = prefixes.map((p, idx) => ({ p, idx })).sort((a, b) => b.p.length - a.p.length);
  for (const item of sorted) {
    if (clean.startsWith(item.p.toUpperCase())) {
      matchedPrefix = item.p;
      matchedIdx = item.idx;
      break;
    }
  }

  let rest = matchedPrefix ? clean.slice(matchedPrefix.length) : clean;
  if (!matchedPrefix && /^[A-Zก-ฮ]/.test(rest)) {
    matchedPrefix = rest.charAt(0);
    rest = rest.slice(1);
    matchedIdx = prefixes.findIndex(p => p.toUpperCase() === matchedPrefix);
  }

  const digits = [];
  for (let i = 0; i < 5; i++) {
    const ch = rest.charAt(i);
    digits.push(/^\d$/.test(ch) ? ch : '');
  }
  return { prefix: matchedPrefix, prefixIndex: matchedIdx, digits: digits };
}

// ============================================================================
// 2. OFFICIAL TAKPITTAYAKHOM SCHOOL / EVALBEE A4 ANSWER SHEET RENDERER
// ============================================================================

function drawSchoolEmblem(ctx, cx, cy, radius) {
  if (OMR_STATE.customLogoImg) {
    const size = radius * 2.3;
    ctx.drawImage(OMR_STATE.customLogoImg, cx - size / 2, cy - size / 2, size, size);
    return;
  }
  // Crisp vector emblem inspired by Takpittayakhom School + World-Class Standard badge
  ctx.save();
  // Radiating rays
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2;
  for (let i = 0; i < 13; i++) {
    const ang = -Math.PI + (i / 12) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * radius * 0.45, cy + Math.sin(ang) * radius * 0.45);
    ctx.lineTo(cx + Math.cos(ang) * radius * 0.92, cy + Math.sin(ang) * radius * 0.92);
    ctx.stroke();
  }
  // Central spire / pillar
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.95);
  ctx.lineTo(cx + radius * 0.22, cy + radius * 0.35);
  ctx.lineTo(cx - radius * 0.22, cy + radius * 0.35);
  ctx.closePath();
  ctx.fill();

  // Blue ribbon banner below emblem
  ctx.fillStyle = '#0284c7';
  drawRoundedRectPath(ctx, cx - radius * 0.85, cy + radius * 0.32, radius * 1.7, radius * 0.34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(radius * 0.19)}px inter, seed, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAKPITTAYAKHOM', cx, cy + radius * 0.49);
  ctx.restore();
}

function drawLabeledCircle(ctx, cx, cy, r, label, isShaded = false, strokeColor = '#1e293b') {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (isShaded) {
    ctx.fillStyle = '#0f172a';
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.13);
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
  }
  if (label !== '' && label !== null && label !== undefined) {
    ctx.fillStyle = isShaded ? '#ffffff' : strokeColor;
    const fs = String(label).length >= 2 ? Math.round(r * 0.88) : Math.round(r * 1.12);
    ctx.font = `600 ${fs}px inter, seed, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(label), cx, cy + r * 0.04);
  }
}

async function renderTakEvalBeeA4Sheet(examCfg, studentInfo) {
  await loadSavedOmrLogoImage();
  const canvas = document.createElement('canvas');
  const W = 1654; // A4 @ 200 DPI (210mm x 297mm)
  const H = 2339;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const isMaster = !studentInfo || Boolean(studentInfo.isMaster);
  const isTh = examCfg.headerLang === 'th';
  const fontMain = "inter, seed, sans-serif";

  // 1) Top Title: ANSWER SHEET
  ctx.fillStyle = '#0f172a';
  ctx.font = `600 26px ${fontMain}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isTh ? 'กระดาษคำตอบ (ANSWER SHEET)' : 'ANSWER SHEET', W * 0.54, 134);

  // 2) Main Header Table (Exact 3-Column Takpittayakhom Layout)
  const tblX = 66;
  const tblY = 172;
  const tblW = W - 132; // 1522 px
  const tblH = 526;

  const col1W = Math.round(tblW * 0.362); // 551 px (Logo + Proctor + Signatures)
  const col2W = Math.round(tblW * 0.436); // 663 px (Grade + Name + Assessment + Subject)
  const col3W = tblW - col1W - col2W;     // 308 px (Course Code)

  const x1 = tblX;
  const x2 = tblX + col1W;
  const x3 = x2 + col2W;
  const x4 = tblX + tblW;

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(tblX, tblY, tblW, tblH);

  // Vertical column dividers
  ctx.beginPath();
  ctx.moveTo(x2, tblY); ctx.lineTo(x2, tblY + tblH);
  ctx.moveTo(x3, tblY); ctx.lineTo(x3, tblY + tblH);
  ctx.stroke();

  // --- LEFT COLUMN: School Logo + Proctor (Shading) + Signatures ---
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

  // School Emblem & School Name
  drawSchoolEmblem(ctx, x1 + col1W * 0.30, tblY + 86, 56);
  if (!OMR_STATE.customLogoImg) {
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'left';
    ctx.font = `700 15px ${fontMain}`;
    ctx.fillText('WORLD-CLASS', x1 + col1W * 0.50, tblY + 84);
    ctx.font = `600 13px ${fontMain}`;
    ctx.fillText('STANDARD SCHOOL', x1 + col1W * 0.50, tblY + 102);
  }
  ctx.fillStyle = '#0f172a';
  ctx.font = `600 30px ${fontMain}`;
  ctx.textAlign = 'center';
  ctx.fillText(examCfg.schoolName || 'Takpittayakhom School', x1 + col1W / 2, tblY + 178);

  // Proctor (Shading) sub-cells
  ctx.font = `600 18px ${fontMain}`;
  ctx.fillText(isTh ? 'สำหรับผู้คุมสอบ' : 'Proctor (Shading)', (x1 + proctorSplitX) / 2, leftSplitY + 21);

  const pCenter = (x1 + proctorSplitX) / 2;
  ctx.font = `500 18px ${fontMain}`;
  ctx.fillText(isTh ? 'ขาดสอบ' : 'Absent', pCenter, proctorHdrY + 24);
  ctx.font = `500 13px ${fontMain}`;
  ctx.fillText(isTh ? '(ไม่ได้เข้าสอบ)' : '(Did Not Sit the Examination)', pCenter, proctorHdrY + 48);
  drawLabeledCircle(ctx, pCenter, proctorHdrY + 90, 15, 'R', false);

  ctx.font = `500 17px ${fontMain}`;
  ctx.fillText(isTh ? 'ยกเลิกกระดาษคำตอบ' : 'This Answer Sheet is', pCenter, proctorMidY + 30);
  ctx.fillText(isTh ? 'แผ่นนี้' : 'Cancelled', pCenter, proctorMidY + 60);
  drawLabeledCircle(ctx, pCenter, proctorMidY + 102, 15, 'C', false);

  // Signatures sub-cells
  ctx.textAlign = 'left';
  ctx.font = `500 18px ${fontMain}`;
  ctx.fillText(isTh ? 'ลงชื่อ: ....................................' : 'Signature: ...................................', proctorSplitX + 18, proctorMidY - 58);
  ctx.fillText(isTh ? 'ลายมือชื่อผู้เข้าสอบ' : 'Signature of the Examinee', proctorSplitX + 18, proctorMidY - 22);

  ctx.fillText(isTh ? 'ลงชื่อ: ....................................' : 'Signature: ...................................', proctorSplitX + 18, tblY + tblH - 58);
  ctx.fillText(isTh ? 'ลายมือชื่อกรรมการคุมสอบ' : "Proctor's Signature", proctorSplitX + 18, tblY + tblH - 22);

  // --- CENTER COLUMN: Grade + Name + Assessment + Semester + Subject + Date ---
  const gradeSplitY = tblY + 102;
  ctx.beginPath();
  ctx.moveTo(x2, gradeSplitY); ctx.lineTo(x3, gradeSplitY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `500 19px ${fontMain}`;
  ctx.fillText(isTh ? 'ระดับชั้นมัธยมศึกษาปีที่ (Grade)' : 'Grade: Matthayomsuksa', x2 + col2W / 2, tblY + 26);

  for (let g = 1; g <= 6; g++) {
    const gx = x2 + 125 + (g - 1) * 84;
    const isSel = String(examCfg.gradeLevel || '') === String(g);
    drawLabeledCircle(ctx, gx, tblY + 68, 16, String(g), isSel);
  }

  // Details inside middle box
  ctx.textAlign = 'left';
  ctx.font = `500 22px ${fontMain}`;
  const mLeft = x2 + 22;

  // Name line (Pre-filled if printing per-student!)
  ctx.fillText(isTh ? 'ชื่อ-สกุล:' : 'Name:', mLeft, gradeSplitY + 58);
  ctx.font = `400 19px ${fontMain}`;
  ctx.fillStyle = '#64748b';
  ctx.fillText('.........................................................................................', mLeft + 78, gradeSplitY + 60);
  if (!isMaster && studentInfo && studentInfo.fullName) {
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 22px ${fontMain}`;
    const roomTag = studentInfo.sheetName ? ` (${studentInfo.sheetName})` : '';
    ctx.fillText(`${studentInfo.fullName}${roomTag}`, mLeft + 86, gradeSplitY + 54);
  }

  // Assessment: Midterm / Final
  ctx.fillStyle = '#0f172a';
  ctx.font = `500 22px ${fontMain}`;
  const assY = gradeSplitY + 128;
  ctx.fillText(isTh ? 'การสอบ:' : 'Assessment:', mLeft, assY);
  const isMid = examCfg.assessmentType === 'midterm';
  const isFin = examCfg.assessmentType === 'final';
  drawLabeledCircle(ctx, mLeft + 158, assY - 3, 16, '', isMid);
  ctx.fillText(isTh ? 'กลางภาค' : 'Midterm', mLeft + 186, assY);
  drawLabeledCircle(ctx, mLeft + 306, assY - 3, 16, '', isFin);
  ctx.fillText(isTh ? 'ปลายภาค' : 'Final', mLeft + 334, assY);

  // Semester & Academic Year
  const semY = gradeSplitY + 190;
  ctx.fillText(isTh ? 'ภาคเรียนที่:' : 'Semester:', mLeft, semY);
  ctx.fillStyle = '#64748b';
  ctx.fillText('.................', mLeft + 114, semY + 2);
  ctx.fillStyle = '#0f172a';
  if (examCfg.semester) {
    ctx.font = `700 23px ${fontMain}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(examCfg.semester), mLeft + 162, semY - 2);
    ctx.textAlign = 'left';
  }
  ctx.font = `500 22px ${fontMain}`;
  ctx.fillText(isTh ? 'ปีการศึกษา:' : 'Academic Year:', mLeft + 234, semY);
  ctx.fillStyle = '#64748b';
  ctx.fillText('......................', mLeft + 402, semY + 2);
  ctx.fillStyle = '#0f172a';
  if (examCfg.academicYear) {
    ctx.font = `700 23px ${fontMain}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(examCfg.academicYear), mLeft + 468, semY - 2);
    ctx.textAlign = 'left';
  }

  // Subject
  const subY = gradeSplitY + 252;
  ctx.font = `500 22px ${fontMain}`;
  ctx.fillText(isTh ? 'รายวิชา:' : 'Subject:', mLeft, subY);
  ctx.fillStyle = '#64748b';
  ctx.fillText('....................................................................................', mLeft + 92, subY + 2);
  ctx.fillStyle = '#0f172a';
  const subjTxt = examCfg.subjectName || examCfg.title || '';
  if (subjTxt) {
    ctx.font = `700 22px ${fontMain}`;
    ctx.fillText(subjTxt.slice(0, 36), mLeft + 115, subY - 3);
  }

  // Examination Date
  const dateY = gradeSplitY + 314;
  ctx.font = `500 22px ${fontMain}`;
  ctx.fillText(isTh ? 'วันที่สอบ:' : 'Examination Date:', mLeft, dateY);
  ctx.fillStyle = '#64748b';
  ctx.fillText('......................................................................', mLeft + 196, dateY + 2);
  if (examCfg.examDate) {
    ctx.fillStyle = '#0f172a';
    ctx.font = `600 21px ${fontMain}`;
    ctx.fillText(examCfg.examDate, mLeft + 215, dateY - 3);
  }

  // --- RIGHT COLUMN: Course Code (6 Columns: 1 Subject Prefix + 5 Digits) ---
  const ccHdrY = tblY + 42;
  const ccBoxY = tblY + 96;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x3, ccHdrY); ctx.lineTo(x4, ccHdrY);
  ctx.moveTo(x3, ccBoxY); ctx.lineTo(x4, ccBoxY);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = `600 18px ${fontMain}`;
  ctx.textAlign = 'center';
  ctx.fillText(isTh ? 'รหัสวิชา (Course Code)' : 'Course Code', x3 + col3W / 2, tblY + 22);

  const ccColW = col3W / 6;
  const parsedCC = parseCourseCodeTokens(examCfg.courseCode, isTh ? 'th' : 'en');
  const prefixes = isTh ? COURSE_PREFIX_TH : COURSE_PREFIX_EN;

  for (let c = 0; c < 6; c++) {
    const cxCol = x3 + c * ccColW;
    if (c > 0) {
      ctx.beginPath();
      ctx.moveTo(cxCol, ccHdrY);
      ctx.lineTo(cxCol, tblY + tblH);
      ctx.stroke();
    }
    const midX = cxCol + ccColW / 2;
    const boxChar = c === 0 ? parsedCC.prefix : parsedCC.digits[c - 1];
    if (boxChar) {
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 20px ${fontMain}`;
      ctx.fillText(boxChar, midX, (ccHdrY + ccBoxY) / 2 + 2);
    }

    if (c === 0) {
      for (let p = 0; p < prefixes.length; p++) {
        const py = ccBoxY + 28 + p * 41;
        drawLabeledCircle(ctx, midX, py, 14.5, prefixes[p], parsedCC.prefixIndex === p);
      }
    } else {
      const targetDigit = parsedCC.digits[c - 1];
      for (let d = 0; d <= 9; d++) {
        const dy = ccBoxY + 26 + d * 36.5;
        const shaded = targetDigit !== '' && Number(targetDigit) === d;
        drawLabeledCircle(ctx, midX, dy, 13.5, String(d), shaded);
      }
    }
  }

  // 3) Section Banner + Instructions + Examples
  const spec = getEvalBeeLatticeSpec(examCfg);
  let rawMaxObj = 0;
  (examCfg.questions || []).forEach(q => { rawMaxObj += Number(q.pts ?? examCfg.defaultPoints ?? 1); });
  const effObjPts = (Number(examCfg.scaleObjTo) > 0) ? Number(examCfg.scaleObjTo) : Number((rawMaxObj || spec.qCount).toFixed(2));

  const secY = tblY + tblH + 64;
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.font = `700 27px ${fontMain}`;
  const secTitle = isTh
    ? `ตอนที่ 1: ข้อสอบปรนัย (${spec.choiceCount} ตัวเลือก) จำนวน ${spec.qCount} ข้อ (${effObjPts} คะแนน)${examCfg.hasSubjective ? ` + อัตนัย (${examCfg.subjectiveMax} คะแนน)` : ''}`
    : `Section 1: Multiple Choice (${spec.choiceCount} options), ${spec.qCount} questions (${effObjPts} points)${examCfg.hasSubjective ? `  |  Section 2: Subjective (${examCfg.subjectiveMax} pts)` : ''}`;
  ctx.fillText(secTitle, 202, secY);

  const instY = secY + 56;
  ctx.font = `600 19px ${fontMain}`;
  ctx.fillText(isTh ? 'คำชี้แจง' : 'Instructions', 248, instY);
  ctx.beginPath();
  ctx.moveTo(248, instY + 11); ctx.lineTo(248 + (isTh ? 68 : 104), instY + 11);
  ctx.lineWidth = 1.5; ctx.stroke();

  const bullets = isTh
    ? [
        'ผู้เข้าสอบและกรรมการคุมสอบต้องลงลายมือชื่อด้วยปากกา',
        'ใช้ดินสอดำ 2B ขึ้นไป (หรือปากกาดำ/น้ำเงินเข้ม) ระบายวงกลมให้เต็มวง',
        'หากต้องการแก้ไขคำตอบ ให้ลบด้วยยางลบให้สะอาดก่อนระบายวงใหม่',
        'ห้ามขีดเขียนสัญลักษณ์หรือรอยเปื้อนใดๆ บริเวณสี่เหลี่ยมสีดำรอบกระดาษคำตอบ'
      ]
    : [
        'The examinee and the invigilator must sign this answer sheet using a pen.',
        'Use 2B pencil only to shade the circles completely.',
        'If you wish to change an answer, erase the original answer completely and shade the new one.',
        'Do not write any marks or symbols outside the designated areas.'
      ];

  ctx.font = `400 18.5px ${fontMain}`;
  bullets.forEach((bTxt, idx) => {
    const by = instY + 42 + idx * 38;
    ctx.beginPath();
    ctx.arc(258, by - 3, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.fillText(bTxt, 294, by);
  });

  // Shading Examples on Right
  const exX = 1200;
  ctx.font = `600 19px ${fontMain}`;
  ctx.fillText(isTh ? 'ตัวอย่างการระบาย' : 'Examples', exX, instY);
  ctx.beginPath();
  ctx.moveTo(exX, instY + 11); ctx.lineTo(exX + (isTh ? 132 : 84), instY + 11);
  ctx.stroke();

  for (let row = 0; row < 4; row++) {
    const ey = instY + 40 + row * 38;
    for (let c = 1; c <= 4; c++) {
      const ecx = exX + 12 + (c - 1) * 31;
      if (c < 4) {
        drawLabeledCircle(ctx, ecx, ey - 2, 11.5, String(c), false);
      } else if (row === 0) {
        drawLabeledCircle(ctx, ecx, ey - 2, 11.5, '', true);
      } else if (row === 1) {
        drawLabeledCircle(ctx, ecx, ey - 2, 11.5, '', false);
        ctx.beginPath(); ctx.arc(ecx, ey - 2, 11.5, -Math.PI / 2, Math.PI / 2); ctx.fillStyle = '#0f172a'; ctx.fill();
      } else if (row === 2) {
        drawLabeledCircle(ctx, ecx, ey - 2, 11.5, '4', false);
        ctx.beginPath(); ctx.arc(ecx + 4, ey - 2, 7, 0, Math.PI * 2); ctx.fillStyle = '#0f172a'; ctx.fill();
      } else {
        drawLabeledCircle(ctx, ecx, ey - 2, 11.5, '4', false);
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(ecx - 8, ey - 2); ctx.lineTo(ecx - 1, ey + 6); ctx.lineTo(ecx + 11, ey - 11); ctx.stroke();
      }
    }
    // Arrow <--
    const arrLeft = exX + 134, arrRight = exX + 216;
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(arrLeft + 8, ey - 2); ctx.lineTo(arrRight, ey - 2); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(arrLeft, ey - 2); ctx.lineTo(arrLeft + 16, ey - 8); ctx.lineTo(arrLeft + 16, ey + 4); ctx.closePath(); ctx.fill();

    ctx.font = `400 17px ${fontMain}`;
    ctx.fillText(row === 0 ? (isTh ? 'ถูกต้อง' : 'Correct') : (isTh ? 'ผิด' : 'Incorrect'), arrRight + 14, ey);
  }

  // 4) BOTTOM EVALBEE MULTI-FIDUCIAL BLACK-SQUARE LATTICE & BUBBLES
  // Auto-scale pitch so any grid from 30 questions (4x5 fiducials) up to 100 questions (6x7 fiducials) fits A4 cleanly!
  const gridTopY = 1196;
  const gridMaxBottomY = 2215;
  const gridMaxW = W - 260;

  const pitchByH = (gridMaxBottomY - gridTopY) / spec.totalUnitsY;
  const pitchByW = gridMaxW / spec.totalUnitsX;
  const pitch = Math.min(40.0, pitchByH, pitchByW);

  const totalGridW = spec.totalUnitsX * pitch;
  const originX = Math.round((W - totalGridW) / 2);
  const originY = gridTopY;

  const gx = u => originX + u * pitch;
  const gy = k => originY + k * pitch;
  const fidSize = Math.round(pitch * 0.72);
  const bubbleR = pitch * 0.34;

  // Draw ALL (numFidCols x numFidRows) Solid Black Fiducial Squares!
  ctx.fillStyle = '#000000';
  for (let r = 0; r < spec.numFidRows; r++) {
    const ky = r * 5;
    for (let c = 0; c < spec.numFidCols; c++) {
      const ux = c * spec.unitsPerBlockX;
      ctx.fillRect(Math.round(gx(ux) - fidSize / 2), Math.round(gy(ky) - fidSize / 2), fidSize, fidSize);
    }
  }

  // Pre-filled student number digits if printing per-student!
  let preNoTens = -1, preNoOnes = -1;
  if (!isMaster && studentInfo && studentInfo.no) {
    const nVal = Math.max(0, Math.min(99, Number(studentInfo.no) || 0));
    if (nVal > 0) {
      preNoTens = Math.floor(nVal / 10);
      preNoOnes = nVal % 10;
    }
  }

  // --- BLOCK 0: Number (2-digit Student Roll Number 00–99, exact EvalBee offsets u = 2.5, 3.5) ---
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 ${Math.round(pitch * 0.56)}px ${fontMain}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Number', gx(3.0), gy(0.95));

  // Two write-in boxes [ ][ ] at k = 1.92
  const boxS = pitch * 0.96;
  const boxY = gy(1.92) - boxS / 2;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.strokeRect(gx(2.5) - boxS / 2, boxY, boxS, boxS);
  ctx.strokeRect(gx(3.5) - boxS / 2, boxY, boxS, boxS);
  if (preNoTens >= 0 && preNoOnes >= 0) {
    ctx.font = `700 ${Math.round(pitch * 0.58)}px ${fontMain}`;
    ctx.fillText(String(preNoTens), gx(2.5), gy(1.94));
    ctx.fillText(String(preNoOnes), gx(3.5), gy(1.94));
  }

  for (let d = 0; d <= 9; d++) {
    const ky = 3 + d;
    ctx.fillStyle = '#0f172a';
    ctx.font = `600 ${Math.round(pitch * 0.50)}px ${fontMain}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(d), gx(1.85), gy(ky));

    // Tens bubble (u = 2.5) & Ones bubble (u = 3.5)
    drawEvalBeeAnswerCircle(ctx, gx(2.5), gy(ky), bubbleR, preNoTens === d);
    drawEvalBeeAnswerCircle(ctx, gx(3.5), gy(ky), bubbleR, preNoOnes === d);
  }

  // --- BLOCKS 1..numQCols: Answer Questions (exact EvalBee offsets u = 2.5 + c) ---
  if(basic35(examCfg)){
    for(let q=0;q<35;q++){
      const [block,k]=basic35Slot(q),base=8*block,n=q<30?4:5;
      ctx.fillStyle='#0f172a';ctx.font='600 '+Math.round(pitch*.5)+'px '+fontMain;
      ctx.textAlign='right';ctx.fillText(String(q+1),gx(base+1.8),gy(k));
      for(let c=0;c<n;c++){
        const x=gx(base+2.5+c);
        if(k===2||k===15){ctx.fillStyle='#0f172a';ctx.textAlign='center';ctx.fillText(spec.choiceLabels[c],x,gy(k-1))}
        drawEvalBeeAnswerCircle(ctx,x,gy(k),bubbleR,false);
      }
    }
  }else for (let qCol = 0; qCol < spec.numQCols; qCol++) {
    const baseU = (1 + qCol) * spec.unitsPerBlockX;

    // Choice column header letters (A B C D / ก ข ค ง) at k = 1
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${Math.round(pitch * 0.52)}px ${fontMain}`;
    ctx.textAlign = 'center';
    for (let c = 0; c < spec.choiceCount; c++) {
      ctx.fillText(spec.choiceLabels[c], gx(baseU + 2.5 + c), gy(1.0));
    }

    // Question rows r = 0..rowsPerCol-1 at k = 2 + r
    for (let r = 0; r < spec.rowsPerCol; r++) {
      const qIdx = qCol * spec.rowsPerCol + r;
      if (qIdx >= spec.qCount) break;
      const ky = 2 + r;

      ctx.fillStyle = '#0f172a';
      ctx.font = `600 ${Math.round(pitch * 0.52)}px ${fontMain}`;
      ctx.textAlign = 'right';
      ctx.fillText(String(qIdx + 1), gx(baseU + 1.82), gy(ky));

      for (let c = 0; c < spec.choiceCount; c++) {
        drawEvalBeeAnswerCircle(ctx, gx(baseU + 2.5 + c), gy(ky), bubbleR, false);
      }
    }
  }

  // The top margin is reserved for identification on individually printed sheets.
  await drawOmrQr(ctx, examCfg.id, studentInfo, 28, 12, 120);
  return canvas;
}

function drawEvalBeeAnswerCircle(ctx, cx, cy, r, shaded) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (shaded) {
    ctx.fillStyle = '#0f172a';
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(1.8, r * 0.16);
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();
  }
}

// ============================================================================
// 2B. COMPACT A5 HALF-SHEET (2-UP PER A4) BLUEPRINT & RENDERER
// ============================================================================

function getA5HalfBlueprint(examCfg, isMasterSheet) {
  const qCount = Math.min(35, Math.max(1, Number(examCfg.questionCount) || 20));
  const baseLabels = getChoiceLabels(examCfg.choiceType);
  const maxC = Array.from({ length: qCount }, (_, q) =>
    (typeof getQuestionChoiceLabels === 'function' ? getQuestionChoiceLabels(examCfg, q) : baseLabels).length
  ).reduce((a, b) => Math.max(a, b), baseLabels.length);
  const hasSubj = Boolean(examCfg.hasSubjective);
  const setCount = examCfg.studio?.enabled ? Math.min(4, Math.max(1, Number(examCfg.studio.setCount) || 1)) : 1;
  const needNoGrid = Boolean(isMasterSheet) && (!examCfg.studio?.enabled || examCfg.studio.idMode !== 'qr_only');
  const canonW = 1200, canonH = 796;
  const aspect = canonH / canonW;

  let setBubbles = null;
  if (setCount > 1) {
    setBubbles = ['A', 'B', 'C', 'D'].slice(0, setCount).map((code, i) => ({
      code,
      u: 0.145 + i * 0.045,
      v: 0.395,
      r: 0.0105
    }));
  }

  let studentNoGrid = null;
  if (needNoGrid) {
    const r = 0.0092;
    const tens = [], ones = [];
    for (let d = 0; d <= 9; d++) {
      const u = 0.095 + d * 0.0255;
      tens.push({ digit: d, label: String(d), u, v: 0.545, r });
      ones.push({ digit: d, label: String(d), u, v: 0.618, r });
    }
    studentNoGrid = { box: { u: 0.038, v: 0.455, w: 0.322, h: 0.215 }, tens, ones };
  }

  let subjectiveGrid = null;
  if (hasSubj) {
    const r = 0.0088;
    const tens = [], ones = [];
    for (let d = 0; d <= 9; d++) {
      const u = 0.092 + d * 0.0235;
      tens.push({ digit: d, label: String(d), u, v: 0.798, r });
      ones.push({ digit: d, label: String(d), u, v: 0.870, r });
    }
    subjectiveGrid = { box: { u: 0.038, v: 0.705, w: 0.322, h: 0.220 }, tens, ones, half: { label: '.5', u: 0.334, v: 0.870, r } };
  }

  const numCols = qCount <= 20 ? 2 : 3;
  const rowsPerCol = Math.ceil(qCount / numCols);
  const ansLeft = 0.382, ansRight = 0.962, ansTop = 0.115, ansBottom = 0.925;
  const colSpan = (ansRight - ansLeft) / numCols;
  const rHoriz = (colSpan * 0.68) / (Math.min(6, maxC) * 2.55);
  const rVert = ((ansBottom - ansTop) / Math.max(8, rowsPerCol + 1)) * aspect * 0.34;
  const rBubble = Math.min(0.0138, Math.max(0.0088, Math.min(rHoriz, rVert)));

  const questions = [];
  for (let q = 0; q < qCount; q++) {
    const qLabels = (typeof getQuestionChoiceLabels === 'function' ? getQuestionChoiceLabels(examCfg, q) : baseLabels).slice(0, 6);
    const cCount = qLabels.length;
    const col = Math.floor(q / rowsPerCol), row = q % rowsPerCol;
    const cL = ansLeft + col * colSpan + 0.010, cR = ansLeft + (col + 1) * colSpan - 0.010;
    const numU = cL + 0.018, bStart = cL + 0.046, bEnd = cR - 0.016;
    const groupOffset = Math.floor(row / 5) * 0.018;
    const totalSpanV = (ansBottom - ansTop) - (Math.floor((rowsPerCol - 1) / 5) * 0.018);
    const stepV = rowsPerCol > 1 ? totalSpanV / (rowsPerCol - 0.2) : 0;
    const v = ansTop + 0.025 + row * stepV + groupOffset;
    const bubbles = [];
    for (let c = 0; c < cCount; c++) {
      bubbles.push({ choiceIndex: c, label: qLabels[c], u: cCount === 1 ? bStart : bStart + c * ((bEnd - bStart) / Math.max(1, cCount - 1)), v, r: rBubble });
    }
    questions.push({ qIndex: q, qNum: q + 1, col, row, numPos: { u: numU, v }, bubbles });
  }

  return {
    isHalf: true, canonW, canonH, aspect, fidSizeNorm: 0.030,
    orientTop: { u: 0.50, v: 0.022 }, orientBottom: { u: 0.50, v: 0.978 },
    masterMarker: { u: 0.020, v: 0.545 },
    qrRect: { u: 0.252, v: 0.065, w: 0.102, h: 0.102 / aspect },
    headerBox: { u: 0.038, v: 0.055, w: 0.322, h: needNoGrid ? 0.380 : (hasSubj ? 0.620 : 0.870) },
    answerBox: { u: 0.376, v: 0.055, w: 0.590, h: 0.890 },
    setBubbles, studentNoGrid, subjectiveGrid, numCols, rowsPerCol, choiceLabels: baseLabels, questions
  };
}

function buildOmrQrPayload(examId, studentInfo) {
  const eid = String(examId || 'TEMP').trim();
  if (!studentInfo || studentInfo.isMaster) return `TPSOMR|1|${eid}|MASTER`;
  return `TPSOMR|1|${eid}|${studentInfo.sheetName || ''}|${studentInfo.no || ''}|${studentInfo.studentId || ''}`;
}

function parseOmrQrPayload(text) {
  const parts = String(text || '').trim().split('|');
  if (parts[0] !== 'TPSOMR' || parts[1] !== '1' || !parts[2]) return null;
  if (parts[3] === 'MASTER') return { isMaster: true, examId: parts[2] };
  if (parts.length !== 6 || !parts[3] || !parts[5]) return null;
  return { isMaster: false, examId: parts[2], sheetName: parts[3], no: parts[4], studentId: parts[5] };
}

function readOmrQr(ctx, x, y, width, height) {
  if (!window.jsQR) return null;
  try {
    const pixels = ctx.getImageData(x, y, width, height);
    const code = window.jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'attemptBoth' });
    return parseOmrQrPayload(code && code.data);
  } catch (_) { return null; }
}

async function drawOmrQr(ctx, examId, studentInfo, x, y, size) {
  if (!examId || typeof generateQrDataUrl !== 'function') return;
  const url = generateQrDataUrl(buildOmrQrPayload(examId, studentInfo), 240);
  if (!url) return;
  await new Promise(resolve => {
    const image = new Image();
    image.onload = () => {
      const margin = size * 0.12;
      ctx.fillStyle = '#fff';
      ctx.fillRect(x, y, size, size);
      ctx.drawImage(image, x + margin, y + margin, size - 2 * margin, size - 2 * margin);
      resolve();
    };
    image.onerror = () => resolve();
    image.src = url;
  });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function renderSingleA5HalfFrame(ctx, originX, originY, frameW, frameH, examCfg, studentInfo, termText) {
  const isMaster = !studentInfo || Boolean(studentInfo.isMaster);
  const bp = getA5HalfBlueprint(examCfg, isMaster);
  const pxX = u => originX + u * frameW;
  const pxY = v => originY + v * frameH;
  const pxR = r => r * frameW;
  const fontBase = "inter, seed, sans-serif";
  const pad = frameW * 0.014;

  const fidPx = bp.fidSizeNorm * frameW;
  ctx.fillStyle = '#000000';
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([cu, cv]) => {
    ctx.fillRect(Math.round(pxX(cu) - fidPx / 2), Math.round(pxY(cv) - fidPx / 2), Math.round(fidPx), Math.round(fidPx));
  });
  ctx.fillRect(Math.round(pxX(bp.orientTop.u) - fidPx * 0.58), Math.round(pxY(bp.orientTop.v) - fidPx * 0.17), Math.round(fidPx * 1.16), Math.round(fidPx * 0.34));
  if (isMaster && bp.masterMarker) {
    ctx.beginPath(); ctx.arc(pxX(bp.masterMarker.u), pxY(bp.masterMarker.v), fidPx * 0.24, 0, Math.PI * 2); ctx.fill();
  }

  const hb = bp.headerBox;
  const hx = pxX(hb.u), hy = pxY(hb.v), hw = hb.w * frameW, hh = hb.h * frameH;
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8;
  drawRoundedRectPath(ctx, hx, hy, hw, hh, frameW * 0.008); ctx.stroke();

  ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.font = `800 ${Math.round(frameW * 0.0165)}px ${fontBase}`;
  ctx.fillText(examCfg.schoolName || 'Takpittayakhom School', hx + pad, hy + pad * 0.8);
  ctx.font = `700 ${Math.round(frameW * 0.015)}px ${fontBase}`;
  ctx.fillText(String(examCfg.subjectName || examCfg.title || 'ข้อสอบย่อย').slice(0, 26), hx + pad, hy + pad * 2.5);
  ctx.font = `600 ${Math.round(frameW * 0.012)}px ${fontBase}`;
  ctx.fillStyle = '#475569';
  ctx.fillText(`${termText || ''} • ${examCfg.questionCount} ข้อ (${examCfg.maxTotalScore || examCfg.questionCount} คะแนน)`, hx + pad, hy + pad * 4.2);

  const infoTop = hy + frameH * 0.175;
  ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(hx + pad, infoTop); ctx.lineTo(hx + hw - pad, infoTop); ctx.stroke();
  ctx.fillStyle = '#0f172a'; ctx.font = `700 ${Math.round(frameW * 0.0138)}px ${fontBase}`;
  if (!isMaster) {
    ctx.fillText(`ชื่อ: ${studentInfo.fullName || '-'}`, hx + pad, infoTop + pad * 0.7);
    ctx.fillText(`ห้อง: ${studentInfo.sheetName || '-'}   เลขที่: ${studentInfo.no || '-'}   รหัส: ${studentInfo.studentId || '-'}`, hx + pad, infoTop + pad * 2.4);
  } else {
    ctx.fillText('ชื่อ-สกุล: ......................................................', hx + pad, infoTop + pad * 0.7);
    ctx.fillText('ห้อง: ..................  เลขที่: ..........  รหัส: ................', hx + pad, infoTop + pad * 2.4);
  }

  function drawHalfBubble(u, v, rNorm, lbl) {
    const cx = pxX(u), cy = pxY(v), rad = pxR(rNorm);
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#94a3b8'; ctx.stroke();
    if (lbl) {
      ctx.fillStyle = '#94a3b8'; ctx.font = `600 ${Math.round(rad * 1.12)}px ${fontBase}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, cx, cy + rad * 0.04);
    }
  }

  if (bp.setBubbles) {
    ctx.fillStyle = '#0f172a'; ctx.font = `700 ${Math.round(frameW * 0.0125)}px ${fontBase}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('ชุดข้อสอบ (Set):', hx + pad, pxY(bp.setBubbles[0].v));
    bp.setBubbles.forEach(b => drawHalfBubble(b.u, b.v, b.r, b.code));
  }

  if (bp.studentNoGrid) {
    const sb = bp.studentNoGrid.box;
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4;
    drawRoundedRectPath(ctx, pxX(sb.u), pxY(sb.v), sb.w * frameW, sb.h * frameH, frameW * 0.007); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(frameW * 0.013)}px ${fontBase}`;
    ctx.fillText('ฝนเลขที่นักเรียน (เช่น เลขที่ 8 ให้ฝน 0 และ 8)', pxX(sb.u) + pad * 0.8, pxY(sb.v) + pad * 0.55);
    ctx.font = `700 ${Math.round(frameW * 0.0115)}px ${fontBase}`; ctx.textBaseline = 'middle';
    ctx.fillText('หลักสิบ', pxX(sb.u) + pad * 0.8, pxY(bp.studentNoGrid.tens[0].v));
    ctx.fillText('หลักหน่วย', pxX(sb.u) + pad * 0.8, pxY(bp.studentNoGrid.ones[0].v));
    bp.studentNoGrid.tens.forEach(b => drawHalfBubble(b.u, b.v, b.r, b.label));
    bp.studentNoGrid.ones.forEach(b => drawHalfBubble(b.u, b.v, b.r, b.label));
  }

  if (bp.subjectiveGrid) {
    const tb = bp.subjectiveGrid.box;
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4;
    drawRoundedRectPath(ctx, pxX(tb.u), pxY(tb.v), tb.w * frameW, tb.h * frameH, frameW * 0.007); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(frameW * 0.0125)}px ${fontBase}`;
    ctx.fillText(`สำหรับครู: คะแนนอัตนัย (เต็ม ${examCfg.subjectiveMax || 10})`, pxX(tb.u) + pad * 0.75, pxY(tb.v) + pad * 0.55);
    ctx.font = `700 ${Math.round(frameW * 0.011)}px ${fontBase}`; ctx.textBaseline = 'middle';
    ctx.fillText('หลักสิบ', pxX(tb.u) + pad * 0.75, pxY(bp.subjectiveGrid.tens[0].v));
    ctx.fillText('หน่วย', pxX(tb.u) + pad * 0.75, pxY(bp.subjectiveGrid.ones[0].v));
    bp.subjectiveGrid.tens.forEach(b => drawHalfBubble(b.u, b.v, b.r, b.label));
    bp.subjectiveGrid.ones.forEach(b => drawHalfBubble(b.u, b.v, b.r, b.label));
    if (bp.subjectiveGrid.half) drawHalfBubble(bp.subjectiveGrid.half.u, bp.subjectiveGrid.half.v, bp.subjectiveGrid.half.r, '.5');
  }

  const ab = bp.answerBox;
  const ax = pxX(ab.u), ay = pxY(ab.v), aw = ab.w * frameW, ah = ab.h * frameH;
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8;
  drawRoundedRectPath(ctx, ax, ay, aw, ah, frameW * 0.008); ctx.stroke();

  for (let col = 0; col < bp.numCols; col++) {
    if (col > 0) {
      const divX = ax + (aw / bp.numCols) * col;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(divX, ay + pad * 0.6); ctx.lineTo(divX, ay + ah - pad * 0.6); ctx.stroke();
    }
    const firstQ = bp.questions.find(q => q.col === col);
    if (firstQ) {
      const hdrY = pxY(firstQ.numPos.v) - pxR(firstQ.bubbles[0].r) * 2.15;
      ctx.fillStyle = '#475569'; ctx.font = `700 ${Math.round(pxR(firstQ.bubbles[0].r) * 1.1)}px ${fontBase}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ข้อ', pxX(firstQ.numPos.u), hdrY);
      firstQ.bubbles.forEach(b => ctx.fillText(b.label, pxX(b.u), hdrY));
    }
  }

  bp.questions.forEach(q => {
    const rPx = pxR(q.bubbles[0].r);
    ctx.fillStyle = '#0f172a'; ctx.font = `700 ${Math.round(rPx * 1.15)}px ${fontBase}`;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(`${q.qNum}.`, pxX(q.numPos.u) + rPx * 0.85, pxY(q.numPos.v));
    q.bubbles.forEach(b => drawHalfBubble(b.u, b.v, b.r, b.label));
  });

  return drawOmrQr(ctx, examCfg.id, studentInfo, pxX(bp.qrRect.u), pxY(bp.qrRect.v), bp.qrRect.w * frameW);
}

async function renderOmrA4PageCanvas(examCfg, studentsPairOrSingle, termText) {
  await waitForSheetFonts();
  if (examCfg.paperMode === 'quiz_4up' && Number(examCfg.questionCount) <= 20 && typeof renderSingleQuiz4UpFrame === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = 1654; canvas.height = 2339;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);

    const list = Array.isArray(studentsPairOrSingle)
      ? studentsPairOrSingle
      : [studentsPairOrSingle, studentsPairOrSingle, studentsPairOrSingle, studentsPairOrSingle];
    const halfW = Math.floor(canvas.width / 2);
    const halfH = Math.floor(canvas.height / 2);
    const mx = 46, my = 54;
    const fW = halfW - 2 * mx, fH = halfH - 2 * my;

    const slots = [
      [mx, my],
      [halfW + mx, my],
      [mx, halfH + my],
      [halfW + mx, halfH + my]
    ];
    for (let i = 0; i < 4; i++) {
      if (list[i]) await renderSingleQuiz4UpFrame(ctx, slots[i][0], slots[i][1], fW, fH, examCfg, list[i]);
    }
    ctx.save();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(28, halfH); ctx.lineTo(canvas.width - 28, halfH);
    ctx.moveTo(halfW, 28); ctx.lineTo(halfW, canvas.height - 28);
    ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = '#64748b'; ctx.font = '600 18px inter, seed, sans-serif';
    ctx.fillText('✂ ตัดแบ่ง 4 ส่วนตามแนวเส้นประ', 38, halfH - 10);
    ctx.restore();
    return canvas;
  }

  const isHalf = examCfg.paperMode === 'a5_2up' && Number(examCfg.questionCount) <= 35;
  if (!isHalf) {
    const stu = Array.isArray(studentsPairOrSingle) ? studentsPairOrSingle[0] : studentsPairOrSingle;
    if (examCfg.studio && examCfg.studio.enabled && typeof renderStudioA4Sheet === 'function') {
      return renderStudioA4Sheet(examCfg, stu);
    }
    return renderTakEvalBeeA4Sheet(examCfg, stu);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1654; canvas.height = 2339;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);

  const list = Array.isArray(studentsPairOrSingle) ? studentsPairOrSingle : [studentsPairOrSingle, studentsPairOrSingle];
  const halfH = Math.floor(canvas.height / 2);
  const mx = Math.round(canvas.width * 0.056), my = Math.round(halfH * 0.078);
  const fW = canvas.width - 2 * mx, fH = halfH - 2 * my;

  await renderSingleA5HalfFrame(ctx, mx, my, fW, fH, examCfg, list[0], termText);
  ctx.save();
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]);
  ctx.beginPath(); ctx.moveTo(36, halfH); ctx.lineTo(canvas.width - 36, halfH); ctx.stroke();
  ctx.setLineDash([]); ctx.fillStyle = '#64748b'; ctx.font = "600 20px inter, seed, sans-serif";
  ctx.fillText('✂ ตัดครึ่งกระดาษตามแนวเส้นประ', 48, halfH - 10);
  ctx.restore();
  if (list[1]) await renderSingleA5HalfFrame(ctx, mx, halfH + my, fW, fH, examCfg, list[1], termText);
  return canvas;
}

// ============================================================================
// 3. COMPUTER VISION ENGINE: EVALBEE LATTICE DETECTOR + PIECEWISE CELL GRADER
// ============================================================================

function computeAdaptiveThreshold(gray, w, h, ratio = 0.81) {
  const integral = new Float64Array((w + 1) * (h + 1));
  const stride = w + 1;
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const srcOff = y * w, dstOff = (y + 1) * stride, prevOff = y * stride;
    for (let x = 0; x < w; x++) {
      rowSum += gray[srcOff + x];
      integral[dstOff + x + 1] = integral[prevOff + x + 1] + rowSum;
    }
  }

  const bin = new Uint8Array(w * h);
  const rad = Math.max(9, Math.round(Math.min(w, h) / 26));
  for (let y = 0; y < h; y++) {
    const y1 = Math.max(0, y - rad), y2 = Math.min(h - 1, y + rad);
    const r1 = y1 * stride, r2 = (y2 + 1) * stride;
    for (let x = 0; x < w; x++) {
      const x1 = Math.max(0, x - rad), x2 = Math.min(w - 1, x + rad);
      const count = (x2 - x1 + 1) * (y2 - y1 + 1);
      const sum = integral[r2 + x2 + 1] - integral[r1 + x2 + 1] - integral[r2 + x1] + integral[r1 + x1];
      bin[y * w + x] = (gray[y * w + x] * count < sum * ratio) ? 1 : 0;
    }
  }
  return { bin, integral, stride };
}

/**
 * ตรวจจับตารางสี่เหลี่ยมมาร์กเกอร์สีดำสไตล์ EvalBee (เช่น 4x5 = 20 จุด, 5x5, 5x6, 6x7)
 * รองรับทั้งกระดาษที่สร้างจากระบบนี้ และกระดาษคำตอบเดิมของโรงเรียนตากพิทยาคม (EvalBee) โดยตรง!
 */
function detectEvalBeeFiducialLattice(gray, bin, w, h, expectedSpec) {
  const visited = new Uint8Array(w * h);
  const blobs = [];
  const minArea = Math.max(16, Math.round(w * h * 0.00006));
  const maxArea = Math.round(w * h * 0.009);
  const qx = new Int32Array(Math.min(w * h, 65000));
  const qy = new Int32Array(Math.min(w * h, 65000));

  for (let y = 4; y < h - 4; y += 2) {
    for (let x = 4; x < w - 4; x += 2) {
      const idx = y * w + x;
      if (!bin[idx] || visited[idx]) continue;

      let head = 0, tail = 0;
      qx[tail] = x; qy[tail] = y; tail++;
      visited[idx] = 1;

      let count = 0, sumX = 0, sumY = 0;
      let minX = x, maxX = x, minY = y, maxY = y;
      let touchesEdge = false;

      while (head < tail) {
        const cx = qx[head], cy = qy[head]; head++;
        count++; sumX += cx; sumY += cy;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        if (cx <= 1 || cy <= 1 || cx >= w - 2 || cy >= h - 2) touchesEdge = true;
        if (tail >= qx.length - 5) continue;

        const nbs = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
        for (let k = 0; k < 4; k++) {
          const nx = nbs[k][0], ny = nbs[k][1];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            const nIdx = ny * w + nx;
            if (bin[nIdx] && !visited[nIdx]) {
              visited[nIdx] = 1;
              qx[tail] = nx; qy[tail] = ny; tail++;
            }
          }
        }
      }

      if (touchesEdge || count < minArea || count > maxArea) continue;
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      if (bw < 4 || bh < 4) continue;
      const aspect = bw / bh;
      if (aspect < 0.50 || aspect > 2.0) continue;

      const solidity = count / (bw * bh);
      if (solidity < 0.56) continue;

      const centX = sumX / count, centY = sumY / count;
      if (!bin[Math.round(centY) * w + Math.round(centX)]) continue;

      // Continuous Vertical White Corridor Check:
      // สี่เหลี่ยมมาร์กเกอร์ EvalBee ทุกจุดจะมีพื้นที่ว่างสีขาวต่อเนื่องทั้งด้านบนและด้านล่าง (อย่างน้อยด้านละ 1.8 เท่าของความสูง)
      // ช่วยคัดแยกวงกลมคำตอบ / เลขที่ / รหัสวิชา ที่เรียงติดกันในแนวตั้งออกได้อย่างแม่นยำ 100%!
      const cxi = Math.round(centX);
      const upStart = Math.max(2, Math.round(minY - bh * 0.45));
      const upEnd = Math.max(2, Math.round(minY - bh * 1.80));
      const dnStart = Math.min(h - 3, Math.round(maxY + bh * 0.45));
      const dnEnd = Math.min(h - 3, Math.round(maxY + bh * 1.80));
      let darkVertHits = 0;
      for (let sy = upEnd; sy <= upStart; sy += 2) {
        if (bin[sy * w + cxi]) darkVertHits++;
      }
      for (let sy = dnStart; sy <= dnEnd; sy += 2) {
        if (bin[sy * w + cxi]) darkVertHits++;
      }
      if (darkVertHits > 1) continue;

      // Outer white quiet ring check
      const pad = Math.max(3, Math.round(Math.max(bw, bh) * 0.42));
      const rx1 = Math.max(1, minX - pad), rx2 = Math.min(w - 2, maxX + pad);
      const ry1 = Math.max(1, minY - pad), ry2 = Math.min(h - 2, maxY + pad);
      let whitePts = 0, ringPts = 0;
      for (let sx = rx1; sx <= rx2; sx += 2) {
        ringPts += 2;
        if (!bin[ry1 * w + sx]) whitePts++;
        if (!bin[ry2 * w + sx]) whitePts++;
      }
      for (let sy = ry1; sy <= ry2; sy += 2) {
        ringPts += 2;
        if (!bin[sy * w + rx1]) whitePts++;
        if (!bin[sy * w + rx2]) whitePts++;
      }
      if (ringPts > 0 && (whitePts / ringPts) < 0.72) continue;

      blobs.push({ x: centX, y: centY, bw, bh, size: (bw + bh) / 2, area: count, solidity });
    }
  }

  // Prefer solid square markers over text and filled answer circles.
  const solid = blobs.filter(b => b.solidity >= 0.82);
  if (solid.length >= Math.max(10, Math.ceil((expectedSpec?.numFidRows || 0) * (expectedSpec?.numFidCols || 0) * 0.8))) {
    blobs.splice(0, blobs.length, ...solid);
  }
  if (blobs.length < 10) return null;

  // กรองขนาดมาร์กเกอร์ที่เป็นกลุ่มหลัก (Consensus Marker Size)
  const sortedSizes = blobs.map(b => b.size).sort((a, b) => a - b);
  let bestCluster = [];
  for (let i = 0; i < blobs.length; i++) {
    const refS = blobs[i].size;
    const group = blobs.filter(b => b.size >= refS * 0.68 && b.size <= refS * 1.45);
    if (group.length > bestCluster.length) bestCluster = group;
  }
  if (bestCluster.length < 10) return null;

  // คำนวณมุมเอียงของหน้ากระดาษ (Skew Angle) จากคู่มาร์กเกอร์ที่อยู่ในแนวบรรทัดเดียวกัน
  const angles = [];
  for (let i = 0; i < bestCluster.length; i++) {
    for (let j = i + 1; j < bestCluster.length; j++) {
      const dx = bestCluster[j].x - bestCluster[i].x;
      const dy = bestCluster[j].y - bestCluster[i].y;
      const adx = Math.abs(dx), ady = Math.abs(dy);
      if (adx > w * 0.08 && adx < w * 0.36 && ady < adx * 0.28) {
        const ang = dx >= 0 ? Math.atan2(dy, dx) : Math.atan2(-dy, -dx);
        angles.push(ang);
      }
    }
  }
  angles.sort((a, b) => a - b);
  const theta = angles.length ? angles[Math.floor(angles.length / 2)] : 0;
  const cosT = Math.cos(-theta), sinT = Math.sin(-theta);

  const medSize = sortedSizes[Math.floor(sortedSizes.length / 2)] || 14;
  const pts = bestCluster.map(b => ({
    ...b,
    rx: b.x * cosT - b.y * sinT,
    ry: b.x * sinT + b.y * cosT
  }));

  // จัดกลุ่มเป็นแถวแนวนอน (Rows) และคอลัมน์แนวตั้ง (Cols)
  function cluster1D(items, key, tol) {
    const arr = [...items].sort((a, b) => a[key] - b[key]);
    const clusters = [];
    for (const it of arr) {
      const last = clusters[clusters.length - 1];
      if (!last || Math.abs(it[key] - last.mean) > tol) {
        clusters.push({ mean: it[key], items: [it] });
      } else {
        last.items.push(it);
        last.mean = last.items.reduce((s, x) => s + x[key], 0) / last.items.length;
      }
    }
    return clusters;
  }

  const rowTol = Math.max(8, medSize * 0.85);
  const colTol = Math.max(8, medSize * 0.85);
  const rawRows = cluster1D(pts, 'ry', rowTol).filter(r => r.items.length >= 2);
  const rawCols = cluster1D(pts, 'rx', colTol).filter(c => c.items.length >= 3);

  if (rawRows.length < 4 || rawCols.length < 3) return null;

  // คัดเฉพาะชุดแถวที่มีระยะห่างเท่าๆ กัน (Uniform ΔY) และชุดคอลัมน์ที่มีระยะห่างเท่าๆ กัน (Uniform ΔX)
  function selectPeriodicSequence(clusters, minStepMult = 3.8) {
    if (clusters.length <= 2) return clusters;
    const minValidStep = medSize * minStepMult;
    const candidateSteps = [];
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const d = clusters[j].mean - clusters[i].mean;
        if (d >= minValidStep) {
          candidateSteps.push(d);
          break; // เก็บระยะห่างถัดไปที่พ้นระยะขั้นต่ำ
        }
      }
    }
    if (!candidateSteps.length) return clusters;
    candidateSteps.sort((a, b) => a - b);
    const medStep = candidateSteps[Math.floor(candidateSteps.length / 2)];

    let bestSeq = [];
    for (let start = 0; start < clusters.length; start++) {
      const seq = [clusters[start]];
      for (let nxt = start + 1; nxt < clusters.length; nxt++) {
        const gap = clusters[nxt].mean - seq[seq.length - 1].mean;
        if (gap < medStep * 0.72) continue;
        if (gap <= medStep * 1.32) {
          seq.push(clusters[nxt]);
        } else if (gap >= medStep * 1.75 && gap <= medStep * 2.30) {
          // กรณีแถวตรงกลางหายไป 1 แถว ให้แทรกตำแหน่งจำลองได้
          seq.push({ mean: seq[seq.length - 1].mean + gap / 2, items: [], interpolated: true });
          seq.push(clusters[nxt]);
        }
      }
      if (seq.length > bestSeq.length) bestSeq = seq;
    }
    return bestSeq;
  }

  const validCols = selectPeriodicSequence(rawCols, 4.5);
  const validRows = selectPeriodicSequence(rawRows, 3.6);
  if (validCols.length < 3 || validRows.length < 4) return null;

  const numC = validCols.length;
  const numR = validRows.length;

  // สร้างเมทริกซ์พิกัดจริง grid[r][c] = { x, y }
  const grid = Array.from({ length: numR }, () => Array(numC).fill(null));
  let matchedNodes = 0;

  for (let r = 0; r < numR; r++) {
    for (let c = 0; c < numC; c++) {
      const cxMean = validCols[c].mean;
      const ryMean = validRows[r].mean;
      let bestPt = null, bestD = Infinity;
      for (const p of pts) {
        const d = Math.hypot(p.rx - cxMean, p.ry - ryMean);
        if (d < medSize * 1.35 && d < bestD) {
          bestD = d;
          bestPt = p;
        }
      }
      if (bestPt) {
        grid[r][c] = { x: bestPt.x, y: bestPt.y, real: true };
        matchedNodes++;
      }
    }
  }

  if (matchedNodes < Math.max(9, Math.floor(numC * numR * 0.62))) return null;

  // เติมจุดตัดที่อาจขาดหายไป (เช่น มุมเปื้อน 1 จุด) ด้วยการประมาณเชิงเส้นจากแถวและคอลัมน์รอบข้าง
  const cosInv = Math.cos(theta), sinInv = Math.sin(theta);
  for (let r = 0; r < numR; r++) {
    for (let c = 0; c < numC; c++) {
      if (!grid[r][c]) {
        const rx = validCols[c].mean;
        const ry = validRows[r].mean;
        grid[r][c] = {
          x: rx * cosInv - ry * sinInv,
          y: rx * sinInv + ry * cosInv,
          real: false
        };
      }
    }
  }

  return {
    numCols: numC,
    numRows: numR,
    numBlocks: numC - 1,
    numRowIntervals: numR - 1,
    grid: grid,
    quad: {
      tl: grid[0][0],
      tr: grid[0][numC - 1],
      br: grid[numR - 1][numC - 1],
      bl: grid[numR - 1][0]
    }
  };
}

function solveUnitSquareHomography(tl, tr, br, bl) {
  const dx1 = tr.x - br.x, dx2 = bl.x - br.x, sx = tl.x - tr.x + br.x - bl.x;
  const dy1 = tr.y - br.y, dy2 = bl.y - br.y, sy = tl.y - tr.y + br.y - bl.y;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-9) return null;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  const a = tr.x - tl.x + g * tr.x;
  const b = bl.x - tl.x + h * bl.x;
  const c = tl.x;
  const d = tr.y - tl.y + g * tr.y;
  const e = bl.y - tl.y + h * bl.y;
  const f = tl.y;
  return { a, b, c, d, e, f, g, h };
}

function mapUnitToHomography(H, u, v) {
  const denom = H.g * u + H.h * v + 1;
  return {
    x: (H.a * u + H.b * v + H.c) / denom,
    y: (H.d * u + H.e * v + H.f) / denom
  };
}

/**
 * ดึงภาพตาราง OMR ทั้งหมดด้วย Piecewise Cell Homography (ดึงตรงแยกย่อยทีละช่องสี่เหลี่ยมมาร์กเกอร์ แม่นยำระดับ Sub-millimeter!)
 */
function warpEvalBeeLatticeCanvas(srcCtx, srcW, srcH, lattice, cellW = 200, cellH = 125) {
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;
  const dstW = lattice.numBlocks * cellW;
  const dstH = lattice.numRowIntervals * cellH;
  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = dstW;
  dstCanvas.height = dstH;
  const dstCtx = dstCanvas.getContext('2d');
  const dstImg = dstCtx.createImageData(dstW, dstH);
  const dstData = dstImg.data;
  const gray = new Uint8Array(dstW * dstH);

  const cellHomographies = Array.from({ length: lattice.numRowIntervals }, () => Array(lattice.numBlocks).fill(null));

  for (let r = 0; r < lattice.numRowIntervals; r++) {
    for (let b = 0; b < lattice.numBlocks; b++) {
      const H = solveUnitSquareHomography(
        lattice.grid[r][b],
        lattice.grid[r][b + 1],
        lattice.grid[r + 1][b + 1],
        lattice.grid[r + 1][b]
      );
      cellHomographies[r][b] = H;
      if (!H) continue;

      const xStart = b * cellW;
      const yStart = r * cellH;
      for (let ly = 0; ly < cellH; ly++) {
        const v = ly / cellH;
        const y = yStart + ly;
        for (let lx = 0; lx < cellW; lx++) {
          const u = lx / cellW;
          const x = xStart + lx;
          const denom = H.g * u + H.h * v + 1;
          const sx = (H.a * u + H.b * v + H.c) / denom;
          const sy = (H.d * u + H.e * v + H.f) / denom;

          const x0 = Math.max(0, Math.min(srcW - 2, Math.floor(sx)));
          const y0 = Math.max(0, Math.min(srcH - 2, Math.floor(sy)));
          const fx = Math.max(0, Math.min(1, sx - x0));
          const fy = Math.max(0, Math.min(1, sy - y0));

          const i00 = (y0 * srcW + x0) * 4;
          const i10 = i00 + 4;
          const i01 = i00 + srcW * 4;
          const i11 = i01 + 4;

          const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
          const rr = srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11;
          const gg = srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11;
          const bb = srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11;

          const dIdx = (y * dstW + x) * 4;
          dstData[dIdx] = rr; dstData[dIdx + 1] = gg; dstData[dIdx + 2] = bb; dstData[dIdx + 3] = 255;
          gray[y * dstW + x] = Math.round(0.299 * rr + 0.587 * gg + 0.114 * bb);
        }
      }
    }
  }

  dstCtx.putImageData(dstImg, 0, 0);
  return { canvas: dstCanvas, ctx: dstCtx, gray, width: dstW, height: dstH, cellW, cellH, cellHomographies };
}

function measureDiskDarkness(gray, bin, w, h, cx, cy, rad) {
  const innerR = Math.max(2.8, rad * 0.72);
  const innerR2 = innerR * innerR;
  const ringIn2 = (rad * 1.24) * (rad * 1.24);
  const ringOut = rad * 1.62;
  const ringOut2 = ringOut * ringOut;

  const x1 = Math.max(0, Math.floor(cx - ringOut)), x2 = Math.min(w - 1, Math.ceil(cx + ringOut));
  const y1 = Math.max(0, Math.floor(cy - ringOut)), y2 = Math.min(h - 1, Math.ceil(cy + ringOut));

  let darkCount = 0, innerTotal = 0, innerLumSum = 0;
  let ringLumSum = 0, ringTotal = 0;

  for (let y = y1; y <= y2; y++) {
    const dy = y - cy, dy2 = dy * dy, rowOff = y * w;
    for (let x = x1; x <= x2; x++) {
      const dx = x - cx, d2 = dx * dx + dy2;
      if (d2 <= innerR2) {
        innerTotal++;
        innerLumSum += gray[rowOff + x];
        if (bin[rowOff + x]) darkCount++;
      } else if (d2 >= ringIn2 && d2 <= ringOut2) {
        ringTotal++;
        ringLumSum += gray[rowOff + x];
      }
    }
  }

  if (innerTotal === 0) return 0;
  const binRatio = darkCount / innerTotal;
  const innerLum = innerLumSum / innerTotal;
  const bgLum = ringTotal > 0 ? (ringLumSum / ringTotal) : 230;
  const contrastRatio = Math.max(0, (bgLum - innerLum) / Math.max(60, bgLum));
  return binRatio * 0.56 + contrastRatio * 0.44;
}

/**
 * ปรับศูนย์กลางคอลัมน์วงกลมอัตโนมัติ (Auto-Snap Circle Columns)
 * ช่วยให้สแกนได้แม่นยำ 100% ทั้งกระดาษที่สร้างจากระบบนี้และกระดาษ EvalBee ต้นฉบับของโรงเรียน
 */
function calibrateBlockColumnPositions(bin, w, h, blockIdx, cellW, pitchY, rowStartK, rowEndK, numCols, defaultU0, defaultDu) {
  const rad = pitchY * 0.34;
  const rRing = Math.round(rad * 0.96);
  const rDiag = Math.round(rRing * 0.707);
  let bestU0 = defaultU0, bestDu = defaultDu, bestEnergy = -1;

  for (let du = Math.max(0.08, defaultDu - 0.028); du <= defaultDu + 0.0281; du += 0.004) {
    for (let u0 = Math.max(0.18, defaultU0 - 0.072); u0 <= Math.min(0.62, defaultU0 + 0.0721); u0 += 0.006) {
      if (u0 + (numCols - 1) * du > 0.88) continue;
      let ringHits = 0;
      for (let k = rowStartK; k <= rowEndK; k++) {
        const cy = Math.round(k * pitchY);
        if (cy < 4 || cy >= h - 4) continue;
        for (let c = 0; c < numCols; c++) {
          const cx = Math.round((blockIdx + u0 + c * du) * cellW);
          if (cx < 6 || cx >= w - 6) continue;
          // Sample 8 points along the circle perimeter (both empty and shaded circles hit dark pixels on perimeter!)
          if (bin[cy * w + (cx - rRing)]) ringHits++;
          if (bin[cy * w + (cx + rRing)]) ringHits++;
          if (bin[(cy - rRing) * w + cx]) ringHits++;
          if (bin[(cy + rRing) * w + cx]) ringHits++;
          if (bin[(cy - rDiag) * w + (cx - rDiag)]) ringHits++;
          if (bin[(cy - rDiag) * w + (cx + rDiag)]) ringHits++;
          if (bin[(cy + rDiag) * w + (cx - rDiag)]) ringHits++;
          if (bin[(cy + rDiag) * w + (cx + rDiag)]) ringHits++;
        }
      }
      if (ringHits > bestEnergy) {
        bestEnergy = ringHits;
        bestU0 = u0;
        bestDu = du;
      }
    }
  }
  return { u0: bestU0, du: bestDu };
}

function detectMarkedIndicesInGroup(scores, minAbs = 0.25, minDelta = 0.14) {
  if (!scores.length) return [];
  const minVal = Math.min(...scores);
  const maxVal = Math.max(...scores);
  if (maxVal < minAbs) return [];
  // กรณีมีแค่ 1 ตัวเลือกที่ถูกฝนเทียบกับพื้นหลัง หรือกรณีทุกตัวถูกฝนซ้ำ
  if (scores.length >= 3 && (maxVal - minVal) < minDelta && maxVal < 0.58) return [];

  const marked = [];
  for (let i = 0; i < scores.length; i++) {
    if (
      scores[i] >= minAbs &&
      ((scores[i] - minVal) >= minDelta || scores[i] >= 0.58) &&
      scores[i] >= maxVal * 0.68
    ) {
      marked.push(i);
    }
  }
  return marked;
}

/**
 * ตรวจให้คะแนนกระดาษคำตอบแบบตารางมาร์กเกอร์ EvalBee / โรงเรียนตากพิทยาคม
 * พร้อมวาดวงกลมเขียว-แดง ลงบนภาพกระดาษคำตอบเต็มใบ!
 */
function gradeEvalBeeLatticeSheet(sourceCanvas, lattice, activeExam) {
  const cellW = 200;
  const cellH = 125; // 5 rows per cell -> pitchY = 25 px
  const pitchY = cellH / 5;
  const bubbleRad = pitchY * 0.33;

  const warped = warpEvalBeeLatticeCanvas(sourceCanvas.getContext('2d'), sourceCanvas.width, sourceCanvas.height, lattice, cellW, cellH);
  const { bin } = computeAdaptiveThreshold(warped.gray, warped.width, warped.height, 0.82);

  const labels = getChoiceLabels(activeExam.choiceType);
  const cCount = labels.length;
  const unitsX = cCount <= 4 ? 8 : 9;
  const defaultU0 = 2.5 / unitsX;
  const defaultDu = 1 / unitsX;

  // Map (blockIdx, u_in_block, k_row_global) back onto the full original page canvas!
  function mapToFullPage(blockIdx, uInBlock, kGlobal) {
    const rCell = Math.max(0, Math.min(lattice.numRowIntervals - 1, Math.floor(kGlobal / 5)));
    const vInCell = (kGlobal - rCell * 5) / 5;
    const bClamped = Math.max(0, Math.min(lattice.numBlocks - 1, blockIdx));
    const H = warped.cellHomographies[rCell][bClamped];
    if (!H) return null;
    const p = mapUnitToHomography(H, uInBlock, vInCell);
    const pRight = mapUnitToHomography(H, uInBlock + (bubbleRad / cellW), vInCell);
    return { x: p.x, y: p.y, r: Math.max(6, Math.hypot(pRight.x - p.x, pRight.y - p.y) * 1.32) };
  }

  // สร้างภาพเต็มแผ่นสำหรับวาด Overlay สไตล์ EvalBee
  const outCanvas = document.createElement('canvas');
  outCanvas.width = sourceCanvas.width;
  outCanvas.height = sourceCanvas.height;
  const outCtx = outCanvas.getContext('2d');
  outCtx.drawImage(sourceCanvas, 0, 0);

  // วาดจุดสีเขียวเล็กๆ ยืนยันตำแหน่งสี่เหลี่ยมมาร์กเกอร์ที่ล็อกได้ทั้งหมด
  lattice.grid.forEach(row => row.forEach(pt => {
    if (!pt) return;
    outCtx.beginPath();
    outCtx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    outCtx.fillStyle = '#10b981';
    outCtx.fill();
  }));

  // 1) อ่านเลขที่นักเรียน (Block 0: Number 00–99, แถว d = 0..9 อยู่ที่ k = 3 + d, พิกัดมาตรฐาน EvalBee u0 = 2.5/8, du = 1/8)
  const numCal = calibrateBlockColumnPositions(bin, warped.width, warped.height, 0, cellW, pitchY, 3, 12, 2, 2.5 / 8, 1 / 8);
  const tenScores = [];
  const oneScores = [];
  for (let d = 0; d <= 9; d++) {
    const ky = (3 + d) * pitchY;
    tenScores.push(measureDiskDarkness(warped.gray, bin, warped.width, warped.height, (0 + numCal.u0) * cellW, ky, bubbleRad));
    oneScores.push(measureDiskDarkness(warped.gray, bin, warped.width, warped.height, (0 + numCal.u0 + numCal.du) * cellW, ky, bubbleRad));
  }
  const mTens = detectMarkedIndicesInGroup(tenScores, 0.25, 0.14);
  const mOnes = detectMarkedIndicesInGroup(oneScores, 0.25, 0.14);
  let bubbledNo = '';
  if (mOnes.length === 1 && mTens.length === 1) {
    const tDigit = mTens.length === 1 ? mTens[0] : 0;
    const noVal = tDigit * 10 + mOnes[0];
    if (noVal > 0) bubbledNo = String(noVal);

    // วงสีน้ำเงินบนเลขที่ที่อ่านได้
    if (mTens.length === 1) {
      const ptT = mapToFullPage(0, numCal.u0, 3 + mTens[0]);
      if (ptT) { outCtx.beginPath(); outCtx.arc(ptT.x, ptT.y, ptT.r, 0, Math.PI * 2); outCtx.strokeStyle = '#2563eb'; outCtx.lineWidth = 3; outCtx.stroke(); }
    }
    const ptO = mapToFullPage(0, numCal.u0 + numCal.du, 3 + mOnes[0]);
    if (ptO) { outCtx.beginPath(); outCtx.arc(ptO.x, ptO.y, ptO.r, 0, Math.PI * 2); outCtx.strokeStyle = '#2563eb'; outCtx.lineWidth = 3; outCtx.stroke(); }
  }

  // 2) อ่านคำตอบข้อ 1..N จาก Block 1..numQBlocks
  const qCount = Math.min(100, Math.max(1, Number(activeExam.questionCount) || 30));
  const availQBlocks = Math.max(1, lattice.numBlocks - 1);
  // จำนวนข้อต่อคอลัมน์ตามโครงสร้างมาร์กเกอร์ที่ตรวจพบจริง (เช่น 5 แถวมาร์กเกอร์ = 4 ช่วง -> 15 ข้อ/คอลัมน์; 6 แถว = 20 ข้อ/คอลัมน์; 7 แถว = 25 ข้อ/คอลัมน์)
  const detectedRowsPerCol = (lattice.numRowIntervals - 1) * 5;
  const rowsPerCol = detectedRowsPerCol >= 10 ? detectedRowsPerCol : Math.ceil(qCount / availQBlocks);

  const blockCalibrations = [];
  for (let qb = 1; qb <= availQBlocks; qb++) {
    const maxRowInBlock = Math.min(rowsPerCol, Math.max(1, qCount - (qb - 1) * rowsPerCol));
    blockCalibrations[qb] = calibrateBlockColumnPositions(
      bin, warped.width, warped.height, qb, cellW, pitchY, 2, 2 + maxRowInBlock - 1, cCount, defaultU0, defaultDu
    );
  }

  const answers = [], flagged = [];
  const defaultPts = Number(activeExam.defaultPoints ?? 1);
  const wrongPen = Math.abs(Number(activeExam.wrongPenalty || 0));
  const multiMode = activeExam.multiAnswerMode === 'any' ? 'any' : 'exact';

  let correctCount = 0, wrongCount = 0, blankCount = 0;
  let rawObjScore = 0, maxRawObjScore = 0;

  for (let q = 0; q < qCount; q++) {
    const [qb,kGlobal]=basic35(activeExam)?basic35Slot(q):[Math.floor(q/rowsPerCol)+1,2+q%rowsPerCol];
    const rule = (activeExam.questions && activeExam.questions[q]) || {};
    const pts = (rule.pts !== undefined && rule.pts !== null && !isNaN(Number(rule.pts))) ? Number(rule.pts) : defaultPts;
    const isFree = Boolean(rule.free);
    const keyArr = Array.isArray(rule.ans) ? rule.ans.map(Number) : [];
    maxRawObjScore += pts;

    if (qb > availQBlocks) {
      flagged.push(q+1);
      answers.push([]);
      blankCount++;
      continue;
    }

    const cal = basic35(activeExam)?{u0:2.5/8,du:1/8}:blockCalibrations[qb];
    const scores = [];
    for (let c = 0; c < (basic35(activeExam)&&q<30?4:cCount); c++) {
      const cx = (qb + cal.u0 + c * cal.du) * cellW;
      const cy = kGlobal * pitchY;
      scores.push(measureDiskDarkness(warped.gray, bin, warped.width, warped.height, cx, cy, bubbleRad));
    }
    const marked = detectMarkedIndicesInGroup(scores, 0.25, 0.14);
    const strength = Math.max(...scores);
    if ((basic35(activeExam)&&q>=30&&(marked.includes(4)||scores[4]>.15)) || marked.length !== 1 || strength < .48 || scores.some((v,c)=>v>.18 && !marked.includes(c))) flagged.push(q+1);
    answers.push(marked);

    if (isFree) {
      correctCount++;
      rawObjScore += pts;
      const pFirst = mapToFullPage(qb, cal.u0, kGlobal);
      if (pFirst) {
        outCtx.beginPath(); outCtx.arc(pFirst.x, pFirst.y, pFirst.r, 0, Math.PI * 2);
        outCtx.strokeStyle = '#10b981'; outCtx.lineWidth = 3; outCtx.stroke();
      }
      continue;
    }

    if (marked.length === 0 || keyArr.length === 0) {
      blankCount++;
      keyArr.forEach(kIdx => {
        const pt = mapToFullPage(qb, cal.u0 + kIdx * cal.du, kGlobal);
        if (!pt) return;
        outCtx.beginPath(); outCtx.setLineDash([4, 3]);
        outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        outCtx.strokeStyle = '#f59e0b'; outCtx.lineWidth = 2.6; outCtx.stroke();
        outCtx.setLineDash([]);
      });
      continue;
    }

    let isCorrect = false;
    if (keyArr.length === 1) {
      isCorrect = (marked.length === 1 && marked[0] === keyArr[0]);
    } else if (multiMode === 'any') {
      isCorrect = (marked.length >= 1 && marked.every(x => keyArr.indexOf(x) !== -1));
    } else {
      isCorrect = (marked.length === keyArr.length && keyArr.every(k => marked.indexOf(k) !== -1));
    }

    if (isCorrect) {
      correctCount++;
      rawObjScore += pts;
      marked.forEach(mIdx => {
        const pt = mapToFullPage(qb, cal.u0 + mIdx * cal.du, kGlobal);
        if (!pt) return;
        outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        outCtx.fillStyle = 'rgba(16, 185, 129, 0.25)'; outCtx.fill();
        outCtx.strokeStyle = '#059669'; outCtx.lineWidth = 3.2; outCtx.stroke();
      });
    } else {
      wrongCount++;
      rawObjScore -= wrongPen;
      marked.forEach(mIdx => {
        const pt = mapToFullPage(qb, cal.u0 + mIdx * cal.du, kGlobal);
        if (!pt) return;
        const inKey = keyArr.indexOf(mIdx) !== -1;
        outCtx.beginPath(); outCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        outCtx.fillStyle = inKey ? 'rgba(245, 158, 11, 0.24)' : 'rgba(239, 68, 68, 0.25)'; outCtx.fill();
        outCtx.strokeStyle = inKey ? '#d97706' : '#dc2626'; outCtx.lineWidth = 3.2; outCtx.stroke();
      });
      keyArr.forEach(kIdx => {
        const pt = mapToFullPage(qb, cal.u0 + kIdx * cal.du, kGlobal);
        if (!pt) return;
        outCtx.beginPath(); outCtx.setLineDash([5, 3]);
        outCtx.arc(pt.x, pt.y, pt.r * 1.06, 0, Math.PI * 2);
        outCtx.strokeStyle = '#10b981'; outCtx.lineWidth = 2.8; outCtx.stroke();
        outCtx.setLineDash([]);
      });
    }
  }

  // คำนวณคะแนนสุทธิตามสัดส่วน (เช่น 30 ข้อ = 10 คะแนน) และการปัดเศษ
  const clampedRawObj = Math.max(0, rawObjScore);
  const scaleTarget = Number(activeExam.scaleObjTo || 0) > 0 ? Number(activeExam.scaleObjTo) : 0;
  const effectiveMaxObj = scaleTarget > 0 ? scaleTarget : maxRawObjScore;
  const unroundedObj = (scaleTarget > 0 && maxRawObjScore > 0)
    ? (clampedRawObj / maxRawObjScore) * scaleTarget
    : clampedRawObj;

  const rMode = activeExam.roundingMode || 'exact2';
  const objScore = applyOmrRoundingClient(unroundedObj, rMode);
  const subjScore = 0;
  const maxSubj = activeExam.hasSubjective ? Number(activeExam.subjectiveMax || 0) : 0;
  const totalScore = applyOmrRoundingClient(objScore + subjScore, rMode);
  const maxScore = Number((effectiveMaxObj + maxSubj).toFixed(2));

  // วาดป้ายสรุปคะแนนมุมขวาบนของภาพตรวจสไตล์ EvalBee
  outCtx.save();
  const badgeW = 280, badgeH = 74, bx = outCanvas.width - badgeW - 24, by = 20;
  outCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  drawRoundedRectPath(outCtx, bx, by, badgeW, badgeH, 14);
  outCtx.fill();
  outCtx.fillStyle = '#34d399';
  outCtx.font = "700 26px inter, seed, sans-serif";
  outCtx.textAlign = 'left'; outCtx.textBaseline = 'top';
  outCtx.fillText(`Score: ${totalScore} / ${maxScore}`, bx + 16, by + 11);
  outCtx.fillStyle = '#e2e8f0';
  outCtx.font = "600 14px inter, seed, sans-serif";
  outCtx.fillText(`${bubbledNo ? `No. ${bubbledNo} • ` : ''}✓ ${correctCount}  ✗ ${wrongCount}  ○ ${blankCount}`, bx + 16, by + 46);
  outCtx.restore();

  return {
    flagged, annotatedDataUrl: outCanvas.toDataURL('image/jpeg', 0.86),
    qrMeta: readOmrQr(sourceCanvas.getContext('2d'), 0, 0, sourceCanvas.width, sourceCanvas.height),
    bubbledNo: bubbledNo,
    bubbledSubj: null,
    answers: answers,
    correctCount: correctCount,
    wrongCount: wrongCount,
    blankCount: blankCount,
    objScore: objScore,
    maxObjScore: Number(effectiveMaxObj.toFixed(2)),
    subjScore: subjScore,
    maxSubjScore: maxSubj,
    totalScore: totalScore,
    maxScore: maxScore
  };
}

// ============================================================================
// 3B. FALLBACK 4-CORNER DETECTOR (FOR A5 HALF-SHEETS)
// ============================================================================

function detectFourCornerQuad(bin, w, h) {
  const visited = new Uint8Array(w * h);
  const candidates = [];
  const minArea = Math.max(20, Math.round(w * h * 0.00012));
  const maxArea = Math.round(w * h * 0.016);
  const qx = new Int32Array(Math.min(w * h, 65000)), qy = new Int32Array(Math.min(w * h, 65000));

  for (let y = 4; y < h - 4; y += 2) {
    for (let x = 4; x < w - 4; x += 2) {
      const idx = y * w + x;
      if (!bin[idx] || visited[idx]) continue;
      let head = 0, tail = 0;
      qx[tail] = x; qy[tail] = y; tail++; visited[idx] = 1;
      let count = 0, sumX = 0, sumY = 0, minX = x, maxX = x, minY = y, maxY = y, touchesEdge = false;
      while (head < tail) {
        const cx = qx[head], cy = qy[head]; head++;
        count++; sumX += cx; sumY += cy;
        if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
        if (cx <= 1 || cy <= 1 || cx >= w - 2 || cy >= h - 2) touchesEdge = true;
        if (tail >= qx.length - 5) continue;
        const nbs = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
        for (let k = 0; k < 4; k++) {
          const nx = nbs[k][0], ny = nbs[k][1];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            const nIdx = ny * w + nx;
            if (bin[nIdx] && !visited[nIdx]) { visited[nIdx] = 1; qx[tail] = nx; qy[tail] = ny; tail++; }
          }
        }
      }
      if (touchesEdge || count < minArea || count > maxArea) continue;
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      if (bw < 5 || bh < 5 || bw / bh < 0.45 || bw / bh > 2.2) continue;
      const solidity = count / (bw * bh);
      if (solidity < 0.50) continue;
      const centX = sumX / count, centY = sumY / count;
      if (!bin[Math.round(centY) * w + Math.round(centX)]) continue;
      candidates.push({ x: centX, y: centY, size: (bw + bh) / 2, solidity });
    }
  }
  if (candidates.length < 4) return { found: false, cornerCount: candidates.length, partialCorners: candidates.slice(0, 4) };

  const diag = Math.hypot(w, h);
  const pick = fn => [...candidates].sort((a, b) => fn(b) - fn(a)).slice(0, 5);
  const tlP = pick(c => -(c.x + c.y) / diag), trP = pick(c => (c.x - c.y) / diag);
  const brP = pick(c => (c.x + c.y) / diag), blP = pick(c => (-c.x + c.y) / diag);

  let bestQuad = null, bestScore = -1;
  for (const tl of tlP) for (const tr of trP) {
    if (tr === tl || tr.x <= tl.x + w * 0.25) continue;
    for (const br of brP) {
      if (br === tl || br === tr || br.y <= tr.y + h * 0.25) continue;
      for (const bl of blP) {
        if (bl === tl || bl === tr || bl === br || bl.y <= tl.y + h * 0.25 || bl.x >= br.x - w * 0.25) continue;
        const area = 0.5 * Math.abs((tl.x * tr.y - tr.x * tl.y) + (tr.x * br.y - br.x * tr.y) + (br.x * bl.y - bl.x * br.y) + (bl.x * tl.y - tl.x * bl.y));
        if (area > w * h * 0.16 && area > bestScore) { bestScore = area; bestQuad = { tl, tr, br, bl }; }
      }
    }
  }
  if (!bestQuad) return { found: false, cornerCount: Math.min(3, candidates.length), partialCorners: candidates.slice(0, 3) };
  return { found: true, cornerCount: 4, quad: bestQuad };
}

function warpSingleQuad(srcCtx, srcW, srcH, quad, dstW, dstH) {
  const H = solveUnitSquareHomography(quad.tl, quad.tr, quad.br, quad.bl);
  if (!H) return null;
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;
  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = dstW; dstCanvas.height = dstH;
  const dstCtx = dstCanvas.getContext('2d');
  const dstImg = dstCtx.createImageData(dstW, dstH), dstData = dstImg.data;
  const gray = new Uint8Array(dstW * dstH);
  for (let y = 0; y < dstH; y++) {
    const v = y / (dstH - 1);
    for (let x = 0; x < dstW; x++) {
      const u = x / (dstW - 1);
      const p = mapUnitToHomography(H, u, v);
      const x0 = Math.max(0, Math.min(srcW - 2, Math.round(p.x)));
      const y0 = Math.max(0, Math.min(srcH - 2, Math.round(p.y)));
      const sIdx = (y0 * srcW + x0) * 4, dIdx = (y * dstW + x) * 4;
      dstData[dIdx] = srcData[sIdx]; dstData[dIdx + 1] = srcData[sIdx + 1]; dstData[dIdx + 2] = srcData[sIdx + 2]; dstData[dIdx + 3] = 255;
      gray[y * dstW + x] = Math.round(0.299 * srcData[sIdx] + 0.587 * srcData[sIdx + 1] + 0.114 * srcData[sIdx + 2]);
    }
  }
  dstCtx.putImageData(dstImg, 0, 0);
  return { canvas: dstCanvas, ctx: dstCtx, gray, width: dstW, height: dstH };
}

function gradeA5HalfQuadSheet(workCanvas, quad, activeExam) {
  const probeBp = getA5HalfBlueprint(activeExam, true);
  let warped = warpSingleQuad(workCanvas.getContext('2d'), workCanvas.width, workCanvas.height, quad, probeBp.canonW, probeBp.canonH);
  if (!warped) throw new Error('ปรับมุมมองภาพ A5 ไม่สำเร็จ');
  let { bin } = computeAdaptiveThreshold(warped.gray, warped.width, warped.height, 0.83);
  const W = warped.width, H = warped.height;

  // ตรวจสอบหัว-ท้าย (180° Upside-Down Check จากแถบ orientTop vs orientBottom)
  const topBarDark = measureDiskDarkness(warped.gray, bin, W, H, probeBp.orientTop.u * W, probeBp.orientTop.v * H, W * 0.012);
  const botBarDark = measureDiskDarkness(warped.gray, bin, W, H, probeBp.orientBottom.u * W, probeBp.orientBottom.v * H, W * 0.012);
  if (botBarDark > topBarDark + 0.16) {
    const rotQuad = { tl: quad.br, tr: quad.bl, br: quad.tl, bl: quad.tr };
    const rewarped = warpSingleQuad(workCanvas.getContext('2d'), workCanvas.width, workCanvas.height, rotQuad, probeBp.canonW, probeBp.canonH);
    if (rewarped) {
      warped = rewarped;
      bin = computeAdaptiveThreshold(warped.gray, warped.width, warped.height, 0.83).bin;
    }
  }

  const qrMeta = readOmrQr(warped.ctx, 0, 0, Math.floor(W * 0.4), Math.floor(H * 0.35));
  const mmDark = measureDiskDarkness(warped.gray, bin, W, H, probeBp.masterMarker.u * W, probeBp.masterMarker.v * H, W * 0.008);
  const isMaster = qrMeta ? qrMeta.isMaster : (mmDark > 0.34);
  const bp = getA5HalfBlueprint(activeExam, isMaster);

  let bubbledNo = '';
  if (bp.studentNoGrid) {
    const tS = bp.studentNoGrid.tens.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W));
    const oS = bp.studentNoGrid.ones.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W));
    const mT = detectMarkedIndicesInGroup(tS, 0.23, 0.13), mO = detectMarkedIndicesInGroup(oS, 0.23, 0.13);
    if (mO.length === 1 && mT.length <= 1) { const nv = (mT.length === 1 ? mT[0] : 0) * 10 + mO[0]; if (nv > 0) bubbledNo = String(nv); }
  }

  let examSet = 'A';
  const preFlags = [];
  if (bp.setBubbles) {
    const sS = bp.setBubbles.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W));
    const mS = detectMarkedIndicesInGroup(sS, 0.23, 0.13);
    if (mS.length === 1) examSet = bp.setBubbles[mS[0]].code;
    else preFlags.push('SET');
  }

  let bubbledSubj = null;
  if (bp.subjectiveGrid) {
    const readDigit = group => detectMarkedIndicesInGroup(
      group.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W)), 0.23, 0.13);
    const tens = readDigit(bp.subjectiveGrid.tens);
    const ones = readDigit(bp.subjectiveGrid.ones);
    const half = readDigit([bp.subjectiveGrid.half]);
    if (ones.length === 1 || tens.length === 1 || half.length === 1) {
      bubbledSubj = (tens.length === 1 ? tens[0] : 0) * 10 + (ones.length === 1 ? ones[0] : 0) + (half.length ? 0.5 : 0);
    }
  }
  let correctCount = 0, wrongCount = 0, blankCount = 0, rawObjScore = 0, maxRawObjScore = 0;
  const answers = [], flagged = [...preFlags];
  const defaultPts = Number(activeExam.defaultPoints ?? 1), wrongPen = Math.abs(Number(activeExam.wrongPenalty || 0));
  const ctx = warped.ctx;

  bp.questions.forEach((qBp, q) => {
    const scores = qBp.bubbles.map(b => measureDiskDarkness(warped.gray, bin, W, H, b.u * W, b.v * H, b.r * W));
    const marked = detectMarkedIndicesInGroup(scores, 0.23, 0.13);
    const strength = Math.max(...scores);
    if (marked.length !== 1 || strength < .48 || scores.some((v,c)=>v>.18 && !marked.includes(c))) flagged.push(q+1);
    answers.push(marked);
    const rule = (activeExam.questions && activeExam.questions[q]) || {};
    const pts = (rule.pts !== undefined && !isNaN(Number(rule.pts))) ? Number(rule.pts) : defaultPts;
    const rawKey = typeof getOmrQuestionKeyForSet === 'function' ? getOmrQuestionKeyForSet(activeExam, q, examSet) : rule.ans;
    const keyArr = Array.isArray(rawKey) ? rawKey.map(Number) : [];
    maxRawObjScore += pts;
    if (rule.free) { correctCount++; rawObjScore += pts; return; }
    if (!marked.length || !keyArr.length) { blankCount++; return; }
    const ok = keyArr.length === 1 ? (marked.length === 1 && marked[0] === keyArr[0]) : (activeExam.multiAnswerMode === 'any' ? marked.every(x => keyArr.includes(x)) : (marked.length === keyArr.length && keyArr.every(k => marked.includes(k))));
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
    flagged, annotatedDataUrl: warped.canvas.toDataURL('image/jpeg', 0.86),
    qrMeta, bubbledNo, bubbledSid: '', examSet, bubbledSubj, writtenSet: bubbledSubj !== null, answers,
    correctCount, wrongCount, blankCount,
    objScore, maxObjScore: Number(effMaxObj.toFixed(2)),
    subjScore: Math.min(maxSubj, bubbledSubj || 0), maxSubjScore: maxSubj,
    totalScore: applyOmrRoundingClient(objScore + Math.min(maxSubj, bubbledSubj || 0), rMode),
    maxScore: Number((effMaxObj + maxSubj).toFixed(2))
  };
}

function rotateCanvas90Steps(srcCanvas, steps) {
  const k = ((steps % 4) + 4) % 4;
  if (k === 0) return srcCanvas;
  const dst = document.createElement('canvas');
  dst.width = (k % 2 === 1) ? srcCanvas.height : srcCanvas.width;
  dst.height = (k % 2 === 1) ? srcCanvas.width : srcCanvas.height;
  const ctx = dst.getContext('2d', { willReadFrequently: true });
  ctx.translate(dst.width / 2, dst.height / 2);
  ctx.rotate(k * Math.PI / 2);
  ctx.drawImage(srcCanvas, -srcCanvas.width / 2, -srcCanvas.height / 2);
  return dst;
}

function getEvalBeeLatticeCellAspect(lattice) {
  if (!lattice || lattice.numBlocks < 1 || lattice.numRowIntervals < 1) return 1.6;
  const g = lattice.grid;
  const dx = Math.hypot(g[0][lattice.numCols - 1].x - g[0][0].x, g[0][lattice.numCols - 1].y - g[0][0].y) / lattice.numBlocks;
  const dy = Math.hypot(g[lattice.numRows - 1][0].x - g[0][0].x, g[lattice.numRows - 1][0].y - g[0][0].y) / lattice.numRowIntervals;
  return dy > 1 ? (dx / dy) : 1.6;
}

function isEvalBeeLatticeUpsideDown(bin, w, h, lattice) {
  if (!lattice || lattice.numRowIntervals < 2 || lattice.numBlocks < 1) return false;
  let topHits = 0, topTotal = 0;
  let botHits = 0, botTotal = 0;
  const lastR = lattice.numRowIntervals - 1;

  for (let b = 0; b < lattice.numBlocks; b++) {
    const Htop = solveUnitSquareHomography(lattice.grid[0][b], lattice.grid[0][b + 1], lattice.grid[1][b + 1], lattice.grid[1][b]);
    const Hbot = solveUnitSquareHomography(lattice.grid[lastR][b], lattice.grid[lastR][b + 1], lattice.grid[lastR + 1][b + 1], lattice.grid[lastR + 1][b]);
    if (!Htop || !Hbot) continue;

    for (let u = 0.20; u <= 0.78; u += 0.04) {
      // โซนบนของตารางปกติ (k = 0.7..3.1 มีหัว Number, ABCD, กล่องตัวเลข, ข้อ 1–2)
      for (let v = 0.14; v <= 0.62; v += 0.06) {
        const p = mapUnitToHomography(Htop, u, v);
        const px = Math.round(p.x), py = Math.round(p.y);
        if (px >= 1 && px < w - 1 && py >= 1 && py < h - 1) {
          topTotal++;
          if (bin[py * w + px]) topHits++;
        }
      }
      // โซนสมมาตร 180° ด้านล่างของตารางปกติ (k_last - 3.1 .. k_last - 0.7 เป็นพื้นที่ว่างสีขาวใต้ข้อสุดท้าย)
      for (let v = 0.38; v <= 0.86; v += 0.06) {
        const p = mapUnitToHomography(Hbot, u, v);
        const px = Math.round(p.x), py = Math.round(p.y);
        if (px >= 1 && px < w - 1 && py >= 1 && py < h - 1) {
          botTotal++;
          if (bin[py * w + px]) botHits++;
        }
      }
    }
  }
  if (topTotal < 20 || botTotal < 20) return false;
  const topRatio = topHits / topTotal;
  const botRatio = botHits / botTotal;
  return (botRatio > topRatio * 1.45 && botRatio > 0.035);
}

/**
 * ตัวสแกนหลัก: ตรวจจับตารางมาร์กเกอร์ EvalBee (20–42 จุด) พร้อมหมุนภาพอัตโนมัติ (0°/90°/180°/270°) สำหรับไฟล์สแกน PDF และรูปถ่าย
 */
function scanOmrFromImageCanvas(imgCanvas, activeExam, opts = {}) {
  const allowAutoRotate = Boolean(opts && opts.allowAutoRotate);
  const maxDim = 1550;
  let baseW = imgCanvas.width, baseH = imgCanvas.height;
  if (Math.max(baseW, baseH) > maxDim) {
    const scale = maxDim / Math.max(baseW, baseH);
    baseW = Math.round(baseW * scale);
    baseH = Math.round(baseH * scale);
  }
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = baseW; baseCanvas.height = baseH;
  baseCanvas.getContext('2d', { willReadFrequently: true }).drawImage(imgCanvas, 0, 0, baseW, baseH);

  function extractGrayAndBin(cnv) {
    const cw = cnv.width, ch = cnv.height;
    const ctx = cnv.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, cw, ch).data;
    const gray = new Uint8Array(cw * ch);
    for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
      gray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
    }
    const { bin } = computeAdaptiveThreshold(gray, cw, ch, 0.81);
    return { gray, bin, w: cw, h: ch };
  }

  // 1) EvalBee / Takpittayakhom / Custom Studio Multi-Fiducial Lattice Mode
  if (activeExam.paperMode !== 'a5_2up' && activeExam.paperMode !== 'quiz_4up') {
    const isStudioExam = Boolean(activeExam.studio && activeExam.studio.enabled && typeof buildStudioLatticePlan === 'function');
    const spec = isStudioExam ? buildStudioLatticePlan(activeExam) : getEvalBeeLatticeSpec(activeExam);
    const rotationOrder = (allowAutoRotate && baseW > baseH * 1.08) ? [1, 0] : (allowAutoRotate ? [0, 1] : [0]);

    for (const rotStep of rotationOrder) {
      let candCanvas = rotStep === 0 ? baseCanvas : rotateCanvas90Steps(baseCanvas, rotStep);
      let prep = extractGrayAndBin(candCanvas);
      let lattice = detectEvalBeeFiducialLattice(prep.gray, prep.bin, prep.w, prep.h, spec);
      if (!lattice) continue;

      const aspect = getEvalBeeLatticeCellAspect(lattice);
      if (allowAutoRotate && aspect < 1.05 && rotStep === 0) {
        continue;
      }

      if (allowAutoRotate && isEvalBeeLatticeUpsideDown(prep.bin, prep.w, prep.h, lattice)) {
        candCanvas = rotateCanvas90Steps(candCanvas, 2);
        prep = extractGrayAndBin(candCanvas);
        const uprightLattice = detectEvalBeeFiducialLattice(prep.gray, prep.bin, prep.w, prep.h, spec);
        if (!uprightLattice)continue;
        lattice = uprightLattice;
      }

      if (isStudioExam) {
        const graded = gradeStudioLatticeSheet(candCanvas, lattice, activeExam);
        if (graded.found === false) return graded;
        return validateOmrScanExam(
          Object.assign({ found: true, quad: lattice.quad, latticePoints: lattice.grid.flat().filter(Boolean), width: prep.w, height: prep.h }, graded),
          activeExam
        );
      }

      if(basic35(activeExam)&&(lattice.numBlocks!==4||lattice.numRowIntervals!==4))continue;
      if(!basic35(activeExam)&&Number(activeExam.questionCount)===30&&lattice.numBlocks===4&&lattice.numRowIntervals===4)return {found:false,error:'ตารางต่างจากแบบ 30 ข้อ ตรวจสอบว่าเป็น E22102 หรือไม่'};
      const graded = gradeEvalBeeLatticeSheet(candCanvas, lattice, activeExam);
      return validateOmrScanExam(
        Object.assign({ found: true, quad: lattice.quad, latticePoints: lattice.grid.flat().filter(Boolean), width: prep.w, height: prep.h }, graded),
        activeExam
      );
    }
  }

  // 2) Fallback: A5 Half-Sheet (2-up) & A6 Quiz Card (4-up) 4-Corner Detector
  const rotQuadOrder = allowAutoRotate ? [0, 1] : [0];
  for (const rStep of rotQuadOrder) {
    const cand = rStep === 0 ? baseCanvas : rotateCanvas90Steps(baseCanvas, rStep);
    const prepQ = extractGrayAndBin(cand);
    const quadRes = detectFourCornerQuad(prepQ.bin, prepQ.w, prepQ.h);
    if (quadRes.found && activeExam.paperMode === 'a5_2up') {
      const graded = gradeA5HalfQuadSheet(cand, quadRes.quad, activeExam);
      return validateOmrScanExam(Object.assign({ found: true, quad: quadRes.quad, width: prepQ.w, height: prepQ.h }, graded), activeExam);
    }
    if (quadRes.found && activeExam.paperMode === 'quiz_4up' && typeof gradeQuiz4UpQuadSheet === 'function') {
      const graded = gradeQuiz4UpQuadSheet(cand, quadRes.quad, activeExam);
      return validateOmrScanExam(Object.assign({ found: true, quad: quadRes.quad, width: prepQ.w, height: prepQ.h }, graded), activeExam);
    }
    if (rStep === 0 && !allowAutoRotate) {
      return { found: false, cornerCount: quadRes.cornerCount || 0, partialCorners: quadRes.partialCorners || [], width: prepQ.w, height: prepQ.h };
    }
  }

  const prep0 = extractGrayAndBin(baseCanvas);
  return {
    found: false,
    cornerCount: 0,
    partialCorners: [],
    width: prep0.w,
    height: prep0.h
  };
}

function validateOmrScanExam(result, exam) {
  if (result.qrMeta && result.qrMeta.examId && exam.id && result.qrMeta.examId !== exam.id) {
    return { found: false, cornerCount: 4, error: 'QR เป็นของชุดข้อสอบอื่น กรุณาเลือกชุดข้อสอบให้ตรงกัน' };
  }
  return result;
}

// ============================================================================
// 4. UI CONTROLLER FOR OMR TAB
// ============================================================================

async function initOmrTab() {
  await loadSavedOmrLogoImage();
  if (!STATE.classes.length) {
    try { STATE.classes = await apiTeacher('getClassOverviewList') || []; } catch (_) {}
  }
  populateOmrRoomDropdowns();
  await loadOmrExamsFromServer(false);
}

function populateOmrRoomDropdowns() {
  const roomOpts = '<option value="">— เลือกห้องเรียน —</option>' +
    STATE.classes.map(c => `<option value="${escapeHtml(c.name)}">ห้อง ${escapeHtml(c.name)} (${c.studentCount} คน)</option>`).join('');

  ['omrSheetRoomSelect', 'omrScanRoomSelect', 'omrSyncRoomSelect'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const isSync = id === 'omrSyncRoomSelect';
    sel.innerHTML = (isSync ? '<option value="__ALL__">ทุกห้องที่สแกนแล้ว</option>' : '') + roomOpts;
    const pref = STATE.currentClass || (STATE.classes[0] && STATE.classes[0].name) || '';
    if (!isSync && pref && !sel.value) sel.value = pref;
  });
}

async function loadOmrExamsFromServer(showFeedback = false) {
  const account=STATE.systemConfig;
  const cacheKey=account?.bookId&&account.user?'tps_omr_exams_cache:'+JSON.stringify([account.bookId,account.user]):null;
  safeStorageRemove('tps_omr_exams_cache');
  try {
    const res = await apiTeacher('getOmrExams');
    OMR_STATE.extraRooms = document.getElementById('viewOmr').classList.contains('previousApi')?(res.rooms||[]):[];
    appendExamRooms();
    OMR_STATE.exams = ((res && res.exams) || []).map(ex => typeof restoreStudioMetaLocal === 'function' ? restoreStudioMetaLocal(ex) : ex);
    OMR_STATE.resultCounts = (res && res.resultCounts) || {};
    if(cacheKey)safeStorageSet(cacheKey, JSON.stringify(OMR_STATE.exams));
  } catch (err) {
    if (isNetworkError(err)) {
      try { OMR_STATE.exams = JSON.parse(cacheKey?safeStorageGet(cacheKey, '[]'):'[]') || []; } catch (_) {}
      if(!OMR_STATE.exams.length&&!showFeedback)throw err;
      showToast('ออฟไลน์ กำลังใช้ชุดสอบที่เก็บไว้ในเครื่อง','warning');
    } else {
      if(!showFeedback)throw err;
      return showToast(err.message, 'error');
    }
  }

  renderOmrExamSelector();
  if(typeof Smart!=='undefined'&&!document.getElementById('viewOmr').classList.contains('previousApi')){
    if(OMR_STATE.activeExamId&&OMR_STATE.exams.some(x=>x.id===OMR_STATE.activeExamId&&Smart.matches(x)))await selectActiveOmrExam(OMR_STATE.activeExamId);
    return;
  }
  if (OMR_STATE.exams.length > 0) {
    const targetId = (OMR_STATE.activeExamId && OMR_STATE.exams.some(e => e.id === OMR_STATE.activeExamId))
      ? OMR_STATE.activeExamId
      : OMR_STATE.exams[0].id;
    await selectActiveOmrExam(targetId);
  } else {
    startCreateNewOmrExam();
  }
  if (showFeedback) showToast('โหลดรายการชุดข้อสอบแล้ว', 'success');
}

function renderOmrExamSelector() {
  const sel = document.getElementById('omrExamSelect');
  if (!sel) return;
  if (!OMR_STATE.exams.length) {
    sel.innerHTML = '<option value="">— ยังไม่มีชุดข้อสอบ (สร้างใหม่ด้านล่าง) —</option>';
    return;
  }
  const list=typeof Smart!=='undefined'&&Smart.activeSubject()?OMR_STATE.exams.filter(Smart.matches):OMR_STATE.exams;
  sel.innerHTML = list.map(ex => {
    const cnt = OMR_STATE.resultCounts[ex.id] || 0;
    return `<option value="${escapeHtml(ex.id)}">${escapeHtml(ex.title)} (${ex.questionCount} ข้อ • ตรวจแล้ว ${cnt} คน)</option>`;
  }).join('');
  sel.value = OMR_STATE.activeExamId || '';
}

async function onOmrExamSelectChange() {
  const id = document.getElementById('omrExamSelect').value;
  if (!id) return;
  if(!Smart.canLeave()){renderOmrExamSelector();return showToast('จัดการงานสแกนค้างก่อนเปลี่ยนชุดสอบ','warning')}
  await selectActiveOmrExam(id);
}

async function selectActiveOmrExam(examId) {
  const found = OMR_STATE.exams.find(e => e.id === examId);
  if (!found) return;
  if (OMR_STATE.isProcessingScan || OMR_STATE.savingBatch) return showToast("กรุณารอให้บันทึกหรือสแกนเสร็จ","warning");
  const changedExam = OMR_STATE.activeExamId !== found.id || OMR_STATE.activeExam?.updatedMs !== found.updatedMs;
  OMR_STATE.activeExamId = found.id;
  OMR_STATE.editingSet = 'A';
  const cloned = JSON.parse(JSON.stringify(found));
  if (!cloned.studio) cloned.studio = { enabled: false };
  OMR_STATE.activeExam = Object.assign(createDefaultOmrExam(), cloned);
  if (typeof restoreStudioMetaLocal === 'function') restoreStudioMetaLocal(OMR_STATE.activeExam);
  if (OMR_STATE.activeExam.paperMode === 'a4') OMR_STATE.activeExam.paperMode = 'tak_evalbee';
  if (changedExam) {
    OMR_STATE.lastPreviewCanvas=null;
    OMR_STATE.scanRoom='';OMR_STATE.scanClassData=null;OMR_STATE.scanRosterCache.clear();
    stopOmrCamera();
    document.getElementById("keyCheck").textContent="";
    OMR_STATE.pendingReview = null;
    await School.switchQueue();
    if(typeof Smart!=='undefined'&&!document.getElementById('viewOmr').classList.contains('previousApi')){
      OMR_STATE.extraRooms=[];
      Smart.remember(null);
      try{
        const d=await apiTeacher('examDesk',{examId:found.id});
        if(OMR_STATE.activeExamId!==found.id)return;
        OMR_STATE.extraRooms=[...new Set([...d.plans.map(x=>x.room),...d.results.map(x=>x.sheetName)])].filter(r=>r.startsWith('ห้องสอบ · '));
        School.setPlans(found.id,d.plans);appendExamRooms();
      }catch(e){showToast(e.message,'error')}
    }
    const revCard = document.getElementById('omrReviewCard');
    if (revCard) revCard.classList.add('hidden');
  }
  const sel = document.getElementById('omrExamSelect');
  if (sel) sel.value = found.id;

  populateOmrSetupForm(OMR_STATE.activeExam);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();

  if (OMR_STATE.subTab === 'scan') await initOmrScannerView();
  if (OMR_STATE.subTab === 'sheets') renderOmrSheetPreview();
  if (OMR_STATE.subTab === 'results') await loadOmrResultsForActiveExam();
}

function startCreateNewOmrExam() {
  if (OMR_STATE.isProcessingScan || OMR_STATE.savingBatch) return;
  OMR_STATE.activeExamId = '';
  OMR_STATE.extraRooms=[];appendExamRooms();
  stopOmrCamera();
  clearOmrBatchQueue();
  const revCard = document.getElementById('omrReviewCard');
  if (revCard) revCard.classList.add('hidden');
  OMR_STATE.activeExamId = '';
  OMR_STATE.activeExam = createDefaultOmrExam();
  OMR_STATE.lastPreviewCanvas=null;OMR_STATE.pendingReview=null;
  OMR_STATE.results = [];
  const sel = document.getElementById('omrExamSelect');
  if (sel) sel.value = '';
  populateOmrSetupForm(OMR_STATE.activeExam);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
  switchOmrSubTab('setup');
}

function updateOmrHeaderSummary() {
  const badge = document.getElementById('omrActiveBadge');
  if (!badge) return;
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.id) {
    badge.textContent = 'กำลังสร้างชุดข้อสอบใหม่';
    badge.className = 'badge badge-warning';
  } else {
    const cnt = OMR_STATE.resultCounts[ex.id] || 0;
    badge.textContent = `${ex.questionCount} ข้อ • เต็ม ${ex.maxTotalScore || ex.questionCount} • ตรวจแล้ว ${cnt} ใบ`;
    badge.className = 'badge badge-primary';
  }
}

function switchOmrSubTab(sub) {
  if (sub !== 'scan') stopOmrCamera();
  if ((sub === 'sheets' || sub === 'scan' || sub === 'results') && (!OMR_STATE.activeExam || !OMR_STATE.activeExam.id)) {
    showToast('กรุณากด “บันทึกชุดข้อสอบ & เฉลย” ก่อนพิมพ์หรือสแกนครับ', 'warning');
    sub = 'setup';
  }
  if (['sheets', 'scan', 'results'].includes(sub) && ['setup', 'key'].includes(OMR_STATE.subTab)) {
    syncOmrSetupInputsToModel();
    const current = OMR_STATE.activeExam;
    const saved = OMR_STATE.exams.find(ex => ex.id === current.id);
    const gradingFields = ['paperMode', 'questionCount', 'choiceType', 'defaultPoints', 'scaleObjTo',
      'roundingMode', 'wrongPenalty', 'multiAnswerMode', 'hasSubjective', 'subjectiveMax', 'studio', 'questions'];
    if (saved && gradingFields.some(key => JSON.stringify(current[key]) !== JSON.stringify(saved[key]))) {
      showToast('กรุณาบันทึกชุดข้อสอบและเฉลยที่แก้ไขก่อนใช้งาน', 'warning');
      return;
    }
  }
  if (sub === 'scan' && OMR_STATE.activeExam) {
    const ex = OMR_STATE.activeExam;
    const missingA = ex.questions.some(q => !q.free && !(q.ans && q.ans.length));
    if (missingA) {
      showToast('กรุณาตั้งเฉลย (ชุด A) หรือให้คะแนนฟรีครบทุกข้อก่อนสแกน', 'warning');
      return;
    }
    if (ex.studio?.enabled && ex.studio.setCount > 1) {
      for (const code of ['B', 'C', 'D'].slice(0, ex.studio.setCount - 1)) {
        const setArr = ex.studio.setKeys?.[code] || [];
        if (ex.questions.some((q, idx) => !q.free && !(setArr[idx] && setArr[idx].length))) {
          showToast(`กรุณาตั้งเฉลยชุด ${code} ให้ครบทุกข้อก่อนสแกน`, 'warning');
          return;
        }
      }
    }
  }
  OMR_STATE.subTab = sub;
  if(typeof Smart!=='undefined') Smart.highlight(['key','sheets'].includes(sub)?'setup':sub);
  ['setup', 'key', 'sheets', 'scan', 'results'].forEach(k => {
    const btn = document.getElementById(`omrTabBtn_${k}`);
    const view = document.getElementById(`omrSub_${k}`);
    if (btn) btn.classList.toggle('active', k === sub);
    if (view) view.classList.toggle('hidden', k !== sub);
  });

  if (sub === 'key') {
    syncOmrSetupInputsToModel();
    renderOmrKeyEditor();
  } else if (sub === 'sheets') {
    initOmrSheetsView();
  } else if (sub === 'scan') {
    initOmrScannerView();
  } else if (sub === 'results') {
    loadOmrResultsForActiveExam();
  }
}

function populateOmrSetupForm(ex) {
  document.getElementById('omrTitleInput').value = ex.title || '';
  document.getElementById('omrQCountInput').value = ex.questionCount || 30;
  document.getElementById('omrChoiceTypeSelect').value = ex.choiceType || 'eng4';
  document.getElementById('basic35Info').hidden=!basic35(ex);
  document.getElementById('importBasicBtn').hidden=!basic35(ex);
  const pm = ['a5_2up', 'quiz_4up'].includes(ex.paperMode) ? ex.paperMode : 'tak_evalbee';
  document.getElementById('omrPaperModeSelect').value = pm;
  document.getElementById('omrDefaultPtsInput').value = ex.defaultPoints ?? 1;
  document.getElementById('omrScaleObjToInput').value = Number(ex.scaleObjTo) > 0 ? ex.scaleObjTo : '';
  document.getElementById('omrRoundingModeSelect').value = ex.roundingMode || 'exact2';
  document.getElementById('omrWrongPenaltyInput').value = ex.wrongPenalty ?? 0;
  document.getElementById('omrMultiModeSelect').value = ex.multiAnswerMode || 'exact';
  document.getElementById('omrHasSubjCheck').checked = Boolean(ex.hasSubjective);
  document.getElementById('omrSubjMaxInput').value = ex.subjectiveMax ?? 10;
  document.getElementById('omrSubjMaxWrap').classList.toggle('hidden', !ex.hasSubjective);

  // Takpittayakhom Official Header Inputs
  document.getElementById('omrHeaderLangSelect').value = ex.headerLang === 'th' ? 'th' : 'en';
  document.getElementById('omrSchoolNameInput').value = ex.schoolName || 'Takpittayakhom School';
  document.getElementById('omrGradeLevelSelect').value = ex.gradeLevel || '';
  document.getElementById('omrCourseCodeInput').value = ex.courseCode || '';
  document.getElementById('omrAssessmentSelect').value = ex.assessmentType || 'midterm';
  document.getElementById('omrSemesterInput').value = ex.semester ?? '2';
  document.getElementById('omrAcadYearInput').value = ex.academicYear ?? '2026';
  document.getElementById('omrSubjectInput').value = ex.subjectName || '';
  document.getElementById('omrExamDateInput').value = ex.examDate || '';
  document.getElementById('omrTakHeaderConfigCard').classList.toggle('hidden', pm !== 'tak_evalbee');
  if (typeof renderStudioModeUI === 'function') renderStudioModeUI(ex);
}

function onOmrFormChange() {
  syncOmrSetupInputsToModel();
  document.getElementById('omrSubjMaxWrap').classList.toggle('hidden', !OMR_STATE.activeExam.hasSubjective);
  document.getElementById('omrTakHeaderConfigCard').classList.toggle('hidden', OMR_STATE.activeExam.paperMode !== 'tak_evalbee');
  if (typeof renderStudioModeUI === 'function') renderStudioModeUI(OMR_STATE.activeExam);
  renderOmrKeyEditor();
  updateOmrHeaderSummary();
}

function syncOmrSetupInputsToModel() {
  if (!OMR_STATE.activeExam) OMR_STATE.activeExam = createDefaultOmrExam();
  const ex = OMR_STATE.activeExam;
  ex.title = document.getElementById('omrTitleInput').value.trim();
  const isStudio = Boolean(ex.studio && ex.studio.enabled);
  const newQCount = Math.min(120, Math.max(1, Math.floor(Number(document.getElementById('omrQCountInput').value)) || 30));
  if (!isStudio) {
    ex.choiceType = document.getElementById('omrChoiceTypeSelect').value || 'eng4';
    ex.choiceCount = getChoiceLabels(ex.choiceType).length;
  }

  let paperMode = document.getElementById('omrPaperModeSelect').value;
  if (!isStudio) {
    if (paperMode === 'quiz_4up' && newQCount > 20) {
      paperMode = 'a5_2up';
      document.getElementById('omrPaperModeSelect').value = 'a5_2up';
      showToast('ข้อสอบเกิน 20 ข้อ ระบบปรับเป็นครึ่งแผ่น A5 อัตโนมัติ', 'warning');
    }
    if (paperMode === 'a5_2up' && newQCount > 35) {
      paperMode = 'tak_evalbee';
      document.getElementById('omrPaperModeSelect').value = 'tak_evalbee';
      showToast('ข้อสอบเกิน 35 ข้อ ระบบปรับเป็นรูปแบบ A4 เต็มแผ่นอัตโนมัติ', 'warning');
    }
  }
  ex.paperMode = paperMode;
  ex.defaultPoints = Math.max(0, Number(document.getElementById('omrDefaultPtsInput').value || 1));
  const scaleRaw = document.getElementById('omrScaleObjToInput').value.trim();
  ex.scaleObjTo = (scaleRaw !== '' && Number(scaleRaw) > 0) ? Number(scaleRaw) : 0;
  ex.roundingMode = document.getElementById('omrRoundingModeSelect').value || 'exact2';
  ex.wrongPenalty = Math.max(0, Math.abs(Number(document.getElementById('omrWrongPenaltyInput').value) || 0));
  ex.multiAnswerMode = document.getElementById('omrMultiModeSelect').value || 'exact';
  ex.hasSubjective = document.getElementById('omrHasSubjCheck').checked;
  ex.subjectiveMax = ex.hasSubjective ? Math.max(0, Number(document.getElementById('omrSubjMaxInput').value) || 10) : 0;

  ex.headerLang = document.getElementById('omrHeaderLangSelect').value === 'th' ? 'th' : 'en';
  ex.schoolName = document.getElementById('omrSchoolNameInput').value.trim() || 'Takpittayakhom School';
  ex.gradeLevel = document.getElementById('omrGradeLevelSelect').value;
  ex.courseCode = document.getElementById('omrCourseCodeInput').value.trim().toUpperCase();
  ex.assessmentType = document.getElementById('omrAssessmentSelect').value || 'midterm';
  ex.semester = document.getElementById('omrSemesterInput').value.trim();
  ex.academicYear = document.getElementById('omrAcadYearInput').value.trim();
  ex.subjectName = document.getElementById('omrSubjectInput').value.trim();
  ex.examDate = document.getElementById('omrExamDateInput').value.trim();

  if (isStudio && typeof rebuildQuestionsFromStudioSections === 'function') {
    rebuildQuestionsFromStudioSections(ex);
    document.getElementById('omrQCountInput').value = ex.questionCount;
  } else {
    if (!Array.isArray(ex.questions)) ex.questions = [];
    while (ex.questions.length < newQCount) {
      ex.questions.push({ ans: [0], pts: ex.defaultPoints, free: false });
    }
    if (ex.questions.length > newQCount) {
      ex.questions = ex.questions.slice(0, newQCount);
    }
    ex.questions.forEach(q => {
      delete q.kind;
      delete q.choiceType;
      delete q.choiceCount;
      q.ans = (q.ans || []).filter(c => c >= 0 && c < ex.choiceCount);
    });
    ex.questionCount = newQCount;
  }
}

// ===== Answer Key Editor =====
function renderOmrKeyEditor() {
  const wrap = document.getElementById('omrKeyGrid');
  if (!wrap || !OMR_STATE.activeExam) return;
  const ex = OMR_STATE.activeExam;
  const isStudio = Boolean(ex.studio && ex.studio.enabled);
  const setCount = isStudio ? Math.min(4, Math.max(1, Number(ex.studio.setCount) || 1)) : 1;
  if (!['A', 'B', 'C', 'D'].slice(0, setCount).includes(OMR_STATE.editingSet)) {
    OMR_STATE.editingSet = 'A';
  }
  const activeSet = setCount > 1 ? OMR_STATE.editingSet : 'A';

  // Render Multi-Set Tabs Bar if setCount > 1
  const setBar = document.getElementById('omrSetTabsBar');
  if (setBar) {
    if (setCount > 1) {
      setBar.classList.remove('hidden');
      const tabsHtml = ['A', 'B', 'C', 'D'].slice(0, setCount).map(code =>
        `<button type="button" class="${activeSet === code ? 'active' : ''}" onclick="switchEditingExamSet('${code}')">ชุด ${code}${code === 'A' ? ' (หลัก)' : ''}</button>`
      ).join('');
      setBar.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span style="font-size:12.5px;font-weight:800;color:var(--primary);">กำลังตั้งเฉลย:</span>
          <div class="segmented">${tabsHtml}</div>
        </div>
        ${activeSet !== 'A' ? `<button type="button" class="btn btn-sm" onclick="copySetKeyFromA('${activeSet}')">คัดลอกเฉลยจากชุด A มาที่ชุด ${activeSet}</button>` : '<span style="font-size:12px;color:var(--text-muted);">สแกนแยกชุด A–D อัตโนมัติตามช่อง Set บนกระดาษ</span>'}
      `;
    } else {
      setBar.classList.add('hidden');
      setBar.innerHTML = '';
    }
  }

  let rawObjPts = 0, keyedCount = 0;
  ex.questions.forEach((q, qIdx) => {
    rawObjPts += Number(q.pts ?? ex.defaultPoints);
    const kArr = typeof getOmrQuestionKeyForSet === 'function' ? getOmrQuestionKeyForSet(ex, qIdx, activeSet) : (q.ans || []);
    if (q.free || (kArr && kArr.length > 0)) keyedCount++;
  });
  const effObjPts = ex.scaleObjTo > 0 ? Number(ex.scaleObjTo) : Number(rawObjPts.toFixed(2));
  const totalMax = Number((effObjPts + (ex.hasSubjective ? Number(ex.subjectiveMax || 0) : 0)).toFixed(2));
  ex.maxTotalScore = totalMax;

  const summaryEl = document.getElementById('omrKeySummaryText');
  if (summaryEl) {
    const scaleNote = ex.scaleObjTo > 0 ? ` (แปลงจากคะแนนดิบ ${Number(rawObjPts.toFixed(2))} → สุทธิ ${effObjPts})` : '';
    const setNote = setCount > 1 ? `[ชุด ${activeSet}] ` : '';
    summaryEl.textContent = `${setNote}ตั้งเฉลยแล้ว ${keyedCount}/${ex.questionCount} ข้อ • คะแนนปรนัย ${effObjPts}${scaleNote}${ex.hasSubjective ? ` + อัตนัย ${ex.subjectiveMax} = รวม ${totalMax}` : ''} คะแนน`;
  }

  const secStartMap = new Map();
  if (isStudio && Array.isArray(ex.studio.sections) && ex.studio.sections.length > 0) {
    let cur = 0;
    ex.studio.sections.forEach((sec, sIdx) => {
      secStartMap.set(cur, { sec, sIdx });
      cur += Number(sec.count) || 0;
    });
  }

  wrap.innerHTML = ex.questions.map((q, qIdx) => {
    let bannerHtml = '';
    if (secStartMap.has(qIdx)) {
      const { sec, sIdx } = secStartMap.get(qIdx);
      const topicHtml = sec.topic ? `<span class="badge badge-primary" style="background:#fff;">ตัวชี้วัด/หัวข้อ: ${escapeHtml(sec.topic)}</span>` : '';
      bannerHtml = `<div class="studio-key-sec-banner"><span>${escapeHtml(sec.title || `ตอนที่ ${sIdx + 1}`)} (${sec.count} ข้อ • ข้อละ ${sec.pts} คะแนน)</span>${topicHtml}</div>`;
    }

    const activeAns = typeof getOmrQuestionKeyForSet === 'function' ? getOmrQuestionKeyForSet(ex, qIdx, activeSet) : (q.ans || []);
    const ansSet = new Set(activeAns);

    let controlHtml = '';
    if (q.kind === 'numeric') {
      const dispVal = typeof decodeNumericAnswerArray === 'function'
        ? decodeNumericAnswerArray(activeAns, q.digits || 3, q.decDigits || 0)
        : (q.ansText || '');
      const fmtHint = (q.decDigits || 0) > 0 ? `${q.digits || 3} หลัก + ทศนิยม ${q.decDigits} ตำแหน่ง` : `${q.digits || 3} หลัก`;
      controlHtml = `
        <div style="display:flex;align-items:center;gap:8px;flex:1;flex-wrap:wrap;">
          <input type="text" inputmode="decimal" class="input num-tab" style="width:130px;padding:6px 10px;font-size:14px;font-weight:700;" value="${escapeHtml(dispVal)}" placeholder="พิมพ์ตัวเลขเฉลย" onchange="setNumericQuestionKey(${qIdx}, this.value)" />
          <span style="font-size:11.5px;color:var(--text-muted);">ฝนตัวเลข (${fmtHint})</span>
        </div>`;
    } else {
      const qLabels = typeof getQuestionChoiceLabels === 'function' ? getQuestionChoiceLabels(ex, qIdx) : getChoiceLabels(ex.choiceType);
      const btns = qLabels.map((lbl, cIdx) => {
        const active = ansSet.has(cIdx);
        return `<button type="button" class="chip-btn ${active ? 'chip-full' : ''}" style="min-width:38px;height:36px;padding:0 10px;font-size:14px;" onclick="toggleOmrKeyChoice(${qIdx}, ${cIdx})">${escapeHtml(lbl)}</button>`;
      }).join('');
      controlHtml = `<div style="display:flex;gap:5px;flex-wrap:wrap;flex:1;">${btns}</div>`;
    }

    return bannerHtml + `
      <div class="log-item" style="flex-wrap:wrap;gap:8px;${q.free ? 'border-color:var(--emerald);background:var(--emerald-soft);' : (!ansSet.size ? 'border-color:var(--amber);' : '')}">
        <div style="font-weight:800;min-width:46px;font-size:14px;">ข้อ ${qIdx + 1}</div>
        ${controlHtml}
        <div style="display:flex;align-items:center;gap:6px;">
          <input type="number" min="0" step="0.25" value="${q.pts ?? ex.defaultPoints}" title="น้ำหนักคะแนนข้อนี้" class="input num-tab" style="width:66px;padding:5px 7px;font-size:12px;text-align:center;" onchange="setOmrQuestionPts(${qIdx}, this.value)" />
          <button type="button" class="btn btn-sm ${q.free ? 'btn-emerald' : ''}" onclick="toggleOmrQuestionFree(${qIdx})" title="ยกประโยชน์ให้คะแนนฟรีทุกคำตอบ">${q.free ? 'ฟรี ✓' : 'ฟรี'}</button>
        </div>
      </div>`;
  }).join('');
}

function toggleOmrKeyChoice(qIdx, cIdx) {
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.questions[qIdx]) return;
  const setCount = ex.studio?.enabled ? Math.min(4, Math.max(1, Number(ex.studio.setCount) || 1)) : 1;
  const activeSet = setCount > 1 ? (OMR_STATE.editingSet || 'A') : 'A';
  const allowMulti = document.getElementById('omrAllowMultiKeyToggle') && document.getElementById('omrAllowMultiKeyToggle').checked;

  const curArr = (activeSet !== 'A' && ex.studio?.setKeys?.[activeSet]?.[qIdx])
    ? ex.studio.setKeys[activeSet][qIdx]
    : (ex.questions[qIdx].ans || []);

  let nextArr;
  if (!allowMulti) {
    nextArr = [cIdx];
  } else {
    const s = new Set(curArr);
    if (s.has(cIdx)) s.delete(cIdx); else s.add(cIdx);
    nextArr = Array.from(s).sort((a, b) => a - b);
  }

  if (activeSet === 'A') {
    ex.questions[qIdx].ans = nextArr;
  } else {
    if (!ex.studio.setKeys) ex.studio.setKeys = {};
    if (!Array.isArray(ex.studio.setKeys[activeSet])) ex.studio.setKeys[activeSet] = ex.questions.map(q => [...(q.ans || [])]);
    ex.studio.setKeys[activeSet][qIdx] = nextArr;
  }
  renderOmrKeyEditor();School.saveKeyDraft();
}

function setOmrQuestionPts(qIdx, val) {
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.questions[qIdx]) return;
  ex.questions[qIdx].pts = Math.max(0, Number(val) || 0);
  renderOmrKeyEditor();School.saveKeyDraft();
}

function toggleOmrQuestionFree(qIdx) {
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.questions[qIdx]) return;
  ex.questions[qIdx].free = !ex.questions[qIdx].free;
  renderOmrKeyEditor();School.saveKeyDraft();
}

function applyAllDefaultPtsToQuestions() {
  syncOmrSetupInputsToModel();
  const ex = OMR_STATE.activeExam;
  ex.questions.forEach(q => { q.pts = ex.defaultPoints; });
  renderOmrKeyEditor();School.saveKeyDraft();
  showToast(`ปรับทุกข้อเป็นข้อละ ${ex.defaultPoints} คะแนนแล้ว`, 'success');
}

function applyQuickKeyString() {
  syncOmrSetupInputsToModel();
  const ex = OMR_STATE.activeExam;
  const setCount = ex.studio?.enabled ? Math.min(4, Math.max(1, Number(ex.studio.setCount) || 1)) : 1;
  const activeSet = setCount > 1 ? (OMR_STATE.editingSet || 'A') : 'A';
  const raw = prompt(`วางชุดเฉลย${setCount > 1 ? ` (ชุด ${activeSet})` : ''} ต่อเนื่อง เช่น ABCD... หรือ กขคง... (ข้อที่เป็นฝนตัวเลขสามารถคั่นด้วยช่องว่าง เช่น A B C 42 15):`);
  if (!raw) return;

  const hasNumericOrMultiChar = ex.questions.some(q => q.kind === 'numeric' || q.choiceType === 'tf_th');
  let tokens = [];
  if (hasNumericOrMultiChar && /[\s,;]+/.test(raw.trim())) {
    tokens = raw.trim().replace(/^\s*\d+[.)]\s*/gm, '').split(/[\s,;]+/).filter(Boolean);
  } else {
    const allNumericChoices = ex.questions.every(q => (q.choiceType || ex.choiceType || '').startsWith('num'));
    const source = String(raw).toUpperCase().replace(/^\s*\d+[.)]\s*/gm, '');
    tokens = source.replace(allNumericChoices ? /[\s,.:;-]+/g : /[\s,.\d:-]+/g, '').split('');
  }
  if(basic35(ex)&&!/^[ABCD]{30}[ABCDE]{5}$/.test(tokens.join('')))return showToast('ต้องมีเฉลย A–D 30 ข้อ ตามด้วย A–E อีก 5 ข้อ','warning');

  if (activeSet !== 'A') {
    if (!ex.studio.setKeys) ex.studio.setKeys = {};
    if (!Array.isArray(ex.studio.setKeys[activeSet])) ex.studio.setKeys[activeSet] = ex.questions.map(q => [...(q.ans || [])]);
  }

  let matched = 0;
  for (let i = 0; i < Math.min(ex.questionCount, tokens.length); i++) {
    const q = ex.questions[i];
    if (q.kind === 'numeric') {
      const enc = encodeNumericAnswerText(tokens[i], q.digits || 3, q.decDigits || 0);
      if (enc.length) {
        if (activeSet === 'A') { q.ans = enc; q.ansText = tokens[i]; }
        else ex.studio.setKeys[activeSet][i] = enc;
        matched++;
      }
      continue;
    }
    const qLabels = typeof getQuestionChoiceLabels === 'function' ? getQuestionChoiceLabels(ex, i) : getChoiceLabels(ex.choiceType);
    const idx = qLabels.findIndex(l => l.toUpperCase() === String(tokens[i]).toUpperCase());
    if (idx !== -1) {
      if (activeSet === 'A') q.ans = [idx];
      else ex.studio.setKeys[activeSet][i] = [idx];
      matched++;
    }
  }
  renderOmrKeyEditor();School.saveKeyDraft();
  showToast(`นำเข้าเฉลย${setCount > 1 ? `ชุด ${activeSet} ` : ''}สำเร็จ ${matched} ข้อ`, matched > 0 ? 'success' : 'warning');
}

async function saveActiveOmrExamToServer() {
  syncOmrSetupInputsToModel();
  const ex = OMR_STATE.activeExam;
  if(!document.getElementById('basic35Info').hidden&&(!basic35(ex)||ex.wrongPenalty!==0||ex.roundingMode!=='exact2'||ex.scaleObjTo!==17.5||!ex.hasSubjective||ex.subjectiveMax!==2.5||ex.questions.some((q,i)=>q.pts!==0.5||(!q.free&&(!q.ans.length||q.ans.some(a=>a>=(i<30?4:5)))))))return showToast('ตรวจรูปแบบ E22102 และเฉลยทั้ง 35 ข้อก่อนบันทึก','warning');
  if (!ex.title) {
    switchOmrSubTab('setup');
    document.getElementById('omrTitleInput').focus();
    return showToast('กรุณาตั้งชื่อชุดข้อสอบก่อนบันทึกครับ', 'warning');
  }
  if (typeof Smart !== 'undefined' && typeof Smart.syncSubjectFromExam === 'function') {
    Smart.syncSubjectFromExam(ex);
  } else if (typeof Smart !== 'undefined' && Smart.activeSubject() && !Smart.matches(ex)) {
    return showToast('รหัสวิชาไม่ตรงกับวิชาที่เลือก', 'warning');
  }

  if (OMR_STATE.isProcessingScan || OMR_STATE.savingBatch) return;
  if (OMR_STATE.batchQueue.some(it=>it.found&&!it.saved)) return showToast('กรุณาบันทึกหรือล้างคิวค้างก่อนแก้ชุดสอบ','warning');
  if (OMR_STATE.resultCounts[ex.id] && !confirm('การบันทึกจะตรวจผลเดิมใหม่ตามเฉลยนี้ ต้องการดำเนินการไหม'))return;
  const btns = document.querySelectorAll('.omr-save-exam-btn');
  btns.forEach(b => { b.disabled = true; });
  try {
    const res = await apiTeacher('saveOmrExam', { exam: ex, regradeExisting: true });
    const saved = res.exam;
    if (ex.studio && ex.studio.enabled && !saved.studio) {
      saved.studio = JSON.parse(JSON.stringify(ex.studio));
      saved.paperMode = ex.paperMode;
      saved.questions = JSON.parse(JSON.stringify(ex.questions));
    }
    if (typeof persistStudioMetaLocal === 'function') persistStudioMetaLocal(saved);
    if (OMR_STATE.batchQueue.length) School.invalidateQueue();
    OMR_STATE.activeExam = JSON.parse(JSON.stringify(saved));
    OMR_STATE.activeExamId = saved.id;
    await School.switchQueue();
    const existingIdx = OMR_STATE.exams.findIndex(x => x.id === saved.id);
    if (existingIdx !== -1) OMR_STATE.exams[existingIdx] = saved;
    else OMR_STATE.exams.unshift(saved);

    renderOmrExamSelector();
    updateOmrHeaderSummary();
    const regradeMsg = res.regradedCount > 0 ? ` (คำนวณคะแนนใหม่ให้ ${res.regradedCount} ใบอัตโนมัติ)` : '';
    showToast(`บันทึกชุดข้อสอบ "${saved.title}" เรียบร้อย${regradeMsg}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btns.forEach(b => { b.disabled = false; });
  }
}

async function confirmDeleteOmrExam() {
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.id) return;
  if (!confirm(`ต้องการลบชุดข้อสอบ "${ex.title}" และประวัติผลตรวจทั้งหมดของข้อสอบชุดนี้ใช่หรือไม่?`)) return;
  try {
    await apiTeacher('deleteOmrExam', { examId: ex.id });
    OMR_STATE.exams = OMR_STATE.exams.filter(x => x.id !== ex.id);
    delete OMR_STATE.resultCounts[ex.id];
    OMR_STATE.activeExamId = '';
    showToast('ลบชุดข้อสอบเรียบร้อยแล้ว', 'success');
    await loadOmrExamsFromServer(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===== Print & Download Answer Sheets View =====
async function initOmrSheetsView() {
  syncOmrSetupInputsToModel();
  setOmrSheetPrintMode(OMR_STATE.sheetPrintMode || 'master', false);
  const roomSel = document.getElementById('omrSheetRoomSelect');
  if (roomSel && !roomSel.value && STATE.classes.length) {
    roomSel.value = STATE.currentClass || STATE.classes[0].name;
  }
  if (OMR_STATE.sheetPrintMode === 'qr' && roomSel && roomSel.value) {
    await onOmrSheetRoomChange();
  } else {
    await renderOmrSheetPreview();
  }
}

function setOmrSheetPrintMode(mode, rerender = true) {
  OMR_STATE.sheetPrintMode = mode;
  const bQr = document.getElementById('omrPrintModeQr');
  const bMaster = document.getElementById('omrPrintModeMaster');
  const stuBox = document.getElementById('omrSheetStudentPickerBox');
  if (bQr) bQr.classList.toggle('active', mode === 'qr');
  if (bMaster) bMaster.classList.toggle('active', mode === 'master');
  if (stuBox) stuBox.classList.toggle('hidden', mode !== 'qr');
  if (rerender) {
    if (mode === 'qr') onOmrSheetRoomChange();
    else renderOmrSheetPreview();
  }
}

async function onOmrSheetRoomChange() {
  const room = document.getElementById('omrSheetRoomSelect').value;
  if (!room) return;
  OMR_STATE.sheetRoom = room;
  try {
    if (STATE.classData && STATE.classData.sheetName === room) {
      OMR_STATE.sheetClassData = STATE.classData;
    } else {
      OMR_STATE.sheetClassData = await apiTeacher('getClassData', { sheetName: room });
    }
    OMR_STATE.sheetSelectedIds = new Set((OMR_STATE.sheetClassData.students || []).map(s => s.studentId));
    renderOmrSheetStudentList();
    await renderOmrSheetPreview();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderOmrSheetStudentList() {
  const wrap = document.getElementById('omrSheetStudentChips');
  const countBadge = document.getElementById('omrSheetSelectedBadge');
  if (!wrap) return;
  const students = (OMR_STATE.sheetClassData && OMR_STATE.sheetClassData.students) || [];
  if (countBadge) countBadge.textContent = `เลือก ${OMR_STATE.sheetSelectedIds.size}/${students.length} คน`;
  wrap.innerHTML = students.map(s => {
    const sel = OMR_STATE.sheetSelectedIds.has(s.studentId);
    return `<button type="button" class="btn btn-sm ${sel ? 'btn-primary' : ''}" style="padding:5px 10px;font-size:12px;" onclick="toggleOmrSheetStudent('${escapeJs(s.studentId)}')">${escapeHtml(s.no)}. ${escapeHtml(s.fullName.split(' ')[0])}</button>`;
  }).join('');
}

function toggleOmrSheetStudent(sid) {
  if (OMR_STATE.sheetSelectedIds.has(sid)) OMR_STATE.sheetSelectedIds.delete(sid);
  else OMR_STATE.sheetSelectedIds.add(sid);
  renderOmrSheetStudentList();
}

function selectAllOmrSheetStudents(selectAll) {
  const students = (OMR_STATE.sheetClassData && OMR_STATE.sheetClassData.students) || [];
  OMR_STATE.sheetSelectedIds = selectAll ? new Set(students.map(s => s.studentId)) : new Set();
  renderOmrSheetStudentList();
}

async function waitForSheetFonts() {
  if (!document.fonts?.load) return;
  await Promise.allSettled([
    ...[400, 500, 600, 700].map(w => document.fonts.load(`${w} 18px inter`, 'A1')),
    ...[400, 700].map(w => document.fonts.load(`${w} 18px seed`, 'ชื่อกข'))
  ]);
}

async function renderOmrSheetPreview() {
  await waitForSheetFonts();
  syncOmrSetupInputsToModel();
  const previewBox = document.getElementById('omrPreviewCanvasWrap');
  if (!previewBox || !OMR_STATE.activeExam) return;
  previewBox.innerHTML = '<div style="padding:28px;color:var(--text-muted);font-size:13px;">กำลังสร้างกระดาษคำตอบความละเอียดสูง...</div>';

  const termText = (STATE.systemConfig && STATE.systemConfig.termLabel) || 'คะแนนเก็บ 2/69';
  let sampleTarget = { isMaster: true };
  if (OMR_STATE.sheetPrintMode === 'qr') {
    const students = (OMR_STATE.sheetClassData && OMR_STATE.sheetClassData.students) || [];
    const firstStu = students.find(s => OMR_STATE.sheetSelectedIds.has(s.studentId)) || students[0];
    sampleTarget = firstStu
      ? { isMaster: false, sheetName: OMR_STATE.sheetRoom, no: firstStu.no, studentId: firstStu.studentId, fullName: firstStu.fullName }
      : { isMaster: false, sheetName: '2/1', no: '8', studentId: '12345', fullName: 'เด็กชายตัวอย่าง ทดสอบระบบ' };
  }

  const previewExam=OMR_STATE.activeExam;
  OMR_STATE.lastPreviewCanvas=null;
  const packTargets = OMR_STATE.activeExam.paperMode === 'quiz_4up'
    ? [sampleTarget, sampleTarget, sampleTarget, sampleTarget]
    : (OMR_STATE.activeExam.paperMode === 'a5_2up' ? [sampleTarget, sampleTarget] : sampleTarget);
  const canvas = await renderOmrA4PageCanvas(
    OMR_STATE.activeExam,
    packTargets,
    termText
  );
  if(previewExam!==OMR_STATE.activeExam)return;
  canvas.style.cssText = 'width:100%;max-width:620px;height:auto;border-radius:12px;border:1px solid var(--border-strong);box-shadow:var(--shadow-md);display:block;margin:0 auto;background:#fff;';
  previewBox.innerHTML = '';
  previewBox.appendChild(canvas);
  OMR_STATE.lastPreviewCanvas = canvas;
}

async function downloadOmrPreviewPng() {
  if (!OMR_STATE.lastPreviewCanvas) await renderOmrSheetPreview();
  if (!OMR_STATE.lastPreviewCanvas) return;
  const ex = OMR_STATE.activeExam;
  const link = document.createElement('a');
  const suffix = OMR_STATE.sheetPrintMode === 'master' ? 'Master' : `Room_${OMR_STATE.sheetRoom || 'Sample'}`;
  link.download = `AnswerSheet_${(ex.title || 'Takpittayakhom').replace(/[\\/:*?"<>|]/g, '_')}_${suffix}.png`;
  link.href = OMR_STATE.lastPreviewCanvas.toDataURL('image/png');
  link.click();
  showToast('ดาวน์โหลดไฟล์ภาพกระดาษคำตอบ PNG คมชัดสูงแล้ว', 'success');
}

async function printOmrAnswerSheets() {
  await waitForSheetFonts();
  syncOmrSetupInputsToModel();
  const ex = OMR_STATE.activeExam;
  if (!ex) return;
  if (OMR_STATE.sheetPrintMode === 'qr' && !window.QRCode) {
    return showToast('ยังโหลดตัวสร้าง QR ไม่สำเร็จ กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วเปิดหน้าใหม่', 'warning');
  }
  const termText = (STATE.systemConfig && STATE.systemConfig.termLabel) || 'คะแนนเก็บ 2/69';
  const isQuiz4 = ex.paperMode === 'quiz_4up' && Number(ex.questionCount) <= 20;
  const isHalf = ex.paperMode === 'a5_2up' && Number(ex.questionCount) <= 35;

  let targets = [];
  if (OMR_STATE.sheetPrintMode === 'master') {
    targets = isQuiz4
      ? [[{ isMaster: true }, { isMaster: true }, { isMaster: true }, { isMaster: true }]]
      : (isHalf ? [[{ isMaster: true }, { isMaster: true }]] : [{ isMaster: true }]);
  } else {
    const students = ((OMR_STATE.sheetClassData && OMR_STATE.sheetClassData.students) || [])
      .filter(s => OMR_STATE.sheetSelectedIds.has(s.studentId))
      .map(s => ({ isMaster: false, sheetName: OMR_STATE.sheetRoom, no: s.no, studentId: s.studentId, fullName: s.fullName }));
    if (!students.length) return showToast('กรุณาเลือกนักเรียนอย่างน้อย 1 คนก่อนสั่งพิมพ์ครับ', 'warning');

    if (isQuiz4) {
      for (let i = 0; i < students.length; i += 4) {
        targets.push([students[i], students[i + 1] || null, students[i + 2] || null, students[i + 3] || null]);
      }
    } else if (isHalf) {
      for (let i = 0; i < students.length; i += 2) targets.push([students[i], students[i + 1] || null]);
    } else {
      targets = students;
    }
  }

  showToast(`กำลังเตรียมหน้ากระดาษคำตอบ A4 จำนวน ${targets.length} แผ่น...`);
  const dataUrls = [];
  for (let i = 0; i < targets.length; i++) {
    const c = await renderOmrA4PageCanvas(ex, targets[i], termText);
    dataUrls.push(c.toDataURL('image/png'));
  }

  const pageStyle = document.getElementById('dynamicPrintPageStyle');
  const prevPageCss = pageStyle ? pageStyle.textContent : '';
  if (pageStyle) pageStyle.textContent = '@page { size: A4 portrait; margin: 0mm; }';

  const area = document.getElementById('printArea');
  area.classList.remove('hidden');
  area.innerHTML = dataUrls.map((url, idx) => `
    <div style="width:210mm;height:296mm;page-break-after:${idx < dataUrls.length - 1 ? 'always' : 'auto'};break-after:${idx < dataUrls.length - 1 ? 'page' : 'auto'};margin:0;padding:0;overflow:hidden;background:#fff;">
      <img src="${url}" style="width:100%;height:100%;object-fit:contain;display:block;" />
    </div>
  `).join('');

  const restoreAfter = () => {
    if (pageStyle) pageStyle.textContent = prevPageCss;
    window.removeEventListener('afterprint', restoreAfter);
  };
  window.addEventListener('afterprint', restoreAfter);

  const imgs = Array.from(area.querySelectorAll('img'));
  await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; })));
  setTimeout(() => window.print(), 100);
}

// ============================================================================
// 5. LIVE CAMERA, MULTI-PAGE PDF & BATCH PHOTO OMR SCANNER
// ============================================================================

async function initOmrScannerView() {
  const roomSel = document.getElementById('omrScanRoomSelect');
  if (roomSel && !roomSel.value && STATE.classes.length) {
    roomSel.value = STATE.currentClass || STATE.classes[0].name;
  }
  if (roomSel && roomSel.value) {
    await onOmrScanRoomChange();
  }
  populateOmrQuickSyncSelect();
}

async function onOmrScanRoomChange() {
  const room = document.getElementById('omrScanRoomSelect').value;
  if(OMR_STATE.isProcessingScan || OMR_STATE.savingBatch) {
    document.getElementById('omrScanRoomSelect').value=OMR_STATE.scanRoom;
    return showToast('กรุณารอให้อ่านไฟล์เสร็จก่อนเปลี่ยนห้อง','warning');
  }
  if (OMR_STATE.scanRoom !== room && OMR_STATE.pendingReview) {
    OMR_STATE.pendingReview = null;
    document.getElementById('omrReviewCard').classList.add('hidden');
  }
  const examId=OMR_STATE.activeExamId;
  OMR_STATE.scanRoom = room;
  OMR_STATE.scanClassData=null;
  populateOmrQuickSyncSelect();
  if(document.getElementById('scanTitle'))document.getElementById('scanTitle').textContent='สแกน '+room+' • '+(OMR_STATE.activeExam?.title||'');
  await School.plans();
  if(OMR_STATE.scanRoom!==room||examId!==OMR_STATE.activeExamId)return;
  OMR_STATE.scanRosterCache.clear();
  OMR_STATE.scanClassData = null;
  if (!room || isExamRoom(room)) { OMR_STATE.scanClassData = null; populateOmrQuickSyncSelect(); return; }
  try {
    if (STATE.classData && STATE.classData.sheetName === room) {
      OMR_STATE.scanClassData = STATE.classData;
    } else {
      const cd=await apiTeacher('getClassData', { sheetName: room });
      if(OMR_STATE.scanRoom!==room||examId!==OMR_STATE.activeExamId)return;
      OMR_STATE.scanClassData=cd;
    }
    populateOmrQuickSyncSelect();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function populateOmrQuickSyncSelect(bulkClassDataOverride = undefined) {
  const sel = document.getElementById('omrQuickSyncSelect');
  const bulkSel = document.getElementById('omrBulkSyncTargetSelect');
  const scanCd = OMR_STATE.scanClassData;
  const ex = OMR_STATE.activeExam;

  const baseHtml = `
    <option value="none">เก็บผลไว้ในระบบ OMR ก่อน (ซิงก์ทีหลังได้)</option>
    <option value="midterm">ส่งเข้าช่อง “สอบกลางภาค” ทันที</option>
    <option value="final">ส่งเข้าช่อง “สอบปลายภาค” ทันที</option>
    <option value="new_mid">สร้าง/อัปเดตช่องคะแนนเก็บ [กลางภาค] "${escapeHtml((ex && ex.title) || 'สอบย่อย')}"</option>
    <option value="new_fin">สร้าง/อัปเดตช่องคะแนนเก็บ [ปลายภาค] "${escapeHtml((ex && ex.title) || 'สอบย่อย')}"</option>
  `;

  if (sel) {
    const scope=JSON.stringify([OMR_STATE.activeExamId,OMR_STATE.scanRoom]);
    const prevVal = sel.dataset.scope===scope?sel.value:'none';
    sel.dataset.scope=scope;
    sel.disabled = isExamRoom(OMR_STATE.scanRoom);
    let scanHtml = baseHtml;
    if (scanCd && Array.isArray(scanCd.assignments)) {
      scanCd.assignments.filter(a => !a.isCheckbox).forEach(a => {
        scanHtml += `<option value="col_${a.colIndex}">ช่องงาน: ${escapeHtml(a.label)}</option>`;
      });
    }
    sel.innerHTML = scanHtml;
    if (sel.disabled) sel.value = 'none';
    else if (prevVal && Array.from(sel.options).some(o => o.value === prevVal)) sel.value = prevVal;
  }

  if (bulkSel && bulkClassDataOverride!==undefined) {
    let bulkHtml = '<option value="">เลือกช่องรับคะแนน</option>'+baseHtml.slice(baseHtml.indexOf('<option value="midterm">'));
    const bulkCd=bulkClassDataOverride;
    if (bulkCd && Array.isArray(bulkCd.assignments)) {
      bulkCd.assignments.filter(a => !a.isCheckbox).forEach(a => {
        bulkHtml += `<option value="col_${a.colIndex}">ช่องงาน (${escapeHtml(bulkCd.sheetName)}): ${escapeHtml(a.label)}</option>`;
      });
    }
    bulkSel.innerHTML = bulkHtml;
  }
}

function parseSyncChoiceValue(val) {
  if (!val || val === 'none') return { mode: 'none' };
  if (val === 'midterm') return { mode: 'midterm' };
  if (val === 'final') return { mode: 'final' };
  if (val === 'new_mid') return { mode: 'new_assignment', section: 'กลางภาค', newTitle: (OMR_STATE.activeExam && OMR_STATE.activeExam.title) || 'สอบย่อย' };
  if (val === 'new_fin') return { mode: 'new_assignment', section: 'ปลายภาค', newTitle: (OMR_STATE.activeExam && OMR_STATE.activeExam.title) || 'สอบย่อย' };
  if (val.startsWith('col_')) return { mode: 'assignment', colIndex: Number(val.slice(4)) };
  return { mode: 'none' };
}

async function toggleOmrCamera() {
  if (OMR_STATE.camActive) { stopOmrCamera(); return; }
  const video = document.getElementById('omrVideo');
  const ph = document.getElementById('omrCamPlaceholder');
  const btn = document.getElementById('btnToggleOmrCam');
  const snapBtn = document.getElementById('btnSnapOmrNow');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } },
      audio: false
    });
    OMR_STATE.camStream = stream;
    OMR_STATE.camActive = true;
    OMR_STATE.steadyFrames = 0;
    video.srcObject = stream;
    await video.play();
    video.classList.remove('hidden');
    if (ph) ph.classList.add('hidden');
    if (btn) { btn.textContent = 'ปิดกล้องสแกน'; btn.className = 'btn btn-danger-soft'; }
    if (snapBtn) snapBtn.classList.remove('hidden');
    startOmrLiveDetectionLoop();
  } catch (_) {
    stopOmrCamera();
    showToast('เปิดกล้องไม่สำเร็จ กรุณาอนุญาตสิทธิ์กล้อง หรืออัปโหลดไฟล์ PDF / รูปภาพแทน', 'warning');
  }
}

function stopOmrCamera() {
  if (OMR_STATE.camLoopId) { clearTimeout(OMR_STATE.camLoopId); OMR_STATE.camLoopId = null; }
  if (OMR_STATE.camStream) { OMR_STATE.camStream.getTracks().forEach(t => t.stop()); OMR_STATE.camStream = null; }
  OMR_STATE.camActive = false;
  const video = document.getElementById('omrVideo');
  const overlay = document.getElementById('omrLiveOverlay');
  const ph = document.getElementById('omrCamPlaceholder');
  const btn = document.getElementById('btnToggleOmrCam');
  const snapBtn = document.getElementById('btnSnapOmrNow');
  if (video) { video.pause(); video.srcObject = null; video.classList.add('hidden'); }
  if (overlay) { const c = overlay.getContext('2d'); c.clearRect(0, 0, overlay.width, overlay.height); }
  if (ph) ph.classList.remove('hidden');
  if (btn) { btn.textContent = 'เปิดกล้องสแกนสด'; btn.className = 'btn btn-primary'; }
  if (snapBtn) snapBtn.classList.add('hidden');
}

function startOmrLiveDetectionLoop() {
  const video = document.getElementById('omrVideo');
  const overlay = document.getElementById('omrLiveOverlay');
  const statusEl = document.getElementById('omrLiveStatusPill');
  const capCanvas = document.createElement('canvas');

  const tick = async () => {
    if (!OMR_STATE.camActive) return;
    if (video.readyState >= 2 && !OMR_STATE.isProcessingScan && (Date.now() - OMR_STATE.lastAutoCaptureAt > 2400)) {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (vw > 0 && vh > 0) {
        overlay.width = vw; overlay.height = vh;
        const oCtx = overlay.getContext('2d');
        oCtx.clearRect(0, 0, vw, vh);

        capCanvas.width = vw; capCanvas.height = vh;
        capCanvas.getContext('2d').drawImage(video, 0, 0, vw, vh);

        const res = scanOmrFromImageCanvas(capCanvas, OMR_STATE.activeExam);
        const scaleX = vw / (res.width || vw), scaleY = vh / (res.height || vh);

        if (res.found && res.quad) {
          const pts = [res.quad.tl, res.quad.tr, res.quad.br, res.quad.bl];
          oCtx.beginPath();
          oCtx.moveTo(pts[0].x * scaleX, pts[0].y * scaleY);
          for (let i = 1; i < 4; i++) oCtx.lineTo(pts[i].x * scaleX, pts[i].y * scaleY);
          oCtx.closePath();
          oCtx.strokeStyle = '#10b981'; oCtx.lineWidth = 6; oCtx.stroke();

          (res.latticePoints || pts).forEach(p => {
            oCtx.beginPath(); oCtx.arc(p.x * scaleX, p.y * scaleY, 9, 0, Math.PI * 2);
            oCtx.fillStyle = '#10b981'; oCtx.fill();
          });

          OMR_STATE.steadyFrames++;
          if (statusEl) {
            statusEl.textContent = OMR_STATE.steadyFrames >= 2 ? 'ล็อกตารางสำเร็จ! กำลังตรวจ...' : 'พบตารางมาร์กเกอร์ครบ — ถือค้างไว้นิ่งๆ...';
            statusEl.className = 'badge badge-success';
          }
          if (OMR_STATE.steadyFrames >= 2) {
            OMR_STATE.steadyFrames = 0;
            OMR_STATE.lastAutoCaptureAt = Date.now();
            playFeedback(true);
            await handleScannedOmrResult(res);
          }
        } else {
          OMR_STATE.steadyFrames = 0;
          if (statusEl) {
            statusEl.textContent = 'ส่องให้เห็นตารางสี่เหลี่ยมสีดำรอบช่องคำตอบครบทุกมุม';
            statusEl.className = 'badge badge-warning';
          }
        }
      }
    }
    OMR_STATE.camLoopId = setTimeout(tick, 240);
  };
  tick();
}

async function snapOmrFromCameraManual() {
  const video = document.getElementById('omrVideo');
  if (!OMR_STATE.camActive || !video || video.readyState < 2) return;
  const c = document.createElement('canvas');
  c.width = video.videoWidth; c.height = video.videoHeight;
  c.getContext('2d').drawImage(video, 0, 0);
  const res = scanOmrFromImageCanvas(c, OMR_STATE.activeExam, { allowAutoRotate: true });
  if (!res.found) {
    playFeedback(false);
    return showToast(res.error || 'ยังไม่พบตารางสี่เหลี่ยมสีดำครบทุกมุม กรุณาขยับกล้องให้เห็นโซนช่องคำตอบชัดเจน', 'warning');
  }
  playFeedback(true);
  await handleScannedOmrResult(res);
}

// ===== Multi-Page PDF & Multi-Image Batch Processing =====
function getPdfJsLib() {
  const lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
  if (lib && lib.GlobalWorkerOptions && !lib.GlobalWorkerOptions.workerSrc) {
    lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }
  return lib || null;
}

async function openPdfDocumentSafe(arrayBuffer) {
  const lib = getPdfJsLib();
  if (!lib) throw new Error('ไม่พบไลบรารี PDF.js กรุณารีเฟรชหน้าเว็บ');
  try {
    return await lib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
  } catch (_) {
    return await lib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)), disableWorker: true }).promise;
  }
}

async function renderPdfPageToCanvas(pdfDoc, pageNumber, targetMaxPx = 1750) {
  const page = await pdfDoc.getPage(pageNumber);
  const vp1 = page.getViewport({ scale: 1 });
  const scale = Math.min(3.2, Math.max(1.3, targetMaxPx / Math.max(1, vp1.width, vp1.height)));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  if (typeof page.cleanup === 'function') { try { page.cleanup(); } catch (_) {} }
  return canvas;
}

function makeThumbnailDataUrl(srcCanvas, maxW = 720) {
  const scale = Math.min(1, maxW / Math.max(1, srcCanvas.width));
  const c = document.createElement('canvas');
  c.width = Math.round(srcCanvas.width * scale);
  c.height = Math.round(srcCanvas.height * scale);
  c.getContext('2d').drawImage(srcCanvas, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.78);
}

function scanOmrSheetsFromPageCanvas(pageCanvas, activeExam) {
  const isQuiz4Mode = activeExam.paperMode === 'quiz_4up' && Number(activeExam.questionCount) <= 20;
  const isHalfMode = activeExam.paperMode === 'a5_2up' && Number(activeExam.questionCount) <= 35;
  const W = pageCanvas.width, H = pageCanvas.height;

  if (isQuiz4Mode) {
    const qW = Math.round(W * 0.54), qH = Math.round(H * 0.54);
    const xR = Math.round(W * 0.46), yB = Math.round(H * 0.46);
    const crops = [
      [0, 0, qW, qH, 'บนซ้าย'],
      [xR, 0, W - xR, qH, 'บนขวา'],
      [0, yB, qW, H - yB, 'ล่างซ้าย'],
      [xR, yB, W - xR, H - yB, 'ล่างขวา']
    ];
    const subResults = crops.map(([sx, sy, sw, sh, lbl]) => {
      const sub = document.createElement('canvas');
      sub.width = sw; sub.height = sh;
      sub.getContext('2d').drawImage(pageCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      return Object.assign(scanOmrFromImageCanvas(sub, activeExam, { allowAutoRotate: true }), { partLabel: lbl });
    });
    const foundSubs = subResults.filter(r => r.found);
    if (foundSubs.length >= 2) return foundSubs;
    const singleCard = scanOmrFromImageCanvas(pageCanvas, activeExam, { allowAutoRotate: true });
    if (singleCard.found) return [singleCard];
    if (foundSubs.length === 1) return foundSubs;
    singleCard.failedPreviewDataUrl = makeThumbnailDataUrl(pageCanvas);
    return [singleCard];
  }

  if (isHalfMode && H > W * 1.15) {
    const sliceH = Math.round(H * 0.54);
    const topCanvas = document.createElement('canvas');
    topCanvas.width = W; topCanvas.height = sliceH;
    topCanvas.getContext('2d').drawImage(pageCanvas, 0, 0, W, sliceH, 0, 0, W, sliceH);

    const botY = Math.round(H * 0.46), botH = H - botY;
    const botCanvas = document.createElement('canvas');
    botCanvas.width = W; botCanvas.height = botH;
    botCanvas.getContext('2d').drawImage(pageCanvas, 0, botY, W, botH, 0, 0, W, botH);

    const topRes = scanOmrFromImageCanvas(topCanvas, activeExam, { allowAutoRotate: true });
    const botRes = scanOmrFromImageCanvas(botCanvas, activeExam, { allowAutoRotate: true });
    if (topRes.error || botRes.error) {
      return [Object.assign(topRes, { partLabel: 'ครึ่งบน' }), Object.assign(botRes, { partLabel: 'ครึ่งล่าง' })];
    }
    if (topRes.found && botRes.found) {
      return [Object.assign(topRes, { partLabel: 'ครึ่งบน' }), Object.assign(botRes, { partLabel: 'ครึ่งล่าง' })];
    }
    if (topRes.found || botRes.found) {
      return [topRes.found ? Object.assign(topRes, { partLabel: 'ครึ่งบน' }) : Object.assign(botRes, { partLabel: 'ครึ่งล่าง' })];
    }
  }

  const singleRes = scanOmrFromImageCanvas(pageCanvas, activeExam, { allowAutoRotate: true });
  if (!singleRes.found) singleRes.failedPreviewDataUrl = makeThumbnailDataUrl(pageCanvas);
  return [singleRes];
}

function setOmrBatchProgress(visible, textStr = '', pct = 0) {
  if(visible)School.status('กำลังประมวลผล '+Math.round(pct)+'%');
  const wrap = document.getElementById('omrBatchProgressWrap');
  const txt = document.getElementById('omrBatchProgressText');
  const pctEl = document.getElementById('omrBatchProgressPct');
  const fill = document.getElementById('omrBatchProgressFill');
  if (!wrap) return;
  wrap.classList.toggle('hidden', !visible);
  if (txt) txt.textContent = textStr;
  const clamped = Math.min(100, Math.max(0, Math.round(pct)));
  if (pctEl) pctEl.textContent = `${clamped}%`;
  if (fill) fill.style.width = `${clamped}%`;
}

function onOmrDragOver(e) { e.preventDefault(); e.stopPropagation(); const dz = document.getElementById('omrDropzone'); if (dz) dz.classList.add('drag-over'); }
function onOmrDragLeave(e) { e.preventDefault(); e.stopPropagation(); const dz = document.getElementById('omrDropzone'); if (dz) dz.classList.remove('drag-over'); }
function onOmrDropFiles(e) {
  e.preventDefault(); e.stopPropagation();
  const dz = document.getElementById('omrDropzone'); if (dz) dz.classList.remove('drag-over');
  const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
  if (files.length) processOmrUploadedFiles(files);
}

async function handleOmrUploadInput(event) {
  const files = Array.from((event.target && event.target.files) || []);
  event.target.value = '';
  if (files.length) await processOmrUploadedFiles(files);
}

async function handleOmrPhotoFiles(event) { await handleOmrUploadInput(event); }

function isPdfFile(file) {
  if (!file) return false;
  return String(file.type || '').toLowerCase() === 'application/pdf' || String(file.name || '').toLowerCase().endsWith('.pdf');
}

function loadFileToCanvas(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = e => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

async function processOmrUploadedFiles(files) {
  if (!files.length || !OMR_STATE.activeExam) return;
  if (OMR_STATE.isProcessingScan) return showToast('ระบบกำลังประมวลผลไฟล์ชุดก่อนหน้า กรุณารอสักครู่', 'warning');

  OMR_STATE.isProcessingScan = true;
  const autoSaveChecked = Boolean(document.getElementById('omrAutoSaveScanCheck') && document.getElementById('omrAutoSaveScanCheck').checked);

  try {
    setOmrBatchProgress(true, 'กำลังเตรียมอ่านไฟล์...', 2);
    const tasks = [];
    let totalUnits = 0;

    for (const file of files) {
      if (isPdfFile(file)) {
        const buf = await file.arrayBuffer();
        const pdfDoc = await openPdfDocumentSafe(buf);
        tasks.push({ kind: 'pdf', fileName: file.name, pdfDoc, numPages: pdfDoc.numPages });
        totalUnits += pdfDoc.numPages;
      } else {
        tasks.push({ kind: 'image', fileName: file.name, file, numPages: 1 });
        totalUnits += 1;
      }
    }

    let doneUnits = 0, detectedCount = 0, failedPagesCount = 0;
    const newlyQueuedIndices = [];

    for (const task of tasks) {
      if (task.kind === 'pdf') {
        for (let p = 1; p <= task.numPages; p++) {
          setOmrBatchProgress(true, `กำลังตรวจไฟล์ PDF "${task.fileName}" — หน้า ${p} / ${task.numPages}`, (doneUnits / Math.max(1, totalUnits)) * 100);
          await new Promise(r => setTimeout(r, 0));
          try {
            const pageCanvas = await renderPdfPageToCanvas(task.pdfDoc, p);
            const sheetResults = scanOmrSheetsFromPageCanvas(pageCanvas, OMR_STATE.activeExam);
            for (const res of sheetResults) {
              const pageLabel = `${task.fileName} • หน้า ${p}${res.partLabel ? ` (${res.partLabel})` : ''}`;
              if (res.found) {
                const identity = await resolveScannedStudentIdentity(res);
                OMR_STATE.batchQueue.push({ label: pageLabel, found: true, scanRes: res, identity, saved: false });
                newlyQueuedIndices.push(OMR_STATE.batchQueue.length - 1);
                detectedCount++;
              } else {
                OMR_STATE.batchQueue.push({ label: pageLabel, found: false, error: res.error, cornerCount: res.cornerCount || 0, failedPreviewDataUrl: res.failedPreviewDataUrl || '' });
                newlyQueuedIndices.push(OMR_STATE.batchQueue.length - 1);
                failedPagesCount++;
              }
            }
          } catch (_) { failedPagesCount++; }
          doneUnits++;
          if(doneUnits%5===0)School.draft();
        }
      } else {
        setOmrBatchProgress(true, `กำลังตรวจรูปภาพ "${task.fileName}"...`, (doneUnits / Math.max(1, totalUnits)) * 100);
        await new Promise(r => setTimeout(r, 0));
        try {
          const imgCanvas = await loadFileToCanvas(task.file);
          const sheetResults = scanOmrSheetsFromPageCanvas(imgCanvas, OMR_STATE.activeExam);
          for (const res of sheetResults) {
            const pageLabel = `${task.fileName}${res.partLabel ? ` (${res.partLabel})` : ''}`;
            if (res.found) {
              const identity = await resolveScannedStudentIdentity(res);
              OMR_STATE.batchQueue.push({ label: pageLabel, found: true, scanRes: res, identity, saved: false });
              newlyQueuedIndices.push(OMR_STATE.batchQueue.length - 1);
              detectedCount++;
            } else {
              OMR_STATE.batchQueue.push({ label: pageLabel, found: false, error: res.error, cornerCount: res.cornerCount || 0, failedPreviewDataUrl: res.failedPreviewDataUrl || '' });
              newlyQueuedIndices.push(OMR_STATE.batchQueue.length - 1);
              failedPagesCount++;
            }
          }
        } catch (_) { failedPagesCount++; }
        doneUnits++;
        if(doneUnits%5===0)School.draft();
      }
    }

    setOmrBatchProgress(true, 'ประมวลผลเสร็จสมบูรณ์!', 100);
    setTimeout(() => setOmrBatchProgress(false), 700);

    School.draft();
    if (autoSaveChecked && !OMR_STATE.activeExam.hasSubjective && newlyQueuedIndices.length > 0) {
      const dupIndices = findOmrBatchDuplicateIndices(OMR_STATE.batchQueue);
      const readyIndices = newlyQueuedIndices.filter(idx => {
        const it = OMR_STATE.batchQueue[idx];
        return it && it.found && !it.saved && !dupIndices.has(idx) && it.identity && it.identity.verified && !School.pending(it.scanRes);
      });
      if (readyIndices.length > 0) {
        const records = readyIndices.map(idx => {
          const it = OMR_STATE.batchQueue[idx];
          return buildOmrSaveRecord(it.scanRes, it.identity, it.scanRes.subjScore);
        });
        const ok = await commitOmrScanRecords(records);
        if (ok) readyIndices.forEach((idx,i) => { OMR_STATE.batchQueue[idx].kept=!!records[i].kept; OMR_STATE.batchQueue[idx].saved = true; });
      }
    }

    renderOmrBatchQueue();
    if (newlyQueuedIndices.length > 0) {
      const dupIndices = findOmrBatchDuplicateIndices(OMR_STATE.batchQueue);
      const needAttentionIdx = newlyQueuedIndices.find(idx => {
        const it = OMR_STATE.batchQueue[idx];
        return it && (!it.found || dupIndices.has(idx) || !it.identity || !it.identity.verified || School.pending(it.scanRes));
      });
      selectOmrBatchItem(needAttentionIdx !== undefined ? needAttentionIdx : newlyQueuedIndices[0]);
    }

    if (detectedCount > 0) {
      playFeedback(true);
      showToast(`ตรวจสำเร็จ ${detectedCount} ใบ${failedPagesCount > 0 ? ` (อ่านตารางไม่สำเร็จ ${failedPagesCount} หน้า)` : ''}`, failedPagesCount > 0 ? 'warning' : 'success');
    } else {
      playFeedback(false);
      showToast('ไม่พบตารางสี่เหลี่ยมสีดำรอบช่องคำตอบในไฟล์นี้ กรุณาตรวจสอบว่าสแกนเห็นสี่เหลี่ยมดำครบ', 'error');
    }
  } catch (err) {
    setOmrBatchProgress(false);
    showToast(err.message || 'อ่านไฟล์ PDF ไม่สำเร็จ', 'error');
  } finally {
    OMR_STATE.isProcessingScan = false;
  }
}

function findOmrBatchDuplicateIndices(queue) {
  const counts = new Map();
  const keyByIdx = new Map();
  (queue || []).forEach((it, idx) => {
    if (!it || it.saved || !it.found || !it.identity) return;
    const room = String(it.identity.sheetName || OMR_STATE.scanRoom || '-').trim();
    const sid = String(it.identity.studentId || (it.identity.no ? `NO_${it.identity.no}` : '')).trim();
    if (!sid) return;
    const key = `${room}|${sid}`;
    keyByIdx.set(idx, key);
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  const dups = new Set();
  keyByIdx.forEach((key, idx) => {
    if ((counts.get(key) || 0) > 1) dups.add(idx);
  });
  return dups;
}

function renderOmrBatchQueue() {
  School.draft();
  const card = document.getElementById('omrBatchQueueCard');
  const listWrap = document.getElementById('omrBatchListWrap');
  const subEl = document.getElementById('omrBatchSummarySub');
  const saveAllBtn = document.getElementById('btnSaveAllBatchReady');
  if (!card || !listWrap) return;

  const q = OMR_STATE.batchQueue || [];
  if (!q.length) { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');

  const dupIndices = findOmrBatchDuplicateIndices(q);
  let savedCnt = 0, readyUnsavedCnt = 0, needNameCnt = 0, dupCnt = 0, failCnt = 0;
  q.forEach((it, idx) => {
    if (!it.found) failCnt++;
    else if (it.saved) savedCnt++;
    else if (dupIndices.has(idx)) dupCnt++;
    else if (it.identity && it.identity.verified && !School.pending(it.scanRes)) readyUnsavedCnt++;
    else needNameCnt++;
  });

  if (subEl) {
    const parts = [`ทั้งหมด ${q.length} รายการ`, `บันทึกแล้ว ${savedCnt}`];
    if (readyUnsavedCnt > 0) parts.push(`รอบันทึก ${readyUnsavedCnt}`);
    if (dupCnt > 0) parts.push(`เลขที่ซ้ำ ${dupCnt}`);
    if (needNameCnt > 0) parts.push(`รอตรวจทาน ${needNameCnt}`);
    if (failCnt > 0) parts.push(`อ่านไม่ได้ ${failCnt}`);
    subEl.textContent = parts.join(' • ');
  }
  if (saveAllBtn) {
    saveAllBtn.textContent = 'บันทึกคะแนนทั้งหมด (' + readyUnsavedCnt + ')';
    saveAllBtn.disabled = !!OMR_STATE.savingBatch || !readyUnsavedCnt;
  }

  listWrap.innerHTML = q.map((it, idx) => {
    const isAct = idx === OMR_STATE.activeBatchIndex;
    if (!it.found) {
      return `
        <div class="omr-batch-row ${isAct ? 'active-batch' : ''}" onclick="selectOmrBatchItem(${idx})">
          <div style="min-width:0;">
            <div style="font-size:12.5px;font-weight:700;">${escapeHtml(it.label)}</div>
            <div style="font-size:11px;color:var(--rose);">${escapeHtml(it.error || 'ไม่พบตารางสี่เหลี่ยมมาร์กเกอร์สีดำ')}</div>
          </div>
          <span class="badge badge-danger">อ่านไม่ได้</span>
        </div>`;
    }
    const isDup = dupIndices.has(idx) && !it.saved;
    const isVerified = Boolean(it.identity && it.identity.verified);
    const hasNoOnly = Boolean(it.identity && !it.identity.verified && it.identity.no);
    const stuTxt = isVerified
      ? `เลขที่ ${it.identity.no || '-'} ${it.identity.fullName || it.identity.studentId}`
      : (hasNoOnly
          ? `ฝนเลขที่ ${it.identity.no} (ไม่พบในห้องนี้ — แตะเลือกชื่อ)`
          : 'ยังไม่ฝนเลขที่ — แตะเพื่อเลือกชื่อนักเรียน');
    const badgeHtml = it.saved&&it.kept?'<span class="badge badge-success">ใช้ผลเดิม</span>':!it.saved && School.pending(it.scanRes) ? '<span class="badge badge-warning">ตรวจรอยฝน</span>' : it.saved
      ? `<span class="badge badge-success">${it.scanRes.totalScore}/${it.scanRes.maxScore} ✓</span>`
      : (isDup
          ? `<span class="badge badge-danger">${it.scanRes.totalScore}/${it.scanRes.maxScore} • เลขที่ซ้ำ!</span>`
          : (isVerified
              ? `<span class="badge badge-primary">${it.scanRes.totalScore}/${it.scanRes.maxScore} • รอบันทึก</span>`
              : `<span class="badge badge-warning">${it.scanRes.totalScore}/${it.scanRes.maxScore} • รอเลือกชื่อ</span>`));

    return `
      <div class="omr-batch-row ${isAct ? 'active-batch' : ''}" onclick="selectOmrBatchItem(${idx})">
        <div style="min-width:0;flex:1;">
          <div style="font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(stuTxt)}</div>
          <div style="font-size:11px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(it.label)}</div>
        </div>
        ${badgeHtml}
      </div>`;
  }).join('');
}

function selectOmrBatchItem(idx) {
  const it = OMR_STATE.batchQueue[idx];
  if (!it) return;
  OMR_STATE.activeBatchIndex = idx;
  renderOmrBatchQueue();

  if (!it.found) {
    document.getElementById('answerEdit').replaceChildren();
    OMR_STATE.pendingReview = null;
    const card = document.getElementById('omrReviewCard');
    if (card) {
      card.classList.remove('hidden');
      document.getElementById('omrRevScoreBig').textContent = it.error || 'ไม่พบตารางมาร์กเกอร์';
      document.getElementById('omrRevBreakdown').textContent = `${it.label} — ${it.error || 'กรุณาตรวจสอบว่าสแกนเห็นสี่เหลี่ยมสีดำรอบช่องคำตอบครบถ้วน'}`;
      document.getElementById('omrReviewOverlayImg').src = it.failedPreviewDataUrl || '';
      document.getElementById('btnSaveOmrReview').disabled = true;
    }
    return;
  }
  document.getElementById('btnSaveOmrReview').disabled = false;
  showOmrReviewCard(it.scanRes, it.identity, idx);
}

async function saveAllReadyOmrBatchItems() {
  if (OMR_STATE.savingBatch || OMR_STATE.isProcessingScan) return showToast('กรุณารอให้ประมวลผลเสร็จก่อน','warning');
  const dupIndices = findOmrBatchDuplicateIndices(OMR_STATE.batchQueue);
  const readyIndices = [];
  (OMR_STATE.batchQueue || []).forEach((it, idx) => {
    if (it && it.found && !it.saved && !dupIndices.has(idx) && it.identity && it.identity.verified && !School.pending(it.scanRes)) readyIndices.push(idx);
  });
  if (!readyIndices.length) {
    if (dupIndices.size > 0) return showToast('พบกระดาษที่ฝนเลขที่ซ้ำกัน กรุณาแตะเลือกชื่อนักเรียนให้ถูกต้องก่อนบันทึก', 'warning');
    return showToast('ไม่มีรายการที่พร้อมบันทึกเพิ่มเติมครับ', 'warning');
  }

  const items = readyIndices.map(i => OMR_STATE.batchQueue[i]);
  const skipped = OMR_STATE.batchQueue.filter(it => !it.saved).length - items.length;
  const note = OMR_STATE.activeExam.hasSubjective ? ' ตรวจคะแนนข้อเขียนแล้วหรือยัง ช่องที่ยังไม่ได้กรอกจะใช้ค่าที่แสดง' : '';
  if ((skipped || note) && !confirm('บันทึก ' + items.length + ' ใบเข้าระบบตรวจข้อสอบ เหลือให้ตรวจทาน ' + skipped + ' ใบ' + note)) return;
  OMR_STATE.savingBatch = true;
  renderOmrBatchQueue();
  try {
    const records = items.map(it => buildOmrSaveRecord(it.scanRes,it.identity,it.scanRes.subjScore));
    if (await commitOmrScanRecords(records,true)) {
      items.forEach((it,i) => {
        it.kept=!!records[i].kept;
        it.saved = JSON.stringify(records[i]) === JSON.stringify(buildOmrSaveRecord(it.scanRes,it.identity,it.scanRes.subjScore));
      });
    }
  } finally {
    OMR_STATE.savingBatch = false;
    renderOmrBatchQueue();
  }
}

function clearOmrBatchQueue() {
  OMR_STATE.batchQueue = [];
  OMR_STATE.activeBatchIndex = -1;
  renderOmrBatchQueue();
}

async function resolveScannedStudentIdentity(scanRes) {
  let room = OMR_STATE.scanRoom || STATE.currentClass || '';
  let no = scanRes.bubbledNo || '';
  let studentId = scanRes.bubbledSid || '';
  let fullName = '';
  let verified = false;
  let students = [];

  if (scanRes.qrMeta && !scanRes.qrMeta.isMaster) {
    if(scanRes.qrMeta.sheetName&&room&&scanRes.qrMeta.sheetName!==room){
      scanRes.roomWarning='QR ระบุ '+scanRes.qrMeta.sheetName+' ต่างจากห้องที่เลือก '+room+' ตรวจห้องก่อนยืนยัน';
    }
    if (scanRes.qrMeta.sheetName) room = scanRes.qrMeta.sheetName;
    if (scanRes.qrMeta.no) no = scanRes.qrMeta.no;
    if (scanRes.qrMeta.studentId) studentId = scanRes.qrMeta.studentId;
  }

  if (isExamRoom(room)) {
    const identity = {sheetName:room, students, manual:true};
    setExamStudent(identity, no, School.nameFor(room,no));
    return identity;
  }
  if (room) {
    let cd = OMR_STATE.scanRosterCache.get(room) || OMR_STATE.scanClassData;
    if (!cd || cd.sheetName !== room) {
      cd = null;
      try {
        cd = await apiTeacher('getClassData', { sheetName: room });
        if (cd) OMR_STATE.scanRosterCache.set(room, cd);
      } catch (_) {}
    }
    if (cd && Array.isArray(cd.students)) {
      const stu = studentId
        ? cd.students.find(s => String(s.studentId) === String(studentId))
        : (no && cd.students.find(s => Number(s.no) === Number(no)));
      if (stu) {
        no = stu.no;
        studentId = stu.studentId;
        fullName = stu.fullName;
        verified = true;
      }
      students = cd.students;
    }
  }
  return { sheetName: room, no, studentId, fullName, verified, students };
}

function buildOmrSaveRecord(scanRes, identity, customSubjScore) {
  const subj = customSubjScore !== undefined ? Number(customSubjScore || 0) : Number(scanRes.subjScore || 0);
  return {
    scopedRoom:!!identity.manual,
    sheetName: identity.sheetName || OMR_STATE.scanRoom || '-',
    no: identity.no || '',
    studentId: identity.studentId || (identity.no ? `NO_${identity.no}` : `SCAN_${Date.now()}`),
    fullName: identity.manual ? identity.fullName : identity.fullName || (identity.no ? `เลขที่ ${identity.no}` : 'ไม่ระบุชื่อ'),
    examSet: scanRes.examSet || 'A',
    rubricScores: Array.isArray(scanRes.rubricScores) ? scanRes.rubricScores : undefined,
    answers: scanRes.answers,
    writtenSet:!!scanRes.writtenSet||subj>0,
    subjScore: subj
  };
}

async function handleScannedOmrResult(scanRes) {
  OMR_STATE.isProcessingScan = true;
  try {
    const identity = await resolveScannedStudentIdentity(scanRes);
    const queue = OMR_STATE.batchQueue;
    const last = queue[queue.length-1];
    if (last && last.camera && identity.verified && last.identity.sheetName === identity.sheetName &&
        last.identity.studentId === identity.studentId && JSON.stringify(last.scanRes.answers) === JSON.stringify(scanRes.answers)) return;
    const idx = queue.push({camera:true,label:'กล้อง • ' + identity.sheetName,found:true,scanRes,identity,saved:false}) - 1;
    selectOmrBatchItem(idx);
    if (!identity.verified || School.pending(scanRes)) stopOmrCamera();
    const autoSave = document.getElementById('omrAutoSaveScanCheck') && document.getElementById('omrAutoSaveScanCheck').checked;
    if (autoSave && !OMR_STATE.activeExam.hasSubjective && identity.verified && !School.pending(scanRes)) {
      await confirmSaveCurrentOmrReview();
    }
  } finally {
    OMR_STATE.isProcessingScan = false;
  }
}

function showOmrReviewCard(scanRes, identity, batchIndex = -1) {
  OMR_STATE.pendingReview = { scanRes, identity, batchIndex };
  School.status(School.pending(scanRes)?(scanRes.roomWarning||'ตรวจรอยฝน '+scanRes.flagged.length+' ข้อ'):'อ่านแล้ว '+scanRes.totalScore+' / '+scanRes.maxScore);
  School.editor();
  const card = document.getElementById('omrReviewCard');
  if (!card) return;
  card.classList.remove('hidden');
  document.getElementById('btnSaveOmrReview').disabled = false;

  document.getElementById('omrReviewOverlayImg').src = scanRes.annotatedDataUrl;
  document.getElementById('omrRevScoreBig').textContent = `${scanRes.totalScore} / ${scanRes.maxScore}`;
  const setCount = OMR_STATE.activeExam.studio?.enabled ? Math.min(4, Math.max(1, Number(OMR_STATE.activeExam.studio.setCount) || 1)) : 1;
  document.getElementById('omrRevBreakdown').textContent =
    (setCount > 1 ? `ชุด ${scanRes.examSet || 'A'} • ` : '') +
    `ถูก ${scanRes.correctCount} • ผิด ${scanRes.wrongCount} • ไม่ฝน ${scanRes.blankCount}` +
    (OMR_STATE.activeExam.hasSubjective ? ` • ปรนัย ${scanRes.objScore} + อัตนัย ${scanRes.subjScore}` : '');

  const setWrap = document.getElementById('omrRevSetWrap');
  const setSel = document.getElementById('omrRevSetSelect');
  if (setWrap && setSel) {
    if (setCount > 1) {
      setWrap.classList.remove('hidden');
      setSel.innerHTML = ['A', 'B', 'C', 'D'].slice(0, setCount).map(c => `<option value="${c}">ชุดข้อสอบ ${c}</option>`).join('');
      setSel.value = scanRes.examSet || 'A';
    } else {
      setWrap.classList.add('hidden');
    }
  }

  const stuSel = document.getElementById('omrRevStudentSelect');
  stuSel.classList.toggle('hidden', !!identity.manual);
  document.getElementById('omrManualRoom').classList.toggle('hidden', !identity.manual);
  document.getElementById('omrManualLabel').textContent = identity.sheetName;
  document.getElementById('omrManualNo').value = identity.no || '';
  document.getElementById('omrManualName').value = identity.fullName || '';
  const students = identity.students || [];
  stuSel.innerHTML = '<option value="">— เลือก/แก้ไขชื่อนักเรียน —</option>' +
    students.map(s => `<option value="${escapeHtml(s.studentId)}">เลขที่ ${escapeHtml(s.no)} • ${escapeHtml(s.fullName)} (${escapeHtml(s.studentId)})</option>`).join('');
  if (identity.studentId && students.some(s => s.studentId === identity.studentId)) {
    stuSel.value = identity.studentId;
  }

  const subjWrap = document.getElementById('omrRevSubjWrap');
  const subjInp = document.getElementById('omrRevSubjInput');
  const rubWrap = document.getElementById('omrRevRubricsInputs');
  if (OMR_STATE.activeExam.hasSubjective) {
    subjWrap.classList.remove('hidden');
    const rubrics = (OMR_STATE.activeExam.studio?.enabled && Array.isArray(OMR_STATE.activeExam.studio.rubrics))
      ? OMR_STATE.activeExam.studio.rubrics
      : [];
    if (rubWrap) {
      if (rubrics.length > 0) {
        rubWrap.innerHTML = rubrics.map((rb, rIdx) => {
          const v = Array.isArray(scanRes.rubricScores) && scanRes.rubricScores[rIdx] !== undefined ? scanRes.rubricScores[rIdx] : '';
          return `<label style="font-size:11.5px;font-weight:600;">${escapeHtml(rb.label)} (เต็ม ${rb.max})<input type="number" min="0" max="${rb.max}" step="0.5" data-rb-idx="${rIdx}" data-rb-max="${rb.max}" class="input num-tab" style="padding:4px 8px;font-size:12.5px;margin-top:2px;" value="${v}" oninput="onOmrRevRubricPartInput()" /></label>`;
        }).join('');
      } else {
        rubWrap.innerHTML = '';
      }
    }
    subjInp.value = scanRes.subjScore || (scanRes.writtenSet?0:'');
  } else {
    subjWrap.classList.add('hidden');
    if (rubWrap) rubWrap.innerHTML = '';
  }
}

function onOmrRevStudentChange() {
  if (!OMR_STATE.pendingReview) return;
  const review = OMR_STATE.pendingReview;
  const selSid = document.getElementById('omrRevStudentSelect').value;
  const students = (review.identity && review.identity.students) || (OMR_STATE.scanClassData && OMR_STATE.scanClassData.students) || [];
  const stu = selSid ? students.find(s => String(s.studentId) === String(selSid)) : null;

  if (stu) {
    review.identity.studentId = stu.studentId;
    review.identity.no = stu.no;
    review.identity.fullName = stu.fullName;
    review.identity.sheetName = review.identity.sheetName || OMR_STATE.scanRoom || STATE.currentClass || '';
    review.identity.verified = true;
  } else {
    review.identity.studentId = '';
    review.identity.fullName = '';
    review.identity.verified = false;
  }

  if (review.batchIndex >= 0 && OMR_STATE.batchQueue[review.batchIndex]) {
    OMR_STATE.batchQueue[review.batchIndex].identity = Object.assign({}, review.identity);
    OMR_STATE.batchQueue[review.batchIndex].saved = false;
    renderOmrBatchQueue();
  }
}

function onOmrRevSubjChange() {
  if (!OMR_STATE.pendingReview) return;
  const val = Math.max(0, Number(document.getElementById('omrRevSubjInput').value) || 0);
  const maxSubj = Number(OMR_STATE.activeExam.subjectiveMax || 100);
  const clamped = Math.min(maxSubj, val);
  const sr = OMR_STATE.pendingReview.scanRes;
  sr.writtenSet=document.getElementById('omrRevSubjInput').value!=='';
  sr.subjScore = clamped;
  sr.totalScore = applyOmrRoundingClient(sr.objScore + clamped, OMR_STATE.activeExam.roundingMode || 'exact2');
  document.getElementById('omrRevScoreBig').textContent = `${sr.totalScore} / ${sr.maxScore}`;
  document.getElementById('omrRevBreakdown').textContent =
    `ถูก ${sr.correctCount} • ผิด ${sr.wrongCount} • ไม่ฝน ${sr.blankCount} • ปรนัย ${sr.objScore} + อัตนัย ${sr.subjScore}`;

  const bIdx = OMR_STATE.pendingReview.batchIndex;
  if (typeof bIdx === 'number' && bIdx >= 0 && OMR_STATE.batchQueue[bIdx]) {
    OMR_STATE.batchQueue[bIdx].saved = false;
    renderOmrBatchQueue();
  }
}

async function confirmSaveCurrentOmrReview() {
  if (!OMR_STATE.pendingReview || !OMR_STATE.activeExam) return;
  const review = OMR_STATE.pendingReview;
  const { scanRes, identity } = review;
  const batchItem = review.batchIndex >= 0 ? OMR_STATE.batchQueue[review.batchIndex] : null;
  const selSid = document.getElementById('omrRevStudentSelect').value;
  const students = identity.students || [];
  if (selSid) {
    const stu = students.find(s => s.studentId === selSid);
    if (stu) {
      identity.studentId = stu.studentId;
      identity.no = stu.no;
      identity.fullName = stu.fullName;
      identity.verified = true;
    }
  }
  if (identity.manual && !identity.verified) return showToast('กรุณากรอกเลขที่ 1–999', 'warning');
  if (!identity.verified) {
    return showToast('กรุณาเลือกชื่อนักเรียนก่อนบันทึกผลตรวจครับ', 'warning');
  }

  if (School.pending(scanRes) && !confirm(scanRes.roomWarning||"ยืนยันคำตอบที่ระบบทำเครื่องหมายให้ตรวจทานแล้วหรือไม่")) return;
  const subjVal = OMR_STATE.activeExam.hasSubjective ? Number(document.getElementById('omrRevSubjInput').value || 0) : 0;
  const rec = buildOmrSaveRecord(scanRes, identity, subjVal);
  const ok = await commitOmrScanRecords([rec]);
  if(ok)review.saved=true;
  if (ok && batchItem) {
    const bItem = batchItem;
    if (bItem) {
      bItem.kept=!!rec.kept;
      bItem.saved = true;
      bItem.identity = Object.assign({}, identity);
      renderOmrBatchQueue();
    }
  }
}

async function commitOmrScanRecords(records, storeOnly = false) {
  const ex = OMR_STATE.activeExam;
  const syncVal = document.getElementById('omrQuickSyncSelect') ? document.getElementById('omrQuickSyncSelect').value : 'none';
  const syncTarget = storeOnly || records.some(r => isExamRoom(r.sheetName)) ? {mode:'none'} : parseSyncChoiceValue(syncVal);
  const btn = document.getElementById('btnSaveOmrReview');
  if (btn) btn.disabled = true;

  try {
    const res = await School.commit(ex,records,syncTarget);
    if (!res) return false;
    records.forEach(r=>{if(res.kept?.includes(r.sheetName+'|'+r.studentId))Object.defineProperty(r,'kept',{value:true})});
    OMR_STATE.resultCounts[ex.id] = (OMR_STATE.resultCounts[ex.id] || 0) + (res.addedCount ?? 0);
    updateOmrHeaderSummary();
    invalidateClientAnalytics();
    if (STATE.currentClass && syncTarget.mode !== 'none') STATE.classData = null;
    const syncTxt = res.syncedCells > 0 ? ` + ซิงก์ลงชีต (${res.targetDesc}) แล้ว` : '';
    const first = (res.results && res.results[0]) || records[0];
    Smart.remember(records.length===1&&res.addedCount===1?first:null);
    try { if(STATE.prefs.vibrate) navigator.vibrate?.(40); } catch {}
    if(res.kept?.length)showToast('เก็บผลเดิม '+res.kept.length+' คน · บันทึกผลใหม่ '+res.savedCount+' คน','success');
    else showToast(`บันทึกผลสอบ ${records.length === 1 ? first.fullName : `${records.length} คน`} สำเร็จ${syncTxt}`, 'success');
    return true;
  } catch (err) {
    showToast(err.message, 'error');
    return false;
  } finally {
    if (btn) btn.disabled = false;
  }
}

// ============================================================================
// 6. ITEM ANALYSIS & RESULTS DASHBOARD
// ============================================================================

async function loadOmrResultsForActiveExam() {
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.id) return;
  const roomSel = document.getElementById('omrSyncRoomSelect');
  const filterRoom = (roomSel && roomSel.value) || '__ALL__';

  let bulkRoomData = null;
  document.getElementById('omrBulkSyncTargetSelect').replaceChildren();
  document.getElementById('omrReportLink').classList.add('hidden');
  document.getElementById('btnBulkSyncOmr').disabled = isExamRoom(filterRoom);
  document.getElementById('omrBulkSyncTargetSelect').disabled = isExamRoom(filterRoom);
  if (filterRoom !== '__ALL__' && !isExamRoom(filterRoom)) {
    if (STATE.classData && STATE.classData.sheetName === filterRoom) {
      bulkRoomData = STATE.classData;
    } else if (OMR_STATE.scanClassData && OMR_STATE.scanClassData.sheetName === filterRoom) {
      bulkRoomData = OMR_STATE.scanClassData;
    } else if (OMR_STATE.scanRosterCache.has(filterRoom)) {
      bulkRoomData = OMR_STATE.scanRosterCache.get(filterRoom);
    } else {
      try {
        bulkRoomData = await apiTeacher('getClassData', { sheetName: filterRoom });
        if (bulkRoomData) OMR_STATE.scanRosterCache.set(filterRoom, bulkRoomData);
      } catch (_) {}
    }
  }
  if(ex.id!==OMR_STATE.activeExamId||filterRoom!==(roomSel.value||'__ALL__'))return;
  populateOmrQuickSyncSelect(filterRoom === '__ALL__' ? null : bulkRoomData);

  const tableWrap = document.getElementById('omrResultsTableWrap');
  const itemWrap = document.getElementById('omrItemAnalysisWrap');
  if (tableWrap) tableWrap.innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">กำลังโหลดผลตรวจและคำนวณสถิติรายข้อ...</div>';

  try {
    const res = await apiTeacher('getOmrExamResults', { examId: ex.id, sheetName: filterRoom });
    if (ex.id!==OMR_STATE.activeExamId || filterRoom!==(roomSel.value||'__ALL__'))return;
    if (res.exam && res.exam.updatedMs !== ex.updatedMs) throw new Error('เฉลยมีการเปลี่ยนแปลง กรุณาโหลดรายการใหม่');
    OMR_STATE.results = res.results || [];
    if (filterRoom === '__ALL__') {
      OMR_STATE.resultCounts[ex.id] = OMR_STATE.results.length;
      updateOmrHeaderSummary();
      renderOmrExamSelector();
    }
    renderOmrResultsAndItemAnalysis();
  } catch (err) {
    if (tableWrap) tableWrap.innerHTML = `<div style="color:var(--rose);padding:14px;">${escapeHtml(err.message)}</div>`;
    if (itemWrap) itemWrap.innerHTML = '';
  }
}

function renderOmrResultsAndItemAnalysis() {
  const list = OMR_STATE.results || [];
  const ex = OMR_STATE.activeExam;
  const labels = getChoiceLabels(ex.choiceType);

  const n = list.length;
  const scores = list.map(r => Number(r.totalScore || 0));
  const mean = n > 0 ? scores.reduce((a, b) => a + b, 0) / n : 0;
  const maxSc = n > 0 ? Math.max(...scores) : 0;
  const minSc = n > 0 ? Math.min(...scores) : 0;
  const sd = n > 1 ? Math.sqrt(scores.reduce((s, x) => s + Math.pow(x - mean, 2), 0) / n) : 0;

  document.getElementById('omrAnCount').textContent = n;
  document.getElementById('omrAnMean').textContent = n > 0 ? `${mean.toFixed(2)} / ${ex.maxTotalScore || '-'}` : '-';
  document.getElementById('omrAnMaxMin').textContent = n > 0 ? `${maxSc} / ${minSc}` : '-';
  document.getElementById('omrAnSd').textContent = n > 0 ? sd.toFixed(2) : '-';

  const tableWrap = document.getElementById('omrResultsTableWrap');
  const itemWrap = document.getElementById('omrItemAnalysisWrap');

  if (!n) {
    tableWrap.innerHTML = '<div style="padding:22px;text-align:center;color:var(--text-muted);font-size:13px;">ยังไม่มีกระดาษคำตอบที่สแกนตรวจในตัวกรองนี้</div>';
    itemWrap.innerHTML = '<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:13px;">สแกนกระดาษคำตอบอย่างน้อย 1 ใบเพื่อดูสถิติรายข้อ</div>';
    if (typeof renderOmrBlueprintTopicAnalytics === 'function') renderOmrBlueprintTopicAnalytics(ex, []);
    return;
  }

  if (typeof renderOmrBlueprintTopicAnalytics === 'function') renderOmrBlueprintTopicAnalytics(ex, list);
  const showSetCol = Boolean(ex.studio?.enabled && ex.studio.setCount > 1);

  tableWrap.innerHTML = `
    <div style="overflow-x:auto;">
      <table class="clean-table">
        <thead>
          <tr>
            <th class="c">ห้อง</th>
            <th class="c">เลขที่</th>
            <th>ชื่อ-สกุล</th>
            ${showSetCol ? '<th class="c">ชุด</th>' : ''}
            <th class="c">ถูก / ผิด / ว่าง</th>
            ${ex.hasSubjective ? '<th class="c">ปรนัย + อัตนัย</th>' : ''}
            <th class="c">คะแนนรวม</th>
            <th class="c">สถานะชีต</th>
            <th class="c">จัดการ</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(r => `
            <tr>
              <td class="c"><span class="badge badge-primary">${escapeHtml(r.sheetName)}</span></td>
              <td class="c num-tab" style="font-weight:700;">${escapeHtml(r.no || '-')}</td>
              <td><div style="font-weight:700;">${escapeHtml(r.fullName)}</div><div style="font-size:11px;color:var(--text-muted);">รหัส ${escapeHtml(r.studentId)} • ${escapeHtml(r.scannedAt || '')}</div></td>
              ${showSetCol ? `<td class="c"><span class="badge badge-primary">${escapeHtml(r.examSet || 'A')}</span></td>` : ''}
              <td class="c num-tab"><span style="color:var(--emerald);font-weight:700;">${r.correctCount}</span> / <span style="color:var(--rose);font-weight:700;">${r.wrongCount}</span> / <span style="color:var(--text-muted);">${r.blankCount}</span></td>
              ${ex.hasSubjective ? `<td class="c num-tab">${r.objScore} + ${r.subjScore}</td>` : ''}
              <td class="c num-tab" style="font-size:15px;font-weight:800;color:var(--primary);">${r.totalScore} / ${r.maxScore}</td>
              <td class="c">${r.syncedToSheet ? '<span class="badge badge-success">ซิงก์แล้ว</span>' : '<span class="badge badge-warning">รอซิงก์</span>'}</td>
              <td class="c"><button class="btn btn-sm btn-danger-soft" style="padding:4px 9px;font-size:11px;" onclick="removeOmrResultOne('${escapeJs(r.sheetName)}','${escapeJs(r.studentId)}')">ลบ</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>`;

  const itemStats = [];
  for (let q = 0; q < ex.questionCount; q++) {
    const rule = (ex.questions && ex.questions[q]) || {};
    const qLabels = typeof getQuestionChoiceLabels === 'function' ? getQuestionChoiceLabels(ex, q) : labels;
    const isNumQ = rule.kind === 'numeric';
    const keyArrA = Array.isArray(rule.ans) ? rule.ans.map(Number) : [];
    const choiceFreq = Array(qLabels.length).fill(0);
    let qCorrect = 0, qBlank = 0;

    list.forEach(r => {
      const stuRaw = (r.answers && r.answers[q]) || [];
      const stuArr = Array.isArray(stuRaw) ? stuRaw : (typeof stuRaw === 'number' && stuRaw >= 0 ? [stuRaw] : []);
      if (!isNumQ) {
        stuArr.forEach(c => { if (c >= 0 && c < choiceFreq.length) choiceFreq[c]++; });
      }
      if (rule.free) { qCorrect++; return; }
      if (!stuArr.length) { qBlank++; return; }
      const rKey = typeof getOmrQuestionKeyForSet === 'function' ? getOmrQuestionKeyForSet(ex, q, r.examSet) : keyArrA;
      if (!rKey.length) { qBlank++; return; }
      const ok = isNumQ
        ? (stuArr.length === rKey.length && rKey.every(k => stuArr.includes(k)))
        : (rKey.length === 1
            ? (stuArr.length === 1 && stuArr[0] === rKey[0])
            : (ex.multiAnswerMode === 'any' ? stuArr.every(x => rKey.includes(x)) : (stuArr.length === rKey.length && rKey.every(k => stuArr.includes(k)))));
      if (ok) qCorrect++;
    });

    const pctCorrect = Math.round((qCorrect / n) * 100);
    itemStats.push({ qNum: q + 1, rule, qLabels, isNumQ, keyArr: keyArrA, isFree: Boolean(rule.free), choiceFreq, qCorrect, qBlank, pctCorrect });
  }

  const hardest = [...itemStats].sort((a, b) => a.pctCorrect - b.pctCorrect).slice(0, 5);
  const hardestBanner = hardest.length
    ? `<div class="banner banner-warning" style="margin-bottom:12px;"><span><strong>ข้อที่นักเรียนตอบผิดมากที่สุด:</strong> ${hardest.map(h => `ข้อ ${h.qNum} (ถูก ${h.pctCorrect}%)`).join(' • ')}</span></div>`
    : '';

  itemWrap.innerHTML = hardestBanner + `
    <div style="overflow-x:auto;">
      <table class="clean-table">
        <thead>
          <tr>
            <th class="c">ข้อ</th>
            <th class="c">เฉลย${showSetCol ? ' (ชุด A)' : ''}</th>
            <th>สัดส่วนการเลือกตัวเลือก (คน)</th>
            <th class="c">ไม่ฝน</th>
            <th class="c">% ตอบถูก (ค่า p)</th>
          </tr>
        </thead>
        <tbody>
          ${itemStats.map(st => {
            const keyLbl = st.isFree
              ? 'ฟรี'
              : (st.isNumQ
                  ? (decodeNumericAnswerArray(st.keyArr, st.rule.digits || 3, st.rule.decDigits || 0) || '-')
                  : (st.keyArr.map(k => st.qLabels[k]).join(',') || '-'));
            const distBadges = st.isNumQ
              ? `<span style="font-size:12px;color:var(--text-secondary);">ข้อสอบฝนตัวเลข • ตอบถูก ${st.qCorrect}/${n} คน</span>`
              : st.qLabels.map((lbl, cIdx) => {
                  const isKey = st.keyArr.includes(cIdx);
                  const cnt = st.choiceFreq[cIdx];
                  return `<span class="badge ${isKey ? 'badge-success' : (cnt > 0 ? 'badge-primary' : '')}" style="${!isKey && cnt === 0 ? 'background:var(--bg-subtle);color:var(--text-muted);' : ''}margin-right:4px;">${escapeHtml(lbl)}: ${cnt}</span>`;
                }).join('');
            const barCls = st.pctCorrect >= 70 ? 'emerald' : (st.pctCorrect >= 40 ? 'amber' : 'rose');
            return `
              <tr>
                <td class="c num-tab" style="font-weight:800;">${st.qNum}</td>
                <td class="c"><span class="badge ${st.isFree ? 'badge-success' : 'badge-primary'}">${escapeHtml(keyLbl)}</span></td>
                <td>${distBadges}</td>
                <td class="c num-tab" style="color:var(--text-muted);">${st.qBlank}</td>
                <td class="c" style="min-width:130px;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <div class="bar-track" style="flex:1;height:8px;"><div class="bar-fill ${barCls}" style="width:${st.pctCorrect}%"></div></div>
                    <span class="num-tab" style="font-weight:800;font-size:12px;min-width:36px;text-align:right;">${st.pctCorrect}%</span>
                  </div>
                </td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
}

async function syncAllOmrResultsToGoogleSheet() {
  const ex = OMR_STATE.activeExam;
  if (!ex || !ex.id) return;
  const filterRoom = document.getElementById('omrSyncRoomSelect').value || '__ALL__';
  const targetVal = document.getElementById('omrBulkSyncTargetSelect').value;
  if(!targetVal)return showToast('เลือกช่องรับคะแนนก่อนซิงก์','warning');
  const syncTarget = parseSyncChoiceValue(targetVal);

  if (syncTarget.mode === 'assignment' && filterRoom === '__ALL__') {
    return showToast('การซิงก์ลงช่องงานระบุคอลัมน์ กรุณาเลือกห้องเรียนเฉพาะห้อง (หรือเลือกโหมด “สร้าง/อัปเดตช่องคะแนนเก็บตามชื่อข้อสอบ” เพื่อซิงก์ทุกห้องพร้อมกัน)', 'warning');
  }

  const btn = document.getElementById('btnBulkSyncOmr');
  if (btn) btn.disabled = true;
  try {
    const {changes}=await apiTeacher('syncOmrExamToClassSheet',{examId:ex.id,sheetName:filterRoom,syncTarget:{...syncTarget,preview:true}});
    if(!changes.length)return showToast('ไม่พบคะแนนที่ตรงกับห้องสอน','warning');
    if(!confirm('ตรวจคะแนนก่อนซิงก์ '+changes.length+' คน\n'+changes.map(([room,col,no,old,score])=>room+' • '+col+' • เลขที่ '+no+'   '+(old===''?'–':old)+' → '+score).join('\n')))return;
    syncTarget.confirmed=changes;
    const res = await apiTeacher('syncOmrExamToClassSheet', {
      examId: ex.id,
      sheetName: filterRoom,
      syncTarget: syncTarget
    });
    invalidateClientAnalytics();
    if (STATE.currentClass) STATE.classData = null;
    await loadOmrResultsForActiveExam();
    showToast(`ซิงก์คะแนนลง Google Sheet (${res.targetDesc}) สำเร็จ ${res.syncedCells} คน!`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function removeOmrResultOne(sheetName, studentId) {
  if (!OMR_STATE.activeExam || !confirm(`ต้องการลบผลตรวจของรหัส ${studentId} (ห้อง ${sheetName}) ออกจากชุดข้อสอบนี้ใช่หรือไม่?`)) return;
  const exId = OMR_STATE.activeExam.id;
  try {
    await apiTeacher('deleteOmrStudentResult', { examId: exId, sheetName, studentId });
    if (OMR_STATE.resultCounts[exId] > 0) {
      OMR_STATE.resultCounts[exId] = Math.max(0, OMR_STATE.resultCounts[exId] - 1);
      updateOmrHeaderSummary();
      renderOmrExamSelector();
    }
    await loadOmrResultsForActiveExam();
    showToast('ลบผลตรวจแล้ว', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function exportOmrResultsCsv() {
  const ex = OMR_STATE.activeExam;
  const list = OMR_STATE.results || [];
  if (!ex || !list.length) return showToast('ยังไม่มีข้อมูลผลตรวจสำหรับส่งออก', 'warning');
  const labels = getChoiceLabels(ex.choiceType);

  const showSetCsv = Boolean(ex.studio?.enabled && ex.studio.setCount > 1);
  const header = [
    'ห้อง', 'เลขที่', 'รหัสนักเรียน', 'ชื่อ-สกุล',
    ...(showSetCsv ? ['ชุดข้อสอบ'] : []),
    'ตอบถูก', 'ตอบผิด', 'ไม่ฝน', 'คะแนนปรนัย',
    ...(ex.hasSubjective ? ['คะแนนอัตนัย'] : []),
    'คะแนนรวม', 'คะแนนเต็ม',
    ...Array.from({ length: ex.questionCount }, (_, i) => `ข้อ ${i + 1}`)
  ];

  const rows = list.map(r => {
    const ansCols = Array.from({ length: ex.questionCount }, (_, q) => {
      const rule = (ex.questions && ex.questions[q]) || {};
      const raw = (r.answers && r.answers[q]) || [];
      const arr = Array.isArray(raw) ? raw : (typeof raw === 'number' && raw >= 0 ? [raw] : []);
      if (rule.kind === 'numeric') return decodeNumericAnswerArray(arr, rule.digits || 3, rule.decDigits || 0) || '-';
      const qLabels = typeof getQuestionChoiceLabels === 'function' ? getQuestionChoiceLabels(ex, q) : labels;
      return arr.length ? arr.map(c => qLabels[c] ?? c).join('+') : '-';
    });
    return [
      r.sheetName, r.no, r.studentId, r.fullName,
      ...(showSetCsv ? [r.examSet || 'A'] : []),
      r.correctCount, r.wrongCount, r.blankCount, r.objScore,
      ...(ex.hasSubjective ? [r.subjScore] : []),
      r.totalScore, r.maxScore,
      ...ansCols
    ];
  });

  const csv = [header, ...rows].map(r => r.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `ผลตรวจข้อสอบ_OMR_${(ex.title || 'Exam').replace(/[\\/:*?"<>|]/g, '_')}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isExamRoom(room) {
  return OMR_STATE.extraRooms.includes(room);
}

function appendExamRooms() {
  for (const id of ['omrScanRoomSelect','omrSyncRoomSelect']) {
    const select = document.getElementById(id);
    const previous = select.value;
    for (const option of Array.from(select.options)) {
      if (option.dataset.examRoom) option.remove();
    }
    for (const room of OMR_STATE.extraRooms) {
      const option = new Option(room, room);
      option.dataset.examRoom = '1';
      select.add(option);
    }
    if (isExamRoom(previous)) select.value = previous;
  }
}

async function addExamRoom(button) {
  const name = prompt('ชื่อห้องสอบ เช่น ม.3/8 (ไม่ต้องมีรายชื่อ)');
  if (!name || !name.trim()) return;
  button.disabled = true;
  try {
    const {room} = await apiTeacher('addOmrRoom', {name:name.trim()});
    if (!isExamRoom(room)) OMR_STATE.extraRooms.push(room);
    appendExamRooms();
    document.getElementById('omrScanRoomSelect').value = room;
    await onOmrScanRoomChange();
    showToast('พร้อมตรวจ ' + room, 'success');
  } catch (err) { showToast(err.message,'error'); }
  finally { button.disabled = false; }
}

function setExamStudent(identity, value, name) {
  const number = Number(value);
  identity.verified = Number.isInteger(number) && number > 0 && number <= 999;
  identity.no = identity.verified ? String(number) : '';
  identity.studentId = identity.verified ? 'NO_' + identity.no : '';
  identity.fullName = name.trim();
}

function updateManualStudent() {
  const review = OMR_STATE.pendingReview;
  if (!review || !review.identity.manual) return;
  const no = document.getElementById('omrManualNo').value;
  const field = document.getElementById('omrManualName');
  if (String(review.identity.no) !== no) {
    field.value = School.nameFor(review.identity.sheetName, no);
  }
  setExamStudent(review.identity, no, field.value);
  const item = OMR_STATE.batchQueue[review.batchIndex];
  if (item) {
    item.identity = review.identity;
    item.saved = false;
    renderOmrBatchQueue();
  }
}

async function openOmrSummary() {
  const exam = OMR_STATE.activeExam;
  if (!exam || !exam.id) return;
  const dialog = document.getElementById('omrSummary');
  const body = document.getElementById('omrSummaryBody');
  const notice = document.getElementById('omrSummaryNotice');
  const all = document.getElementById('omrExportAll');
  const one = document.getElementById('omrExportOne');
  const selected = document.getElementById('omrSyncRoomSelect').value;
  const state = {examId:exam.id,selected};
  dialog.reportState = state;
  document.getElementById('omrSummaryExam').textContent = exam.title;
  document.getElementById('omrReportLink').classList.add('hidden');
  all.disabled = true;
  one.hidden = true;
  one.style.display = 'none';
  body.textContent = 'กำลังนับผลที่บันทึกแล้ว…';
  const pending = OMR_STATE.batchQueue.filter(it => !it.saved).length;
  notice.textContent = (pending ? 'ยังไม่รวม ' + pending + ' ใบที่ยังไม่ได้บันทึก • ' : '') + 'ส่งออกได้ทันทีโดยไม่ต้องรอครบทุกห้อง แต่ละครั้งจะสร้างไฟล์ใหม่';
  dialog.oncancel = event => { if (state.exporting) event.preventDefault(); };
  dialog.showModal();
  try {
    const rooms = await apiTeacher('getOmrReportSummary',{examId:exam.id});
    if (dialog.reportState !== state) return;
    state.rooms = rooms;
    if (!rooms.length) { body.textContent = 'ยังไม่มีคะแนนที่บันทึกในชุดนี้'; return; }
    const total = rooms.reduce((sum,r) => sum+r.count,0);
    body.innerHTML = '<table class="clean-table" style="width:100%"><thead><tr><th>ห้องสอบ</th><th>บันทึกแล้ว (คน)</th></tr></thead><tbody>' +
      rooms.map(r => '<tr><td>'+escapeHtml(r.room)+'</td><td class="c">'+r.count+'</td></tr>').join('') +
      '</tbody><tfoot><tr><th>รวม '+rooms.length+' ห้อง</th><th>'+total+' คน</th></tr></tfoot></table>';
    all.disabled = false;
    if (rooms.some(r => r.room === selected)) {
      one.textContent = 'ส่งออกเฉพาะ ' + selected;
      one.hidden = one.disabled = false;
      one.style.display = 'inline-flex';
    }
  } catch (err) { body.textContent = err.message; }
}

async function createExamReport(button, single = false) {
  const dialog = document.getElementById('omrSummary');
  const state = dialog.reportState;
  const sheetName = single ? state.selected : '__ALL__';
  const summary = single ? state.rooms.filter(r => r.room === sheetName) : state.rooms;
  const link = document.getElementById('omrReportLink');
  state.exporting = true;
  const buttons = dialog.querySelectorAll('button');
  buttons.forEach(b => b.disabled = true);
  const label = button.textContent;
  button.textContent = 'กำลังสร้างไฟล์…';
  link.classList.add('hidden');
  try {
    const report = await apiTeacher('createOmrReport',{examId:state.examId,sheetName,summary,selectedRooms:summary.map(x=>x.room)});
    link.href = report.url;
    link.textContent = 'เปิด ' + report.title + ' (' + report.count + ' คน) ↗';
    link.classList.remove('hidden');
  } catch (err) { document.getElementById('omrSummaryNotice').textContent = err.message; }
  finally { state.exporting = false; buttons.forEach(b => b.disabled = false); button.textContent = label; }
}

function getOmrQuestionKeyForSet(examCfg, qIdx, examSet) {
  const setCode = ['A', 'B', 'C', 'D'].includes(String(examSet || 'A').toUpperCase())
    ? String(examSet || 'A').toUpperCase()
    : 'A';
  if (
    setCode !== 'A' &&
    examCfg?.studio?.setKeys &&
    Array.isArray(examCfg.studio.setKeys[setCode]) &&
    Array.isArray(examCfg.studio.setKeys[setCode][qIdx])
  ) {
    return examCfg.studio.setKeys[setCode][qIdx];
  }
  const rq = (examCfg?.questions && examCfg.questions[qIdx]) || {};
  return Array.isArray(rq.ans) ? rq.ans : [];
}

function encodeNumericAnswerText(text, intDigits = 3, decDigits = 0) {
  const totalD = Math.min(6, Math.max(1, Number(intDigits || 3) + Number(decDigits || 0)));
  const clean = String(text ?? '').trim().replace(/[^0-9.]/g, '');
  if (!clean) return [];
  const parts = clean.split('.');
  let intPart = (parts[0] || '').slice(-Math.max(1, intDigits)).padStart(Math.max(1, intDigits), '0');
  let decPart = decDigits > 0 ? (parts[1] || '').slice(0, decDigits).padEnd(decDigits, '0') : '';
  const combined = (intPart + decPart).slice(0, totalD);
  const out = [];
  for (let p = 0; p < combined.length; p++) {
    const d = Number(combined[p]);
    if (Number.isInteger(d) && d >= 0 && d <= 9) out.push(p * 10 + d);
  }
  return out;
}

function decodeNumericAnswerArray(arr, intDigits = 3, decDigits = 0) {
  if (!Array.isArray(arr) || !arr.length) return '';
  const totalD = Math.min(6, Math.max(1, Number(intDigits || 3) + Number(decDigits || 0)));
  const slots = Array(totalD).fill('');
  arr.forEach(code => {
    const n = Number(code);
    if (!Number.isInteger(n) || n < 0) return;
    const pos = Math.floor(n / 10);
    const dig = n % 10;
    if (pos >= 0 && pos < totalD) slots[pos] = String(dig);
  });
  if (slots.every(s => s === '')) return '';
  const filled = slots.map(s => (s === '' ? '0' : s)).join('');
  if (decDigits > 0) {
    const iLen = Math.max(1, intDigits);
    const iStr = String(Number(filled.slice(0, iLen)));
    return iStr + '.' + filled.slice(iLen);
  }
  return String(Number(filled));
}

function scoreReview(examCfg, rawAnswers, subjScore, examSet) {
  const qCount = Math.min(120, Math.max(1, Number(examCfg.questionCount) || 20));
  const defaultPts = (examCfg.defaultPoints !== undefined && examCfg.defaultPoints !== null && !isNaN(Number(examCfg.defaultPoints)))
    ? Number(examCfg.defaultPoints)
    : 1;
  const wrongPen = Math.abs(Number(examCfg.wrongPenalty || 0));
  const multiMode = examCfg.multiAnswerMode === 'any' ? 'any' : 'exact';
  const questions = Array.isArray(examCfg.questions) ? examCfg.questions : [];
  const answers = Array.isArray(rawAnswers) ? rawAnswers : [];
  const activeSet = examSet || 'A';

  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  let rawObjScore = 0;
  let maxObjScore = 0;

  for (let q = 0; q < qCount; q++) {
    const rule = questions[q] || {};
    const pts = (rule.pts !== undefined && rule.pts !== null && !isNaN(Number(rule.pts))) ? Number(rule.pts) : defaultPts;
    const isFree = Boolean(rule.free);
    const rawKey = getOmrQuestionKeyForSet(examCfg, q, activeSet);
    const keyArr = Array.isArray(rawKey) ? rawKey.map(Number).filter(n => !isNaN(n) && n >= 0) : [];
    const stuRaw = answers[q];
    const stuArr = Array.isArray(stuRaw)
      ? stuRaw.map(Number).filter(n => !isNaN(n) && n >= 0)
      : (typeof stuRaw === 'number' && stuRaw >= 0 ? [stuRaw] : []);

    maxObjScore += pts;

    if (isFree) {
      correctCount++;
      rawObjScore += pts;
      continue;
    }
    if (stuArr.length === 0 || keyArr.length === 0) {
      blankCount++;
      continue;
    }

    let isCorrect = false;
    if (rule.kind === 'numeric') {
      isCorrect = (stuArr.length === keyArr.length && keyArr.every(k => stuArr.indexOf(k) !== -1));
    } else if (keyArr.length === 1) {
      isCorrect = (stuArr.length === 1 && stuArr[0] === keyArr[0]);
    } else if (multiMode === 'any') {
      isCorrect = (stuArr.length >= 1 && stuArr.every(x => keyArr.indexOf(x) !== -1));
    } else {
      isCorrect = (stuArr.length === keyArr.length && keyArr.every(k => stuArr.indexOf(k) !== -1));
    }

    if (isCorrect) {
      correctCount++;
      rawObjScore += pts;
    } else {
      wrongCount++;
      rawObjScore -= wrongPen;
    }
  }

  function applyOmrRounding_(val, mode) {
    if (mode === 'int') return Math.round(val);
    if (mode === 'half') return Math.round(val * 2) / 2;
    return Number(val.toFixed(2));
  }

  const clampedRawObj = Math.max(0, rawObjScore);
  const scaleTarget = (examCfg.scaleObjTo !== undefined && examCfg.scaleObjTo !== null && Number(examCfg.scaleObjTo) > 0)
    ? Number(examCfg.scaleObjTo)
    : 0;
  const effectiveMaxObj = scaleTarget > 0 ? scaleTarget : maxObjScore;
  const unroundedObj = (scaleTarget > 0 && maxObjScore > 0)
    ? (clampedRawObj / maxObjScore) * scaleTarget
    : clampedRawObj;

  const rMode = String(examCfg.roundingMode || 'exact2');
  const objScore = applyOmrRounding_(unroundedObj, rMode);
  const maxSubj = examCfg.hasSubjective ? Math.max(0, Number(examCfg.subjectiveMax || 0)) : 0;
  let cleanSubj = examCfg.hasSubjective ? Math.max(0, Number(Number(subjScore || 0).toFixed(2))) : 0;
  if (maxSubj > 0 && cleanSubj > maxSubj) cleanSubj = maxSubj;

  const totalScore = applyOmrRounding_(objScore + cleanSubj, rMode);
  const maxTotalScore = Number((effectiveMaxObj + maxSubj).toFixed(2));

  return {
    correctCount: correctCount,
    wrongCount: wrongCount,
    blankCount: blankCount,
    objScore: objScore,
    maxObjScore: Number(effectiveMaxObj.toFixed(2)),
    subjScore: cleanSubj,
    maxSubjScore: Number(maxSubj.toFixed(2)),
    totalScore: totalScore,
    maxScore: maxTotalScore
  };
}


const School = (() => {
  const $ = id => document.getElementById(id);
  const esc = x => escapeHtml(String(x ?? ''));
  const state = OMR_STATE;
  const panel=$('schoolPanel'), body=$('schoolBody');
  let scope='', plan=[], planId='', job=0, timer, ready=false, database, storing=false;
  const pending = r => !!((r?.flagged?.length||r?.roomWarning) && !r.checked);
  const message = e => panel.open ? $('schoolError').textContent=e.message : showToast(e.message,'error');
  function status(text) {
    clearTimeout(timer);
    $('schoolStatus').hidden = !text;
    $('schoolStatus').textContent=text;
    if(text)timer=setTimeout(()=>status(''),3500);
  }
  function configure(cfg) {
    const next=cfg.user && cfg.bookId ? JSON.stringify([cfg.user,cfg.bookId]):'';
    if (scope!==next) {scope=next;plan=[];planId='';ready=false;}
    if(scope) { purge().catch(message); if(state.activeExamId&&!ready)switchQueue(); }
  }
  function reset() {
    document.getElementById('registryPanel')?.close();panel.close(); body.replaceChildren(); job++; scope=''; plan=[];planId='';ready=false;
    $('answerEdit').replaceChildren();
    $('omrReviewOverlayImg').removeAttribute('src');
    resetOmrClientState();
    STATE.systemConfig=null; STATE.currentClass=null; STATE.classData=null; STATE.classes=[];
    $('schoolError').textContent='';
    $('omrSummary').close();
    ['omrBatchListWrap','omrResultsTableWrap','omrItemAnalysisWrap','omrKeyGrid','omrPreviewCanvasWrap','omrSheetStudentChips'].forEach(id=>$(id)?.replaceChildren());
    status('');
  }
  function db() {
    if (!database) database=new Promise((resolve,reject)=>{
      const r=indexedDB.open('tps-smart-v3',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('records');
      r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result);
    });
    return database;
  }
  async function storage(method,...args) {
    const base=await db();
    return new Promise((resolve,reject)=>{
      const tx=base.transaction('records','readwrite');
      const request=tx.objectStore('records')[method](...args);
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error||new Error('พื้นที่เก็บงานไม่พอ'));
    });
  }
  async function purge() {
    const base=await db();
    const store=base.transaction('records','readwrite').objectStore('records');
    store.openCursor().onsuccess=e=>{
      const c=e.target.result;
      if(c){if(c.value.expires<Date.now())c.delete();c.continue();}
    };
  }
  function saveKeyDraft(){
    const ex=state.activeExam;
    if (!scope||!ex)return;
    storage('put',{ex:structuredClone(ex),expires:Date.now()+86400000},keyOf('key',state.activeExamId||'new:'+Smart.activeSubject()?.code)).catch(message);
  }
  async function recoverKey(){
    const key=keyOf('key',state.activeExamId||'new:'+Smart.activeSubject()?.code);
    const data=await storage('get',key);
    if(key!==keyOf('key',state.activeExamId||'new:'+Smart.activeSubject()?.code) || !data || !Smart.matches(data.ex) || data.expires<Date.now() || data.ex.updatedMs!==state.activeExam?.updatedMs)throw new Error('ไม่มีร่างเฉลยที่ตรงกับชุดนี้');
    if(!confirm('เปิดร่างที่บันทึกไว้และแทนที่เฉลยบนหน้าจอหรือไม่'))return;
    state.activeExam=data.ex;
    populateOmrSetupForm(data.ex);switchOmrSubTab('key');renderOmrKeyEditor();
  }
  $('restoreKey').onclick=runKey;
  function runKey(){recoverKey().catch(message);}
  const keyOf = (kind,id=state.activeExamId)=>scope+'|'+kind+'|'+id;
  function draft() {
    if (!ready || !scope || !state.activeExamId) return;
    const key=keyOf('draft');
    const items=state.batchQueue.filter(it=>!it.saved && it.found).map(it=>({
      ...it,identity:{...it.identity,students:[]}
    }));
    const task=items.length ? storage('put',{items,expires:Date.now()+86400000,revision:state.activeExam.updatedMs},key):storage('delete',key);
    task.catch(()=>status('บันทึกงานค้างในเครื่องไม่ได้ กรุณาบันทึกคะแนนทันที'));
  }
  function invalidateQueue() {
    ready=false;state.batchQueue=[];state.pendingReview=null;state.activeBatchIndex=-1;
    $('omrReviewCard').classList.add('hidden');renderOmrBatchQueue();
  }
  async function switchQueue() {
    invalidateQueue();
    planId='';plan=[];
    const key=keyOf('draft');
    if(!scope)return;
    try {
      const data=await storage('get',key);
      if (key!==keyOf('draft'))return;
      if (data && data.revision!==state.activeExam.updatedMs) status('เฉลยมีการเปลี่ยนแปลง ให้อ่านกระดาษใหม่');
      if(data && data.expires>Date.now() && data.revision===state.activeExam.updatedMs && !state.batchQueue.length &&
        confirm('พบงานค้าง '+data.items.length+' ใบในเครื่องนี้ ต้องการเปิดต่อไหม')) {
        for(const it of data.items) {
          if(!it.identity.manual) {
            const cd=await apiTeacher('getClassData',{sheetName:it.identity.sheetName});
            it.identity.students=cd.students;
            it.identity.verified=cd.students.some(x=>String(x.studentId)===String(it.identity.studentId));
          }
        }
        if(key===keyOf('draft'))state.batchQueue.push(...data.items);
      }
    } catch(e){message(e);}
    finally {if (key===keyOf('draft')){renderOmrBatchQueue();ready=true;}}
  }
  function clearQueue(){
    if(state.isProcessingScan||state.savingBatch)return;
    if(state.batchQueue.some(x=>!x.saved)&&!confirm('ล้างใบที่ยังไม่บันทึกและงานค้างบนเครื่องนี้ด้วยไหม'))return;
    state.pendingReview=null;$('omrReviewCard').classList.add('hidden');clearOmrBatchQueue();
  }
  function compareScans(conflicts){
    return new Promise(resolve=>{
      const d=document.createElement('dialog');
      d.className='dup36';
      d.innerHTML='<h2>ตรวจพบผลเดิม '+conflicts.length+' คน</h2><p>เลือกผลที่จะใช้ทีละคน ผลที่เปลี่ยนจะเก็บไว้ในประวัติ</p><div class="registerRows">'+conflicts.map((x,i)=>'<fieldset><legend>'+esc(x.room)+' · เลขที่ '+esc(x.no)+'</legend><label><input type="radio" checked name="result'+i+'"> เดิม '+esc(x.before)+'</label><label><input type="radio" class="replace36" name="result'+i+'"> ใหม่ '+esc(x.after)+'</label></fieldset>').join('')+'</div><div class="vrow"><button class="vbtn">ยกเลิก</button><button class="vbtn main">ใช้ผลที่เลือก</button></div>';
      d.querySelector('button').onclick=()=>finish(false);
      d.querySelector('.main').onclick=()=>finish(true);
      d.oncancel=e=>{e.preventDefault();finish(false)};
      function finish(ok){
        const picks=[...d.querySelectorAll('.replace36')].map(el=>el.checked);
        d.close();d.remove();resolve(ok?picks:null)
      };
      document.body.append(d);d.showModal()
    })
  }
  async function commit(ex,items,syncTarget) {
    if(storing)return false;
    storing=true;
    const args={examId:ex.id,items,syncTarget,revision:ex.updatedMs,approved:{}};
    const owner=scope;
    let images=items.map(r=>state.batchQueue.find(x=>x.scanRes?.answers===r.answers)?.scanRes.annotatedDataUrl);
    try {
      status('กำลังบันทึก '+items.length+' ใบ');
      let res=await apiTeacher('saveOmrScanResults',args);
      if(res.conflicts) {
        if(owner!==scope||ex.id!==state.activeExamId)return false;
        const picks=await compareScans(res.conflicts);
        if(!picks||owner!==scope||ex.id!==state.activeExamId)return false;
        const kept=new Set();
        res.conflicts.forEach((x,i)=>{if(picks[i])args.approved[x.key]=x.fingerprint;else kept.add(x.key)});
        const use=r=>!kept.has(r.sheetName+'|'+r.studentId);
        args.items=items.filter(use);
        images=images.filter((_,i)=>use(items[i]));
        res=args.items.length?await apiTeacher('saveOmrScanResults',args):{results:[],addedCount:0,savedCount:0};
        if(res.conflicts)throw new Error('คะแนนเปลี่ยนระหว่างยืนยัน กรุณาตรวจใหม่');
        res.kept=[...kept];
      }
      if(owner && owner===scope) {
        const driveDays=Number(safeStorageGet(owner+'drive'+ex.id,'0'));
        if(driveDays&&STATE.systemConfig?.user==='admin'){
          for(let i=0;i<res.results.length&&scope===owner;i++){
            const r=res.results[i];
            if(!images[i])continue;
            try{await apiTeacher('archivePhoto',{examId:ex.id,room:r.sheetName,sid:r.studentId,version:r.version,days:driveDays,image:images[i]})}
            catch(e){alert('บันทึกคะแนนแล้ว แต่เก็บภาพเลขที่ '+r.no+' ไม่สำเร็จ '+e.message);break}
          }
        }
        const days=Number(safeStorageGet(owner+'days','0'));
        if(days>0) {
          try {
            await Promise.all(res.results.map((r,i)=>images[i] && storage('put',{
              label:r.sheetName+' • '+r.no+' '+r.fullName, image:images[i],score:r.totalScore,
              answers:r.answers,expires:Date.now()+days*86400000
            },keyOf('photo',ex.id)+'|'+JSON.stringify([r.sheetName,r.studentId]))));
          } catch(_){status('คะแนนบันทึกแล้ว แต่พื้นที่เก็บภาพไม่พอ');}
        }
      }
      return res;
    } finally {storing=false;draft();}
  }
  function editor() {
    const review=state.pendingReview;if(!review)return;
    const r=review.scanRes, ex=state.activeExam;
    const root=$('answerEdit'), flags=r.flagged||[];
    const qLabelsFor = (i) => {
      if (typeof getQuestionChoiceLabels === 'function') return getQuestionChoiceLabels(ex, i);
      const base = getChoiceLabels(ex.choiceType);
      return basic35(ex)&&i<30?base.slice(0,4):base;
    };
    root.innerHTML='<div>ภาพด้านล่างแสดงผลอ่านครั้งแรก • แตะตัวเลือกหรือพิมพ์ตัวเลขเพื่อแก้คำตอบ</div>'+
      (basic35(ex)?'<p>ข้อ 31–35 ตรวจรอยฝน E นอกวงพิมพ์ก่อนยืนยัน โดยเฉพาะข้อที่เว้นว่าง</p>':'')+
      (r.roomWarning?'<p>'+esc(r.roomWarning)+'</p>':'')+
      (flags.length?'<strong>ตรวจช่องว่าง ฝนซ้ำ หรือรอยจาง: '+flags.join(', ')+'</strong>':'')+
      '<details '+(pending(r)?'open':'')+'><summary>ทบทวนคำตอบ '+ex.questionCount+' ข้อ'+(r.examSet&&ex.studio?.setCount>1?' (ชุด '+esc(r.examSet)+')':'')+'</summary><div class="answers">'+r.answers.map((a,i)=>{
        const qRule = (ex.questions && ex.questions[i]) || {};
        if (qRule.kind === 'numeric') {
          const valTxt = decodeNumericAnswerArray(a, qRule.digits || 3, qRule.decDigits || 0);
          return '<div class="'+(flags.includes(i+1)?'warn':'')+'"><b>'+(i+1)+'</b><input type="text" inputmode="decimal" class="input num-tab" style="width:92px;padding:3px 7px;height:30px;font-size:13px;" data-numq="'+i+'" value="'+esc(valTxt)+'" placeholder="เว้นว่าง" /></div>';
        }
        const qLbls = qLabelsFor(i);
        return '<div class="'+(flags.includes(i+1)?'warn':'')+'"><b>'+(i+1)+'</b>'+qLbls.map((l,c)=>'<button type="button" data-q="'+i+'" data-c="'+c+'" aria-pressed="'+a.includes(c)+'">'+esc(l)+'</button>').join('')+'</div>';
      }).join('')+'</div></details>'+
      (pending(r)?'<button class="btn btn-primary" data-ok="1">ตรวจทานแล้ว</button>':'');
    root.oninput=e=>{
      const inp=e.target.closest('input[data-numq]');
      if(!inp||review!==state.pendingReview)return;
      const q=+inp.dataset.numq;
      const qRule=(ex.questions&&ex.questions[q])||{};
      r.answers[q]=encodeNumericAnswerText(inp.value, qRule.digits||3, qRule.decDigits||0);
      Object.assign(r,scoreReview(ex,r.answers,r.subjScore,r.examSet));
      $('omrRevScoreBig').textContent=r.totalScore+' / '+r.maxScore;
      $('omrRevBreakdown').textContent='ถูก '+r.correctCount+' • ผิด '+r.wrongCount+' • ว่าง '+r.blankCount+(ex.hasSubjective?' • ปรนัย '+r.objScore+' + อัตนัย '+r.subjScore:'');
      const item=state.batchQueue[review.batchIndex];
      if(item)item.saved=false;
      renderOmrBatchQueue();
    };
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b||review!==state.pendingReview)return;
      const item=state.batchQueue[review.batchIndex];
      if(b.dataset.ok){r.checked=true;editor();}
      else if(b.dataset.q !== undefined) {
        const q=+b.dataset.q,c=+b.dataset.c,a=r.answers[q];
        r.answers[q]=a.includes(c)?a.filter(x=>x!==c):[...a,c].sort((x,y)=>x-y);
        b.setAttribute('aria-pressed',String(r.answers[q].includes(c)));
        Object.assign(r,scoreReview(ex,r.answers,r.subjScore,r.examSet));
        $('omrRevScoreBig').textContent=r.totalScore+' / '+r.maxScore;
        $('omrRevBreakdown').textContent='ถูก '+r.correctCount+' • ผิด '+r.wrongCount+' • ว่าง '+r.blankCount+(ex.hasSubjective?' • ปรนัย '+r.objScore+' + อัตนัย '+r.subjScore:'');
        if(item)item.saved=false;
      }
      renderOmrBatchQueue();
    };
  }
  async function key(input) {
    const file=input.files[0]; input.value=''; if(!file)return;
    const ex=state.activeExam;
    try {
      status('กำลังอ่านเฉลย');
      const pdf=isPdfFile(file)?await openPdfDocumentSafe(await file.arrayBuffer()):null;
      if(pdf && pdf.numPages!==1)throw new Error('ใช้ PDF เฉลยหน้าเดียว');
      const canvas=pdf?await renderPdfPageToCanvas(pdf,1):await loadFileToCanvas(file);
      const scans=scanOmrSheetsFromPageCanvas(canvas,ex).filter(x=>x.found);
      if(scans.length!==1||scans[0].answers.length!==ex.questionCount)throw new Error('ต้องเห็นเฉลยหนึ่งใบตรงกับชุดสอบ หากเป็น A5/A6 กรุณาตัดภาพเฉพาะใบเฉลย');
      const r=scans[0];
      const targetSet = (ex.studio?.setCount > 1 && r.examSet && !r.flagged?.includes('SET')) ? r.examSet : (state.editingSet || 'A');
      const preview=r.answers.map((a,i)=>{
        const qRule = (ex.questions && ex.questions[i]) || {};
        if (qRule.kind === 'numeric') return (i+1)+'. '+(decodeNumericAnswerArray(a, qRule.digits||3, qRule.decDigits||0)||'—');
        const lbls = typeof getQuestionChoiceLabels === 'function' ? getQuestionChoiceLabels(ex, i) : getChoiceLabels(ex.choiceType);
        return (i+1)+'. '+(a.map(c=>lbls[c]).join('+')||'—');
      }).join('  ');
      const setLabel = ex.studio?.setCount > 1 ? ` (ชุด ${targetSet})` : '';
      if(ex!==state.activeExam||!confirm('ตรวจเฉลย'+setLabel+'ก่อนแทนที่ ช่องว่างจะล้างคำตอบเดิม\n'+preview+'\nข้อควรตรวจ '+(r.flagged.join(', ')||'ไม่มี')))return;
      if (targetSet === 'A' || !ex.studio?.enabled) {
        r.answers.forEach((a,i)=>{
          ex.questions[i].ans = a;
          if (ex.questions[i].kind === 'numeric') ex.questions[i].ansText = decodeNumericAnswerArray(a, ex.questions[i].digits||3, ex.questions[i].decDigits||0);
        });
      } else {
        if (!ex.studio.setKeys) ex.studio.setKeys = {};
        ex.studio.setKeys[targetSet] = r.answers.map(a => [...a]);
        state.editingSet = targetSet;
      }
      $('keyCheck').textContent='นำเข้าเฉลย'+setLabel+'แล้ว • ข้อควรตรวจ '+(r.flagged.join(', ')||'ไม่มี')+' • ตรวจแล้วกดบันทึกเฉลย';
      renderOmrKeyEditor();saveKeyDraft();
    }catch(e){message(e);}finally{status('');}
  }
  async function plans() {
    const id=state.activeExamId;if(!id||id===planId)return;
    try{
      const list=await apiTeacher('omrPlan',{examId:id});
      if(id===state.activeExamId){plan=list;planId=id;}
    }catch(e){message(e);}
  }
  function nameFor(room,no){return plan.find(x=>x.room===room)?.students.find(x=>+x.no===+no)?.name||'';}
  function analysis(ex,results) {
    const questions=ex.questions.map((q,i)=>({...q,i})).filter(q=>!q.free && q.ans.length);
    const matrix=results.map(r=>{
      const bits=questions.map(q=>{
        const setAns = getOmrQuestionKeyForSet(ex, q.i, r.examSet);
        return scoreReview({...ex,questionCount:1,questions:[{...q,ans:setAns}]},[r.answers[q.i]],0,'A').correctCount;
      });
      return {bits,total:bits.reduce((a,b)=>a+b,0)};
    }).sort((a,b)=>b.total-a.total);
    const n=matrix.length,k=questions.length,g=Math.min(Math.floor(n/2),Math.max(1,Math.round(n*.27)));
    const mean=matrix.reduce((a,r)=>a+r.total,0)/n;
    const variance=matrix.reduce((a,r)=>a+(r.total-mean)**2,0)/n;
    const items=questions.map((q,i)=>{
      const sum=rows=>rows.reduce((a,r)=>a+r.bits[i],0);
      const p=sum(matrix)/n;
      return {q:q.i+1,p,d:g && matrix[g-1].total!==matrix[n-g].total?(sum(matrix.slice(0,g))-sum(matrix.slice(-g)))/g:null,
        wrong:results.filter((r)=>{const a=r.answers[q.i];return Array.isArray(a)?a.length:typeof a==='number'&&a>=0;}).length-sum(matrix)};
    });
    return {items,g,kr:k>1 && variance>0?k/(k-1)*(1-items.reduce((a,x)=>a+x.p*(1-x.p),0)/variance):null};
  }
  function report(ex,results) {
    if(!results.length)return 'ยังไม่มีคะแนน';
    const {items,g,kr}=analysis(ex,results);
    const fmt=n=>n===null?'—':n.toFixed(2);
    const rooms=[...new Set(results.map(r=>r.sheetName))];
    const worst=items.slice().sort((a,b)=>b.wrong-a.wrong).filter(x=>x.wrong).slice(0,5);
    return '<button class="btn btn-primary" id="printAnalysis">พิมพ์ / บันทึก PDF</button><article id="quality"><h2>'+esc(ex.title)+'</h2><p>'+esc([ex.subjectName,ex.semester,ex.academicYear].filter(Boolean).join(' • '))+'</p><h3>'+results.length+' คน • '+rooms.length+' ห้อง • KR-20 '+fmt(kr)+'</h3>'+
      rooms.map(room=>{
        const list=results.filter(r=>r.sheetName===room),avg=list.reduce((a,r)=>a+r.totalScore,0)/list.length;
        return '<p>'+esc(room)+' · '+list.length+' คน · เฉลี่ย '+fmt(avg)+' / '+list[0].maxScore+'</p><progress max="'+(list[0].maxScore||1)+'" value="'+avg+'"></progress>';
      }).join('')+'<h3>ข้อที่ตอบผิดมากที่สุด</h3>'+(worst.map(x=>'ข้อ '+x.q+' ('+x.wrong+' คน)').join(' · ')||'ไม่มี')+
      '<p>นับถูก 1 ผิดหรือว่าง 0 ตัดข้อฟรีและข้อไม่มีเฉลยออก ใช้ผลรวมแบบไม่ถ่วงน้ำหนักสำหรับ KR-20 และแบ่งกลุ่มสูง–ต่ำ 27% กลุ่มละ '+g+' คน หากคะแนนเสมอกันที่ขอบกลุ่ม อันดับขึ้นกับลำดับข้อมูล เครื่องหมาย — หมายถึงคำนวณไม่ได้</p>'+
      '<table><thead><tr><th>ข้อ</th><th>ผิด</th><th>P สัดส่วนถูก</th><th>D ผลต่าง</th></tr></thead><tbody>'+items.map(x=>'<tr><td>'+x.q+'</td><td>'+x.wrong+'</td><td>'+fmt(x.p)+'</td><td>'+fmt(x.d)+'</td></tr>').join('')+'</tbody></table></article>';
  }
  function printReport(){
    const frame=document.createElement('iframe');
    const fontsHref=new URL('./fonts.css',location.href).href;
    frame.style.cssText='position:fixed;width:1px;height:1px;left:-100px';
    frame.onload=async()=>{const w=frame.contentWindow;w.document.body.offsetHeight;await w.document.fonts?.ready;w.onafterprint=()=>frame.remove();w.focus();w.print();};
    frame.srcdoc='<meta charset="utf-8"><link rel="stylesheet" href="'+fontsHref+'"><style>body{font:14px inter,seed,sans-serif;font-synthesis:none;color:#14335a}table,progress{width:100%}th,td{text-align:center;padding:5px;border-bottom:1px solid #ddd}tr{break-inside:avoid}</style>'+$('quality').outerHTML;
    document.body.append(frame);
  }
  function progressRows(rooms,results,plans) {
    return rooms.map(room=>{
      const saved=results.filter(x=>x.sheetName===room);
      const done=new Set(saved.map(r=>Number(r.no)));
      const assigned=plans.find(p=>p.room===room)?.students;
      const list=(assigned?.length?assigned:null) ?? STATE.classes.find(c=>c.name===room)?.rollNumbers?.map(no=>({no}));
      const missing=list?.filter(x=>!done.has(+x.no)).map(x=>x.no);
      const total=list?.length??STATE.classes.find(c=>c.name===room)?.studentCount;
      return {room,count:saved.length,total,missing};
    });
  }
  const run=fn=>async e=>{try{await fn(e);}catch(err){message(err);}};
  const option=x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>';
  async function progress(ex,results) {
    const rooms=[...new Set([...plan.map(p=>p.room),...STATE.classes.map(c=>c.name),...state.extraRooms,...results.map(r=>r.sheetName)])];
    const list=progressRows(rooms,results,plan);
    body.innerHTML='<h3 id="counter">0</h3><p>คนที่บันทึกแล้วใน '+esc(ex.title)+'</p><div id="roomCards"></div><hr><h3>กำหนดรายชื่อเฉพาะชุดนี้</h3><select class="select" id="planRoom">'+rooms.map(option).join('')+'</select>'+
      '<p>กรอกจำนวนเพื่อใช้เลขที่ 1 ถึงจำนวนที่กำหนด หรือเลือกไฟล์ Excel .xlsx แผ่นแรก คอลัมน์ A เลขที่ B ชื่อ-สกุล</p><input type="number" class="input" id="planCount" placeholder="จำนวนนักเรียน 1–999"><input type="file" id="planFile" accept=".xlsx"><button class="btn" id="loadRoster">อ่านรายชื่อห้องสอน</button><button class="btn btn-primary" id="savePlan">ตรวจสอบและบันทึก</button>';
    const counter=$('counter'),start=performance.now();
    function tick(t){const f=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(t-start)/480);counter.textContent=Math.round(results.length*f)+' คน';if(f<1)requestAnimationFrame(tick);}
    requestAnimationFrame(tick);
    $('roomCards').innerHTML=list.map((r,i)=>'<button class="roomLine" data-room="'+i+'"><b>'+esc(r.room)+'</b> · '+r.count+' / '+(r.total??'?')+' คน<progress max="'+(r.total||1)+'" value="'+(r.missing?r.total-r.missing.length:r.count)+'"></progress>'+
      (r.missing ? (r.missing.length?'ขาด '+r.missing.length+' คน • เลขที่ '+esc(r.missing.join(', ')):'ครบตามรายชื่อ') : (r.total!=null?'คงเหลือ '+Math.max(0,r.total-r.count)+' คน • ':'')+'แตะเพื่อตั้งรายชื่อ')+'</button>').join('');
    $('roomCards').onclick=e=>{const b=e.target.closest('button');if(b){$('planRoom').value=rooms[b.dataset.room];$('planRoom').scrollIntoView({block:'center'});}};
    async function saveRoster(room,students) {
      if(!students.length || students.length>999 || new Set(students.map(x=>+x.no)).size!==students.length)throw new Error('ตรวจจำนวนและเลขที่ซ้ำ');
      if(!confirm(room+' • '+students.length+' คน\n'+students.slice(0,6).map(x=>x.no+' '+x.name).join('\n')+'\nแทนที่รายชื่อสำหรับชุดสอบนี้หรือไม่'))return;
      await apiTeacher('setOmrPlan',{examId:ex.id,plan:{room,students}});
      planId='';await open('progress');Smart.rooms();
    }
    $('loadRoster').onclick=run(async()=>{
      const room=$('planRoom').value;
      if(!STATE.classes.some(c=>c.name===room))throw new Error('ห้องไม่มีรายชื่อ ให้กรอกจำนวนหรือนำเข้า Excel');
      const cd=await apiTeacher('getClassData',{sheetName:room});
      await saveRoster(room,cd.students.map(x=>({no:x.no,name:x.fullName})));
    });
    $('savePlan').onclick=run(async()=>{
      const room=$('planRoom').value,n=+$('planCount').value,file=$('planFile').files[0];
      if(!room||(!file && (!Number.isInteger(n)||n<1||n>999)))throw new Error('เลือกห้องแล้วกรอกจำนวน 1–999 หรือนำเข้า Excel');
      await saveRoster(room,file?await readRoster(file):Array.from({length:n},(_,i)=>({no:i+1,name:''})));
    });
  }
  async function readRoster(file,wholeSchool=false) {
    if(file.size>8000000)throw new Error('ไฟล์ใหญ่เกิน 8 MB');
    const bytes=new Uint8Array(await file.arrayBuffer()), view=new DataView(bytes.buffer);
    const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    const decode=data=>new TextDecoder().decode(data);
    let end=bytes.length-22;
    while(end>=0 && u32(end)!==0x06054b50)end--;
    if(end<0)throw new Error('เลือก Excel แบบ .xlsx');
    const entries=new Map();
    for(let i=0,pos=u32(end+16);i<u16(end+10);i++){
      if(u32(pos)!==0x02014b50)throw new Error('อ่านไฟล์ไม่ได้');
      const name=decode(bytes.slice(pos+46,pos+46+u16(pos+28)));
      entries.set(name,{offset:u32(pos+42),size:u32(pos+20),method:u16(pos+10)});
      pos+=46+u16(pos+28)+u16(pos+30)+u16(pos+32);
    }
    async function xml(name){
      const entry=entries.get(name);if(!entry)throw new Error('ไม่พบแผ่นข้อมูล Excel');
      const {offset,size,method}=entry,start=offset+30+u16(offset+26)+u16(offset+28);
      let stream=new Blob([bytes.slice(start,start+size)]).stream();
      if(method)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
      const reader=stream.getReader(),chunks=[];let len=0;
      while(true){const {done,value}=await reader.read();if(done)break;
        len+=value.length;if(len>12000000){await reader.cancel();throw new Error('ข้อมูลใหญ่เกินกำหนด');}chunks.push(value);}
      const doc=new DOMParser().parseFromString(await new Blob(chunks).text(),'application/xml');
      if(doc.querySelector('parsererror'))throw new Error('ข้อมูล Excel ไม่สมบูรณ์');
      return doc;
    }
    const strings=entries.has('xl/sharedStrings.xml')?Array.from((await xml('xl/sharedStrings.xml')).querySelectorAll('si'),s=>s.textContent):[];
    const book=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
    if(wholeSchool){
      const tabs=[];
      for(const tab of book.querySelectorAll('sheet')){
        const name=tab.getAttribute('name').trim();
        if(!/^ม\.?\s*[1-6]\s*ปี\s*\d+/.test(name)&&!/ลาออก|พักการเรียน|จำหน่าย|ย้ายเข้า|แก้ไขชื่อ/.test(name))continue;
        const link=Array.from(rels.querySelectorAll('Relationship')).find(r=>r.getAttribute('Id')===tab.getAttribute('r:id'));
        const path=link.getAttribute('Target');
        const doc=await xml(path.startsWith('/')?path.slice(1):'xl/'+path);
        const rows=[];
        for(const row of doc.querySelectorAll('row')){
          const cells={line:row.getAttribute('r')};
          for(const c of row.querySelectorAll('c')){
            const col=c.getAttribute('r').replace(/[0-9]/g,'');
            if(!/^[A-G]$/.test(col))continue;
            const v=c.querySelector('v')?.textContent??c.querySelector('is')?.textContent??'';
            cells[col]=String(c.getAttribute('t')==='s'?strings[+v]||'':v).trim();
          }
          rows.push(cells);
        }
        tabs.push({name,rows});
      }
      return Registry.parse(tabs);
    }
    const id=book.querySelector('sheet').getAttribute('r:id');
    const path=Array.from(rels.querySelectorAll('Relationship')).find(r=>r.getAttribute('Id')===id).getAttribute('Target');
    const sheet=await xml(path.startsWith('/')?path.slice(1):'xl/'+path);
    const students=[];
    for(const row of sheet.querySelectorAll('row')){
      const values={};
      for(const c of row.querySelectorAll('c')){
        const ref=c.getAttribute('r').replace(/[0-9]/g,'');
        const val=c.querySelector('v')?.textContent??c.querySelector('is')?.textContent??'';
        values[ref]=(c.getAttribute('t')==='s'?strings[+val]:val).trim();
      }
      if(!values.A&&!values.B)continue;
      if(!students.length && /^(เลขที่|no\.?|number)$/i.test(values.A))continue;
      if(!/^[0-9]{1,3}$/.test(values.A)||!+values.A)throw new Error('เลขที่ผิดที่แถว '+row.getAttribute('r'));
      students.push({no:+values.A,name:values.B||''});
    }
    return students;
  }
  async function open(kind) {
    const current=++job,ex=state.activeExam;
    const titles={progress:'ติดตามห้องสอบ',stats:'คุณภาพข้อสอบ',rooms:'ห้องที่กำลังตรวจ',library:'คลังภาพในเครื่อง',history:'ประวัติคะแนน',filter:'ค้นหาชุดสอบ',admin:'จัดการระบบ'};
    $('schoolTitle').textContent=titles[kind];$('schoolError').textContent='';
    body.innerHTML='<div class="loadingRows"></div>';body.onclick=null;
    if(!panel.open)panel.showModal();
    stopOmrCamera();
    try {
      if(kind==='admin'){
        if(STATE.systemConfig?.user!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');
        body.innerHTML='<button class="btn" id="copyBook">สำรองทั้งสมุดคะแนน</button><p id="backupLink"></p><div id="legacyStaff"><h3>บัญชีครู</h3><p>ครูทุกคนใช้ห้องและผลสอบร่วมกัน สามารถอ่านและแก้คะแนนได้ ผู้ดูแลเท่านั้นที่จัดการบัญชี สำรอง กู้คืน และเปลี่ยนการตั้งค่าส่วนกลาง</p><input class="input" id="staffId" placeholder="ชื่อบัญชีภาษาอังกฤษ"><input class="input" id="staffPin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="PIN ใหม่ 6–8 หลัก"><button class="btn" id="addStaff">เพิ่ม / ตั้ง PIN ใหม่</button><div id="staffList"></div></div><h3>ถังขยะข้อสอบ</h3><div id="trashList"></div>';
        $('copyBook').onclick=run(async e=>{
          e.target.disabled=true;
          try{const {url}=await apiTeacher('backupBook');if(job===current)$('backupLink').innerHTML='<a target="_blank" rel="noopener" href="'+esc(url)+'">เปิดสำเนาใน Drive</a>';}
          finally{e.target.disabled=false;}
        });
        $('addStaff').onclick=run(async()=>{
          const name=$('staffId').value.trim();
          if(!name || !confirm('เพิ่มหรือตั้ง PIN ใหม่ให้ '+name+' หรือไม่'))return;
          await apiTeacher('teacherAccount',{name,newPin:$('staffPin').value});open(kind);
        });
        const trash=await apiTeacher('trashOmr');if(job!==current)return;
        $('trashList').innerHTML=trash.map((t,i)=>'<button class="roomLine" data-bin="'+i+'">กู้คืน '+esc(t.label)+' • '+esc(t.date)+'</button>').join('')||'ยังไม่มีรายการ';
        $('trashList').onclick=run(async e=>{
          const t=trash[e.target.dataset.bin];if(!t||!confirm('กู้คืน '+t.label+' เข้า OMR หรือไม่'))return;
          await apiTeacher('restoreOmr',{batch:t.id});Smart.reset();open(kind);
        });
        if(typeof Account!=='undefined'&&Account.active)return;
        const users=await apiTeacher('teacherAccount');if(job!==current)return;
        $('staffList').innerHTML=users.map(name=>'<button class="roomLine" data-name="'+esc(name)+'">ปิดบัญชี '+esc(name)+'</button>').join('');
        $('staffList').onclick=run(async e=>{
          const name=e.target.dataset.name;if(name&&confirm('ปิดบัญชี '+name+' หรือไม่')){await apiTeacher('teacherAccount',{name,remove:true});open(kind);}
        });
        return;
      }
      if(kind==='filter'){
        const fields=['subjectName','academicYear','semester'];
        body.innerHTML=fields.map((f,i)=>'<select class="select" id="filter'+i+'"><option value="">'+['ทุกวิชา','ทุกปี','ทุกภาคเรียน'][i]+'</option>'+[...new Set(state.exams.filter(Smart.matches).map(x=>x[f]).filter(Boolean))].map(option).join('')+'</select>').join('')+'<div id="matches"></div>';
        const refresh=()=>{$('matches').innerHTML=state.exams.map((x,i)=>Smart.matches(x)&&fields.every((f,j)=>!$('filter'+j).value||String(x[f])===$('filter'+j).value)?'<button class="roomLine" data-idx="'+i+'">'+esc(x.title)+' • '+esc(x.subjectName)+' • '+esc(x.semester)+'/'+esc(x.academicYear)+'</button>':'').join('')||'ไม่พบชุดสอบ';};
        body.querySelectorAll('select').forEach(el=>el.onchange=refresh);refresh();
        $('matches').onclick=e=>{const x=state.exams[e.target.dataset.idx];if(x){panel.close();Smart.choose(+e.target.dataset.idx);}};
        return;
      }
      if(!ex?.id)throw new Error('กรุณาบันทึกหรือเลือกชุดสอบก่อน');
      if(kind==='rooms'){
        const sel=$('omrScanRoomSelect');
        body.innerHTML=Array.from(sel.options).filter(o=>o.value).map(o=>'<button class="roomLine" data-room="'+esc(o.value)+'">'+esc(o.textContent)+'</button>').join('')||'เพิ่มห้องสอบในหน้าสแกนก่อน';
        body.onclick=e=>{if(e.target.dataset.room){sel.value=e.target.dataset.room;panel.close();onOmrScanRoomChange();}};
        return;
      }
      if(kind==='library'){
        if(!scope)throw new Error('ต้องเข้าสู่ระบบออนไลน์ด้วยเซิร์ฟเวอร์รุ่นใหม่ก่อน');
        await purge();
        const prefix=keyOf('photo')+'|';
        const keys=(await storage('getAllKeys')).filter(k=>k.startsWith(prefix));
        if(job!==current)return;
        body.innerHTML='<p>ภาพครั้งแรกก่อนแก้คำตอบ • เฉพาะบัญชีนี้ในเบราว์เซอร์นี้ • งานที่ยังไม่บันทึกเก็บอัตโนมัติ 24 ชั่วโมง ล้างข้อมูลหมดอายุเมื่อเปิดระบบ</p><label>เก็บภาพหลังบันทึกครั้งถัดไป<select class="select" id="days"><option value="0">ไม่เก็บ</option><option value="1">1 วัน</option><option value="7">7 วัน</option><option value="30">30 วัน</option></select></label><button class="btn" id="recover">เปิดงานค้าง</button><div id="photos"></div><div id="photo"></div>';
        if(STATE.systemConfig?.user==='admin'&&ex?.id){
          body.insertAdjacentHTML('beforeend','<label>สำเนาภาพใน Drive ของผู้รันเว็บแอป เฉพาะชุดนี้จากเครื่องนี้<select class="select" id="driveDays"><option value="0">ปิด</option><option value="1">1 วัน</option><option value="7">7 วัน</option><option value="30">30 วัน</option></select></label>');
          const key=scope+'drive'+ex.id;
          $('driveDays').value=safeStorageGet(key,'0');
          $('driveDays').onchange=e=>{if(+e.target.value&&!confirm('เก็บภาพหลังบันทึกลง Drive และย้ายภาพหมดอายุลงถังขยะวันละครั้ง?'))e.target.value='0';safeStorageSet(key,e.target.value)};
        }
        $('days').value=safeStorageGet(scope+'days','0');$('days').onchange=e=>safeStorageSet(scope+'days',e.target.value);
        $('recover').onclick=()=>{panel.close();switchOmrSubTab('scan');renderOmrBatchQueue();if(!state.batchQueue.length)showToast('ไม่มีงานค้างในชุดนี้','warning');};
        for(const k of keys){
          const data=await storage('get',k);if(job!==current)return;if(!data)continue;
          const btn=document.createElement('button');btn.className='roomLine';btn.textContent=data.label+' • '+data.score;
          btn.onclick=run(async()=>{
            const d=await storage('get',k);if(job!==current||!d)return;
            $('photo').innerHTML='<p>'+esc(d.label)+'</p><button class="btn">ลบภาพนี้</button><img style="width:100%">';
            $('photo').querySelector('img').src=d.image;
            $('photo').querySelector('button').onclick=run(async()=>{if(confirm('ลบภาพในเครื่องหรือไม่')){await storage('delete',k);open(kind);}});
            $('photo').scrollIntoView();
          });
          $('photos').append(btn);
        }
        return;
      }
      if(kind==='history'){
        const events=await apiTeacher('omrHistory',{examId:ex.id});if(job!==current)return;
        body.innerHTML=events.map(r=>'<p>'+esc(r.date)+' • '+esc(r.user)+' • '+esc(r.event)+'<br>'+esc(r.room)+' เลขที่ '+esc(r.no)+' • '+esc(r.before)+' → '+esc(r.after)+'</p>').join('')||'ยังไม่มีการตรวจซ้ำหรือแก้คะแนนจากเฉลย';
        return;
      }
      const {exam,results}=await apiTeacher('getOmrExamResults',{examId:ex.id,sheetName:'__ALL__'});
      if(job!==current)return;
      if(kind==='stats'){
        body.innerHTML=report(exam,results);
        if($('printAnalysis'))$('printAnalysis').onclick=printReport;
      }else{
        await plans();if(job===current)await progress(exam,results);
      }
    }catch(err){if(job===current){body.querySelector('.loadingRows')?.remove();message(err);}}
  }
  panel.onclose=()=>{if(!panel.open){job++;body.replaceChildren();}};
  let start;
  $('omrBatchListWrap').addEventListener('touchstart',e=>{
    const row=e.target.closest('.omr-batch-row');
    start=row && {row,x:e.touches[0].clientX,y:e.touches[0].clientY,index:Array.from(row.parentElement.children).indexOf(row)};
  },{passive:true});
  $('omrBatchListWrap').addEventListener('touchend',e=>{
    const t=start;start=null;
    if(!t || state.savingBatch || state.isProcessingScan)return;
    const dx=e.changedTouches[0].clientX-t.x,dy=e.changedTouches[0].clientY-t.y;
    if(Math.abs(dx)<72 || Math.abs(dy)>35)return;
    if(dx>0)selectOmrBatchItem(t.index);
    else if(confirm('นำใบนี้ออกจากคิวในเครื่อง คะแนนที่บันทึกแล้วยังคงอยู่')){
      state.batchQueue.splice(t.index,1);state.pendingReview=null;state.activeBatchIndex=-1;
      $('omrReviewCard').classList.add('hidden');renderOmrBatchQueue();
    }
  },{passive:true});
  return {setPlans(id,list){planId=id;plan=list},saveKeyDraft,open,reset,configure,key,commit,draft,editor,pending,switchQueue,invalidateQueue,clearQueue,plans,nameFor,status,analysis,progressRows,readRoster};
})();

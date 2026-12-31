const Smart=(()=>{
 const $=id=>document.getElementById(id),s=OMR_STATE,h=escapeHtml,desk=$('desk'),view=$('viewOmr'),dlg=$('smartSheet');
 let lastScan=null,ready=false,task='overview',data,rooms=[],ticket=0,busy=false,current='',dirty=false;
 const prefix='ห้องสอบ · ',short=x=>x.replace(/^ห้องสอบ · /,'');
 const pref=(key,id)=>'smart3:'+JSON.stringify([STATE.systemConfig?.bookId,STATE.systemConfig?.user,key,id]);
 const flag=(key,id)=>safeStorageGet(pref(key,id),'')==='yes';
 let archive=false;
 const draftKey=()=>pref('writing',[s.activeExamId,current]);
 const btn=(text,fn,c='')=>'<button type="button" class="vbtn '+c+'" onclick="Smart.'+fn+'">'+text+'</button>';
 const title=(text,action='')=>'<div class="vrow"><h2>'+h(text)+'</h2>'+action+'</div>';
 const card=html=>'<div class="vcard">'+html+'</div>';
 const error=e=>showToast(e.message||e,'error');
 const guard=()=>!dirty||confirm('ออกโดยไม่บันทึกคะแนนข้อเขียนที่เพิ่งแก้ไขหรือไม่');
 function modal(name,html){
   dlg.innerHTML=title(name,btn('ปิด','close()'))+html;
   if(!dlg.open)dlg.showModal();
 }
 const wide=matchMedia('(min-width:860px)');
 let currentTab='overview',lastWide=null;
 function renderNav(tab){
   const nav=$('smartNav');if(!nav)return;
   const items=wide.matches?[
     ['overview','หน้าหลัก'],
     ['classroom','ห้องเรียน & คะแนน'],
     ['scan','สแกนรับงาน'],
     ['omr','ศูนย์ข้อสอบ (OMR)'],
     ['analytics','วิเคราะห์สถิติ'],
     ['printqr','พิมพ์ QR สมุด'],
     ['settings','ตั้งค่าระบบ']
   ]:[
     ['overview','หน้าหลัก'],
     ['classroom','ห้องเรียน'],
     ['scan','สแกนงาน'],
     ['omr','ข้อสอบ'],
     ['more','เครื่องมือ','settings',more]
   ];
   nav.setAttribute('aria-label','เมนูหลักครูผู้สอน');
   nav.replaceChildren(...items.map(([key,label,icon,action])=>{
     const b=document.createElement('button');
     const on=key===tab||(key==='more'&&['analytics','settings','printqr'].includes(tab));
     b.dataset.page=key;b.type='button';
     b.className=(!wide.matches&&key==='scan'?'lens ':'')+(on?'chosen':'');
     b.setAttribute('aria-current',on?'page':'false');
     b.innerHTML=(document.querySelector('.nav-btn[data-tab="'+(icon||key)+'"] svg')?.outerHTML||'')+'<span>'+label+'</span>';
     b.onclick=action||(()=>switchTab(key));
     return b
   }))
 }
 function layout(){
   const side=$('sideMenu'),ms=$('modeSwitch'),nav=$('smartNav');
   if(!side||!nav)return;
   const targetParent=wide.matches?side:$('phoneMenu');
   if(nav.parentElement!==targetParent)targetParent.append(nav);
   if(ms&&wide.matches&&ms.parentElement!==side)side.prepend(ms);
   if(lastWide!==wide.matches){lastWide=wide.matches;renderNav(currentTab)}
 }
 wide.addEventListener('change',layout);
 window.addEventListener('resize',layout,{passive:true});
 layout();
 let examPage='home';
 function highlight(page){
   examPage=page;
 }
 function mode(tab){
   currentTab=tab||'overview';
   const exam=currentTab==='omr';
   if(!exam){School.status('');task=currentTab;stopOmrCamera()}
   if(exam&&task==='scan'&&!STATE.currentClass)task='overview';
   $('teacherApp').classList.toggle('examMode',exam);
   if($('modeSwitch')){
     $('modeSwitch').classList.toggle('exam',exam);
     $('modeSwitch').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(exam))));
   }
   safeStorageSet('v3mode',exam?'omr':'overview');
   renderNav(currentTab)
 }
 function more(){
   modal('เครื่องมือและเมนูเพิ่มเติม',
     '<button class="vbtn wide main" onclick="Smart.close();Silver.quick()">เช็กชื่อเข้าเรียน • เกรด • ตารางสอน • ค้นหา</button>'+
     btn('วิเคราะห์สถิติเปรียบเทียบทุกห้อง',"go('analytics')",'wide')+
     btn('พิมพ์สติกเกอร์ QR หน้าสมุด',"go('printqr')",'wide')+
     '<button class="vbtn wide" onclick="Smart.close();Silver.add()">มอบหมายงานหลายห้องพร้อมกัน</button>'+
     btn('จัดการห้องเรียนและรายวิชา','teaching()','wide')+
     btn('เปิด QR เช็คคะแนนขึ้นจอหน้าห้อง','projector()','wide')+
     btn('ตั้งค่าระบบ • ทะเบียน • ผู้ดูแล',"go('settings')",'wide'))
 }
 function panel(work=false){
   if(!work)School.status('');
   dirty=false;view.classList.toggle('working',work);
   if(!work)stopOmrCamera();
   window.scrollTo(0,0);
 }
 let subject=null, catalog=[];
 const presets=[
   {code:'E22102',name:'ภาษาอังกฤษพื้นฐาน',detail:'35 ข้อ · A–D และ A–E · ข้อเขียน 2.5 คะแนน'},
   {code:'E22202',name:'ภาษาอังกฤษอ่าน–เขียน',detail:'30 ข้อ · A–D · ข้อเขียน 10 คะแนน'}
 ];
 function courseOf(e){
   const raw=String(e.courseCode||'').trim().toUpperCase();
   const code=raw.replace(/^อ\.?\s*(22\d{3})$/,'E$1');
   if(code)return code;
   const text=[e.subjectName,e.title].join(' ');
   if(/E22102|basic english|อังกฤษพื้นฐาน/i.test(text))return 'E22102';
   if(/E22202|read(?:ing)?\s*(?:and|&|[-–])\s*writ|อ่าน\s*[-–]?\s*เขียน/i.test(text))return 'E22202';
   return e.subjectName?.trim()||'ยังไม่ระบุวิชา'
 }
 const matches=e=>!!subject&&!!e&&courseOf(e)===subject.code;
 const canLeave=()=>!(busy||s.isProcessingScan||s.savingBatch||s.batchQueue.some(x=>!x.saved)||s.pendingReview&&!s.pendingReview.saved&&s.pendingReview.batchIndex<0);
 function subjects(){
   if(!guard())return;
   if(!canLeave())return showToast('จัดการงานสแกนค้างก่อนเปลี่ยนวิชา','warning');
   subject=null;ticket++;panel();highlight('home');archive=false;
   catalog=presets.slice();
   for(const e of s.exams){
     const code=courseOf(e);
     if(!catalog.some(c=>c.code===code))catalog.push({code,name:e.subjectName||code,detail:'ใช้รูปแบบของชุดสอบเดิม'})
   }
   desk.innerHTML=title('ศูนย์ข้อสอบ & Custom Exam Studio','<div class="vrow">'+btn('✦ ออกแบบข้อสอบอิสระ','studioNew()','main')+btn('＋ เพิ่มวิชา','newSubject()')+'</div>')+'<p>กด “ออกแบบข้อสอบอิสระ” เพื่อสร้างข้อสอบผสมหลายตอน ฝนตัวเลข ข้อสอบชุด A–D ได้ทันที หรือเลือกคลังรายวิชาด้านล่าง</p><div class="courses39">'+catalog.map((c,i)=>{
     const exams=s.exams.filter(e=>courseOf(e)===c.code);
     return '<button class="vcard course39" onclick="Smart.subject('+i+')"><span>'+h(c.code)+'<b>›</b></span><strong>'+h(c.name)+'</strong><small>'+h(c.detail)+'</small><footer>'+exams.length+' ชุดสอบ · ตรวจแล้ว '+exams.reduce((n,e)=>n+(s.resultCounts[e.id]||0),0)+' ใบ</footer></button>'
   }).join('')+'</div>'
 }
 function syncSubjectFromExam(ex){
   if(!ex)return;
   const code=courseOf(ex);
   let idx=catalog.findIndex(c=>c.code===code);
   if(idx<0){
     catalog.push({code,name:ex.subjectName||ex.title||code,detail:'ชุดสอบออกแบบเอง (Custom Studio)'});
     idx=catalog.length-1;
   }
   subject=catalog[idx];
 }
 function studioNew(){
   if(!guard())return;
   if(!canLeave())return showToast('จัดการงานสแกนค้างก่อนสร้างชุดสอบ','warning');
   if(!subject){
     const customCode='CUSTOM';
     let idx=catalog.findIndex(c=>c.code===customCode);
     if(idx<0){catalog.push({code:customCode,name:'ข้อสอบกำหนดเองอิสระ',detail:'Custom Exam Studio'});idx=catalog.length-1;}
     subject=catalog[idx];
   }
   ticket++;panel(true);startCreateNewOmrExam();
   const e=s.activeExam;
   if(subject&&subject.code!=='CUSTOM'){
     Object.assign(e,{subjectName:subject.name,courseCode:subject.code.length<=10?subject.code:'',title:subject.name});
   }
   if(typeof ensureStudioObject==='function'){
     const st=ensureStudioObject(e,true);
     st.enabled=true;
     rebuildQuestionsFromStudioSections(e);
   }
   populateOmrSetupForm(e);renderOmrKeyEditor();updateOmrHeaderSummary();highlight('setup');
   return true;
 }
 function pickSubject(i){
   if(!catalog[i])return;
   subject=catalog[i];archive=false;
   if(!matches(s.activeExam)){School.invalidateQueue();s.sheetPrintMode='master';s.sheetClassData=null;s.sheetSelectedIds=new Set();s.sheetRoom='';s.activeExam=null;s.activeExamId='';s.pendingReview=null;s.lastPreviewCanvas=null;s.subTab='setup';s.results=[];s.extraRooms=[];appendExamRooms()}
   data=null;rooms=[];current='';
   renderOmrExamSelector();home()
 }
 function newSubject(){
   const code=prompt('รหัสวิชา เช่น E23101 หรือ ค22101')?.trim().toUpperCase();
   if(!code)return;
   if(!/^[A-Zก-ฮ0-9.-]{1,10}$/.test(code))return alert('รหัสวิชายาวไม่เกิน 10 ตัวอักษร');
   const key=courseOf({courseCode:code}),i=catalog.findIndex(x=>x.code===key);
   if(i>=0)return pickSubject(i);
   const name=prompt('ชื่อวิชา')?.trim();if(!name)return;
   catalog.push({code:key,name,detail:'Custom Exam Studio'});pickSubject(catalog.length-1)
 }
 function create(){
   if(view.classList.contains('previousApi'))return startCreateNewOmrExam();
   if(!subject)return studioNew();
   if(!canLeave())return showToast('จัดการงานสแกนค้างก่อนสร้างชุดสอบ','warning');
   ticket++;panel(true);startCreateNewOmrExam();
   const e=s.activeExam, basic=subject.code==='E22102', reading=subject.code==='E22202';
   Object.assign(e,{subjectName:subject.code==='CUSTOM'?'':subject.name,courseCode:subject.code!=='CUSTOM'&&subject.code.length<=10?subject.code:'',title:subject.code==='CUSTOM'?'':subject.name});
   if(reading){
     Object.assign(e,{questionCount:30,choiceType:'eng4',choiceCount:4,defaultPoints:1,scaleObjTo:10,hasSubjective:true,subjectiveMax:10});
     if(e.studio)e.studio.sections=[{id:'sec_1',title:'ตอนที่ 1: ปรนัย A–D',topic:'',kind:'choice',choiceType:'eng4',count:30,digits:3,decDigits:0,pts:1}];
   }else if(basic){
     Object.assign(e,{questionCount:35,choiceType:'eng5',choiceCount:5,defaultPoints:0.5,scaleObjTo:17.5,hasSubjective:true,subjectiveMax:2.5});
     if(e.studio)e.studio.sections=[
       {id:'sec_1',title:'ตอนที่ 1: ปรนัย A–D',topic:'',kind:'choice',choiceType:'eng4',count:30,digits:3,decDigits:0,pts:0.5},
       {id:'sec_2',title:'ตอนที่ 2: ปรนัย A–E',topic:'',kind:'choice',choiceType:'eng5',count:5,digits:3,decDigits:0,pts:0.5}
     ];
   }
   if(typeof rebuildQuestionsFromStudioSections==='function')rebuildQuestionsFromStudioSections(e);
   else e.questions=Array.from({length:e.questionCount},()=>({ans:[],pts:e.defaultPoints,free:false}));
   populateOmrSetupForm(e);renderOmrKeyEditor();updateOmrHeaderSummary();highlight('setup');return true
 }
 function work(sub){
   if(!view.classList.contains('previousApi')&&!subject)return subjects();
   if(subject&&!matches(s.activeExam)){if(sub==='setup')return create();home();return showToast('เลือกหรือสร้างชุดสอบในวิชานี้ก่อน','warning')}
   
   if(!guard())return;
   if(!s.activeExamId&&sub!=='setup')return showToast('สร้างและบันทึกชุดสอบก่อน','warning');
   ticket++;panel(true);switchOmrSubTab(sub);highlight(["sheets","key"].includes(s.subTab)?"setup":s.subTab)
 }
 function home(){
   if(view.classList.contains('previousApi'))return work('setup');
   if(!subject)return subjects();
   if(!guard())return;
   ticket++;panel();highlight('home');
   desk.innerHTML=btn('‹ เลือกวิชา','subjects()')+title(subject.name,btn('＋ สร้างชุดสอบ','create()','main'))+
   '<p>'+h(subject.code)+' · '+s.exams.filter(matches).length+' ชุดสอบ</p><div class="vrow">'+btn(archive?'กลับ':'คลัง','archive()')+btn('โหลดใหม่','reload()')+'</div>'+
   '<input class="input" placeholder="ค้นหาชุดข้อสอบ" oninput="Smart.filter(this.value)"><div id="vlist"></div>';
   filter('')
 }
 function filter(q){
   $('vlist').innerHTML=s.exams.map((e,i)=>({e,i})).sort((a,b)=>Number(flag('pin',b.e.id))-Number(flag('pin',a.e.id))).map(({e,i})=>!matches(e)||flag('archive',e.id)!==archive||!e.title.toLowerCase().includes(q.toLowerCase())?'':card(title((flag('pin',e.id)?'★ ':'')+e.title,btn('ตัวเลือก','examMenu('+i+')'))+
    '<p>'+h([e.subjectName,e.academicYear].filter(Boolean).join(' · '))+' · '+e.questionCount+' ข้อ · ตรวจแล้ว '+(s.resultCounts[e.id]||0)+' คน</p>'+btn('กระดาษคำตอบ',"choose("+i+",'sheets')",'wide')+btn('ห้องสอบและตรวจ','choose('+i+')','main wide'))).join('')||card('ยังไม่มีชุดสอบที่ตรงกัน')
 }
 async function enter(){
   if(ready)return;
   ready=true;panel();desk.textContent='กำลังโหลดข้อสอบ…';
   try{
     const cfg=await apiGet('getPortalConfig').catch(()=>null);
     if(cfg&&!cfg.registryVersion){
       view.classList.add('previousApi');panel(true);await initOmrTab();
       showToast('กำลังใช้ระบบเดิม รออัปเดต Apps Script เพื่อเปิดทะเบียน','warning');
       return
     }
     view.classList.remove('previousApi');
     await initOmrTab();home()
   }catch(e){ready=false;desk.innerHTML=card(h(e.message)+btn('ลองใหม่','reload()','wide'));error(e)}
 }
 async function choose(i,edit=false){
   dlg.close(); const ex=s.exams[i];
   if(!matches(ex))return home();
   const request=++ticket;
   if(ex.id!==s.activeExamId&&!canLeave())return showToast('จัดการงานสแกนค้างก่อนเปลี่ยนชุดสอบ','warning');
   if(ex.id!==s.activeExamId)await selectActiveOmrExam(ex.id);
   if(request!==ticket||!matches(ex)||s.activeExamId!==ex.id)return;
   if(edit)work(edit==='sheets'?'sheets':'setup');else await load()
 }
 async function load(after){
   if(!s.activeExamId)return home();
   const t=++ticket,id=s.activeExamId;
   try{
     const next=await apiTeacher('examDesk',{examId:id});
     if(t!==ticket||id!==s.activeExamId)return;
     data=next;rooms=[...new Set([...data.plans.map(x=>x.room),...data.results.map(x=>x.sheetName)])].sort((a,b)=>short(a).localeCompare(short(b),'th',{numeric:true}));
     s.extraRooms=rooms.filter(x=>x.startsWith(prefix));appendExamRooms();
     s.resultCounts[id]=data.results.length;renderOmrExamSelector();updateOmrHeaderSummary();
     School.setPlans(id,data.plans);
     if(after&&rooms.includes(after))scores(rooms.indexOf(after));else draw()
   }catch(e){error(e)}
 }
 const records=r=>data.results.filter(x=>x.sheetName===r).sort((a,b)=>a.no-b.no);
 const plan=r=>data.plans.find(p=>p.room===r);
 const roomKey=x=>short(x).split(" · ")[0].trim().replace(/^ม\.?\s*/,'').replace(/\s*\/\s*/g,'/');
 function teachingRoom(room){
   return STATE.classes.find(c=>c.name===room)?.name||STATE.classes.find(c=>roomKey(c.name)===roomKey(room))?.name
 }
 function syncInfo(room,rows){
   if(!rows.length)return '';
   if(room.startsWith(prefix)||teachingRoom(room)!==room)return '<p>ห้องสอบพิเศษ • เก็บในระบบข้อสอบและส่งออกไฟล์แยกได้</p>';
   const synced=rows.filter(x=>x.syncedToSheet).length;
   return '<p>ชีต '+h(room)+' · เคยซิงก์ '+synced+' / '+rows.length+' คน</p>'+btn('เลือกช่องและซิงก์ Google Sheets','linkSheet('+rooms.indexOf(room)+')','wide')
 }
 async function linkSheet(i){
   if(dirty)return alert('บันทึกข้อเขียนก่อนซิงก์');
   const room=rooms[i],examId=s.activeExamId,rows=records(room);
   if(!room||room.startsWith(prefix)||teachingRoom(room)!==room||!rows.length)return;
   if(new Set(rows.map(x=>+x.no)).size!==rows.length||new Set(rows.map(x=>String(x.studentId))).size!==rows.length)return alert('มีผลซ้ำ กรุณาตรวจสอบก่อนซิงก์');
   modal('ซิงก์ห้อง '+room,'<div id="syncStage">ตรวจสอบรายชื่อในชีต…</div>');
   const stage=$('syncStage');
   try{
     const cd=await apiTeacher('getClassData',{sheetName:room});
     if(!stage.isConnected||s.activeExamId!==examId)return;
     const mismatches=rows.filter(x=> !x.studentId||cd.students.filter(st=>String(st.studentId)===String(x.studentId)||+st.no===+x.no).length!==1||!cd.students.some(st=>String(st.studentId)===String(x.studentId)&&+st.no===+x.no));
     if(mismatches.length){stage.textContent='รหัสหรือเลขที่ไม่ตรงกับชีต กรุณาตรวจเลขที่ '+mismatches.map(x=>x.no).join(', ');return}
     const options=(cd.assignments||[]).filter(x=>!x.isCheckbox).map(x=>'<option value="col_'+Number(x.colIndex)+'">'+h(x.label||x.title)+'</option>').join('');
     stage.innerHTML='จับคู่ครบ '+rows.length+' คน · เลือกช่องรับคะแนนรวม<select class="select" id="syncChoice"><option value="">เลือกช่องปลายทาง</option><option value="midterm">สอบกลางภาค</option><option value="final">สอบปลายภาค</option>'+options+'<option value="new_mid">ช่องตามชื่อข้อสอบ (กลางภาค)</option><option value="new_fin">ช่องตามชื่อข้อสอบ (ปลายภาค)</option></select><button id="checkSync" class="vbtn wide">ดูตัวอย่างก่อนบันทึก</button><div id="syncRows"></div>';
     const choice=$('syncChoice'),check=$('checkSync'),box=$('syncRows');
     choice.onchange=()=>box.replaceChildren();
     check.onclick=async()=>{
       if(!choice.value)return alert('เลือกช่องปลายทางก่อน');
       const syncTarget=parseSyncChoiceValue(choice.value);
       const args={examId,sheetName:room};
       check.disabled=choice.disabled=true;box.textContent='กำลังอ่านคะแนนเดิม…';
       try{
         const {changes}=await apiTeacher('syncOmrExamToClassSheet',{...args,syncTarget:{...syncTarget,preview:true}});
         if(!box.isConnected)return;
         if(changes.length!==rows.length||new Set(changes.map(x=>+x[2])).size!==rows.length||changes.some(([r,,no,,score])=>r!==room||!rows.some(x=>+x.no===+no&&x.totalScore===score)))throw Error('จำนวนคนหรือคะแนนเปลี่ยน กรุณาโหลดห้องใหม่');
         box.innerHTML='<b>'+h(choice.selectedOptions[0].textContent)+' • '+changes.length+' คน</b><div class="registerRows">'+changes.map(([,col,no,old,v])=>'<div class="vrow">'+h(col)+' · เลขที่ '+h(no)+'<b>'+h(old===''?'ว่าง':old)+' → '+h(v)+'</b></div>').join('')+'</div><button id="approveSync" class="vbtn main wide">ยืนยันส่งคะแนนไปชีต '+h(room)+'</button>';
         $('approveSync').onclick=async e=>{
           if(examId!==s.activeExamId||!confirm('ยืนยันเขียนคะแนน '+changes.length+' คนลงชีต '+room+' ช่อง '+choice.selectedOptions[0].textContent+'?'))return;
           choice.disabled=check.disabled=e.currentTarget.disabled=true;
           try{
             const out=await apiTeacher('syncOmrExamToClassSheet',{...args,syncTarget:{...syncTarget,confirmed:changes}});
             invalidateClientAnalytics();s.scanRosterCache.clear();
             if(STATE.currentClass===room)STATE.classData=null;
             if(box.isConnected){dlg.close();showToast('ซิงก์แล้ว '+out.syncedCells+' คน','success');await load(room)}
           }catch(err){box.textContent=err.message;choice.disabled=check.disabled=false}
         };
       }catch(err){box.textContent=err.message}
       finally{choice.disabled=check.disabled=false}
     }
   }catch(err){stage.textContent=err.message}
 }
 function filterRooms(key){
   desk.querySelectorAll('[data-room-status]').forEach(el=>el.hidden=key!=='all'&&el.dataset.roomStatus!==key);
   desk.querySelectorAll('[data-filter-room]').forEach(el=>el.setAttribute('aria-pressed',String(key===el.dataset.filterRoom)));
 }
 async function roster(i){
   const room=rooms[i],examId=s.activeExamId,original=plan(room)||{room,students:[]};
   if(!guard()||!room)return;
   if(STATE.systemConfig?.bookId&&!STATE.systemConfig.examRosterVersion)return alert('กรุณาอัปเดต Code.gs V3.6 ในการปรับใช้เดิม แล้วเข้าสู่ระบบใหม่');
   modal('ตรวจรายชื่อ '+short(room),'<div id="pair36">กำลังเทียบกับทะเบียน…</div>');
   const box=$('pair36');
   try{
     const {preview}=await apiTeacher('examDesk',{examId,room,revision:s.activeExam.updatedMs,op:'rosterPreview'});
     if(!box.isConnected||examId!==s.activeExamId)return;
     if(!preview)throw Error('ต้องอัปเดต Code.gs ในการปรับใช้เดิมก่อน');
     const bad=preview.filter(x=>x.blocked).length;
     box.innerHTML='<p>เทียบจากห้องและเลขที่ · '+preview.length+' คน · มีคะแนน '+preview.filter(x=>x.score!=null).length+' คน</p><div class="registerRows">'+preview.map(x=>'<div class="vrow"><span>'+h(x.no)+' · '+h(x.name||'ไม่พบในทะเบียน')+'<small>'+h(x.old||'')+'</small></span><b>'+ (x.blocked?'ตรวจสอบรหัส / ชื่อ':x.score==null?'ยังไม่มีคะแนน':h(x.score)+' คะแนน')+'</b></div>').join('')+'</div>'+(bad?'<p>พบข้อมูลไม่ตรงกัน '+bad+' คน ยังไม่บันทึกห้องนี้ กรุณาตรวจเลขที่และชื่อก่อน</p>':'<p>เติมชื่อและรหัสจากทะเบียน เก็บคำตอบและคะแนนเดิมทุกใบ</p><button id="pairSave" class="vbtn main wide">ยืนยันรายชื่อ '+h(short(room))+'</button>');
     if(!bad)$('pairSave').onclick=async e=>{
       if(examId!==s.activeExamId||busy)return;
       const b=e.currentTarget;b.disabled=true;
       try{await mutate('rosterApply',{room,original,preview})}finally{b.disabled=false}
     }
   }catch(e){box.textContent=/selection|undefined|ข้อมูลเปลี่ยน/.test(e.message)?'กรุณาอัปเดต Code.gs หรือโหลดห้องใหม่':e.message}
 }
 function draw(){
   panel();highlight('rooms');
   const list=School.progressRows(rooms,data.results,data.plans.filter(p=>p.students.length));
   let pending=0,away=0,total=0;
   for(const r of list){
     const a=absent(r.room);
     if(r.missing)r.missing=r.missing.filter(no=>!a.includes(+no));
     r.left=r.missing?.length??(r.total?Math.max(0,r.total-r.count-a.length):null);
     r.done=r.left===0&&!!r.total;
     pending+=r.left||0;away+=a.length;total+=r.count+a.length+(r.left||0)
   }
   const known=list.every(r=>r.left!==null),count=data.results.length;
   const last=rooms.indexOf(safeStorageGet(pref('resume',s.activeExamId),''));
   const next=last>=0&&!list[last].done?last:list.findIndex(r=>!r.done);
   desk.innerHTML='<div class="vrow">'+btn('‹ ชุดสอบ','home()')+btn('กระดาษคำตอบ',"work('sheets')")+btn('ตั้งค่าสอบ',"work('setup')")+'</div>'+
   '<section class="vcard examHero">'+title(s.activeExam.title,btn('＋ เพิ่มห้อง','add()','main'))+
   '<div class="examMetrics">'+[[rooms.length,'ห้องสอบ'],[count,'ตรวจแล้ว'],[known?pending:'–','รอตรวจ'],[away,'ขาดสอบ']].map(([v,t])=>'<div><strong>'+v+'</strong>'+t+'</div>').join('')+'</div>'+
   (known&&total?'<p>ตรวจแล้ว '+count+' จาก '+total+' คน · '+Math.round(100*count/total)+'%</p><progress style="width:100%" value="'+count+'" max="'+total+'"></progress>':'<p>เพิ่มรายชื่อหรือจำนวนคนเพื่อดูความคืบหน้า</p>')+
   (next>=0?btn((next===last?'สแกนต่อ ':'เริ่มสแกน ')+h(short(rooms[next])),'scan('+next+')','main wide'):'')+'</section>'+
   (count?'<div class="examShare">'+btn('สรุปและส่งออก','summary()')+'<button class="vbtn" onclick="Registry.publish()">ตรวจและเผยแพร่คะแนน</button></div>':'')+
   (rooms.length?'<div class="examFilters">'+[['all','ทุกห้อง'],['waiting','รอตรวจ'],['done','ตรวจครบ']].map(([key,t])=>'<button data-filter-room="'+key+'" aria-pressed="'+(key==='all')+'" onclick="Smart.filterRooms(\''+key+'\')">'+t+'</button>').join('')+'</div>':'')+
   list.map(({room,count,total,done,left},i)=>'<section data-room-status="'+(done?'done':'waiting')+'">'+card('<div class="vrow"><button class="roomName" onclick="Smart.scores('+i+')"><b>'+h(short(room))+'</b><small>'+count+(total?' / '+total:'')+' คน · '+(done?'ตรวจครบ':left==null?'ไม่ทราบจำนวน':'เหลือ '+left+' คน')+(absent(room).length?' · ขาด '+absent(room).length:'')+'</small></button>'+btn('สแกน','scan('+i+')','main')+btn('จัดการ','manage('+i+')')+'</div>'+
   (total?'<progress max="'+total+'" value="'+count+'"></progress>':'')+
   (room.startsWith(prefix)?btn('ตรวจและเติมชื่อจากทะเบียน','roster('+i+')','wide'):syncInfo(room,records(room))))+'</section>').join('')+
   '<details class="vcard tools"><summary>เครื่องมือห้องสอบและรายงาน</summary><div class="vrow">'+btn('รายชื่อ / Excel',"tool('progress')")+btn('วิเคราะห์ / PDF',"tool('stats')")+(data.lastMove?btn('ย้อนการย้ายล่าสุด','undo()'):'')+btn('คลังภาพ',"tool('library')")+btn('ผลสอบ / ซิงก์',"work('results')")+'</div></details>'
 }
 function add(){
   if(view.classList.contains('previousApi'))return addExamRoom(document.querySelector('#omrSub_scan .field button'));
   if(!s.activeExamId)return showToast('บันทึกชุดสอบก่อน','warning');
   modal('เพิ่มห้องสอบ','<button class="vbtn main wide" onclick="Registry.pick()">เลือกจากทะเบียนทั้งโรงเรียน</button><p>เลือกห้องที่สอน หรือพิมพ์ชื่อห้องสอบพิเศษ คั่นหลายห้องด้วยจุลภาค</p><select id="classPick" class="select"><option value="">เพิ่มห้องพิเศษ</option>'+STATE.classes.map((c,i)=>'<option value="'+i+'">'+h(c.name)+'</option>').join('')+'</select><input id="newRooms" class="input" placeholder="2/5, 2/6 หรือ ม.2/1-15"><input class="input" type="number" id="size" placeholder="จำนวนคนต่อห้อง (เว้นว่างได้)">'+btn('เพิ่มห้อง','addNow()','main wide')+'<p>หรือคัดลอกห้องและรายชื่อ ไม่รวมคะแนน</p><select class="select" id="fromExam">'+s.exams.map((e,i)=>!matches(e)||e.id===s.activeExamId?'':'<option value="'+i+'">'+h(e.title)+'</option>').join('')+'</select>'+btn('คัดลอกห้องที่ยังไม่มี','copyRooms()'))
 }
 function addNow(){
   const c=STATE.classes[$('classPick').value],n=+$('size').value;
   if(!Number.isInteger(n)||n<0||n>999)return alert('จำนวนไม่ถูกต้อง');
   const names=$('newRooms').value.split(/[,\n]/).map(x=>x.trim()).filter(Boolean).flatMap(name=>{
     const m=name.match(/^(.+\/)(\d+)-(\d+)$/);
     if(!m)return [name];
     const count=+m[3]-m[2]+1;
     return count>0&&count<=40?Array.from({length:count},(_,i)=>m[1]+(+m[2]+i)):[];
   });
   const arr=c?[{room:c.name,students:(c.rollNumbers||[]).map(no=>({no}))}]:names.map(x=>({room:prefix+x,students:Array.from({length:n},(_,i)=>({no:i+1}))}));
   if(!arr.length)return alert('ระบุห้อง');
   useRegistry(arr)
 }
 function manage(i){
   if(!guard())return;current=rooms[i];modal(short(current),btn('ดูคะแนนและจัดการรายคน','scores('+i+')')+btn('ขาดสอบ / สอบชดเชย','attendance()')+btn('แก้รายชื่อ / จำนวน / Excel',"tool('progress')")+
   (current.startsWith(prefix)?btn('เปลี่ยนชื่อห้อง',"change('rename')"):'')+
   (records(current).length?btn('ย้ายคะแนนทั้งห้อง',"change('move')")+btn('ล้างคะแนน เก็บห้องไว้',"change('clear')",'danger'):'')+
   btn('ลบห้องพร้อมผลตรวจ',"change('remove')",'danger'))
 }
 function photos(x){
   const found=(data.photos||[]).filter(p=>x.scan&&p.scan===x.scan).pop();
   return found?'<a rel="noopener" target="_blank" href="https://drive.google.com/open?id='+encodeURIComponent(found.file)+'">ภาพเดิม</a>':''
 }
 function cacheWritten(){
   const fields=[...desk.querySelectorAll('.written')];
   if(fields.length)safeStorageSet(draftKey(),JSON.stringify({expires:Date.now()+86400000,values:fields.map(x=>x.value),revisions:records(current).map(x=>x.revision)}))
 }
 function scores(i){
   dlg.close();current=rooms[i];panel();highlight("rooms");
   const written=s.activeExam.hasSubjective,rows=records(current);
   desk.innerHTML=title('คะแนน '+short(current),btn('จัดการ','manage('+i+')'))+btn('‹ ห้องสอบ','rooms()')+
   '<p>'+h(s.activeExam.title)+' · '+rows.length+' คน · แตะเลขที่เพื่อทบทวนคำตอบ</p>'+
   syncInfo(current,rows)+(rows.length?card('<div class="vscore"><input type="checkbox" onchange="Smart.all(this.checked)"><b>เลขที่ / ชื่อ</b><b>ปรนัย</b><b>เขียน</b><b>รวม</b></div>'+rows.map((x,j)=>'<div class="vscore"><input type="checkbox" class="pick"><span>'+btn(h(x.no),'review('+j+')')+'<small>'+h(x.fullName)+'</small>'+photos(x)+'</span>'+h(x.objScore)+(written?'<input type="number" class="written" step=".01" min="0" max="'+x.maxSubjScore+'" value="'+(x.writtenSet===false?'':x.subjScore)+'" oninput="Smart.calc(this,'+j+')">':'<span>–</span>')+'<b>'+x.totalScore+'</b></div>').join(''))+
   (written?btn('บันทึกข้อเขียนทั้งหมด','written()','main wide'):'')+
   '<details class="vcard tools"><summary>จัดการนักเรียนที่เลือก</summary><div class="vrow">'+btn('ย้ายที่เลือก',"change('move',true)")+btn('ลบที่เลือก',"change('delete',true)",'danger')+'</div></details>'+btn('สรุปก่อนส่งออก','summary()','wide'):'')+btn('สแกนห้องนี้','scan('+i+')','wide');
   if(written){
     let draft;try{draft=JSON.parse(safeStorageGet(draftKey(),'null'))}catch{safeStorageRemove(draftKey())}
     if(Array.isArray(draft?.values)&&draft.values.length===rows.length&&draft.expires>Date.now()&&JSON.stringify(draft.revisions)===JSON.stringify(rows.map(x=>x.revision))&&confirm('เปิดคะแนนข้อเขียนที่ยังไม่ได้บันทึกในเครื่องนี้?')){
       desk.querySelectorAll('.written').forEach((x,i)=>x.value=draft.values[i]);
       desk.querySelectorAll('.written').forEach(x=>x.dispatchEvent(new Event('input')))
     }else if(draft)safeStorageRemove(draftKey())
   }
 }
 const selection=r=>({sid:r.studentId,rev:r.revision});
 function change(op,pick=false){
   if(!guard())return;
   const rows=records(current).filter((x,i)=>!pick||desk.querySelectorAll('.pick')[i].checked);
   if(!rows.length&&op!=='remove'&&op!=='rename')return alert('เลือกนักเรียนก่อน');
   const sel=rows.map(selection);
   if(op==='move'){
     const dests=rooms.map((x,i)=>x===current?'':'<option value="'+i+'">'+h(x)+'</option>').join('');
     if(!dests)return alert('เพิ่มห้องปลายทางก่อน');
     modal('ย้าย '+rows.length+' คน จาก '+short(current),'<p>จับคู่ด้วยเลขที่และใช้ชื่อของห้องปลายทาง หากซ้ำจะหยุดทั้งชุด</p><select id="dest" class="select">'+dests+'</select>'+(sel.length===1?'<input id="destNo" class="input" placeholder="เลขที่ใหม่ (เว้นว่างเพื่อใช้เลขที่เดิม)">':'')+'<button class="vbtn main" id="moveNow">ยืนยันย้ายคะแนน</button>');
     $('moveNow').onclick=()=>{if(sel.length===1)sel[0].no=$('destNo').value.trim();mutate(op,{dest:rooms[$('dest').value],selection:sel})};return
   }
   if(op==='rename'){
     const name=prompt('ชื่อใหม่',short(current))?.trim();
     if(name)mutate(op,{dest:prefix+name,selection:sel});return
   }
   if(confirm(({remove:'ลบห้องพร้อมคะแนน',clear:'ล้างคะแนนทั้งห้อง',delete:'ลบคะแนนที่เลือก'})[op]+' '+current+' จำนวน '+rows.length+' คน? ผู้ดูแลกู้คืนได้ในถังขยะ'))mutate(op,{selection:sel})
 }
 async function mutate(op,args){
   if(busy)return;
   if(dirty&&op!=='written')return alert('กรุณาบันทึกคะแนนข้อเขียนก่อนทำรายการ');
   if(s.isProcessingScan||s.savingBatch||s.batchQueue.some(x=>!x.saved&&x.found&&x.identity.sheetName===current))return alert('บันทึกหรือล้างงานค้างในห้องนี้ก่อน');
   busy=true;
   try{
     const id=s.activeExamId;
     await apiTeacher('examDesk',{examId:id,revision:s.activeExam.updatedMs,room:current,plan:plan(current),op,...args});
     if(id!==s.activeExamId)return;
     if(op==='written')safeStorageRemove(draftKey());
     dlg.close();dirty=false;showToast('บันทึกแล้ว','success');await load(['written','delete','edit','answers'].includes(op)?current:null)
   }catch(e){alert(e.message)}finally{busy=false}
 }
 desk.addEventListener('keydown',e=>{
   if(e.key==='Enter'&&e.target.matches('.written')){
     const fields=[...desk.querySelectorAll('.written')];
     fields[fields.indexOf(e.target)+1]?.focus();
   }
 });
 desk.addEventListener('paste',e=>{
   if(!e.target.matches('.written'))return;
   const vals=e.clipboardData.getData('text').trim().split(/\r?\n/);
   if(vals.length<2)return;
   e.preventDefault();
   const fields=[...desk.querySelectorAll('.written')],start=fields.indexOf(e.target);
   if(start+vals.length>fields.length||vals.some(v=>!Number.isFinite(+v)||+v<0||+v>+e.target.max))return alert('ตรวจจำนวนแถวและคะแนนเต็ม');
   vals.forEach((v,i)=>{fields[start+i].value=v.trim();fields[start+i].dispatchEvent(new Event('input'))});
 });
 function written(){
   const inputs=[...desk.querySelectorAll('.written')];
   if(inputs.some(x=>!x.reportValidity()))return;
   mutate('written',{selection:records(current).map((r,i)=>({...selection(r),value:inputs[i].value}))})
 }
 function summary(){
   if(dirty)return alert("บันทึกข้อเขียนก่อนส่งออก");
   const eligible=rooms.filter(x=>records(x).length);
   modal('สรุปก่อนส่งออก',btn('เลือกทุกห้องที่มีคะแนน','selectExport(false)')+btn('เฉพาะห้องครบ','selectExport(true)')+eligible.map(r=>'<label class="vrow"><input class="exportRoom" checked type="checkbox">'+h(short(r))+'<b>'+records(r).length+' คน</b></label>').join('')+'<p id="sum"></p><p>แยกแท็บรายห้อง • '+(STATE.systemConfig?.examRosterVersion?'ระบุขาดสอบเฉพาะคนที่ครูบันทึกไว้ ที่เหลือแสดงรอตรวจตามรายชื่อที่มี':'อัปเดต Code.gs V3.6 ก่อนเพื่อรวมผู้ขาดสอบและรอตรวจ')+'</p><label><input id="refreshFile" type="checkbox"> อัปเดตไฟล์ล่าสุดเฉพาะช่องจำนวนข้อและผลถูกผิด โดยเก็บชื่อและข้อเขียนเดิม (รายชื่อต้องตรงกัน)</label><button class="vbtn main" id="exportNow">ส่งออกคะแนน</button><div id="reportUrl"></div>');
   const selected=()=>eligible.filter((r,i)=>dlg.querySelectorAll('.exportRoom')[i].checked);
   function count(){const arr=selected();$('sum').textContent=arr.length+' ห้อง · '+arr.reduce((a,r)=>a+records(r).length,0)+' คน';$('exportNow').disabled=!arr.length}
   dlg.querySelectorAll('input').forEach(x=>x.onchange=count);count();
   $('exportNow').onclick=async e=>{
     const button=e.currentTarget,link=$('reportUrl'),selectedRooms=selected();
     button.disabled=true;
     try{
       const summary=[...data.results.reduce((m,x)=>m.set(x.sheetName,1+(m.get(x.sheetName)||0)),new Map())].map(([room,count])=>({room,count}));
       const res=await apiTeacher('createOmrReport',{examId:s.activeExamId,sheetName:'__ALL__',refresh:$('refreshFile').checked,selectedRooms,summary:summary.filter(x=>selectedRooms.includes(x.room)).map(x=>({...x,count:records(x.room).length}))});
       link.innerHTML='<a target="_blank" rel="noopener" href="'+h(res.url)+'">เปิด Google Sheets ↗</a>'
     }catch(e){link.textContent=e.message}finally{button.disabled=false}
   }
 }
 function absent(r){return (plan(r)?.absent||[]).map(Number).filter(n=>!records(r).some(x=>+x.no===n))}
 function review(j){
   if(!guard())return;
   const rec=records(current)[j],ex=s.activeExam,labels=getChoiceLabels(ex.choiceType);
   const answers=Array.from({length:ex.questionCount},(_,i)=>{
     const v=rec.answers[i];return Array.isArray(v)?v.slice():Number.isInteger(v)&&v>=0?[v]:[]
   });
   modal('เลขที่ '+rec.no+' • '+rec.fullName,photos(rec)+(current.startsWith(prefix)?btn('แก้เลขที่และชื่อ','edit('+j+')'):'')+
     '<p>แตะตัวเลือกเพื่อเพิ่มหรือเอาคำตอบออก</p><div id="correctGrid"></div><button class="vbtn main" id="saveAnswers"></button>');
   function render(){
     $('correctGrid').innerHTML=answers.map((a,i)=>'<div class="vrow"><b>'+(i+1)+'</b>'+(basic35(ex)&&i<30?labels.slice(0,4):labels).map((l,c)=>'<button data-q="'+i+'" data-c="'+c+'" class="vbtn '+(a.includes(c)?'main':'')+'">'+h(l)+'</button>').join('')+'</div>').join('');
     $('saveAnswers').textContent='บันทึกคะแนน '+rec.totalScore+' → '+scoreReview(ex,answers,rec.subjScore).totalScore;
   }
   render();
   $('correctGrid').onclick=e=>{
     const b=e.target.closest('button');if(!b)return;
     const a=answers[+b.dataset.q],c=+b.dataset.c;
     if(a.includes(c))a.splice(a.indexOf(c),1);else a.push(c);
     render()
   };
   $('saveAnswers').onclick=()=>{if(confirm('ยืนยันแก้คำตอบเลขที่ '+rec.no+' ?'))mutate('answers',{selection:[{...selection(rec),answers}]})}
 }
 function edit(j){
   if(!guard())return;
   const x=records(current)[j];
   const no=prompt('เลขที่',x.no);if(!no)return;
   const name=prompt('ชื่อ-สกุล',x.fullName);if(name==null)return;
   mutate('edit',{selection:[{...selection(x),name,no}]})
 }
 function attendance(){
   const value=prompt('เลขที่ขาดสอบ คั่นด้วยจุลภาค ลบออกเมื่อมาสอบชดเชย',absent(current).join(', '));
   if(value!=null)mutate('absence',{absent:[...new Set(value.split(/[,\s]+/).filter(Boolean).map(Number))]})
 }
 async function copyRooms(){
   const ex=s.exams[$('fromExam').value];if(!ex)return alert('ไม่พบชุดสอบอื่น');
   try{
     const d=await apiTeacher('examDesk',{examId:ex.id});
     const all=[...new Set([...d.plans.map(p=>p.room),...d.results.map(r=>r.sheetName)])].filter(x=>!rooms.includes(x));
     if(!all.length)return alert('ไม่มีห้องให้เพิ่ม');
     if(confirm('เพิ่ม '+all.join(', ')+' ?'))useRegistry(all.map(room=>({room,students:d.plans.find(x=>x.room===room)?.students||[]})))
   }catch(e){error(e)}
 }
 async function undoScan(){
   const r=lastScan;
   if(!r||s.activeExamId!==r.examId||busy||s.isProcessingScan||s.savingBatch)return;
   if(!confirm('ย้ายผลล่าสุด '+r.sheetName+' เลขที่ '+r.no+' ไปถังขยะ? คะแนนที่เคยซิงก์ไปห้องสอนจะยังอยู่'))return;
   try{
     await apiTeacher('examDesk',{op:'delete',examId:r.examId,room:r.sheetName,revision:s.activeExam.updatedMs,selection:[{sid:r.studentId,rev:r.version}]});
     remember(null);await load()
   }catch(e){error(e)}
 }
 function remember(r){
   lastScan=r;
   $('undoScan').hidden=!r;
 }
 function useRegistry(incoming){
   const unique=new Set(rooms.map(roomKey));
   for(const x of incoming){
     const key=roomKey(x.room);
     if(unique.has(key))return alert('มีห้อง '+key+' แล้ว กรุณาใช้ห้องเดิม');
     unique.add(key);
     const linked=teachingRoom(x.room);
     if(linked&&linked!==x.room){
       if(STATE.classes.filter(c=>roomKey(c.name)===key).length>1)return alert("กรุณาเลือกวิชาจากทะเบียนสำหรับ "+key);
       if(!confirm('พบชีตห้องสอน '+linked+' ใช้รายชื่อห้องนี้เพื่อซิงก์คะแนนได้ภายหลัง?'))return;
       x.room=linked;
       x.students=(STATE.classes.find(c=>c.name===linked)?.rollNumbers||[]).map(no=>({no}))
     }
   }
   return mutate('add',{rooms:incoming})
 }
 return {canLeave,confirmLeave:guard,subjects,subject:pickSubject,newSubject,matches,activeSubject:()=>subject,projector(){dlg.close();openProjectorQrModal()},roster,filterRooms,highlight,teaching(){dlg.close();Registry.teaching()},go(tab){dlg.close();switchTab(tab)},useRegistry,linkSheet,undoScan,remember,review,copyRooms,selectExport(complete){
   const list=School.progressRows(rooms.filter(r=>records(r).length),data.results,data.plans);
   dlg.querySelectorAll('.exportRoom').forEach((el,i)=>{const r=list[i];el.checked=!complete||!!r.total&&r.count+absent(r.room).length===r.total&&!r.missing?.some(no=>!absent(r.room).includes(+no));el.onchange()})
 },edit,attendance,undo(){if(confirm('ย้อนการย้ายคะแนนล่าสุดของชุดสอบนี้?'))mutate('undoMove',{batch:data.lastMove})},archive(){archive=!archive;home()},mark(k,i){const id=s.exams[i].id;safeStorageSet(pref(k,id),flag(k,id)?'':'yes');dlg.close();home()},enter,mode,home,filter,choose,work,add,addNow,manage,change,scores,summary,written,
 reset(){subject=null;catalog=[];$('registryPanel').close();remember(null);ready=false;examPage='home';archive=false;current='';ticket++;dirty=false;dlg.close();desk.replaceChildren();data=null;rooms=[];task='overview'},
 close(){dlg.close()},rooms(){if(!matches(s.activeExam)&&!view.classList.contains('previousApi'))return home();if(view.classList.contains('previousApi'))return School.open('progress');if(!s.activeExamId)return showToast('เลือกชุดสอบก่อนเปิดห้องสอบ','warning');if(guard())load()},reload(){if(!guard()||!canLeave())return;ready=false;enter()},
 toggle(exam){if(exam===(STATE.tab==='omr'))return;switchTab(exam?'omr':task)},
 async tool(k){dlg.close();await School.open(k);if(k==='progress'&&$('planRoom')&&rooms.includes(current))$('planRoom').value=current},
 scan(i){if(dirty)return alert('บันทึกข้อเขียนก่อนสแกน');$('omrScanRoomSelect').value=rooms[i];if(!$('omrScanRoomSelect').value)return alert('โหลดข้อมูลห้องอีกครั้ง');safeStorageSet(pref('resume',s.activeExamId),rooms[i]);work('scan')},
 all(v){desk.querySelectorAll('.pick').forEach(x=>x.checked=v)},
 calc(el,j){dirty=true;cacheWritten();const rec=records(current)[j];el.nextElementSibling.textContent=el.validity.valid?scoreReview(s.activeExam,rec.answers,+el.value,rec.examSet).totalScore.toFixed(2):'!'},
 examMenu(i){modal(s.exams[i].title,btn(flag('pin',s.exams[i].id)?'ถอนหมุด':'ปักหมุดในเครื่องนี้',"mark('pin',"+i+")")+btn(archive?'นำออกจากคลัง':'เก็บเข้าคลังในเครื่องนี้',"mark('archive',"+i+")")+btn('แก้ไข / เฉลย / พิมพ์','choose('+i+',true)')+btn('ทำสำเนา','copy('+i+')')+btn('ลบชุดสอบ','remove('+i+')','danger'))},
 create,studioNew,syncSubjectFromExam,
 copy(i){dlg.close();const e=JSON.parse(JSON.stringify(s.exams[i]));if(!this.create())return;Object.assign(s.activeExam,e,{id:'',title:e.title+' (สำเนา)',updatedMs:0});populateOmrSetupForm(s.activeExam);renderOmrKeyEditor()},
 async remove(i){dlg.close();await selectActiveOmrExam(s.exams[i].id);if(s.activeExamId===s.exams[i].id){await confirmDeleteOmrExam();home()}}
 }
})();

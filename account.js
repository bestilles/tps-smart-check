const Account=(()=>{
 const $=id=>document.getElementById(id),el=$('account41'),dialog=$('admin41'),esc=t=>escapeHtml(String(t??''))
 let active=false,busy=false,session=null,mode='login',challenge='',generation=0,configReady=null
 function setAuth41(on){
   active=Boolean(on)
   document.documentElement.classList.toggle('auth41',active)
   if(active)safeStorageSet('tps_auth41','1');else safeStorageRemove('tps_auth41')
 }
 function readSavedDevice(){
   try{
     const raw=safeStorageGet('device41','')||safeSessionGet('device41','')
     if(!raw)return null
     const parsed=JSON.parse(raw)
     return (parsed&&parsed.token&&parsed.exp>Date.now())?parsed:null
   }catch(_){return null}
 }
 function syncRoleCardBadge(){
   const saved=readSavedDevice()
   const isSavedTeacher=Boolean(saved&&saved.role==='teacher')
   const b=$('teacherSavedBadge'),desc=$('teacherRoleDesc')
   if(b)b.classList.toggle('hidden',!isSavedTeacher)
   if(desc)desc.textContent=isSavedTeacher
     ?'เข้าใช้งานได้ทันที (จำบัญชีเครื่องนี้ไว้แล้ว)'
     :'เข้าสู่ระบบเพื่อตรวจงาน ตรวจข้อสอบ และจัดการห้องเรียน'
 }
 function forget(){
   Hub5.reset()
   generation++;session=null;document.documentElement.classList.remove('studentSession')
   safeStorageRemove('device41');safeSessionRemove('device41');safeSessionRemove('tps_in_teacher_tab');clearTeacherSession()
   STATE.lastStudentReport=null;$('studentResultArea').replaceChildren()
   syncRoleCardBadge()
 }
 function exit(){
   Hub5.reset()
   if(session?.role==='student'){
     const token=session.token;session=null;safeStorageRemove('student51')
     $('studentResultArea').replaceChildren();STATE.lastStudentReport=null
     document.documentElement.classList.remove('studentSession')
     revokeTokenQuietly(token);backToRoles();return
   }
   const old=session?.token||STATE.token
   forget();STATE.token='';STATE.systemConfig=null;STATE.classData=null;STATE.currentClass='';STATE.logs=[];STATE.classes=[]
   if(old)revokeTokenQuietly(old)
   if(dialog.open)dialog.close()
   Smart.reset();School.reset();hideAllScreens()
   // Clear rendered data, modal state and pending listeners on a shared device.
   location.reload()
 }
 function status(s){$('aMsg').textContent=s}
 function studentLogin51(id='',activate=false,info=''){
   hideAllScreens()
   $('studentResultArea').replaceChildren();STATE.lastStudentReport=null
   el.classList.add('student51')
   el.classList.remove('hidden')
   $('aTitle').textContent=activate?'ตั้งรหัสผ่านนักเรียน':'เข้าสู่ระบบนักเรียน'
   $('aHelp').textContent=activate?'ขอรหัสเปิดใช้งานส่วนตัวจากครู รหัสนี้ใช้ได้ครั้งเดียว':'ครั้งแรกใช้รหัสนักเรียน 5 หลักทั้งสองช่อง แล้วใช้รหัสจากครูเพื่อตั้งรหัสผ่านใหม่'
   $('aFields').innerHTML='<label>ชื่อผู้ใช้ · รหัสนักเรียน<input class=input id=sid51 inputmode=numeric pattern="[0-9]{5}" maxlength=5 required autocomplete=username></label>'+
     (activate?'<label>รหัสเปิดใช้งานจากครู<input class=input id=code51 autocomplete=one-time-code required></label><label>รหัสผ่านใหม่ · อย่างน้อย 12 ตัวอักษร<input class=input type=password id=new51 minlength=12 maxlength=72 required autocomplete=new-password></label><label>ยืนยันรหัสผ่านใหม่<input class=input type=password id=confirm51 required autocomplete=new-password></label>':
     '<label>รหัสผ่าน<input class=input type=password id=pass51 maxlength=72 required autocomplete=current-password></label><label><input type=checkbox id=remember51> จำเครื่องส่วนตัว 30 วัน</label>')+
     '<button class="btn btn-primary btn-block" type=submit>'+(activate?'บันทึกรหัสผ่านใหม่':'เข้าสู่ระบบ')+'</button>'
   $('sid51').value=id
   $('aToggle').textContent=activate?'กลับไปเข้าสู่ระบบ':'มีรหัสเปิดใช้งาน / ลืมรหัสผ่าน'
   $('aToggle').onclick=()=>{if(!busy)studentLogin51($('sid51').value,!activate,activate?'':'หากลืมรหัสผ่าน ให้ยืนยันตัวตนกับผู้ดูแลเพื่อขอรหัสใหม่')}
   $('aForm').onsubmit=async e=>{
     e.preventDefault()
     if(busy)return
     const login=$('sid51').value.trim(),password=activate?login:$('pass51').value
     if(!/^\d{5}$/.test(login))return status('กรอกรหัสนักเรียน 5 หลัก')
     if(!activate&&password===login)return studentLogin51(login,true)
     if(activate&&$('new51').value!==$('confirm51').value)return status('รหัสผ่านทั้งสองช่องไม่ตรงกัน')
     wait(true);status('กำลังตรวจสอบ…')
     try{
       if(activate){
         await apiPost('activate51',{login,password,code:$('code51').value.trim(),newPassword:$('new51').value})
         studentLogin51(login,false,'ตั้งรหัสผ่านแล้ว กรุณาเข้าสู่ระบบด้วยรหัสใหม่')
       }else{
         const remember=$('remember51').checked
         const result=await apiPost('login41',{login,password,remember})
         if(result.role!=='student')throw Error('ตรวจสอบรหัสนักเรียน')
         $('pass51').value=''
         await enter(result)
         if(session===result&&remember)safeStorageSet('student51',JSON.stringify(result))
       }
     }catch(e){session=null;document.documentElement.classList.remove('studentSession');status(e.message)}
     finally{wait(false)}
   }
   status(info);window.scrollTo(0,0)
 }
 async function studentGate(){
   const config=await (configReady||loadAuthConfig())
   if(!config){configReady=null;backToRoles();showToast('โหลดข้อมูลเข้าสู่ระบบไม่ได้ ลองอีกครั้ง','warning');return true}
   if(config.studentAuth!==51)return false
   setAuth41(true)
   safeStorageRemove('tps_student_saved')
   let saved
   try{saved=JSON.parse(safeStorageGet('student51','null'))}catch{}
   if(saved?.role==='student'&&saved.exp>Date.now()){
     try{await enter(saved);return true}catch{session=null;safeStorageRemove('student51');document.documentElement.classList.remove('studentSession')}
   }
   studentLogin51()
   return true
 }
 function draw(m,info=''){
   el.classList.remove('student51');$('aForm').onsubmit=submit
   mode=m;challenge=''
   const signup=m==='register',reset=m==='reset',login=m==='login'
   $('aTitle').textContent=signup?'สร้างบัญชีครูผู้สอน':reset?'ตั้งรหัสผ่านใหม่':'เข้าสู่ระบบครูผู้สอน'
   $('aHelp').textContent=signup?'ใช้รหัสเชิญส่วนตัวจากผู้ดูแลระบบ ยืนยันอีเมลเพื่อกู้คืนบัญชีได้ในภายหลัง':reset?'รับรหัสที่อีเมลที่ยืนยันไว้ มีอายุ 10 นาที':'กรอกชื่อผู้ใช้และรหัสผ่าน (ระบบจะจำเครื่องนี้ไว้ให้เข้าครั้งหน้าได้ทันที)'
   const field=(id,label,auto='off',type='text',required=true)=>'<label>'+label+'<input class="input" id="'+id+'" type="'+type+'" autocomplete="'+auto+'" '+(required?'required':'')+'></label>'
   $('aFields').innerHTML=(signup?field('aName','ชื่อ–นามสกุลที่แสดง','name')+field('aInvite','รหัสเชิญครั้งเดียว')+field('aEmail','อีเมล','email','email')+field('aUser','ชื่อผู้ใช้ · เริ่มด้วยตัวอักษรอังกฤษ 3–32 ตัว','username')+field('aPhone','เบอร์โทรสำหรับเข้าสู่ระบบ (ถ้ามี)','tel','tel',false):field('aLogin','ชื่อผู้ใช้ อีเมล หรือเบอร์โทร','username'))+
     (login?'':'<button type="button" id="send41" class="vbtn" onclick="Account.send()">ส่งรหัสยืนยันทางอีเมล</button>'+field('aCode',window.hubVersion5?'รหัสยืนยัน 6 หลักจากอีเมล':'รหัสยืนยันจากอีเมล','one-time-code'))+
     field('aPass',login?'รหัสผ่าน':'รหัสผ่านใหม่ • อย่างน้อย 12 ตัวอักษร',login?'current-password':'new-password','password')+
     (login?'<div class="aLinks"><label><input type="checkbox" id="aRemember" checked> จำเครื่องนี้ 30 วัน (ไม่ต้องกรอกใหม่)</label><button type="button" onclick="Account.draw(\'reset\')">ลืมรหัสผ่าน?</button></div>':'')+
     '<button class="btn btn-primary btn-block" type="submit">'+(login?'เข้าสู่ระบบ':signup?'สร้างบัญชี':'บันทึกรหัสผ่านใหม่')+'</button>'
   $('aToggle').textContent=login?'มีรหัสเชิญ? สร้างบัญชีครู':'กลับไปเข้าสู่ระบบ'
   $('aToggle').onclick=()=>{if(!busy)draw(login?'register':'login')}
   if(signup){$('aName').maxLength=90;if(!window.hubVersion5)$('aHelp').textContent='การสมัครพร้อมชื่อครูจะเปิดเมื่อผู้ดูแลอัปเดต Code.gs V5 บัญชีเดิมยังเข้าสู่ระบบได้'}
   if($('aCode')){ $('aCode').inputMode=window.hubVersion5?'numeric':'text';$('aCode').maxLength=window.hubVersion5?6:10 }
   status(info)
 }
 function form(){const val=id=>$(id)?.value.trim()||'';return {email:val('aEmail'),login:val('aLogin'),invite:val('aInvite')}}
 function wait(v){busy=v;el.querySelectorAll('button,input').forEach(x=>x.disabled=v)}
 async function send(){
   if(busy)return
   const b=form()
   if(mode==='register'&&!window.hubVersion5)return status('กรุณาอัปเดต Apps Script V5 ก่อนสมัคร')
   if(mode==='register'&&!$('aName').value.trim())return status('กรุณากรอกชื่อที่แสดง')
   if(mode==='register'?(!b.invite||!b.email||!$('aEmail').checkValidity()):!b.login)return status('กรุณากรอกข้อมูลสำหรับรับรหัส')
   wait(true);status('กำลังขอรหัส…')
   try{await apiPost(mode==='register'?'mail41':'forgot41',b);challenge=JSON.stringify(b);status('หากข้อมูลถูกต้อง รหัสจะส่งไปยังอีเมลของคุณ ตรวจสอบจดหมายขยะด้วย')}
   catch(e){status(e.message)}finally{wait(false)}
 }
 async function report(){
   const token=session?.token
   if(!token)return
   const data=await apiPost('getStudentScoreReport',{token})
   if(token!==session?.token)return
   if(STATE.lastStudentReport?.studentId!==data.studentId)STATE.studentItemFilter='all'
   STATE.lastStudentReport=data;renderStudentReport(data)
 }
 async function enter(s){
   session=s
   if(s.role==='teacher'){
     document.documentElement.classList.remove('studentSession')
     const valid=await apiPost('verifySession',{token:s.token})
     if(!valid.valid)throw Error('เซสชันหมดอายุ')
     if(session!==s)return
     STATE.token=s.token;STATE.isDefaultPin=false;persistTeacherSession();syncRoleCardBadge();enterTeacherApp()
   }else{
     document.documentElement.classList.add('studentSession')
     const lbl=$('stuBackBtnLabel');if(lbl)lbl.textContent='ออกจากระบบ'
     await report();if(session!==s)return
     hideAllScreens();$('studentPortalScreen').classList.remove('hidden');Hub5.layoutAll();window.scrollTo(0,0)
   }
 }
 function backToRoles(){
   Hub5.reset()
   safeSessionRemove('tps_in_teacher_tab')
   document.documentElement.classList.remove('studentSession')
   hideAllScreens()
   syncRoleCardBadge()
   const roleEl=$('roleSelectScreen')
   roleEl.classList.remove('hidden')
   replayStagger(roleEl)
   window.scrollTo(0,0)
 }
 function showLogin(info=''){
   document.documentElement.classList.remove('studentSession')
   hideAllScreens();el.classList.remove('hidden');draw('login',info);wait(false);window.scrollTo(0,0)
 }
 async function enterOrLogin(){
   const saved=readSavedDevice()
   if(saved&&saved.role==='teacher'){
     showLogin('กำลังเข้าสู่ระบบครูผู้สอนที่จำไว้…')
     wait(true)
     try{
       await enter(saved)
       return
     }catch(_){
       forget()
       showLogin('เซสชันเดิมหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง')
       return
     }finally{
       wait(false)
     }
   }
   showLogin()
 }
 async function submit(e){
   e.preventDefault();if(busy)return
   const b=form(),remember=$('aRemember')?!!$('aRemember').checked:true
   if(mode==='register'&&!window.hubVersion5)return status('รอผู้ดูแลอัปเดต Apps Script V5 ก่อนสมัครบัญชี')
   if(mode!=='login'&&JSON.stringify(b)!==challenge)return status('กรุณาขอรหัสยืนยันสำหรับข้อมูลนี้ก่อน')
   Object.assign(b,{displayName:$('aName')?.value.trim(),remember,username:$('aUser')?.value,phone:$('aPhone')?.value,password:$('aPass').value,code:$('aCode')?.value})
   wait(true);status('กำลังตรวจสอบ…')
   try{
     const result=await apiPost(mode+'41',b)
     if(mode!=='login'){draw('login','เรียบร้อยแล้ว เข้าสู่ระบบด้วยรหัสผ่านของคุณ');return}
     $('aPass').value=''
     if(remember){safeStorageSet('device41',JSON.stringify(result));safeSessionRemove('device41')}
     else{safeSessionSet('device41',JSON.stringify(result));safeStorageRemove('device41')}
     syncRoleCardBadge()
     await enter(result)
   }catch(e){if(mode==='login')forget();status(e.message)}finally{wait(false)}
 }
 async function openTeacher(){
   if(!configReady)configReady=loadAuthConfig()
   try{await configReady}catch(_){}
   if(!active)return false
   await enterOrLogin()
   return true
 }
 async function loadAuthConfig(){
   try{
     const cfg=await apiPost('getPortalConfig');window.hubVersion5=cfg?.hubVersion===5;window.studentAuth51=cfg?.studentAuth===51
     if(cfg?.termLabel){$('aTerm').textContent=cfg.termLabel;applyTermBadges(cfg.termLabel,cfg.subjectName)}
     if(cfg?.authVersion===41)setAuth41(true)
     else if(cfg&&typeof cfg==='object')setAuth41(false)
     syncRoleCardBadge()
     return cfg
   }catch(err){
     return null
   }
 }
 async function boot(){
   const wantStudent=new URLSearchParams(location.search).get('mode')==='student'
   $('aForm').onsubmit=submit
   const saved=readSavedDevice()
   if((saved&&saved.role==='teacher')||safeStorageGet('tps_auth41','')==='1')setAuth41(true)
   syncRoleCardBadge()

   if(wantStudent){
     // ลิงก์เดิม ?mode=student เข้าหน้าเช็คคะแนนนักเรียนทันที
     configReady=loadAuthConfig()
     await openStudentPortal()
     return
   }

   backToRoles()
   configReady=loadAuthConfig()
   await configReady
 }
 function close(){generation++;dialog.close();dialog.replaceChildren()}
 function panel(title,html){
   generation++
   dialog.innerHTML='<div class="vrow"><h2>'+esc(title)+'</h2><button class="vbtn" onclick="Account.close()">ย้อนกลับ</button></div>'+html+'<div id="aResult" role="status"></div>'
   if(!dialog.open)dialog.showModal()
 }
 async function run(fn){
   const id=generation
   dialog.querySelectorAll('button').forEach(b=>b.disabled=true)
   $('aResult').textContent='กำลังตรวจสอบ…'
   try{const show=await fn();if(id===generation)$('aResult').innerHTML=show}
   catch(e){if(id===generation)$('aResult').textContent=e.message}
   finally{if(id===generation)dialog.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 function invite(){
   panel('จัดการบัญชีครูผู้สอน','<p>ส่งรหัสเชิญให้เจ้าของบัญชีเป็นการส่วนตัว นักเรียนต้องตั้งรหัสผ่านก่อนดูคะแนน</p><select class="select" id="aRole"><option value="teacher">ครูผู้สอน</option><option value="student">นักเรียน</option></select><input id="aRoom" class="input" placeholder="ห้องนักเรียน (เฉพาะกรณีออกให้นักเรียน)"><input id="aRef" class="input" placeholder="ชื่อบัญชีครู (ภาษาอังกฤษ เช่น teacher2) หรือรหัสนักเรียน"><button class="vbtn main" onclick="Account.issue(false)">ออกรหัสเชิญ</button> <button class="vbtn" onclick="Account.issue(true)">ระงับบัญชี</button> <button class="vbtn" onclick="Account.issue(false,true)">เปิดใช้อีกครั้ง</button>')
 }
 function issue(disable,enable=false){
   const ref=$('aRef').value.trim(),role=$('aRole').value,room=$('aRoom').value.trim()
   if(role==='student'&&!disable&&!enable&&window.studentAuth51){
     if(!ref||!room)return $('aResult').textContent='กรอกห้องและรหัสนักเรียนก่อน'
     close();Hub5.issueStudent(ref,room);return
   }
   if(!ref||!confirm((enable?'เปิดบัญชีใหม่อีกครั้ง ':disable?'ระงับบัญชี ':'ออกรหัสเชิญ ')+(role==='student'?'นักเรียน '+room:'ครู')+' • '+ref+' ?'))return
   run(async()=>{const r=await apiTeacher('invite41',{ref,role,room,disable,enable});Hub5.invalidateDirectory();return enable?'เปิดบัญชีแล้ว':disable?'ระงับแล้ว':'รหัสใช้ครั้งเดียวภายใน 7 วัน<br><strong>'+esc(r.code)+'</strong>'})
 }
 function check(){
   panel('ตรวจสูตรและเทียบคะแนน','<p>เทียบคะแนนรายงานกับค่าน้ำหนักและผล OMR ที่ซิงก์แล้วในห้องที่สอน</p>')
   run(async()=>{const r=await apiTeacher('health41');return '<p>ทะเบียน '+r.registry+' คน · ผลสอบ '+r.results+' ใบ</p>'+r.lines.map(l=>'<details '+(l.issues.length?'open':'')+'><summary>'+esc(l.room)+' · '+l.count+' คน · ติ๊ก '+l.submitted+' · คะแนนตรง '+l.matched+' · เตือน '+l.issues.length+'</summary>'+l.issues.map(esc).join('<br>')+'</details>').join('')+'<h3>ตรวจแผนสอบ</h3>'+r.warnings.map(esc).join('<br>')})
 }
 let copies=[],pending
 function history(){
   pending=null
   panel('สำรองและกู้คืน','<p>เลือกห้องจากหน้าหลักก่อนกู้คืน ตรวจช่องว่างที่ไม่มีสูตรหรือหมายเหตุ ไม่เขียนทับคะแนนที่กรอกแล้ว</p><button class="vbtn" onclick="Account.copy()">สำรองตอนนี้</button>')
   run(async()=>{copies=await apiTeacher('recover41');return copies.map((x,i)=>'<div class="vrow"><a href="https://docs.google.com/spreadsheets/d/'+encodeURIComponent(x.id)+'/edit" target="_blank" rel="noopener">'+esc(x.date)+'</a><button class="vbtn" onclick="Account.compare('+i+')">เทียบ '+esc(STATE.currentClass||'ห้อง')+'</button></div>').join('')||'ยังไม่มีประวัติ'})
 }
 function copy(){run(async()=>{const r=await apiTeacher('backupBook');return '<a href="'+esc(r.url)+'" rel="noopener" target="_blank">เปิดสำเนา</a> · <button class="vbtn" onclick="Account.history()">ดูประวัติ</button>'})}
 function compare(i){
   if(!STATE.currentClass){$('aResult').textContent='เลือกห้องก่อน';return}
   const b={copyId:copies[i].id,room:STATE.currentClass}
   run(async()=>{const r=await apiTeacher('recover41',b);pending={...b,confirm:r.signature};return r.diff.length?'<p>ห้อง '+esc(b.room)+' · ช่องที่ว่างหรือไม่ได้ติ๊กอาจเป็นการล้างโดยตั้งใจ ตรวจสอบก่อนยืนยัน</p>'+r.diff.map(x=>esc(x.cell+' เลขที่ '+x.no+' • '+x.title+' → '+x.value)).join('<br>')+'<br><button class="vbtn" onclick="Account.restore()">กู้คืนรายการข้างต้น</button>':'ไม่มีช่องที่กู้คืนได้'})
 }
 function restore(){
   if(pending&&confirm('สร้างสำเนาก่อน แล้วกู้คืนเฉพาะรายการที่แสดง?'))run(async()=>{const r=await apiTeacher('recover41',pending);pending=null;refreshCurrentClass(false);return 'กู้คืนแล้ว '+r.restored+' ช่อง'})
 }
 return {panel,studentGate,get studentReady(){return window.studentAuth51===true},get active(){return active},hasSession:()=>!!session,hasStudentSession:()=>Boolean(active&&session&&session.role==='student'),hasSavedTeacher:()=>{const s=readSavedDevice();return Boolean(s&&s.role==='teacher')},openTeacher,enterOrLogin,backToRoles,showLogin,draw,boot,send,report,exit,invite,issue,close,history,compare,copy,restore,check}
})()

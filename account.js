const Account=(()=>{
 const $=id=>document.getElementById(id),el=$('account41'),dialog=$('admin41'),esc=t=>escapeHtml(String(t??''))
 let active=false,busy=false,session=null,mode='login',challenge='',generation=0
 function forget(){
   generation++;session=null;document.documentElement.classList.remove('studentSession');safeStorageRemove('device41');safeSessionRemove('device41');clearTeacherSession()
   STATE.lastStudentReport=null;$('studentResultArea').replaceChildren()
 }
 function exit(){
   const old=session?.token||STATE.token
   forget();STATE.token='';STATE.systemConfig=null;STATE.classData=null;STATE.currentClass='';STATE.logs=[];STATE.classes=[]
   if(old)revokeTokenQuietly(old)
   if(dialog.open)dialog.close()
   Smart.reset();School.reset();hideAllScreens()
   // Clear rendered data, modal state and pending listeners on a shared device.
   location.reload()
 }
 function status(s){$('aMsg').textContent=s}
 function draw(m,info=''){
   mode=m;challenge=''
   const signup=m==='register',reset=m==='reset',login=m==='login'
   $('aTitle').textContent=signup?'สร้างบัญชีครูผู้สอน':reset?'ตั้งรหัสผ่านใหม่':'ยินดีต้อนรับ'
   $('aHelp').textContent=signup?'ใช้รหัสเชิญส่วนตัวจากผู้ดูแลระบบ ยืนยันอีเมลเพื่อกู้คืนบัญชีได้ในภายหลัง':reset?'รับรหัสที่อีเมลที่ยืนยันไว้ มีอายุ 10 นาที':'เข้าสู่ระบบสำหรับครูผู้สอน (นักเรียนกดปุ่มสีเขียวด้านล่างเพื่อดูคะแนนได้ทันที)'
   const field=(id,label,auto='off',type='text',required=true)=>'<label>'+label+'<input class="input" id="'+id+'" type="'+type+'" autocomplete="'+auto+'" '+(required?'required':'')+'></label>'
   $('aFields').innerHTML=(signup?field('aInvite','รหัสเชิญครั้งเดียว')+field('aEmail','อีเมล','email','email')+field('aUser','ชื่อผู้ใช้ · เริ่มด้วยตัวอักษรอังกฤษ 3–32 ตัว','username')+field('aPhone','เบอร์โทรสำหรับเข้าสู่ระบบ (ถ้ามี)','tel','tel',false):field('aLogin','ชื่อผู้ใช้ อีเมล หรือเบอร์โทร','username'))+
     (login?'':'<button type="button" id="send41" class="vbtn" onclick="Account.send()">ส่งรหัสยืนยันทางอีเมล</button>'+field('aCode','รหัสยืนยันจากอีเมล','one-time-code'))+
     field('aPass',login?'รหัสผ่าน':'รหัสผ่านใหม่ • อย่างน้อย 12 ตัวอักษร',login?'current-password':'new-password','password')+
     (login?'<div class="aLinks"><label><input type="checkbox" id="aRemember"> จำเครื่องนี้ 30 วัน</label><button type="button" onclick="Account.draw(\'reset\')">ลืมรหัสผ่าน?</button></div>':'')+
     '<button class="btn btn-primary btn-block" type="submit">'+(login?'เข้าสู่ระบบครูผู้สอน':signup?'สร้างบัญชี':'บันทึกรหัสผ่านใหม่')+'</button>'
   const stuBtn=$('aStudentEntry')
   if(stuBtn)stuBtn.classList.toggle('hidden',!login)
   $('aToggle').textContent=login?'สำหรับครู: มีรหัสเชิญ? สร้างบัญชี':'กลับไปเข้าสู่ระบบ'
   $('aToggle').onclick=()=>{if(!busy)draw(login?'register':'login')}
   status(info)
 }
 function form(){const val=id=>$(id)?.value.trim()||'';return {email:val('aEmail'),login:val('aLogin'),invite:val('aInvite')}}
 function wait(v){busy=v;el.querySelectorAll('button,input').forEach(x=>x.disabled=v)}
 async function send(){
   if(busy)return
   const b=form()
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
   STATE.lastStudentReport=data;STATE.studentItemFilter='all';renderStudentReport(data)
 }
 async function enter(s){
   session=s
   if(s.role==='teacher'){
     document.documentElement.classList.remove('studentSession')
     const valid=await apiPost('verifySession',{token:s.token})
     if(!valid.valid)throw Error('เซสชันหมดอายุ')
     if(session!==s)return
     STATE.token=s.token;STATE.isDefaultPin=false;persistTeacherSession();enterTeacherApp()
   }else{
     document.documentElement.classList.add('studentSession')
     const lbl=$('stuBackBtnLabel');if(lbl)lbl.textContent='ออกจากระบบ'
     await report();if(session!==s)return
     hideAllScreens();$('studentPortalScreen').classList.remove('hidden');window.scrollTo(0,0)
   }
 }
 function openPublicStudent(){
   document.documentElement.classList.remove('studentSession')
   const lbl=$('stuBackBtnLabel');if(lbl)lbl.textContent='หน้าหลัก / สำหรับครู'
   openStudentPortal()
 }
 function showLogin(){
   document.documentElement.classList.remove('studentSession')
   hideAllScreens();el.classList.remove('hidden');draw('login');wait(false);window.scrollTo(0,0)
 }
 async function submit(e){
   e.preventDefault();if(busy)return
   const b=form(),remember=!!$('aRemember')?.checked
   if(mode!=='login'&&JSON.stringify(b)!==challenge)return status('กรุณาขอรหัสยืนยันสำหรับข้อมูลนี้ก่อน')
   Object.assign(b,{remember,username:$('aUser')?.value,phone:$('aPhone')?.value,password:$('aPass').value,code:$('aCode')?.value})
   wait(true);status('กำลังตรวจสอบ…')
   try{
     const result=await apiPost(mode+'41',b)
     if(mode!=='login'){draw('login','เรียบร้อยแล้ว เข้าสู่ระบบด้วยรหัสผ่านของคุณ');return}
     $('aPass').value=''
     await enter(result)
     if(session===result)(remember?safeStorageSet:safeSessionSet)('device41',JSON.stringify(result))
   }catch(e){if(mode==='login')forget();status(e.message)}finally{wait(false)}
 }
 async function boot(){
   const wantStudent=new URLSearchParams(location.search).get('mode')==='student'
   hideAllScreens();$('aForm').onsubmit=submit
   if(wantStudent){
     // ลิงก์เดิม ?mode=student เข้าหน้าเช็คคะแนนนักเรียนทันทีโดยไม่ต้องสมัครบัญชี
     openPublicStudent()
     try{
       const cfg=await apiPost('getPortalConfig')
       if(cfg?.authVersion===41){active=true;document.documentElement.classList.add('auth41');$('aTerm').textContent=cfg.termLabel||''}
     }catch(_){}
     return
   }
   el.classList.remove('hidden')
   draw('login');wait(true);status('กำลังเชื่อมต่อโรงเรียน…')
   try{
     const cfg=await apiPost('getPortalConfig')
     if(cfg?.authVersion!==41){
       el.classList.add('hidden')
       const t=safeSessionGet('tps_sess_token','');if(t)restoreTeacherSession(t);else showRoleSelectScreen()
       return
     }
     active=true;document.documentElement.classList.add('auth41')
     $('aTerm').textContent=cfg.termLabel
     const s=JSON.parse(safeSessionGet('device41','')||safeStorageGet('device41','null'))
     if(s&&s.exp>Date.now()){await enter(s);return}
     forget();status('')
   }catch(e){
     if(e.message.includes('หมดอายุ'))forget()
     status(e.message+' · โหลดหน้าใหม่เพื่อลองอีกครั้ง')
   }finally{wait(false)}
 }
 function close(){generation++;dialog.close();dialog.replaceChildren()}
 function panel(title,html){
   generation++
   dialog.innerHTML='<div class="vrow"><h2>'+esc(title)+'</h2><button class="vbtn" onclick="Account.close()">ปิด</button></div>'+html+'<div id="aResult" role="status"></div>'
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
   panel('จัดการบัญชีครูผู้สอน','<p>นักเรียนเช็คคะแนนผ่านลิงก์เดิม (?mode=student) ได้เลยโดยไม่ต้องสมัคร ส่วนรหัสเชิญด้านล่างใช้สำหรับเพิ่มหรือจัดการบัญชีครูผู้สอน</p><select class="select" id="aRole"><option value="teacher">ครูผู้สอน</option><option value="student">นักเรียน (ไม่บังคับ)</option></select><input id="aRoom" class="input" placeholder="ห้องนักเรียน (เฉพาะกรณีออกให้นักเรียน)"><input id="aRef" class="input" placeholder="ชื่อบัญชีครู (ภาษาอังกฤษ เช่น teacher2) หรือรหัสนักเรียน"><button class="vbtn main" onclick="Account.issue(false)">ออกรหัสเชิญ</button> <button class="vbtn" onclick="Account.issue(true)">ระงับบัญชี</button> <button class="vbtn" onclick="Account.issue(false,true)">เปิดใช้อีกครั้ง</button>')
 }
 function issue(disable,enable=false){
   const ref=$('aRef').value.trim(),role=$('aRole').value,room=$('aRoom').value.trim()
   if(!ref||!confirm((enable?'เปิดบัญชีใหม่อีกครั้ง ':disable?'ระงับบัญชี ':'ออกรหัสเชิญ ')+(role==='student'?'นักเรียน '+room:'ครู')+' • '+ref+' ?'))return
   run(async()=>{const r=await apiTeacher('invite41',{ref,role,room,disable,enable});return enable?'เปิดบัญชีแล้ว':disable?'ระงับแล้ว':'รหัสใช้ครั้งเดียวภายใน 7 วัน<br><strong>'+esc(r.code)+'</strong>'})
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
 return {get active(){return active},hasSession:()=>!!session,hasStudentSession:()=>Boolean(active&&session&&session.role==='student'),openPublicStudent,showLogin,draw,boot,send,report,exit,invite,issue,close,history,compare,copy,restore,check}
})()

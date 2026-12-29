const Account=(()=>{
 const $=id=>document.getElementById(id),el=$('account41'),dialog=$('admin41'),esc=t=>escapeHtml(String(t??''))
 let active=false,busy=false,session=null,mode='login',challenge='',generation=0
 function forget(){
   generation++;session=null;safeStorageRemove('device41');safeSessionRemove('device41');clearTeacherSession()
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
   $('aTitle').textContent=signup?'สร้างบัญชี':reset?'ตั้งรหัสผ่านใหม่':'ยินดีต้อนรับ'
   $('aHelp').textContent=signup?'ใช้รหัสเชิญส่วนตัวจากผู้ดูแล ยืนยันอีเมลเพื่อกู้คืนบัญชีได้ในภายหลัง':reset?'รับรหัสที่อีเมลที่ยืนยันไว้ มีอายุ 10 นาที':'บัญชีเดียวสำหรับเข้าถึงพื้นที่ของคุณ'
   const field=(id,label,auto='off',type='text',required=true)=>'<label>'+label+'<input class="input" id="'+id+'" type="'+type+'" autocomplete="'+auto+'" '+(required?'required':'')+'></label>'
   $('aFields').innerHTML=(signup?field('aInvite','รหัสเชิญครั้งเดียว')+field('aEmail','อีเมล','email','email')+field('aUser','ชื่อผู้ใช้ · เริ่มด้วยตัวอักษรอังกฤษ 3–32 ตัว','username')+field('aPhone','เบอร์โทรสำหรับเข้าสู่ระบบ (ถ้ามี)','tel','tel',false):field('aLogin','ชื่อผู้ใช้ อีเมล หรือเบอร์โทร','username'))+
     (login?'':'<button type="button" id="send41" class="vbtn" onclick="Account.send()">ส่งรหัสยืนยันทางอีเมล</button>'+field('aCode','รหัสยืนยันจากอีเมล','one-time-code'))+
     field('aPass',login?'รหัสผ่าน':'รหัสผ่านใหม่ • อย่างน้อย 12 ตัวอักษร',login?'current-password':'new-password','password')+
     (login?'<div class="aLinks"><label><input type="checkbox" id="aRemember"> จำเครื่องนี้ 30 วัน</label><button type="button" onclick="Account.draw(\'reset\')">ลืมรหัสผ่าน?</button></div>':'')+
     '<button class="btn btn-primary btn-block" type="submit">'+(login?'เข้าสู่ระบบ':signup?'สร้างบัญชี':'บันทึกรหัสผ่านใหม่')+'</button>'
   $('aToggle').textContent=login?'มีรหัสเชิญ? สร้างบัญชี':'กลับไปเข้าสู่ระบบ'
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
     const valid=await apiPost('verifySession',{token:s.token})
     if(!valid.valid)throw Error('เซสชันหมดอายุ')
     if(session!==s)return
     STATE.token=s.token;STATE.isDefaultPin=false;persistTeacherSession();enterTeacherApp()
   }else{
     await report();if(session!==s)return
     hideAllScreens();$('studentPortalScreen').classList.remove('hidden');window.scrollTo(0,0)
   }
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
   hideAllScreens();el.classList.remove('hidden');$('aForm').onsubmit=submit
   draw('login');wait(true);status('กำลังเชื่อมต่อโรงเรียน…')
   try{
     const cfg=await apiPost('getPortalConfig')
     if(cfg?.authVersion!==41){
       el.classList.add('hidden')
       if(new URLSearchParams(location.search).get('mode')==='student')openStudentPortal()
       else{const t=safeSessionGet('tps_sess_token','');if(t)restoreTeacherSession(t);else showRoleSelectScreen()}
       return
     }
     active=true;document.documentElement.classList.add('auth41')
     $('aTerm').textContent=cfg.termLabel;safeStorageRemove('tps_student_saved')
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
   panel('จัดการบัญชี','<p>ครูได้รับสิทธิ์อ่านและแก้คะแนน จัดส่งรหัสให้เจ้าของโดยตรงเท่านั้น</p><select class="select" id="aRole"><option value="student">นักเรียน</option><option value="teacher">ครู</option></select><input id="aRoom" class="input" placeholder="ห้องนักเรียน เช่น 2/4"><input id="aRef" class="input" placeholder="รหัสนักเรียน หรือชื่อบัญชีครูเดิม"><button class="vbtn main" onclick="Account.issue(false)">ออกรหัสเชิญ</button> <button class="vbtn" onclick="Account.issue(true)">ระงับบัญชี</button> <button class="vbtn" onclick="Account.issue(false,true)">เปิดใช้อีกครั้ง</button>')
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
 return {get active(){return active},draw,boot,send,report,exit,invite,issue,close,history,compare,copy,restore,check}
})()

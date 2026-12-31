const Silver=(()=>{
 const $=id=>document.getElementById(id), h=x=>escapeHtml(String(x??'')),d=$('silverPanel'),nav=$('smartNav')
 const media=matchMedia('(prefers-color-scheme:dark)')
 const key=k=>'silver:'+JSON.stringify([STATE.systemConfig?.bookId,STATE.systemConfig?.user,STATE.systemConfig?.termLabel,k])
 const read=k=>{try{return JSON.parse(safeStorageGet(key(k),'[]'))||[]}catch{return []}}
 const save=(k,v)=>safeStorageSet(key(k),JSON.stringify(v))
 const button=(t,action)=>'<button class="vbtn" onclick="'+action+'">'+h(t)+'</button>'
 let camera=null;
 let rev=0,attendance=null,dirty=false,busy=false
 function close(force=false){
   if(!force&&(busy||dirty&&!confirm('ออกโดยไม่บันทึกเช็กชื่อ?')))return false
   stopRoll();rev++;attendance=null;dirty=false;d.close();d.replaceChildren();return true
 }
 d.oncancel=e=>{e.preventDefault();close()}
 function panel(t,html){
   if(!close())return
   d.innerHTML='<div class="vrow"><h2>'+h(t)+'</h2>'+button('ปิด','Silver.close()')+'</div>'+html
   d.showModal()
 }
 function ready(){
   if(STATE.systemConfig?.silverVersion>=4)return true
   panel('ต้องอัปเดต Apps Script','<p>ฟังก์ชันนี้ใช้ Code.gs รุ่น V4 กรุณา Deploy เวอร์ชันใหม่ในรายการเดิม แล้วรีเฟรชหน้าเว็บ</p>')
   return false
 }
 function quick(){
   panel('เครื่องมือครู','<div class="silverActions">'+(STATE.systemConfig?.user==='admin'?button('สำรองอัตโนมัติ','Silver.backup()'):'')+button('ค้นหาห้อง นักเรียน งาน','Silver.search()')+button('เช็กชื่อและรายงาน','Silver.roll()')+button('สรุปเกรด','Silver.grades()')+button('ตารางสอน','Silver.schedule()')+button('จัดหน้าหลัก','Silver.arrange()')+button('เพิ่มงาน','Silver.add()')+button('สรุปการส่งงาน',"Silver.close();switchTab('analytics')")+button('ทดสอบเสียงและการสั่น',"Silver.close();switchTab('settings');testScanFeedback()")+'</div>')
 }
 function add(){
   if(!ready())return
   if(!STATE.classes.length)return showToast('โหลดห้องเรียนจากหน้าหลักก่อน','warning')
   panel('มอบหมายงาน','<form id="assign4"><input class="input" required maxlength="120" name="title" placeholder="ชื่องาน"><select name="section" class="select"><option>กลางภาค</option><option>ปลายภาค</option></select><input class="input" name="max" type="number" min="0.01" step="any" placeholder="คะแนนเต็ม"><label>กำหนดส่ง<input class="input" type="date" name="due"></label><input type="url" class="input" name="url" placeholder="https://drive.google.com/…">'+STATE.classes.map(c=>'<label class="silverLine">'+h(c.name)+'<input name="rooms" type="checkbox" value="'+h(c.name)+'" '+(c.name===STATE.currentClass?'checked':'')+'></label>').join('')+'<button class="vbtn main">สร้างงาน</button><output id="taskResult"></output></form>')
   if(!$('assign4'))return
   const ticket=rev
   $('assign4').onsubmit=async e=>{
     e.preventDefault();if(busy)return
     const form=new FormData(e.target),rooms=form.getAll('rooms'),title=form.get('title').trim()
     if(!rooms.length||!title)return $('taskResult').textContent='กรอกชื่องานและเลือกห้อง'
     if(!confirm('เพิ่ม '+title+' ใน '+rooms.join(', ')+' ?'))return
     busy=true
     try{
       const results=await apiTeacher('v4Assign',{...payload(),...Object.fromEntries(form),title,rooms})
       if(ticket!==rev)return
       $('taskResult').textContent=results.map(x=>x.name+' '+(x.error||'เพิ่มแล้ว')).join(' • ')
       invalidateClientAnalytics();loadClassOverview()
       if(rooms.includes(STATE.currentClass))refreshCurrentClass(false)
     }catch(err){if(ticket===rev)$('taskResult').textContent=err.message}finally{busy=false}
   }
 }
 function search(){
   panel('ค้นหา','<input class="input" id="silverQ" placeholder="ห้องเรียน หรือชื่อและงานในห้องที่เปิด"><div id="silverHits"></div>')
   const q=$('silverQ');if(!q)return
   const entries=[...STATE.classes.map(c=>['ห้อง '+c.name,()=>selectClass(c.name)]),...(STATE.classData?.students||[]).map(s=>[s.no+' · '+s.fullName+' '+(s.nickname||''),()=>openStudentProfile(s.studentId)]),...(STATE.classData?.assignments||[]).map(a=>[a.label,()=>{$('assignmentSelect').value=a.colIndex;onAssignmentChange();switchTab('scan')}])]
   q.oninput=()=>{const box=$('silverHits');box.replaceChildren();for(const [label,run] of entries.filter(x=>x[0].toLowerCase().includes(q.value.trim().toLowerCase()))){const b=document.createElement('button');b.className='roomLine';b.textContent=label;b.onclick=()=>{close();run()};box.append(b)}if(!box.childElementCount)box.textContent='ไม่พบข้อมูล'}
   q.oninput();q.focus()
 }
 const cards=()=>Array.from(document.querySelectorAll('#viewOverview .kpi-row.four > .kpi-card'))
 function dashboard(){
   const order=read('order')
   cards().forEach((c,i)=>c.style.order=order.length===4?order.indexOf(i):i)
   const today=read('schedule').filter(x=>x.day===new Date().getDay()).sort((a,b)=>a.time.localeCompare(b.time))
   $('silverToday').textContent=today.map(x=>x.time+' · '+x.name).join('　')||'ตารางสอน'
 }
 function arrange(){
   if(!STATE.systemConfig?.user)return showToast('รอข้อมูลบัญชีครู','warning')
   const all=cards(),order=all.map((c,i)=>i).sort((a,b)=>+all[a].style.order- +all[b].style.order)
   panel('จัดเรียงการ์ด',order.map((k,i)=>'<div class="vrow">'+h(all[k].querySelector('.kpi-label').textContent)+(i?button('↑ เลื่อนขึ้น','Silver.up('+i+')'):'')+'</div>').join(''))
   return order
 }
 function up(i){const a=arrange();[a[i],a[i-1]]=[a[i-1],a[i]];save('order',a);dashboard();arrange()}
 function schedule(){
   if(!STATE.systemConfig?.user)return showToast('รอข้อมูลบัญชีครู','warning')
   const days='อาทิตย์ จันทร์ อังคาร พุธ พฤหัสบดี ศุกร์ เสาร์'.split(' '),a=read('schedule')
   panel('ตารางสอน · เก็บในเครื่องนี้',a.map((v,i)=>'<div class="vrow">'+h(days[v.day]+' '+v.time+' '+v.name)+button('ลบ','Silver.remove('+i+')')+'</div>').join('')+'<form id="silverForm"><select class="select" id="silverDay">'+days.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select><input required type="time" class="input" id="silverTime"><input required maxlength="75" class="input" id="silverName" placeholder="วิชาและห้อง"><button class="vbtn main">เพิ่มคาบ</button></form>')
   if($('silverForm'))$('silverForm').onsubmit=e=>{e.preventDefault();a.push({day:+$('silverDay').value,name:$('silverName').value.trim(),time:$('silverTime').value});save('schedule',a);dashboard();schedule()}
 }
 function remove(i){const a=read('schedule');a.splice(i,1);save('schedule',a);dashboard();schedule()}
 function payload(){return {book:STATE.systemConfig?.bookId,term:STATE.systemConfig?.termLabel,room:STATE.currentClass}}
 const statuses=['มา','สาย','ลา','ป่วย','ขาด']
 async function choose(i){
   const room=STATE.classes[i].name;close()
   await selectClass(room,{stayInTab:'classroom'})
   if(STATE.currentClass===room&&STATE.token)roll()
 }
 function roll(){
   if(!ready())return
   if(!STATE.currentClass){
     panel('เลือกห้องที่ต้องการเช็กชื่อ',STATE.classes.map((c,i)=>button(c.name,'Silver.choose('+i+')')).join('')||'กรุณาโหลดห้องเรียนก่อน')
     return
   }
   if(OMR_STATE.camActive)stopOmrCamera()
   if(STATE.cameraActive)stopCameraSafe()
   const date=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
   panel('เช็กชื่อ · '+STATE.currentClass,'<div class="vrow"><input id="sDate" class="input" type="date" value="'+date+'"><select class="select" id="sPeriod">'+Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'">คาบ '+(i+1)+'</option>').join('')+'</select>'+button('โหลดรายชื่อ','Silver.loadRoll()')+'</div><div id="sRows"></div>')
 }
 async function loadRoll(){
   if(camera)return $('rollMsg').textContent='ปิดกล้องก่อนโหลดรายชื่อใหม่'
   if(busy||dirty&&!confirm('ทิ้งรายการที่ยังไม่ได้บันทึก?'))return
   const ticket=++rev,body={...payload(),date:$('sDate').value,period:+$('sPeriod').value}
   dirty=false;attendance=null;$('sRows').innerHTML='<div class="silverLoading"></div>'
   try{
     const res=await apiTeacher('v4Attendance',body)
     if(ticket!==rev)return
     if($('sDate').value!==body.date||+$('sPeriod').value!==body.period){$('sRows').textContent='วันที่หรือคาบเปลี่ยน กดโหลดอีกครั้ง';return}
     attendance={...body,...res}
     $('sDate').disabled=$('sPeriod').disabled=true
     $('sRows').innerHTML='<p>เปลี่ยนคาบโดยปิดแล้วเปิดใหม่ · ยอดสะสมตลอดภาคเรียน</p>'+button('ทำเครื่องหมายมาที่ยังว่าง','Silver.fill()')+button('ส่งออก CSV','Silver.csv()')+'<button class="vbtn" id="rollCamera" onclick="Silver.cam()">เปิดกล้องเช็กชื่อ</button><div id="rollVideo"></div><div id="rollMsg" role="status"></div><input id="qrRoll" class="input" placeholder="รหัสจากเครื่องอ่าน QR แล้วกด Enter"><div id="checkRows">'+res.students.map((s,i)=>'<label class="silverLine"><span>'+h(s.no+' '+s.name)+'<small>'+statuses.map((x,j)=>x+s.counts[j]).join(' · ')+'</small></span><select class="select" onchange="Silver.mark('+i+',this.value)"><option value="">เลือก</option>'+statuses.map(x=>'<option '+(s.status===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>').join('')+'</div><button class="vbtn main" id="saveRoll" onclick="Silver.submit()">บันทึกเช็กชื่อ</button><output id="sResult"></output>'
     $('qrRoll').onkeydown=e=>{
       if(e.key!=='Enter'||busy)return
       readCode(e.target.value);e.target.value=''
     }
   }catch(e){if(ticket===rev)$('sRows').textContent=e.message+' · ตรวจสอบว่า Deploy Code.gs รุ่น V4 แล้ว'}
 }
 function readCode(code){
       if(!attendance||busy)return
       const res=attendance,body=attendance
       const fields=code.trim().split('|')
       const id=fields.pop(),i=res.students.findIndex(s=>s.id===id)
       if(i<0||fields.length>1||(fields.length&&fields[0]!==body.room))return $('rollMsg').textContent='ไม่พบรหัสในห้องนี้'
       if(res.students[i].status)return $('rollMsg').textContent='เช็กชื่อแล้ว'
       d.querySelectorAll('#checkRows select')[i].value='มา';mark(i,'มา');playFeedback(true)
       $('rollMsg').textContent='มา · '+res.students[i].name+' · ยังไม่บันทึก'
 }
 async function stopRoll(){
   const scanner=camera;camera=null
   if(scanner){try{await scanner.stop()}catch{}}
   if($('rollCamera'))$('rollCamera').textContent='เปิดกล้องเช็กชื่อ'
 }
 async function cam(){
   if(camera)return stopRoll()
   if(!window.Html5Qrcode)return $('rollMsg').textContent='โหลดเครื่องอ่าน QR ไม่สำเร็จ'
   enableScanAudio()
   const scanner=camera=new Html5Qrcode('rollVideo')
   let last='',at=0
   try{
     await scanner.start({facingMode:'environment'},{fps:10},value=>{
       if(camera!==scanner||value===last&&Date.now()-at<2200)return
       last=value;at=Date.now();readCode(value)
     },()=>{})
     if(scanner!==camera){await scanner.stop();return}
     $('rollCamera').textContent='ปิดกล้อง'
   }catch(e){if(camera===scanner){camera=null;$('rollMsg').textContent='เปิดกล้องไม่สำเร็จ ตรวจสอบสิทธิ์กล้อง'}}
 }
 async function backup(enabled){
   if(!ready())return
   if(enabled===true&&!confirm('สร้างสำเนาไฟล์นี้ทุกวันใน Google Drive จนกว่าจะปิด การสำรองใช้พื้นที่และไม่มีการลบสำเนาอัตโนมัติ ยืนยันหรือไม่?'))return
   panel('สำรองข้อมูล','<div id="bk4">กำลังตรวจสอบ…</div>')
   const ticket=rev
   try{
     const data=await apiTeacher('v4Backup',{book:STATE.systemConfig.bookId,enabled})
     if(ticket!==rev)return
     $('bk4').innerHTML='<p>สำเนาทุกวันใน Drive เฉพาะไฟล์ที่เปิดใช้ ต้องปิดแยกรายไฟล์</p>'+button(data.enabled?'ปิดสำรองรายวัน':'เปิดสำรองรายวัน','Silver.backup('+!data.enabled+')')+(data.last?'<a target="_blank" rel="noopener" href="'+h(data.last)+'">เปิดสำเนาล่าสุด</a>':'')
   }catch(e){if(ticket===rev)$('bk4').textContent=e.message}

 }
 function mark(i,v){attendance.students[i].status=v;dirty=true;$('sResult').textContent='ยังไม่บันทึก'}
 function fill(){if(!busy)d.querySelectorAll('#checkRows select').forEach((el,i)=>{if(!el.value){el.value='มา';mark(i,'มา')}})}
 function csv(){
   const quote=x=>'"'+String(x).replace(/^([=+@-])/,"'$1").replace(/"/g,'""')+'"'
   const rows=[['เลขที่','ชื่อ',...statuses],...attendance.students.map(s=>[s.no,s.name,...s.counts])]
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv'}));a.download='attendance.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 async function submit(){
   if(busy||!attendance)return
   const a=attendance,values=a.students.map(s=>s.status),ticket=rev
   if(values.includes(''))return $('sResult').textContent='เลือกสถานะให้ครบทุกคน'
   if(!confirm('บันทึกห้อง '+a.room+' วันที่ '+a.date+' คาบ '+a.period+' จำนวน '+values.length+' คน?'))return
   busy=true;d.querySelectorAll('button,select').forEach(x=>x.disabled=true)
   try{const {students,...body}=a;await apiTeacher('v4AttendanceSave',{...body,roster:students.map(s=>s.id),values});if(ticket===rev){dirty=false;close(true);showToast('บันทึกเช็กชื่อแล้ว','success')}}catch(e){if(ticket===rev)$('sResult').textContent=e.message}
   finally{busy=false;if(ticket===rev)d.querySelectorAll('button,#checkRows select').forEach(x=>x.disabled=false)}
 }
 async function grades(){
   if(!ready())return
   if(!STATE.currentClass)return showToast('เลือกห้องก่อนดูเกรด','warning')
   panel('เกรด · '+STATE.currentClass,'<div id="sGrades" class="silverLoading"></div>')
   const ticket=rev
   try{const rows=await apiTeacher('v4Grades',payload());if(ticket!==rev)return
     const group=new Map();for(const x of rows){let k=x.grade||'รอผล';group.set(k,(group.get(k)||0)+1)}
     $('sGrades').className='';$('sGrades').innerHTML=[...group].map(([g,n])=>'<div class="silverLine">'+h(g)+'<progress value="'+n+'" max="'+rows.length+'"></progress>'+n+' คน</div>').join('')+'<p>ติดตามเลขที่ '+h(rows.filter(x=>['0','ร','มส'].includes(x.grade)).map(x=>x.no).join(', ')||'—')+'</p>'
   }catch(e){if(ticket===rev){$('sGrades').className='';$('sGrades').textContent=e.message}}
 }
 function goal(x){
   const s=String(x.grandTotal??'').trim(),g=String(x.grade??'').trim()
   if(!/^\d+(\.\d+)?$/.test(s)||!g)return ''
   const levels=[[0,0],[50,1],[55,1.5],[60,2],[65,2.5],[70,3],[75,3.5],[80,4]]
   const i=levels.filter(([n])=>+s>=n).length-1
   if(+g!==levels[i][1]||i===7)return ''
   const [n,next]=levels[i+1]
   return '<p>อีก '+(n-Number(s)).toFixed(2)+' คะแนนถึงเกรด '+next+' · เกณฑ์ประมาณการ '+n+'/100</p>'
 }
 function focus(){document.body.classList.toggle('silverFocus')}
 function theme(){if(safeStorageGet('silverTheme','auto')==='auto'){STATE.prefs.dark=media.matches;applyPrefsToUI()}}
 media.addEventListener('change',theme)
 function resetTheme(){safeStorageSet('silverTheme','auto');theme()}
 function sync(){nav.style.setProperty('--slot',Math.max(0,[...nav.children].findIndex(x=>x.classList.contains('chosen'))))}
 new MutationObserver(sync).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})
 let start=null,hold,drag=false,held=false,target
 nav.onpointerdown=e=>{if(!e.isPrimary)return;start=e.clientX;held=drag=false;clearTimeout(hold);hold=setTimeout(()=>{held=true;quick()},550)}
 nav.onpointermove=e=>{
   if(start===null||held||innerWidth>=860||(!drag&&Math.abs(e.clientX-start)<8))return
   clearTimeout(hold);drag=true;nav.setPointerCapture(e.pointerId)
   const r=nav.getBoundingClientRect()
   target=Math.min(4,Math.max(0,Math.floor(5*(e.clientX-r.left-5)/(r.width-10))))
   nav.classList.add('drag');nav.style.setProperty('--slot',target)
 }
 function cancel(){clearTimeout(hold);start=null;drag=false;nav.classList.remove('drag');sync()}
 window.addEventListener('pointerup',()=>clearTimeout(hold));nav.onpointercancel=cancel;nav.onpointerleave=()=>{if(!drag)cancel()}
 nav.onpointerup=()=>{const move=drag;cancel();if(move)nav.children[target]?.click()}
 nav.addEventListener('click',e=>{if(held&&e.isTrusted){held=false;e.stopImmediatePropagation()}},true)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape')document.body.classList.remove('silverFocus')
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('teacherApp').classList.contains('hidden')&&!document.querySelector('dialog[open]')){e.preventDefault();search()}
 })
 return {cam,backup,choose,dashboard,search,quick,close,add,arrange,up,schedule,remove,roll,loadRoll,mark,fill,submit,csv,grades,goal,focus,theme,resetTheme}
})()

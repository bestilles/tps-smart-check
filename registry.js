const Registry=(()=>{
 const $=id=>document.getElementById(id), h=escapeHtml;
 const full=p=>p.title+p.first+' '+p.last;
 const byRoom=(a,b)=>a.localeCompare(b,'th',{numeric:true});
 function parse(tabs){
   const excluded=[],people=[],flags=new Map(),grades=new Set(),ids=new Set(),slots=new Map();
   for(const {name,rows} of tabs){
     const grade=name.match(/^ม\.?\s*([1-6])\s*ปี/);
     if(!grade){
       for(const r of rows){
         const id=/แก้ไขชื่อ/.test(name)?r.C:r.B;
         if(/^\d{5}$/.test(id))flags.set(id,[...(flags.get(id)||[]),name]);
       }
       continue
     }
     grades.add(grade[1]);
     let room='';
     for(const r of rows){
       const header=Object.values(r).find(x=>/ชั้น.*[1-6]\s*\//.test(x));
       if(header){
         const m=header.match(/([1-6])\s*\/\s*(\d{1,2})/);
         room=m&&m[1]===grade[1]?m[1]+'/'+Number(m[2]):'';
         continue
       }
       if(!/^\d+$/.test(r.B)&&!/^\d{5}$/.test(r.C))continue;
       if(!r.C&&!r.D&&!r.E&&!r.F)continue;
       if(!/^\d{1,3}$/.test(r.B)){excluded.push(name+' แถว '+r.line);continue}
       if(!room||!/^\d{5}$/.test(r.C)||!/^\d{1,3}$/.test(r.B)||!+r.B||!r.D||!r.E||!r.F||ids.has(r.C))throw Error(name+' แถว '+r.line+' ข้อมูลไม่ครบหรือรหัสซ้ำ');
       const p={room,no:+r.B,id:r.C,title:r.D,first:r.E,last:r.F,status:'active',reason:r.G?'มีหมายเหตุในทะเบียน':''};
       ids.add(p.id);people.push(p);
       const key=room+'#'+p.no;
       if(slots.has(key)){
         p.reason+=' เลขที่ซ้ำ';slots.get(key).reason+=' เลขที่ซ้ำ';
       }
       slots.set(key,p)
     }
   }
   if(grades.size!==6||!people.length)throw Error('ต้องพบชีตรายชื่อหลัก ม.1–6 ครบ');
   for(const p of people){
     const notes=flags.get(p.id)||[];
     p.reason=[p.reason,...notes].filter(Boolean).join(' • ');
     if(/ลาออก|จำหน่าย|พักการเรียน|หมายเหตุ|ซ้ำ/.test(p.reason))p.status='hold'
   }
   people.excluded=excluded;return people
 }
 function compare(old,people){
   const before=new Map(old.map(x=>[x.id,x]));
   const result=people.map(p=>{
     const was=before.get(p.id);before.delete(p.id);
     const changes=[];
     if(!was)changes.push('ใหม่');
     else{
       if(was.room!==p.room||was.no!==p.no)changes.push('ย้ายจาก '+was.room+' เลขที่ '+was.no);
       if(full(p)!==full(was))changes.push('ชื่อเดิม '+full(was));
       if(was.status==='hold')p.status='hold';
       if(was.status!==p.status)changes.push('เปลี่ยนสถานะ');
     }
     return {...p,change:changes.join(' • ')}
   });
   return result.concat([...before.values()].map(p=>({...p,change:'ไม่พบในไฟล์ใหม่',status:'hold'})))
 }
 function dialog(title){
   const d=$('registryPanel');
   d.innerHTML='<button class="vbtn" style="float:right" onclick="this.closest(\'dialog\').close()">ปิด</button><h2>'+h(title)+'</h2><div id="registryBody">กำลังโหลด…</div>';
   d.onclose=()=>{if(!d.open)d.replaceChildren()};
   if(!d.open)d.showModal();
   return $('registryBody')
 }
 function handle(root,fn){return async e=>{
    const button=e?.currentTarget;if(button)button.disabled=true;
    try{await fn(e)}catch(err){if(root.isConnected)alert(err.message)}finally{if(button)button.disabled=false}
 }}
 async function open(){
   const root=dialog('ทะเบียนนักเรียนส่วนกลาง');
   try{
     if(STATE.systemConfig?.user!=='admin')throw Error('เฉพาะผู้ดูแลระบบ');
     const old=await apiTeacher('registryRead');
     if(!root.isConnected)return;
     root.innerHTML='<p>อ่านชีตหลัก ม.1–6 และตรวจหมายเหตุจากชีตสถานะ ระบบพักรายชื่อที่มีข้อสงสัยไว้ให้ตรวจสอบ ไม่ลบคะแนนเดิม</p><label>เลือกทะเบียน Excel ทั้งโรงเรียน<input type="file" class="input" id="wholeFile" accept=".xlsx"></label><div id="regList"></div>';
     function render(list,importing){
       const area=$('regList'),rooms=[...new Set(list.map(p=>p.room))].sort(byRoom);
       area.innerHTML='<h3>'+list.length+' รายการ · '+rooms.length+' ห้อง</h3><p id="regCount"></p><input class="input" id="regSearch" placeholder="ชื่อ เลขประจำตัว หรือห้อง"><select class="select" id="regType"><option value="all">ทั้งหมด</option><option value="check">มีหมายเหตุ / พักไว้</option><option value="changed">ข้อมูลเปลี่ยนหรือไม่พบ</option><option value="new">นักเรียนใหม่</option></select><select class="select" id="regRoom"><option value="">ทุกห้อง</option>'+rooms.map(x=>'<option>'+h(x)+'</option>').join('')+'</select><div class="registerRows" id="regRows"></div><div id="paging"></div><button class="vbtn main wide" id="regSave">ตรวจยอดและยืนยันบันทึก</button>';
       let page=0;
       function count(){
         const held=list.filter(x=>x.status==='hold').length;
         $('regCount').textContent='ใช้งาน '+(list.length-held)+' • พักไว้ '+held+' • เพิ่ม '+list.filter(x=>x.change==='ใหม่').length+' • เปลี่ยน '+list.filter(x=>x.change&&x.change!=='ใหม่'&&x.change!=='ไม่พบในไฟล์ใหม่').length+' • ไม่พบ '+list.filter(x=>x.change==='ไม่พบในไฟล์ใหม่').length
       }
       function refresh(){
         count();
         const q=$('regSearch').value.trim(),filter=$('regType').value;
         const found=list.map((p,i)=>({p,i})).filter(({p})=>(!$('regRoom').value||p.room===$('regRoom').value)&&[p.id,p.room,full(p)].join(' ').includes(q)&&
           (filter==='all'||filter==='check'&&(p.reason||p.status==='hold')||filter==='changed'&&p.change&&p.change!=='ใหม่'||filter==='new'&&p.change==='ใหม่'));
         $('regRows').innerHTML=found.slice(page*50,page*50+50).map(({p,i})=>'<label class="vrow"><span><b>ม.'+h(p.room)+' · '+p.no+' · '+h(full(p))+'</b><br>'+h([p.id,p.change,p.reason].filter(Boolean).join(' • '))+'</span><span><input type="checkbox" data-index="'+i+'" '+(p.status==='active'?'checked':'')+'> ใช้งาน</span></label>').join('')||'ไม่พบรายการ';
         $('paging').innerHTML='<button class="vbtn" id="prev">‹</button> '+(page+1)+' / '+Math.max(1,Math.ceil(found.length/50))+' <button class="vbtn" id="next">›</button>';
         $('prev').onclick=()=>{if(page){page--;refresh()}};
         $('next').onclick=()=>{if((page+1)*50<found.length){page++;refresh()}};
         $('regRows').scrollTop=0
       }
       if(importing)$('regType').value='check';
       ['regSearch','regRoom','regType'].forEach(k=>$(k).oninput=()=>{page=0;refresh()});
       $('regRows').onchange=e=>{list[e.target.dataset.index].status=e.target.checked?'active':'hold';count()};
       $('regSave').onclick=handle(root,async()=>{
         const slots=new Set();
         for(const p of list.filter(x=>x.status==='active')){
           const key=p.room+' เลขที่ '+p.no;
           if(slots.has(key))throw Error(key+' ซ้ำ ให้เลือกใช้งานเพียงคนเดียว');
           slots.add(key)
         }
         if(!list.length||!confirm($('regCount').textContent+'\nยืนยันอัปเดตทะเบียนใน Google Sheets เดิม?'))return;
         await apiTeacher('registrySave',{revision:old.revision,people:list.map(({change,reason,...p})=>p)});
         $('registryPanel').close();showToast('บันทึกทะเบียนแล้ว','success')
       });
       refresh()
     }
     render(old.people.map(x=>({...x})),false);
     $('wholeFile').onchange=handle(root,async e=>{
       const file=e.target.files[0];if(!file)return;
       $('regList').textContent='กำลังตรวจข้อมูล…';
       const list=await School.readRoster(file,true);
       if(root.isConnected){
         render(compare(old.people,list),true);
         if(list.excluded.length)$('regList').insertAdjacentHTML('afterbegin','<p>ข้ามแถวที่ไม่มีเลขที่ปกติ '+h(list.excluded.join(' • '))+'</p>')
       }
     })
   }catch(e){root.textContent=/Unknown POST action/.test(e.message)?'กรุณาอัปเดต Code.gs ในการปรับใช้เดิมก่อน':e.message}
 }
 const baseRoom=n=>n.split(' · ')[0].replace(/^ม\.?\s*/,'');
 const options=names=>names.map(n=>'<option>'+h(n)+'</option>').join('');
 async function teaching(){
   const root=dialog('ห้องเรียนของฉัน');
   try{
     const {existing,selected,counts,revision}=await apiTeacher('teachingList');
     if(!root.isConnected)return;
     const chosen=new Set(selected), catalog=new Set(existing), rooms=Object.keys(counts).sort(byRoom);
     function edit(){
       root.innerHTML='<p>เลือกห้องที่สอน การเอาออกจะเก็บชีตและคะแนนไว้</p><select class="select" id="level"><option value="">ทุกระดับชั้น</option>'+[1,2,3,4,5,6].map(x=>'<option value="'+x+'">ม.'+x+'</option>').join('')+'</select><label>ชื่อวิชาเพิ่มเติม<input class="input" id="course" maxlength="48" placeholder="เว้นว่างเพื่อใช้ห้องหลัก"></label><div id="courseList" class="registerRows"></div><button class="vbtn main wide" id="reviewClasses"></button>';
       const tally=()=>$('reviewClasses').textContent='ตรวจสอบก่อนบันทึก · '+chosen.size+' ห้อง/วิชา';
       function draw(){
         const grade=$('level').value, subject=$('course').value.trim();
         const all=new Set(catalog);
         rooms.forEach(r=>all.add(subject?r+' · '+subject:existing.find(n=>!n.includes(' · ')&&baseRoom(n)===r)||r));
         const list=[...all].filter(n=>!grade||baseRoom(n).startsWith(grade+'/')).sort(byRoom);
         $('courseList').innerHTML=list.map((n,i)=>'<label class="vrow"><input type="checkbox" value="'+i+'" '+(chosen.has(n)?'checked':'')+'>'+h(n)+'<small>'+(existing.includes(n)?'ชีตเดิม':'สร้างใหม่')+' · '+(counts[baseRoom(n)]??'–')+' คน</small></label>').join('');
         $('courseList').onchange=e=>{
           const name=list[e.target.value];
           if(e.target.checked){chosen.add(name);catalog.add(name)}else chosen.delete(name);
           tally()
         };
       }
       $('level').onchange=$('course').oninput=draw;draw();tally();
       $('reviewClasses').onclick=()=>{
         const names=[...chosen].sort(byRoom), fresh=names.filter(n=>!existing.includes(n));
         const removed=selected.filter(n=>!chosen.has(n));
         root.innerHTML='<h3>ตรวจสอบห้องและวิชา</h3><div class="registerRows">'+names.map(n=>'<p>'+h(n)+' · ทะเบียน '+(counts[baseRoom(n)]??'–')+' คน · '+(existing.includes(n)?'ใช้ชีตเดิม':'สร้างใหม่')+'</p>').join('')+'</div><p>ซ่อนจากรายการของฉัน '+h(removed.join(', ')||'ไม่มี')+'</p>'+(fresh.length?'<label>ใช้รูปแบบและสูตรจาก<select id="template" class="select">'+options(existing)+'</select></label><p>สร้าง '+fresh.length+' ชีตจากทะเบียน โดยเว้นคะแนนไว้ให้กรอก</p>':'')+'<button class="vbtn" id="editClasses">กลับไปแก้</button><button class="vbtn main" id="saveClasses">ยืนยันบันทึก</button>';
         $('editClasses').onclick=edit;
         $('saveClasses').onclick=handle(root,async()=>{
           const template=$('template')?.value;
           $('editClasses').disabled=true;
           try{
             await apiTeacher('teachingSave',{names,template,revision});
             location.reload()
           }finally{if($('editClasses'))$('editClasses').disabled=false}
         })
       }
     }
     edit()
   }catch(e){root.textContent=/Unknown POST action/.test(e.message)?'กรุณาอัปเดต Code.gs ในการปรับใช้เดิมก่อน':e.message}
 }
 async function pick(){
   $('smartSheet').close();const root=dialog('เลือกห้องจากทะเบียน'),id=OMR_STATE.activeExamId;
   try{
     const groups=await apiTeacher('registryRooms');
     if(!root.isConnected)return;
     const names=Object.keys(groups).sort(byRoom);
     if(!names.length){root.textContent='ยังไม่มีรายชื่อใช้งาน ให้ผู้ดูแลนำเข้าที่ตั้งค่า';return}
         const grades=[...new Set(names.map(n=>n.split('/')[0]))];
     root.innerHTML='<label>เลือกระดับชั้น<select class="select" id="examLevel"><option value="">เลือกระดับชั้น</option>'+grades.map(g=>'<option value="'+h(g)+'">ม.'+h(g)+'</option>').join('')+'</select></label><label class="vrow"><input type="checkbox" id="wholeGrade">เลือกทั้งระดับ</label><div id="roomOptions" class="registerRows"></div><button class="vbtn main wide" id="useRoster">เพิ่มห้องที่เลือก</button>';
     $('examLevel').onchange=()=>{
       $('wholeGrade').checked=false;
       $('roomOptions').innerHTML=names.map((n,i)=>{
         if(!n.startsWith($('examLevel').value+'/'))return '';
         const matches=STATE.classes.filter(c=>baseRoom(c.name)===n).map(c=>c.name);
         return '<div class="vrow"><label><input type="checkbox" value="'+i+'"> ม.'+h(n)+' · '+groups[n].length+' คน</label>'+(matches.length?'<select class="select" id="course'+i+'">'+(matches.length>1?'<option value="">เลือกวิชา</option>':'')+options(matches)+'</select>':'ตรวจอย่างเดียว')+'</div>'
       }).join('')
     };
     $('wholeGrade').onchange=e=>root.querySelectorAll('#roomOptions input').forEach(x=>x.checked=e.target.checked);
     $('useRoster').onclick=handle(root,async()=>{
       if(id!==OMR_STATE.activeExamId)throw Error('เลือกชุดสอบใหม่');
       const rooms=[...root.querySelectorAll('#roomOptions input:checked')].map(x=>{
         const n=names[x.value],sel=$('course'+x.value);
         if(sel&&!sel.value)throw Error('เลือกวิชาสำหรับ '+n);
         return {room:sel?.value||'ห้องสอบ · '+n,students:groups[n]}
       });
       if(!rooms.length||rooms.length>40)throw Error('เลือก 1–40 ห้อง');
       $('registryPanel').close();await Smart.useRegistry(rooms)
     })
   }catch(e){root.textContent=/Unknown POST action/.test(e.message)?'กรุณาอัปเดต Code.gs ในการปรับใช้เดิมก่อน':e.message}
 }
 async function publish(){
   const root=dialog('เผยแพร่คะแนนให้นักเรียน'),examId=OMR_STATE.activeExamId;
   try{
     const {preview,revision}=await apiTeacher('publication',{examId});
     if(!root.isConnected)return;
     const bad=preview.filter(x=>!x.ok).length;
     root.innerHTML='<h3>'+h(OMR_STATE.activeExam.title)+'</h3><p>ทั้งหมด '+preview.length+' คน • เผยแพร่แล้ว '+preview.filter(x=>x.published).length+' • จับคู่ไม่ได้หรือซ้ำ '+bad+'</p><p>ตรวจทานรายการที่จับคู่จากห้องและเลขที่ก่อนเผยแพร่ทั้งชุด หากมีการแก้ผล ระบบซ่อนคะแนนที่เปลี่ยนจนกว่าจะยืนยันใหม่</p><div class="registerRows">'+preview.map(x=>'<div class="vrow">'+h(x.room)+' เลขที่ '+h(x.no)+' · '+h(x.id)+' '+h(x.name)+' · '+(x.ok?(x.manual?'ตรวจคู่เลขที่':'ตรงรหัส'):'ต้องแก้ไข')+'<b>'+h(x.total)+'</b></div>').join('')+'</div><button id="pubShow" class="vbtn main wide">เผยแพร่ทั้งชุด</button><button id="pubHide" class="vbtn danger wide">ถอนการเผยแพร่</button>';
     $('pubShow').disabled=!!bad||!preview.length;
     for(const [key,mode] of [['pubShow','show'],['pubHide','hide']])$(key).onclick=handle(root,async()=>{
       if(!confirm($(key).textContent+' '+preview.length+' คน?'))return;
       await apiTeacher('publication',{mode,examId,preview,revision});
       $('registryPanel').close();showToast('เปลี่ยนสถานะเผยแพร่แล้ว','success')
     })
   }catch(e){root.textContent=/Unknown POST action/.test(e.message)?'กรุณาอัปเดต Code.gs ในการปรับใช้เดิมก่อน':e.message}
 }
 function cards(d){
   if(!d.examOnly&&!d.published?.length)return '';
   return '<h2>ผลสอบของฉัน</h2>'+(d.published?.map(x=>'<div class="vcard"><b>'+h(x.title)+'</b><p>'+h(x.subject)+' · '+h(x.term)+'/'+h(x.year)+'</p><div class="vrow">ปรนัย '+h(x.objective)+(x.written==null?'':' · ข้อเขียน '+h(x.written))+'<b>'+(x.written==='รอกรอก'?'รอข้อเขียน':h(x.total)+' / '+h(x.max))+'</b></div></div>').join('')||'<p>ยังไม่มีคะแนนที่ครูเผยแพร่</p>')
 }
 return {teaching,parse,compare,open,pick,publish,cards}
})();

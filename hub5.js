const Hub5=(()=>{
const skin='*{box-sizing:border-box}:host{display:block;font:15px/1.45 inter,seed,sans-serif;font-synthesis:none}button{font:inherit;cursor:pointer;border:0;color:inherit;padding:0;background:transparent}button:active{transform:scale(.97)}button:focus-visible{outline:3px solid #278aff}h1,h2,h3,p{margin:0}small{font-size:13px}svg{display:block;flex-shrink:0}.line,.title,.identity,.flex,.dock{display:flex;align-items:center;gap:9px}.line,.title{justify-content:space-between}.screen{position:relative;top:0;left:0;transform-origin:0 0;isolation:isolate;overflow:hidden;border-radius:32px;background:#f1f6fc;color:var(--ink);--ink:#142c4f;--sub:#586e89;--accent:#1361cc;--panel:#ffffffcf;--edge:#ffffff;--base:#eff5fc;--glow:#bbdafa;--glass:#ffffffbd;box-shadow:0 15px 50px #1c41671a,0 0 0 1px #fff;}.screen:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 95% -5%,var(--glow),transparent 48%),linear-gradient(160deg,var(--base),var(--base) 60%,var(--glow) 150%)}.B{--accent:#7041ca;--base:#f6f3fd;--glow:#ddccff;--ink:#312552;--sub:#695a86}.C{--accent:#007565;--base:#ecf6f4;--glow:#b6e5dc;--ink:#123f40;--sub:#517676}.dark{--panel:#1c2c42e6;--edge:#ffffff19;--ink:#f2f6ff;--sub:#bdcde3;--base:#0c192d;--glow:#273e61;--glass:#19273ce8;--accent:#94cbff}.B.dark{--glow:#4b346c;--accent:#d2b4ff}.C.dark{--glow:#155b59;--accent:#85ead4}\n.scroll{height:100%;overflow:auto;scrollbar-width:none;overscroll-behavior:contain;padding:28px 42px 118px}.scroll::-webkit-scrollbar{display:none}.identity{gap:14px}.identity h2{font-size:23px;letter-spacing:-.45px}.muted,.identity small,.title small{color:var(--sub)}.identity small{display:block}.avatar{width:58px;height:58px;border:2px solid white;border-radius:50%;box-shadow:0 3px 12px #1530551a}.round{width:42px;height:42px;background:var(--panel);border:1px solid var(--edge);border-radius:50%;display:grid;place-items:center;position:relative}.dot:after{content:\'\';background:#ff525d;position:absolute;top:7px;right:8px;border-radius:50%;width:8px;height:8px;border:1px solid #fff}.symbol{width:22px;height:22px}.hero{margin-top:24px;border-radius:28px;position:relative;overflow:hidden;padding:26px 32px;color:white;background:linear-gradient(112deg,#07357c,#0f67dc 65%,#78c7ff);box-shadow:0 12px 26px #1858ae23;isolation:isolate}.wave{width:100%;height:100%;position:absolute;inset:0;z-index:-1}.hero .eyebrow{font-size:14px;font-weight:500;opacity:.94}.hero h2{font-size:27px;letter-spacing:-.5px}.metrics{display:grid;grid-template-columns:repeat(3,1fr);margin-top:20px}.metric{display:block;border-left:1px solid #ffffff52;padding-left:25px;min-width:0}.metric:first-child{border:0;padding-left:0}.metric strong{display:block;line-height:1.22;font-size:36px;letter-spacing:-1px}.metric small{display:block;margin-top:4px}.hero .tag{border:1px solid #fff6;border-radius:22px;background:#ffffff25;padding:6px 12px;font-size:13px}.ring{display:none}.title{margin:27px 0 15px}.title h2{font-size:21px}.link{color:var(--accent);font-size:14px;font-weight:600;display:flex;align-items:center;gap:5px;min-height:36px}.link svg{width:16px;height:16px}.grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}.tile{min-width:0;position:relative;border-radius:23px;background:var(--panel);border:1px solid var(--edge);padding:15px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-weight:600;box-shadow:0 5px 13px #243d6509,inset 0 1px 2px #ffffff3d;min-height:124px}.gem{width:58px;height:58px;filter:drop-shadow(0 6px 6px #203d7820)}.badge,.order{position:absolute;right:11px;top:10px;background:#ec435b;color:#fff;font:600 12px inter;min-width:21px;padding:3px 6px;border-radius:18px;box-shadow:0 2px 5px #f0355e30}.order{background:#145ec5;left:8px;right:auto}.picked{outline:3px solid var(--accent);outline-offset:-2px}.dock{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);height:62px;width:min(94%,520px);padding:4px;border-radius:44px;background:var(--glass);border:1px solid var(--edge);box-shadow:0 6px 24px #19355224,inset 0 1px 3px #ffffffb0,0 0 0 1px #35527c0d;backdrop-filter:blur(25px) saturate(170%);-webkit-backdrop-filter:blur(25px) saturate(170%);gap:0}.dock button{display:grid;justify-items:center;align-content:center;border-radius:36px;flex:1;font-weight:500;font-size:11px;line-height:16px;height:100%;gap:2px}.dock button:first-child{background:color-mix(in srgb,var(--accent) 13%,var(--panel));color:var(--accent);box-shadow:inset 0 1px 2px #fff8}.dock .symbol{width:21px;height:21px}.feed{background:var(--panel);border:1px solid var(--edge);border-radius:20px;padding:16px;display:flex;align-items:center;gap:12px}.feed small{display:block;color:var(--sub)}.feed .gem{width:40px;height:40px}.feed b{font-size:15px}.feed .symbol{margin-left:auto}\n.B .hero{background:linear-gradient(125deg,#412479,#7851d9 64%,#ae90f6);box-shadow:0 12px 26px #5939a122}.B .wave{transform:scaleY(-1)}.B .ring{display:grid;position:absolute;right:5%;top:50%;transform:translateY(-50%);place-items:center;width:128px;height:128px;background:conic-gradient(#ffffff 76.5%,#ffffff32 0);border-radius:50%;box-shadow:0 10px 20px #26124e25}.B .ring b{display:grid;place-items:center;background:#7651c7;width:84%;height:84%;border-radius:50%;font-size:25px}.B .metrics{max-width:70%}.B .tag{display:none}.B .tile{background:linear-gradient(135deg,var(--panel),color-mix(in srgb,var(--hue) 13%,var(--panel)));border-radius:29px;gap:12px}.B .gem{transform:rotate(-7deg)}.B .tile:nth-child(even) .gem{transform:rotate(7deg)}.B .grid{gap:17px}.B.wide .grid{grid-template-columns:repeat(6,minmax(0,1fr))}.C .grid{gap:1px;background:var(--panel);border:1px solid var(--edge);border-radius:28px;padding:10px;box-shadow:0 6px 22px #1c66500b}.C .tile{box-shadow:none;background:none;border:none}.C .tile:hover{background:var(--panel)}.C .gem{width:50px;height:50px}.C .hero{background:linear-gradient(125deg,#064947,#007c72 68%,#49c1a2);box-shadow:none}.C .metrics{gap:10px}.C .metric{background:#ffffff20;border:1px solid #fff3;border-radius:18px;padding:12px}.C.wide .layout{display:grid;grid-template-columns:340px 1fr;gap:28px}.C.wide .grid{grid-template-columns:repeat(4,minmax(0,1fr))}.C.wide .metrics{display:flex;flex-direction:column}.C.wide .metric{display:flex;align-items:center;justify-content:space-between}.C.wide .tag{display:none}.C.wide .hero{padding:24px}.C.wide .hero h2{font-size:22px}\n.pad .scroll{padding:26px 28px 106px}.pad .grid{grid-template-columns:repeat(4,minmax(0,1fr))}.pad .B .grid{gap:12px}.phone .scroll{padding:20px 16px 92px}.phone .identity{gap:9px}.phone .identity h2{font-size:18px;line-height:1.45}.phone .identity small{font-size:11px}.phone .avatar{width:46px;height:46px}.phone .round{width:35px;height:35px}.phone .round svg{width:19px}.phone .flex{gap:6px}.phone .hero{border-radius:23px;margin-top:19px;padding:18px}.phone .hero h2{font-size:19px}.phone .hero .eyebrow{font-size:12px}.phone .hero .tag{font-size:11px;padding:4px 8px}.phone .metrics{margin-top:15px}.phone .metric{padding-left:14px}.phone .metric:first-child{padding-left:0}.phone .metric strong{font-size:27px}.phone .metric small{font-size:12px}.phone .title{margin:16px 1px 10px}.phone .title h2{font-size:18px}.phone .link{font-size:13px}.phone .grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.phone .tile{min-height:104px;gap:8px;font-size:13px;border-radius:19px;padding:12px 2px}.phone .gem{width:49px;height:49px}.phone .badge{right:6px;top:6px;font-size:10px;min-width:18px;padding:3px 5px}.phone .dock{height:56px;bottom:10px;width:92%}.phone.B .hero{padding:20px}.phone.B .metrics{max-width:75%;gap:5px}.phone.B .metric{border:none;padding:0}.phone.B .metric strong{font-size:23px}.phone.B .metric small{font-size:11px}.phone.B .ring{width:80px;height:80px;right:12px;top:52%}.phone.B .ring b{font-size:15px}.phone.B .tile{border-radius:24px;min-height:110px}.phone.C .metrics{gap:6px}.phone.C .metric{padding:9px 5px;text-align:center;border-radius:14px}.phone.C .metric strong{font-size:23px}.phone.C .metric small{font-size:11px}.phone.C .hero{padding:16px}.phone.C .grid{gap:2px;padding:5px}.phone.C .gem{width:44px;height:44px}.phone.C .tile{min-height:98px}.phone .feed .gem{width:36px;height:36px}\n.screen{border-radius:24px;box-shadow:none;overflow:visible;background:var(--base);padding:22px;margin:0 0 18px}\n.screen:before{border-radius:inherit}.screen.phone{padding:12px}.screen.phone .tile{font-size:clamp(11px,3.1vw,13px);overflow-wrap:anywhere;min-height:95px}\n.screen.phone .grid{gap:7px}.phone.C .grid{gap:0}.screen.phone .gem{width:44px;height:44px}\n.identity{text-align:left;min-width:0;overflow-wrap:anywhere}.identity>div{min-width:0}.line>.flex{flex-shrink:0}.screen.phone .identity h2{font-size:17px}\n.screen .tile{touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}\n.screen .dock{position:fixed;z-index:45;bottom:calc(8px + env(safe-area-inset-bottom))}\n.metric strong{overflow-wrap:anywhere}.phone .metric strong{font-size:22px}.phone.C .metric strong{font-size:20px}\n.screen.phone .hero{padding:14px}.screen.phone .hero h2{overflow-wrap:anywhere}\n@media(max-width:400px){.screen.phone .identity .avatar{width:37px;height:37px}.screen.phone .tile{font-size:12px}.screen.phone .grid{gap:4px}.screen.phone .metric{padding-inline:3px}.screen.phone .hero{padding:11px}}\n';
const icons={
room:'M2 9L12 4L22 9L12 14Z M6 11V17Q12 21 18 17V11 M22 9V16',
scan:'M3 9V4H8 M16 4H21V9 M3 15V20H8 M16 20H21V15 M3 12H21 M8 8H11 M13 16H16',
exam:'M8 5H5V21H19V5H16 M9 3H15V7H9Z M8 13L11 16L16 11',
people:'M15 8A4 4 0 1 1 7 8A4 4 0 1 1 15 8 M3 20C3 12 19 12 19 20 M18 5Q23 8 18 11 M19 14Q22 15 22 19',
score:'M4 5H15M4 10H11M4 15H8 M10 20L11 16L19 8L22 11L14 19Z M17 10L20 13',
clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12 M12 7V12L16 14',
check:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12 M8 12L11 15L16 9',
stats:'M4 20V12H7V20Z M11 20V4H14V20Z M18 20V9H21V20Z',
grade:'M12 3L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
qr:'M3 3H10V10H3Z M14 3H21V10H14Z M3 14H10V21H3Z M14 14H17V17H21V21 M14 20H16 M21 14V15',
paper:'M5 3H14L19 8V21H5Z M14 3V8H19 M9 12H15 M9 16H15',
book:'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',
export:'M12 3V15 M7 10L12 15L17 10 M4 15V21H20V15',
history:'M3 5V10H8 M3 10A9 9 0 1 1 5 18 M12 8V13L15 15',
settings:'M5 3V21 M12 3V21 M19 3V21 M2 8H8M9 16H15M16 8H22',
home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',
person:'M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8 M4 21C4 12 20 12 20 21Z',
bell:'M4 17Q6 15 6 10A6 6 0 0 1 18 10Q18 15 20 17Z M10 20Q12 22 14 20 M12 3V2',
search:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10 M15 15L21 21',
target:'M20 10A9 9 0 1 1 14 4 M16 12A4 4 0 1 1 12 8 M12 12L21 3 M17 3V7H21',
right:'M9 5L16 12L9 19',edit:'M4 8H20M4 16H20M8 5V11M16 13V19'}
const colors=['#277af3','#08b19d','#8853e9','#ed8534','#3975e4','#f05c77','#16a674','#7065e9','#f2a125','#357dd8','#11a9bc','#e16c59','#21a379','#6269cf','#647b9c']
const catalog=['room ห้องเรียน','scan สแกนรับงาน','exam ตรวจข้อสอบ','people รายชื่อ','score บันทึกคะแนน','clock งานค้างส่ง','check เช็กชื่อ','stats วิเคราะห์ผล','grade ผลการเรียน','qr พิมพ์ QR','paper กระดาษคำตอบ','book จัดการวิชา','export ส่งออกข้อมูล','history ประวัติการตรวจ','settings ตั้งค่าระบบ','person โปรไฟล์','home หน้าหลัก','bell แจ้งเตือน','target เป้าหมายเกรด','search ค้นหา'].map((v,i)=>[v.split(' ')[0],v.slice(v.indexOf(' ')+1),colors[i%15]])
const studentNames={4:'เช็กคะแนน',11:'เช็กงาน',2:'ผลสอบ',6:'ส่งแล้ว',7:'พัฒนาการ',9:'QR ของฉัน',15:'ข้อมูลส่วนตัว'}
let seq=0
function path(k,color='currentColor',weight=1.85){return '<path d="'+icons[k]+'" fill="none" stroke="'+color+'" stroke-width="'+weight+'" stroke-linecap="round" stroke-linejoin="round"/>'}
function icon(k){return '<svg aria-hidden="true" class=symbol viewBox="0 0 24 24">'+path(k)+'</svg>'}
function gem(i){
const [k,n,c]=catalog[i],id='g'+seq++
return `<svg class="gem" aria-hidden="true" viewBox="0 0 64 64"><defs>
<linearGradient id="${id}" x2=".72" y2="1"><stop stop-color="white"/><stop offset=".38" stop-color="${c}" stop-opacity=".68"/><stop offset="1" stop-color="${c}"/></linearGradient>
<linearGradient id="${id}r" x2=".24" y2="1"><stop stop-color="white" stop-opacity=".94"/><stop offset="1" stop-color="white" stop-opacity=".04"/></linearGradient></defs>
<rect x="8" y="6" width="50" height="52" rx="16" fill="${c}" transform="rotate(9 32 32)" opacity=".42"/>
<rect x="4" y="6" width="54" height="55" rx="17" fill="${c}"/><rect x="4" y="4" width="54" height="54" rx="17" fill="url(#${id})" stroke="url(#${id}r)" stroke-width="2"/>
<path d="M7 27Q30 18 54 22Q54 7 38 7H23Q7 7 7 23Z" fill="url(#${id}r)" opacity=".38"/>
<g transform="translate(12 14) scale(1.6)" opacity=".24">${path(k,'#052653',2.6)}</g><g transform="translate(12 11.5) scale(1.6)">${path(k,'white',2.1)}</g><path d="M11 51Q16 57 25 55" fill="none" stroke="white" opacity=".45" stroke-width="2" stroke-linecap="round"/></svg>`
}
function avatar(t){return `<svg class=avatar viewBox="0 0 64 64"><rect width="64" height="64" fill="${t?'#c9e0fc':'#fce0ca'}"/><path d="M12 39Q10 8 32 7Q53 6 52 43L47 51H17Z" fill="#282944"/><path d="M6 66Q7 47 29 45H35Q57 47 58 66" fill="${t?'#223b67':'#fafcff'}"/><path d="M26 38H38V49L32 56L26 49Z" fill="#edac87"/><ellipse cx="32" cy="28" rx="16" ry="17" fill="#ffd1af"/><path d="M15 28Q9 9 32 7Q50 8 49 29Q40 26 36 17Q30 24 15 28" fill="#282944"/><g fill="#362e3c"><circle cx="26" cy="30" r="1.6"/><circle cx="38" cy="30" r="1.6"/></g><path d="M29 37Q32 40 35 37" fill="none" stroke="#b46054" stroke-width="1.5" stroke-linecap="round"/><path d="M20 47L32 55L44 47L40 60L32 56L24 60Z" fill="${t?'white':'#2c4b8c'}"/>${t?'<g fill="none" stroke="#253652" stroke-width="1.4"><circle cx="26" cy="30" r="5"/><circle cx="38" cy="30" r="5"/><path d="M31 30H33"/></g>':''}</svg>`}
function hero(t,data,subject,term){
return `<section class=hero><svg class=wave viewBox="0 0 520 180" preserveAspectRatio="none"><circle cx="483" cy="185" r="157" fill="#fff" opacity=".09"/><circle cx="475" cy="190" r="120" fill="#fff" opacity=".11"/>${Array.from({length:20},(_,i)=>`<path d="M 40 ${205+i} C 290 ${170-i*4} 370 ${210-i*4} 540 ${15+i*3}" fill="none" stroke="white" opacity=".2" stroke-width=".75"/>`).join('')}</svg><div class=line><div><div class=eyebrow>${esc(subject)}</div><h2>${t?'ห้องเรียนของฉัน':'คะแนนของฉัน'}</h2></div><span class=tag>${esc(term)}</span></div><div class=metrics>${data.map(([v,l])=>`<div class=metric><strong>${esc(v)}</strong><small>${l}</small></div>`).join('')}</div></section>`
}
const $=id=>document.getElementById(id),esc=x=>escapeHtml(String(x??'')),cfg=()=>STATE.systemConfig||{}
const jump=el=>el?.scrollIntoView({block:'start',behavior:'smooth'})
const panel=(title,body)=>Account.panel(title,body)
const button=(text,fn)=>'<button class="vbtn" onclick="'+fn+'">'+esc(text)+'</button>'
const fail=e=>showToast(e.message||String(e),'error')
catalog.push(['settings','ผู้ดูแลระบบ','#435eb7'])
function mount(el,t,data,title,sub,subject,term,owner,action,examOnly=false){
 const root=el.shadowRoot||el.attachShadow({mode:'open'})
 const defaults=t?Array.from({length:15},(_,i)=>i):examOnly?[2,9,15]:[4,11,2,5,6,18,7,9,15]
 if(t&&cfg().user==='admin')defaults.push(20)
 const key='hub5.menu.'+(t?owner:examOnly?'examOnly':'student')
 let order=defaults,edit=false,pick=null
 try{const saved=JSON.parse(safeStorageGet(key,'[]'));if(Array.isArray(saved))order=[...new Set([...saved.filter(x=>defaults.includes(x)),...defaults])]}catch{}
 function draw(){
   const label=i=>!t&&studentNames[i]||catalog[i][1]
   const dock=t||examOnly?'':'<div class=dock>'+[16,11,4,15].map((v,i)=>'<button data-go="'+v+'">'+icon(catalog[v][0])+['หน้าหลัก','งานของฉัน','คะแนน','โปรไฟล์'][i]+'</button>').join('')+'</div>'
   root.innerHTML='<style>'+skin+'</style><div class="screen '+(t?'A':'C')+'"><div class=line><button class=identity data-go="15">'+avatar(t)+'<div><h2>'+esc(title)+'</h2><small>'+esc(sub)+'</small></div></button><div class=flex>'+(t?'<button class=round data-go="19" aria-label="ค้นหา">'+icon('search')+'</button>':'')+'<button class="round '+(!examOnly&&Number(data[2][0])>0?'dot':'')+'" data-go="5" aria-label="'+(examOnly?'ผลสอบ':'งานค้างส่ง')+'">'+icon('bell')+'</button></div></div>'+
    hero(t,data,subject,term)+'<div class=title><h2>'+(edit?(pick===null?'เลือกเมนูที่จะย้าย':'เลือกตำแหน่งใหม่'):t?'เครื่องมือครู':'เมนูของฉัน')+'</h2><button class=link>'+icon('edit')+(edit?'เสร็จสิ้น':'จัดเรียง')+'</button></div><div class=grid>'+
    order.map((i,j)=>'<button class="tile '+(pick===i?'picked':'')+'" data-go="'+i+'">'+gem(i)+'<span>'+esc(label(i))+'</span>'+(edit?'<span class=order>'+(j+1)+'</span>':i===5&&Number(data[2][0])>0?'<span class=badge>'+esc(data[2][0])+'</span>':'')+'</button>').join('')+'</div>'+dock+'</div>'
   root.querySelector('.link').onclick=()=>{edit=!edit;pick=null;draw()}
   for(const b of root.querySelectorAll('[data-go]')){
     const i=Number(b.dataset.go),tile=b.classList.contains('tile')
     let timer
     b.onpointerdown=()=>{if(tile&&!edit)timer=setTimeout(()=>{pick=i;edit=true;draw()},580)}
     b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(timer)
     b.oncontextmenu=e=>e.preventDefault()
     b.onclick=()=>{
       if(!edit||!tile)return action(i)
       if(pick===null)pick=i
       else{const pos=order.indexOf(i);order.splice(order.indexOf(pick),1);order.splice(pos,0,pick);pick=null;safeStorageSet(key,JSON.stringify(order))}
       draw()
     }
   }
   layout(el)
 }
 draw()
}
function layout(el){
 const page=el?.shadowRoot?.querySelector('.screen')
 if(!page)return
 const w=el.clientWidth
 page.classList.toggle('phone',w<610);page.classList.toggle('pad',w>=610&&w<990)
 page.classList.toggle('dark',document.documentElement.classList.contains('dark'))
}
function layoutAll(){layout($('teacherHub5'));layout($('studentHub5'))}
window.addEventListener('resize',layoutAll)
new MutationObserver(layoutAll).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
function teacher(){
 const c=cfg(),rooms=STATE.classes||[],ready=$('kpiRooms').textContent!=='-'
 const missing=rooms.reduce((n,r)=>n+Math.max(0,(r.totalCells||0)-(r.submittedCells||0)),0)
 const courses=c.courses?.map(r=>r.subject)
 const name=c.displayName||c.username||c.user
 mount($('teacherHub5'),true,[[$('kpiRooms').textContent,'ห้องเรียน'],[$('kpiStudents').textContent,'นักเรียน'],[ready?missing:'–','งานค้างส่ง']],name?'สวัสดี '+name:'สวัสดีครับ','โรงเรียนตากพิทยาคม · '+(c.user==='admin'?'ผู้ดูแลระบบ':'ครูผู้สอน'),[...new Set(courses)].join(' · ')||c.subjectName||'ภาพรวมวันนี้',c.termLabel||'', 't.'+(c.user||'guest'),teacherAction)
 $('courses5').innerHTML=Array.isArray(c.courses)?(c.courses.length?c.courses.map(r=>'<span class="badge badge-primary">'+esc(r.room)+' · '+esc(r.subject)+'</span>').join(' '):'ยังไม่มีห้องที่ได้รับมอบหมาย กรุณาติดต่อผู้ดูแล'):''
 $('issueStudent51').hidden=!Account.studentReady||!(c.user==='admin'||c.courses?.length)
 $('manage5').hidden=Array.isArray(c.courses)
}
function teacherAction(i){
 const classroom=sub=>{STATE.classSub=sub;switchTab('classroom')}
 const rooms=()=>jump($('roomSearch4'))
 const actions=[
 rooms,()=>{if(STATE.currentClass)switchTab('scan');else{rooms();showToast('เลือกห้องเรียนเพื่อสแกน','warning')}},
 ()=>switchTab('omr'),()=>classroom('list'),()=>classroom('exams'),
 ()=>{jump($('atRiskThreshold').closest('.card'));$('atRiskThreshold').value='1';loadAtRiskStudents()},
 ()=>Silver.roll(),()=>switchTab('analytics'),()=>Silver.grades(),()=>switchTab('printqr'),
 ()=>{switchTab('omr');showToast('เลือกวิชาและชุดสอบเพื่อสร้างกระดาษคำตอบ','info')},
 ()=>Array.isArray(cfg().courses)?profile():Registry.teaching(),
 ()=>{classroom('matrix');showToast('เลือกห้องแล้วกดส่งออก CSV','info')},
 ()=>classroom('logs'),()=>switchTab('settings'),profile,null,null,null,()=>Silver.search(),admin]
 actions[i]?.()
}
function student(d,pending,done,total){
 const val=v=>v==null||String(v).trim()===''||String(v).startsWith('#')||v==='-'?'รอผล':v
 const el=document.createElement('div');el.id='studentHub5';$('studentResultArea').prepend(el)
 const area=$('studentResultArea')
 mount(el,false,d.examOnly?[[d.published?.length||0,'ผลสอบ'],[d.sheetName,'ห้อง'],[d.no,'เลขที่']]:[[val(d.grandTotal),'คะแนนรวม'],[val(d.grade),'เกรดปัจจุบัน'],[pending,'ค้าง / รอแก้']],d.fullName,'ห้อง '+d.sheetName+' · เลขที่ '+d.no,d.portalConfig?.subjectName||'ผลการเรียน',d.portalConfig?.termLabel||'', 's.'+d.studentId,i=>{
   if(i===16)return jump(el)
   if(d.examOnly&&i===5)return jump(area.querySelector('.released5'))
   if([5,6,11].includes(i)){
     setStudentItemFilter(i===5?'pending':i===6?'done':'all')
     return jump(area.querySelector('.portal-tables-grid')?.previousElementSibling)
   }
   if(i===2)return jump(area.querySelector('.released5 h2')||area.querySelector('.exam-grid'))
   if(i===4||i===18)return jump(area.querySelector('.term-result'))
   if(i===9){
     if(!d.studentId||!d.sheetName)return showToast('ไม่พบรหัสหรือห้องเรียน','warning')
     panel('QR ของฉัน','<div id="myQR5"></div><p>ใช้ยืนยันการส่งงานกับครูเท่านั้น</p>')
     return renderQrImage($('myQR5'),d.sheetName+'|'+d.studentId,190)
   }
   if(i===7)return panel('ความคืบหน้าการส่งงาน','<p>ส่งแล้ว '+done+' จาก '+total+' งาน</p><progress max="'+Math.max(1,total)+'" value="'+done+'"></progress>')
   panel('ข้อมูลส่วนตัว','<h3>'+esc(d.fullName)+'</h3><p>ห้อง '+esc(d.sheetName)+' · เลขที่ '+esc(d.no)+'</p>'+(!Account.hasStudentSession()?button('เปลี่ยนนักเรียน','Account.close();clearSavedStudentProfile();window.scrollTo(0,0)'):button('ออกจากระบบ','Account.exit()')))
 },!!d.examOnly)
}
function profile(){
 const c=cfg()
 panel('โปรไฟล์ครู','<p>รหัสครู '+esc(c.user)+'</p>'+(c.hubVersion===5?'<label>ชื่อที่แสดง<input class=input maxlength=90 id=name5 autocomplete=name value="'+esc(c.displayName)+'"></label><button class="vbtn main" id=saveName5>บันทึกชื่อ</button>':'<p>ต้องอัปเดต Code.gs V5 เพื่อบันทึกชื่อ</p>')+(c.courses||[]).map(r=>'<p>'+esc(r.room)+' · '+esc(r.subject)+'</p>').join(''))
 if($('saveName5'))$('saveName5').onclick=async function(){
   this.disabled=true
   try{const x=await apiTeacher('profile5',{displayName:$('name5').value});if(cfg()===c){Object.assign(c,x);teacher();Account.close();showToast('บันทึกชื่อแล้ว','success')}}
   catch(e){$('aResult').textContent=e.message}finally{this.disabled=false}
 }
}
async function admin(){
 if(cfg().user!=='admin')return
 panel('จัดการผู้ใช้งาน','<div id=admin5>กำลังโหลดบัญชีและทะเบียน…</div>')
 const box=$('admin5')
 if(cfg().hubVersion!==5){box.textContent='กรุณาอัปเดต Code.gs V5 ในการปรับใช้เดิม';return}
 try{
 const data=await apiTeacher('admin5')
 if(!box.isConnected)return
 function list(stu=false){
   box.innerHTML='<div class=schoolTools><button class=vbtn id=teachers5>ครู ('+data.teachers.length+')</button><button class=vbtn id=students5>นักเรียน ('+data.students.length+')</button>'+button('รหัสเชิญ / สถานะบัญชี','Account.invite()')+'</div><input class=input type=search id=search5 placeholder="ค้นหาชื่อ รหัส บัญชี หรือห้อง"><div id=rows5></div>'
   $('teachers5').onclick=()=>list();$('students5').onclick=()=>list(true)
   const rows=stu?data.students:data.teachers
   function render(){
     const q=$('search5').value.toLowerCase().trim(),root=$('rows5')
     root.replaceChildren()
     rows.forEach(a=>{
       const courses=a.courses?.map(r=>r.room+' '+r.subject).join(', ')
       const title=[a.ref,a.name,a.username,a.room,courses].filter(Boolean).join(' · ')
       if(!title.toLowerCase().includes(q))return
       const line=document.createElement('div');line.className='line5'
       line.innerHTML='<b>'+esc(title)+'</b><small>'+esc(a.status||'ใช้ทะเบียน')+(stu?' · เลขที่ '+esc(a.no)+(a.registry==='hold'?' · พักทะเบียน':''):a.ref==='admin'?' · ผู้ดูแล':a.courses===null?' · ใช้ห้องเดิม':!a.courses.length?' · ยังไม่มีห้อง':'')+'</small>'
       if(!stu&&a.ref!=='admin'){const b=document.createElement('button');b.className='vbtn';b.textContent='กำหนดวิชาและห้อง';b.onclick=()=>assign(a);line.append(b)}
       if(Account.studentReady&&stu&&a.registry==='active'){const b=document.createElement('button');b.className='vbtn';b.textContent='เปิดใช้งาน / กู้บัญชี';b.onclick=()=>issueStudent(a.ref,a.room);line.append(b)}
       root.append(line)
     })
     if(!root.childElementCount)root.textContent='ไม่พบรายการ'
   }
   $('search5').oninput=render;render()
 }
 function assign(a){
   box.innerHTML='<h3>'+esc(a.name||a.ref)+'</h3><p>กรอกวิชาข้างชีตห้องที่สอน เว้นว่างเพื่อไม่มอบหมาย ชีตละหนึ่งวิชา</p><div id=courseList5></div><div class=schoolTools><button class=vbtn id=back5>ย้อนกลับ</button><button class="vbtn main" id=save5>บันทึกการมอบหมาย</button></div>'
   const inputs=data.rooms.map(room=>{
     const label=document.createElement('label');label.textContent=room
     const input=document.createElement('input');input.maxLength=90;input.className='input';input.placeholder='เช่น E22102 ภาษาอังกฤษพื้นฐาน';input.value=a.courses?.find(x=>x.room===room)?.subject||''
     label.append(input);$('courseList5').append(label);return input
   })
   $('back5').onclick=()=>list()
   $('save5').onclick=async function(){
     const courses=inputs.map((x,i)=>({subject:x.value.trim(),room:data.rooms[i]})).filter(r=>r.subject)
     if(!confirm('แทนที่การมอบหมายทั้งหมดของ '+a.ref+' ด้วย '+courses.length+' ห้อง'+(courses.length?'':' ครูจะไม่เห็นห้องสอน')))return
     this.disabled=true
     try{const r=await apiTeacher('assign5',{book:data.book,ref:a.ref,revision:a.revision,courses})
       a.courses=courses;a.revision=r.revision;if(box.isConnected){list();$('aResult').textContent='บันทึกแล้ว ให้ครูโหลดข้อมูลใหม่'}}
     catch(e){if(box.isConnected)$('aResult').textContent=e.message}finally{this.disabled=false}
   }
 }
 list()
 }catch(e){box.textContent=e.message}
}
function issueStudent(ref='',room=''){
 panel('รหัสเปิดใช้งานนักเรียน','<p>ตรวจสอบตัวตนก่อนส่งรหัสส่วนตัวให้เจ้าของบัญชีเท่านั้น</p><label>ห้อง เช่น 2/4<input class=input id=room51></label><label>รหัสนักเรียน 5 หลัก<input class=input id=ref51 inputmode=numeric maxlength=5></label><button class="vbtn main" id=issue51>ออกรหัสครั้งแรก</button>'+(cfg().user==='admin'?'<button class=vbtn id=reset51>ออกรหัสกู้บัญชี</button>':''))
 $('room51').value=room||STATE.currentClass||''
 $('ref51').value=ref
 const box=$('aResult')
 async function make(reset){
   if(!confirm('ยืนยันตรวจตัวตนนักเรียน '+$('ref51').value+' แล้ว และต้องการออกรหัสใหม่'))return
   const buttons=[...$('admin41').querySelectorAll('button')];buttons.forEach(b=>b.disabled=true)
   box.textContent='กำลังสร้างรหัส'
   try{const r=await apiTeacher('studentCode51',{ref:$('ref51').value,room:$('room51').value,reset})
    box.textContent='ใช้ได้ครั้งเดียวภายใน '+(reset?'10 นาที':'7 วัน')+'  '+r.code
   }catch(e){box.textContent=e.message}
   finally{buttons.forEach(b=>b.disabled=false)}
 }
 $('issue51').onclick=()=>make(false)
 if($('reset51'))$('reset51').onclick=()=>make(true)
}
return {teacher,student,profile,admin,layoutAll,issueStudent}
})()

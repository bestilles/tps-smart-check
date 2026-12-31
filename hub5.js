const Hub5=(()=>{
const skin=`
*{box-sizing:border-box}
:host{
  display:block;
  font-family:'Inter','LINE Seed Sans TH',-apple-system,BlinkMacSystemFont,sans-serif;
  font-synthesis:none;
  color:var(--ink);
}
button{font:inherit;cursor:pointer;border:0;color:inherit;padding:0;background:transparent;transition:background .15s ease,border-color .15s ease,transform .12s ease,box-shadow .15s ease}
button:active{transform:scale(.985)}
button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
h1,h2,h3,p{margin:0}
svg{display:block;flex-shrink:0}

.screen{
  --ink:#0f172a;
  --sub:#64748b;
  --surface:#ffffff;
  --surface-alt:#f8fafc;
  --edge:#e2e8f0;
  --edge-strong:#cbd5e1;
  --accent:#1d4ed8;
  --accent-soft:#eff6ff;
  --danger:#e11d48;
  display:grid;
  gap:14px;
  margin:0 0 16px;
}
.screen.C{
  --accent:#047857;
  --accent-soft:#ecfdf5;
}
.screen.dark{
  --ink:#f1f5f9;
  --sub:#94a3b8;
  --surface:#111827;
  --surface-alt:#1a2234;
  --edge:#1f2937;
  --edge-strong:#334155;
  --accent:#3b82f6;
  --accent-soft:rgba(59,130,246,.14);
}
.screen.C.dark{
  --accent:#10b981;
  --accent-soft:rgba(16,185,129,.15);
}

.hero{
  position:relative;
  overflow:hidden;
  border-radius:18px;
  padding:20px 22px;
  color:#ffffff;
  background:linear-gradient(135deg,#0f172a 0%,#172554 55%,#1e3a8a 100%);
  border:1px solid rgba(255,255,255,.1);
  box-shadow:0 10px 26px -8px rgba(15,23,42,.28);
  isolation:isolate;
}
.screen.C .hero{
  background:linear-gradient(135deg,#0f172a 0%,#11423f 55%,#065f46 100%);
}
.hero::before{
  content:"";
  position:absolute;
  inset:0;
  z-index:-1;
  background-image:
    linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),
    linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);
  background-size:24px 24px;
  mask-image:radial-gradient(ellipse at 80% 20%,#000 20%,transparent 78%);
  -webkit-mask-image:radial-gradient(ellipse at 80% 20%,#000 20%,transparent 78%);
}

.hero-top{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:12px;
  flex-wrap:wrap;
}
.identity{
  display:flex;
  align-items:center;
  gap:13px;
  text-align:left;
  min-width:0;
}
.monogram{
  width:46px;
  height:46px;
  border-radius:12px;
  background:rgba(255,255,255,.13);
  border:1px solid rgba(255,255,255,.22);
  display:grid;
  place-items:center;
  font-weight:800;
  font-size:17px;
  color:#ffffff;
  letter-spacing:-.02em;
  flex-shrink:0;
}
.id-text{min-width:0}
.eyebrow{
  font-size:11.5px;
  font-weight:700;
  letter-spacing:.04em;
  text-transform:uppercase;
  color:rgba(255,255,255,.72);
  margin-bottom:2px;
}
.identity h2{
  font-size:20px;
  font-weight:800;
  letter-spacing:-.02em;
  line-height:1.25;
  color:#ffffff;
  overflow-wrap:anywhere;
}
.identity small{
  display:block;
  font-size:12.5px;
  color:rgba(255,255,255,.76);
  margin-top:2px;
  overflow-wrap:anywhere;
}

.hero-actions{
  display:flex;
  align-items:center;
  gap:7px;
  flex-wrap:wrap;
}
.tag{
  display:inline-flex;
  align-items:center;
  height:32px;
  padding:0 11px;
  border-radius:999px;
  background:rgba(255,255,255,.12);
  border:1px solid rgba(255,255,255,.2);
  font-size:12px;
  font-weight:700;
  color:#f8fafc;
  white-space:nowrap;
}
.hero-btn{
  position:relative;
  height:34px;
  padding:0 11px;
  border-radius:10px;
  background:rgba(255,255,255,.11);
  border:1px solid rgba(255,255,255,.2);
  color:#ffffff;
  display:inline-flex;
  align-items:center;
  gap:6px;
  font-size:12.5px;
  font-weight:600;
}
.hero-btn:hover{background:rgba(255,255,255,.2)}
.hero-btn.icon-only{width:34px;padding:0;justify-content:center}
.hero-btn.dot::after{
  content:"";
  position:absolute;
  top:6px;
  right:6px;
  width:7px;
  height:7px;
  border-radius:50%;
  background:#fb7185;
  box-shadow:0 0 0 1.5px #172554;
}

.metrics{
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:10px;
  margin-top:16px;
  padding-top:15px;
  border-top:1px solid rgba(255,255,255,.14);
}
.metric{
  text-align:left;
  padding:8px 12px;
  border-radius:12px;
  background:rgba(255,255,255,.07);
  border:1px solid rgba(255,255,255,.1);
  min-width:0;
}
button.metric:hover{background:rgba(255,255,255,.14)}
.metric strong{
  display:block;
  font-size:24px;
  font-weight:800;
  line-height:1.18;
  letter-spacing:-.025em;
  font-variant-numeric:tabular-nums;
  color:#ffffff;
  overflow-wrap:anywhere;
}
.metric small{
  display:block;
  margin-top:2px;
  font-size:12px;
  color:rgba(255,255,255,.76);
}

.cmd-panel{
  background:var(--surface);
  border:1px solid var(--edge);
  border-radius:16px;
  padding:14px 16px;
  box-shadow:0 1px 2px rgba(15,23,42,.04);
}
.panel-head{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  margin-bottom:10px;
}
.panel-head h3{
  font-size:13px;
  font-weight:700;
  color:var(--sub);
  letter-spacing:.01em;
}
.edit-link{
  display:inline-flex;
  align-items:center;
  gap:5px;
  font-size:12.5px;
  font-weight:600;
  color:var(--accent);
  padding:4px 8px;
  border-radius:8px;
}
.edit-link:hover{background:var(--accent-soft)}
.edit-link svg{width:14px;height:14px}

.grid{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:8px;
}
.screen.C .grid{
  grid-template-columns:repeat(3,minmax(0,1fr));
}
.tile{
  position:relative;
  min-width:0;
  display:flex;
  align-items:center;
  gap:10px;
  padding:10px 12px;
  border-radius:12px;
  background:var(--surface-alt);
  border:1px solid var(--edge);
  text-align:left;
  font-size:13.5px;
  font-weight:650;
  color:var(--ink);
  touch-action:pan-y;
  user-select:none;
  -webkit-user-select:none;
}
.tile:hover{
  background:var(--surface);
  border-color:var(--accent);
  box-shadow:0 3px 10px -3px rgba(15,23,42,.08);
}
.tile.picked{
  outline:2px solid var(--accent);
  background:var(--accent-soft);
}
.ic-box{
  width:34px;
  height:34px;
  border-radius:9px;
  background:var(--accent-soft);
  color:var(--accent);
  display:grid;
  place-items:center;
  flex-shrink:0;
}
.ic-box svg{width:18px;height:18px}
.tile-label{
  flex:1;
  min-width:0;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
.badge,.order{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-width:20px;
  height:20px;
  padding:0 6px;
  border-radius:999px;
  font-size:11px;
  font-weight:700;
  font-variant-numeric:tabular-nums;
  flex-shrink:0;
}
.badge{background:var(--danger);color:#fff}
.order{background:var(--accent);color:#fff}
.symbol{width:17px;height:17px}

.pad .grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.phone .hero{padding:16px}
.phone .identity h2{font-size:17.5px}
.phone .monogram{width:40px;height:40px;font-size:15px;border-radius:10px}
.phone .metrics{gap:7px;margin-top:13px;padding-top:12px}
.phone .metric{padding:7px 9px}
.phone .metric strong{font-size:19px}
.phone .metric small{font-size:11px}
.phone .cmd-panel{padding:12px}
.phone .grid,.phone.C .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.phone .tile{padding:9px 10px;font-size:12.5px;gap:8px}
.phone .ic-box{width:30px;height:30px;border-radius:8px}
.phone .ic-box svg{width:16px;height:16px}
`;

const icons={
  room:'M3 10.5L12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  scan:'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3M16 20h3a1 1 0 0 0 1-1v-3M5 12h14',
  exam:'M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 2h6v4H9zM8.5 13.5l2.5 2.5 4.5-4.5',
  people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  score:'M4 6h11M4 11h8M4 16h6M13 19.5l1-3.5 5.5-5.5 2.5 2.5-5.5 5.5z',
  clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3.5 2',
  check:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8.5 12.5l2.5 2.5 4.8-5',
  stats:'M4 20V11h3.5v9zM10.25 20V5h3.5v15zM16.5 20v-7H20v7z',
  grade:'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9z',
  qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4M14 20h2M21 14v1',
  paper:'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',
  book:'M12 6C9 4 4.5 4.5 2 5.5v13.5c2.5-1 7-1.5 10 .5 3-2 7.5-1.5 10-.5V5.5C19.5 4.5 15 4 12 6zm0 0v13.5',
  export:'M12 3v12M7.5 10.5L12 15l4.5-4.5M4 16v4h16v-4',
  history:'M3 5v5h5M3.5 10a8.5 8.5 0 1 1 1.8 7.5M12 8v4.5l3 1.8',
  settings:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M4 8h4M16 8h4M9 16h6',
  person:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5',
  home:'M3 11l9-7.5L21 11v9.5h-5.5v-6h-7v6H3z',
  bell:'M5 17c1.3-1.5 1.5-4.5 1.5-7a5.5 5.5 0 0 1 11 0c0 2.5.2 5.5 1.5 7zM10 20c.8 1.2 3.2 1.2 4 0',
  search:'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14M15.5 15.5L21 21',
  target:'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  edit:'M4 8h16M4 16h16M8 5v6M16 13v6',
  key:'M15 7a4 4 0 1 0-3.8 5.2L5 18.4V21h2.8l1.6-1.6v-1.8h1.8l1.9-1.9A4 4 0 0 0 15 7z'
};

const catalog=[
  ['room','เลือกห้องเรียน'],      // 0
  ['scan','สแกนรับงาน'],          // 1
  ['exam','ศูนย์ข้อสอบ OMR'],     // 2
  ['people','รายชื่อ & เช็คงาน'], // 3
  ['score','บันทึกคะแนนสอบ'],     // 4
  ['clock','ติดตามงานค้างส่ง'],   // 5
  ['check','เช็กชื่อเข้าเรียน'],  // 6
  ['stats','วิเคราะห์สถิติ'],     // 7
  ['grade','สรุปเกรดเฉลี่ย'],     // 8
  ['qr','พิมพ์สติกเกอร์ QR'],    // 9
  ['paper','กระดาษคำตอบ'],        // 10
  ['book','จัดการวิชาที่สอน'],    // 11
  ['export','ส่งออกตารางคะแนน'],  // 12
  ['history','ประวัติการตรวจ'],   // 13
  ['settings','ตั้งค่าระบบ'],     // 14
  ['person','โปรไฟล์'],           // 15
  ['home','หน้าหลัก'],            // 16
  ['bell','แจ้งเตือน'],           // 17
  ['target','สรุปผลทั้งเทอม'],    // 18
  ['search','ค้นหาด่วน'],         // 19
  ['settings','จัดการผู้ใช้งาน'], // 20
  ['key','รหัสเปิดบัญชี นร.']     // 21
];

const studentNames={
  4:'สรุปคะแนนรวม',
  11:'รายการงานทั้งหมด',
  2:'ผลคะแนนสอบ',
  5:'งานค้าง / รอแก้',
  6:'งานที่ส่งแล้ว',
  18:'เกรดและเป้าหมาย',
  7:'ความคืบหน้า',
  9:'QR ส่งงานของฉัน',
  15:'ข้อมูลนักเรียน'
};

function icon(k){
  return '<svg aria-hidden="true" class="symbol" viewBox="0 0 24 24"><path d="'+(icons[k]||icons.room)+'" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

const $=id=>document.getElementById(id),esc=x=>escapeHtml(String(x??'')),cfg=()=>STATE.systemConfig||{};
const jump=el=>el?.scrollIntoView({block:'start',behavior:'smooth'});
const panel=(title,body)=>Account.panel(title,body);
const button=(text,fn,cls='vbtn')=>'<button class="'+cls+'" onclick="'+fn+'">'+esc(text)+'</button>';

function initialsOf(text,fallback='TP'){
  const clean=String(text||'').replace(/^(สวัสดี\s*|ครู|คุณครู|เด็กชาย|เด็กหญิง|นาย|นางสาว|ด\.ช\.|ด\.ญ\.)\s*/g,'').trim();
  if(!clean)return fallback;
  const parts=clean.split(/\s+/).filter(Boolean);
  if(parts.length>=2)return ([...parts[0]][0]||'')+([...parts[1]][0]||'');
  return [...clean].slice(0,2).join('').toUpperCase();
}

function mount(el,t,data,title,sub,subject,term,owner,action,examOnly=false,mono=''){
  if(!el)return;
  const root=el.shadowRoot||el.attachShadow({mode:'open'});
  const c=cfg();
  const defaults=t?[1,2,6,3,4,5,7,8,9,11,12,14]:examOnly?[2,9,15]:[11,5,6,2,7,9];
  if(t&&c.user==='admin')defaults.push(20);
  if(t&&Account.studentReady&&(c.user==='admin'||c.courses?.length))defaults.push(21);
  const key='hub5.clean.'+(t?owner:examOnly?'examOnly':'student');
  let order=defaults.slice(),edit=false,pick=null;
  try{
    const saved=JSON.parse(safeStorageGet(key,'[]'));
    if(Array.isArray(saved))order=[...new Set([...saved.filter(x=>defaults.includes(x)),...defaults])];
  }catch{}

  function draw(){
    const label=i=>(!t&&studentNames[i])||catalog[i][1];
    const hasAlert=!examOnly&&Number(data[2]?.[0])>0;
    const rightActions=t
      ? (term?'<span class="tag">'+esc(term)+'</span>':'')+
        '<button class="hero-btn icon-only" data-go="19" title="ค้นหานักเรียน / ห้อง (⌘K)" aria-label="ค้นหา">'+icon('search')+'</button>'+
        '<button class="hero-btn '+(hasAlert?'dot':'')+'" data-go="5" title="ดูงานค้างส่ง">'+icon('bell')+'<span>ค้างส่ง</span></button>'+
        '<button class="hero-btn icon-only" data-go="15" title="โปรไฟล์ครู" aria-label="โปรไฟล์ครู">'+icon('person')+'</button>'
      : (term?'<span class="tag">'+esc(term)+'</span>':'')+
        '<button class="hero-btn" data-go="9">'+icon('qr')+'<span>QR ของฉัน</span></button>'+
        '<button class="hero-btn" data-go="15">'+icon('person')+'<span>'+(Account.hasStudentSession()?'บัญชี':'สลับคน')+'</span></button>';

    const metricsHtml=data.map(([v,l],idx)=>{
      const goIdx=t?(idx===0?0:idx===1?3:5):(examOnly?2:idx===2?5:4);
      return '<button type="button" class="metric" data-go="'+goIdx+'"><strong>'+esc(v)+'</strong><small>'+esc(l)+'</small></button>';
    }).join('');

    root.innerHTML='<style>'+skin+'</style>'+
      '<div class="screen '+(t?'A':'C')+'">'+
        '<section class="hero">'+
          '<div class="hero-top">'+
            '<button type="button" class="identity" data-go="15">'+
              '<div class="monogram">'+esc(mono||initialsOf(title,t?'ครู':'นร'))+'</div>'+
              '<div class="id-text">'+
                '<div class="eyebrow">'+esc(subject)+'</div>'+
                '<h2>'+esc(title)+'</h2>'+
                '<small>'+esc(sub)+'</small>'+
              '</div>'+
            '</button>'+
            '<div class="hero-actions">'+rightActions+'</div>'+
          '</div>'+
          '<div class="metrics">'+metricsHtml+'</div>'+
        '</section>'+
        '<section class="cmd-panel">'+
          '<div class="panel-head">'+
            '<h3>'+(edit?(pick===null?'แตะปุ่มที่ต้องการย้ายตำแหน่ง':'แตะตำแหน่งปลายทาง'):(t?'ทางลัดงานสอนและเครื่องมือด่วน':'ทางลัดตรวจสอบผลการเรียน'))+'</h3>'+
            '<button type="button" class="edit-link">'+icon('edit')+'<span>'+(edit?'เสร็จสิ้น':'จัดเรียง')+'</span></button>'+
          '</div>'+
          '<div class="grid">'+
            order.map((i,j)=>{
              const [ic]=catalog[i];
              const showBadge=!edit&&i===5&&hasAlert;
              return '<button type="button" class="tile '+(pick===i?'picked':'')+'" data-go="'+i+'">'+
                '<span class="ic-box">'+icon(ic)+'</span>'+
                '<span class="tile-label">'+esc(label(i))+'</span>'+
                (edit?'<span class="order">'+(j+1)+'</span>':showBadge?'<span class="badge">'+esc(data[2][0])+'</span>':'')+
              '</button>';
            }).join('')+
          '</div>'+
        '</section>'+
      '</div>';

    root.querySelector('.edit-link').onclick=()=>{edit=!edit;pick=null;draw()};
    for(const b of root.querySelectorAll('[data-go]')){
      const i=Number(b.dataset.go),isTile=b.classList.contains('tile');
      let timer;
      b.onpointerdown=()=>{if(isTile&&!edit)timer=setTimeout(()=>{pick=i;edit=true;draw()},580)};
      b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(timer);
      b.oncontextmenu=e=>e.preventDefault();
      b.onclick=()=>{
        if(!edit||!isTile)return action(i);
        if(pick===null)pick=i;
        else{
          const pos=order.indexOf(i);
          order.splice(order.indexOf(pick),1);
          order.splice(pos,0,pick);
          pick=null;
          safeStorageSet(key,JSON.stringify(order));
        }
        draw();
      };
    }
    layout(el);
  }
  draw();
}

function layout(el){
  const page=el?.shadowRoot?.querySelector('.screen');
  if(!page)return;
  const w=el.clientWidth||window.innerWidth;
  page.classList.toggle('phone',w<600);
  page.classList.toggle('pad',w>=600&&w<960);
  page.classList.toggle('dark',document.documentElement.classList.contains('dark'));
}
function layoutAll(){layout($('teacherHub5'));layout($('studentHub5'))}
window.addEventListener('resize',layoutAll,{passive:true});
new MutationObserver(layoutAll).observe(document.documentElement,{attributes:true,attributeFilter:['class']});

function teacher(){
  const c=cfg(),rooms=STATE.classes||[],ready=$('kpiRooms')&&$('kpiRooms').textContent!=='-';
  const missing=rooms.reduce((n,r)=>n+Math.max(0,(r.totalCells||0)-(r.submittedCells||0)),0);
  const courses=c.courses?.map(r=>r.subject);
  const name=c.displayName||c.username||c.user;
  mount(
    $('teacherHub5'),
    true,
    [
      [$('kpiRooms')?.textContent||'-','ห้องเรียนที่สอน'],
      [$('kpiStudents')?.textContent||'-','นักเรียนทั้งหมด'],
      [ready?missing:'–','งานค้างส่งรวม']
    ],
    name?'สวัสดี '+name:'สวัสดีคุณครูผู้สอน',
    'โรงเรียนตากพิทยาคม · '+(c.user==='admin'?'ผู้ดูแลระบบ':'ครูผู้สอน'),
    [...new Set(courses)].join(' · ')||c.subjectName||'TPS Smart Check Academic Studio',
    c.termLabel||'',
    't.'+(c.user||'guest'),
    teacherAction,
    false,
    initialsOf(name,'ครู')
  );
  if($('courses5')){
    $('courses5').innerHTML=Array.isArray(c.courses)
      ? (c.courses.length
          ? c.courses.map(r=>'<span class="badge badge-primary">'+esc(r.room)+' · '+esc(r.subject)+'</span>').join(' ')
          : '<span class="badge badge-warning">ยังไม่มีห้องที่ได้รับมอบหมาย กรุณาติดต่อผู้ดูแล</span>')
      : '';
  }
  if($('issueStudent51'))$('issueStudent51').hidden=!Account.studentReady||!(c.user==='admin'||c.courses?.length);
  if($('manage5'))$('manage5').hidden=Array.isArray(c.courses);
}

function teacherAction(i){
  const classroom=sub=>{STATE.classSub=sub;switchTab('classroom')};
  const rooms=()=>jump($('roomSearch4'));
  const actions=[
    rooms,
    ()=>{if(STATE.currentClass)switchTab('scan');else{rooms();showToast('เลือกห้องเรียนด้านล่างเพื่อเริ่มสแกน','warning')}},
    ()=>switchTab('omr'),
    ()=>classroom('list'),
    ()=>classroom('exams'),
    ()=>{jump($('atRiskThreshold')?.closest('.card'));if($('atRiskThreshold'))$('atRiskThreshold').value='1';loadAtRiskStudents()},
    ()=>Silver.roll(),
    ()=>switchTab('analytics'),
    ()=>Silver.grades(),
    ()=>switchTab('printqr'),
    ()=>{switchTab('omr');showToast('เลือกวิชาและชุดสอบเพื่อสร้างกระดาษคำตอบ','info')},
    ()=>Array.isArray(cfg().courses)?profile():Registry.teaching(),
    ()=>{classroom('matrix');showToast('เลือกห้องแล้วกดส่งออก CSV ครบเทอม','info')},
    ()=>classroom('logs'),
    ()=>switchTab('settings'),
    profile,
    null,
    null,
    null,
    ()=>Silver.search(),
    admin,
    ()=>issueStudent()
  ];
  actions[i]?.();
}

function student(d,pending,done,total){
  const val=v=>v==null||String(v).trim()===''||String(v).startsWith('#')||v==='-'?'รอผล':v;
  const old=$('studentHub5');if(old)old.remove();
  const el=document.createElement('div');el.id='studentHub5';
  const area=$('studentResultArea');
  area.prepend(el);
  mount(
    el,
    false,
    d.examOnly
      ? [[d.published?.length||0,'ชุดผลสอบ'],[d.sheetName,'ห้องเรียน'],[d.no,'เลขที่']]
      : [[val(d.grandTotal),'คะแนนรวมสุทธิ'],[val(d.grade),'เกรดปัจจุบัน'],[pending,'งานค้าง / รอแก้']],
    d.fullName,
    'ห้อง '+d.sheetName+' · เลขที่ '+d.no+(d.studentId?' · รหัส '+d.studentId:''),
    d.portalConfig?.subjectName||'รายงานผลการเรียนรายบุคคล',
    d.portalConfig?.termLabel||'',
    's.'+d.studentId,
    i=>{
      if(i===16)return jump(el);
      if(d.examOnly&&i===5)return jump(area.querySelector('.released5'));
      if([5,6,11].includes(i)){
        setStudentItemFilter(i===5?'pending':i===6?'done':'all');
        return jump(area.querySelector('.portal-tables-grid')?.previousElementSibling||area);
      }
      if(i===2)return jump(area.querySelector('.released5 h2')||area.querySelector('.exam-grid'));
      if(i===4||i===18)return jump(area.querySelector('.term-result')||el);
      if(i===9){
        if(!d.studentId||!d.sheetName)return showToast('ไม่พบรหัสหรือห้องเรียน','warning');
        panel('QR ส่งงานประจำตัวของฉัน','<div id="myQR5" style="display:grid;place-items:center;padding:14px;background:#fff;border-radius:14px;border:1px solid #e2e8f0;margin:8px auto;"></div><p style="text-align:center;color:var(--text-muted);font-size:13px;">แสดง QR นี้ให้ครูสแกนเพื่อยืนยันการส่งงาน</p>');
        return renderQrImage($('myQR5'),d.sheetName+'|'+d.studentId,190);
      }
      if(i===7){
        const pct=Math.round((done/Math.max(1,total))*100);
        return panel('ความคืบหน้าการส่งงาน','<p style="font-weight:700;margin-bottom:6px;">ส่งแล้ว '+done+' จาก '+total+' ชิ้นงาน ('+pct+'%)</p><progress style="width:100%;height:10px;" max="'+Math.max(1,total)+'" value="'+done+'"></progress>');
      }
      panel(
        'ข้อมูลนักเรียน',
        '<h3 style="margin:0 0 4px;">'+esc(d.fullName)+'</h3><p style="color:var(--text-muted);margin:0 0 12px;">ห้อง '+esc(d.sheetName)+' · เลขที่ '+esc(d.no)+(d.studentId?' · รหัส '+esc(d.studentId):'')+'</p>'+
        (!Account.hasStudentSession()
          ? button('ค้นหานักเรียนคนอื่น','Account.close();clearSavedStudentProfile();window.scrollTo({top:0,behavior:"smooth"})','vbtn main')
          : button('ออกจากระบบบัญชีนักเรียน','Account.exit()','vbtn danger'))
      );
    },
    !!d.examOnly,
    String(d.no||'นร')
  );
}

function profile(){
  const c=cfg();
  panel(
    'โปรไฟล์ครูผู้สอน',
    '<p style="color:var(--text-muted);margin:0 0 10px;">บัญชีผู้ใช้: <strong>'+esc(c.user)+'</strong></p>'+
    (c.hubVersion===5
      ? '<label>ชื่อที่แสดงในระบบ<input class="input" maxlength="90" id="name5" autocomplete="name" value="'+esc(c.displayName||'')+'"></label><button class="vbtn main" id="saveName5">บันทึกชื่อที่แสดง</button>'
      : '<p style="font-size:13px;color:var(--text-muted);">อัปเดต Code.gs V5 เพื่อตั้งชื่อที่แสดงเพิ่มเติม</p>')+
    ((c.courses||[]).length
      ? '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);display:flex;gap:6px;flex-wrap:wrap;">'+
          (c.courses||[]).map(r=>'<span class="badge badge-primary">'+esc(r.room)+' · '+esc(r.subject)+'</span>').join('')+
        '</div>'
      : '')
  );
  if($('saveName5'))$('saveName5').onclick=async function(){
    this.disabled=true;
    try{
      const x=await apiTeacher('profile5',{displayName:$('name5').value});
      if(cfg()===c){Object.assign(c,x);teacher();Account.close();showToast('บันทึกชื่อเรียบร้อยแล้ว','success')}
    }catch(e){$('aResult').textContent=e.message}finally{this.disabled=false}
  };
}

async function admin(){
  if(cfg().user!=='admin')return;
  panel('ศูนย์จัดการผู้ใช้งานและรายวิชา','<div id="admin5">กำลังโหลดข้อมูลบัญชีและทะเบียน…</div>');
  const box=$('admin5');
  if(cfg().hubVersion!==5){box.textContent='กรุณาอัปเดต Code.gs V5 ในการปรับใช้เดิม';return}
  try{
    const data=await apiTeacher('admin5');
    if(!box.isConnected)return;
    function list(stu=false){
      box.innerHTML=
        '<div class="schoolTools" style="margin-bottom:10px;">'+
          '<button class="vbtn '+(!stu?'main':'')+'" id="teachers5">ครูผู้สอน ('+data.teachers.length+')</button>'+
          '<button class="vbtn '+(stu?'main':'')+'" id="students5">นักเรียน ('+data.students.length+')</button>'+
          button('รหัสเชิญ / สถานะบัญชี','Account.invite()')+
        '</div>'+
        '<input class="input" type="search" id="search5" placeholder="ค้นหาชื่อ รหัส บัญชี หรือห้องเรียน..." style="margin-bottom:10px;">'+
        '<div id="rows5"></div>';
      $('teachers5').onclick=()=>list(false);
      $('students5').onclick=()=>list(true);
      const rows=stu?data.students:data.teachers;
      function render(){
        const q=$('search5').value.toLowerCase().trim(),root=$('rows5');
        root.replaceChildren();
        rows.forEach(a=>{
          const courses=a.courses?.map(r=>r.room+' '+r.subject).join(', ');
          const title=[a.ref,a.name,a.username,a.room,courses].filter(Boolean).join(' · ');
          if(!title.toLowerCase().includes(q))return;
          const line=document.createElement('div');line.className='line5';
          line.innerHTML='<div><b>'+esc(title)+'</b><small style="display:block;color:var(--text-muted);">'+esc(a.status||'ใช้ทะเบียน')+(stu?' · เลขที่ '+esc(a.no)+(a.registry==='hold'?' · พักทะเบียน':''):a.ref==='admin'?' · ผู้ดูแลระบบ':a.courses===null?' · ใช้ห้องเดิม':!a.courses.length?' · ยังไม่กำหนดห้องสอน':'')+'</small></div>';
          if(!stu&&a.ref!=='admin'){
            const b=document.createElement('button');b.className='vbtn';b.textContent='กำหนดวิชาและห้อง';b.onclick=()=>assign(a);line.append(b);
          }
          if(Account.studentReady&&stu&&a.registry==='active'){
            const b=document.createElement('button');b.className='vbtn';b.textContent='ออกรหัสเปิดบัญชี';b.onclick=()=>issueStudent(a.ref,a.room);line.append(b);
          }
          root.append(line);
        });
        if(!root.childElementCount)root.textContent='ไม่พบรายการที่ค้นหา';
      }
      $('search5').oninput=render;
      render();
    }
    function assign(a){
      box.innerHTML='<h3>'+esc(a.name||a.ref)+'</h3><p style="font-size:13px;color:var(--text-muted);margin:4px 0 10px;">ระบุชื่อวิชาข้างห้องที่สอน (เว้นว่างเพื่อไม่มอบหมาย)</p><div id="courseList5" style="display:grid;gap:8px;max-height:46vh;overflow:auto;padding-right:4px;"></div><div class="schoolTools" style="margin-top:12px;"><button class="vbtn" id="back5">ย้อนกลับ</button><button class="vbtn main" id="save5">บันทึกการมอบหมาย</button></div>';
      const inputs=data.rooms.map(room=>{
        const label=document.createElement('label');label.textContent='ห้อง '+room;
        const input=document.createElement('input');input.maxLength=90;input.className='input';input.placeholder='เช่น E22102 ภาษาอังกฤษพื้นฐาน';input.value=a.courses?.find(x=>x.room===room)?.subject||'';
        label.append(input);$('courseList5').append(label);return input;
      });
      $('back5').onclick=()=>list(false);
      $('save5').onclick=async function(){
        const courses=inputs.map((x,i)=>({subject:x.value.trim(),room:data.rooms[i]})).filter(r=>r.subject);
        if(!confirm('แทนที่การมอบหมายทั้งหมดของ '+a.ref+' ด้วย '+courses.length+' ห้อง'+(courses.length?'':' (ครูจะไม่เห็นห้องสอน)')))return;
        this.disabled=true;
        try{
          const r=await apiTeacher('assign5',{book:data.book,ref:a.ref,revision:a.revision,courses});
          a.courses=courses;a.revision=r.revision;
          if(box.isConnected){list(false);$('aResult').textContent='บันทึกแล้ว ให้ครูรีเฟรชข้อมูลเพื่ออัปเดตห้องสอน'}
        }catch(e){if(box.isConnected)$('aResult').textContent=e.message}finally{this.disabled=false}
      };
    }
    list(false);
  }catch(e){box.textContent=e.message}
}

function issueStudent(ref='',room=''){
  panel(
    'ออกรหัสเปิดใช้งานบัญชีนักเรียน',
    '<p style="font-size:13px;color:var(--text-muted);margin:0 0 10px;">ตรวจสอบตัวตนนักเรียนก่อนส่งรหัสส่วนตัวให้เจ้าของบัญชีเท่านั้น</p>'+
    '<label>ห้องเรียน (เช่น 2/4)<input class="input" id="room51"></label>'+
    '<label>รหัสประจำตัวนักเรียน 5 หลัก<input class="input" id="ref51" inputmode="numeric" maxlength="5"></label>'+
    '<div class="schoolTools" style="margin-top:8px;">'+
      '<button class="vbtn main" id="issue51">ออกรหัสเปิดใช้งานครั้งแรก</button>'+
      (cfg().user==='admin'?'<button class="vbtn" id="reset51">ออกรหัสกู้คืนบัญชี</button>':'')+
    '</div>'
  );
  $('room51').value=room||STATE.currentClass||'';
  $('ref51').value=ref;
  const box=$('aResult');
  async function make(reset){
    if(!confirm('ยืนยันตรวจสอบตัวตนนักเรียนรหัส '+$('ref51').value+' แล้ว และต้องการออกรหัสใหม่?'))return;
    const buttons=[...$('admin41').querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
    box.textContent='กำลังสร้างรหัส...';
    try{
      const r=await apiTeacher('studentCode51',{ref:$('ref51').value,room:$('room51').value,reset});
      box.textContent='รหัสใช้ได้ครั้งเดียวภายใน '+(reset?'10 นาที':'7 วัน')+': '+r.code;
    }catch(e){box.textContent=e.message}
    finally{buttons.forEach(b=>b.disabled=false)}
  }
  $('issue51').onclick=()=>make(false);
  if($('reset51'))$('reset51').onclick=()=>make(true);
}

return {teacher,student,profile,admin,layoutAll,issueStudent};
})();

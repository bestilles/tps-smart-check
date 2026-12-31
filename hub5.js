// TPS Smart Check 5.2. Render only authenticated data already provided by V5.
const Hub5=(()=>{
const skin=`*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:host{
 --ink:#132443;--muted:#5e708c;--blue:#0864df;--pale:#eaf3ff;--panel:#fff;--bg:#f4f7fc;--line:#e6edf6;--glass:#ffffffc9;--xl:24px;--sh:0 4px 16px #1c477408,0 1px 3px #153c690a;
 font:15px/1.45 inter,seed,sans-serif;color:var(--ink);display:block;font-synthesis:none
}
a,button{background:none;border:0;color:inherit;text-decoration:none;padding:0;font:inherit;cursor:pointer}
a,button,input,select{touch-action:manipulation}a,button{transition:background-color .17s,transform .17s}
:focus-visible {outline:3px solid #2894ff;outline-offset:2px}
input,select{font:inherit;color:inherit;min-width:0;max-width:100%;accent-color:var(--blue)}
h1,h2,h3,p{margin:0}h1{font-size:32px;line-height:1.32;letter-spacing:-.7px}h2{font-size:19px}h3{font-size:16px}strong,b,h1,h2,h3{font-weight:700}small,.sub{font-size:13px;color:var(--muted)}
small{display:block}svg{overflow:visible;flex:none;vertical-align:middle}
.i{width:22px;height:22px;flex:none}
.row,.top,.heading,.brand,.back,.action,.item,.navlink,.group,.who,.tile,.tag,.count,.profile,.search,.between{display:flex;align-items:center;gap:12px}
.between,.top,.heading,.group{justify-content:space-between}
.fill{flex:1;min-width:0;overflow-wrap:anywhere}
.icon,.avatar,.circle,.back,.num,.toggle{display:grid;place-items:center;flex:none}
.circle,.back,.avatar{width:44px;height:44px;border-radius:50%;background:var(--panel);box-shadow:var(--sh);border:1px solid var(--line)}
.avatar{background:linear-gradient(145deg,#edf7ff,#cce2ff);border:2px solid white;color:#175cb6;font-size:17px;font-weight:bold;box-shadow:0 1px 5px #36558619}
img.logo{width:39px;height:39px;border-radius:12px;box-shadow:0 2px 10px #2450801a}
.brand{font-weight:700;letter-spacing:-.5px;font-size:17px;white-space:nowrap;gap:10px}
#sidebar{width:240px;position:fixed;inset:0 auto 0 0;z-index:42;padding:32px 20px 22px;display:flex;gap:26px;flex-direction:column;background:var(--glass);border-right:1px solid var(--line);overflow:auto}
#sidebar .brand{padding-left:6px}
.navlist{display:grid;gap:5px}.navlink{padding:14px 17px;font-weight:600;border-radius:16px;color:var(--muted)}
.navlink.active{background:var(--pale);color:var(--blue)}
.sidehead{padding:0 16px 8px;font-size:12px;font-weight:700;color:var(--muted)}
.profile{margin-top:auto;border-top:1px solid var(--line);padding:22px 4px 0;gap:10px}
#dock{display:none}
#stage{margin-left:240px;padding:0 4.5% 50px;min-height:100vh;background:radial-gradient(ellipse 80% 540px at 68% -220px,#c7e2ff7d,transparent)}
main{max-width:1130px;margin:auto;padding-top:26px}
.top{min-height:48px;margin-bottom:24px}
.top .brand,.top .avatar{display:none}.top .row{gap:9px}
.top .school{font-weight:600;color:var(--muted);font-size:14px}
.top .school .i{color:var(--blue);width:19px}
.back{color:var(--blue)}
.heading{margin:0 0 20px;gap:8px}
.tag{border-radius:100px;background:var(--panel);font-size:13px;color:var(--muted);padding:8px 13px;gap:7px;white-space:nowrap;border:1px solid var(--line);font-weight:600}
.tag .i{width:17px;height:17px}
.group{margin:27px 0 13px;flex-wrap:wrap;gap:6px}
.group small{font-weight:500}
.panel,.tile,.metric,.hero{border-radius:var(--xl);box-shadow:var(--sh);border:1px solid var(--line);background:var(--panel)}
.panel{padding:4px 20px}.panel+.panel{margin-top:16px}
.item{width:100%;min-height:75px;padding:14px 0;text-align:left;gap:14px}
.item+.item{border-top:1px solid var(--line)}
.item small,.tile small{margin-top:3px}
.arrow{width:17px!important;height:17px!important;color:#94a4ba}
.icon{border-radius:15px;width:44px;height:44px;color:var(--c);background:color-mix(in srgb,var(--c) 10%,var(--panel))}
.icon .i{width:24px;height:24px}
.hero{isolation:isolate;position:relative;overflow:hidden;background:linear-gradient(112deg,#e3efff 0%,#e3f3ff 32%,#b5dbff 75%,#91c5ff);color:#102e59;border:1px solid #fff;box-shadow:inset 0 0 0 1px #548edc14,0 6px 20px #224f8d0b}
.campus{position:absolute;bottom:-2%;right:0;height:100%;width:auto;mask-image:linear-gradient(to right,transparent,#000 32%);-webkit-mask-image:linear-gradient(to right,transparent,#000 32%);z-index:-1}
.total{padding:32px 36px;position:relative;z-index:1;width:fit-content}
.total .label{font-size:16px;font-weight:700;display:flex;align-items:center;gap:8px;color:#315583}
.total h2{font-size:48px;line-height:1.22;letter-spacing:-1px;margin:6px 0}.total h2 span{font:500 17px inter,seed,sans-serif;letter-spacing:0}
.total p{font-size:14px;color:#385e8d}.numbers{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:15px}
.count,.tile,.metric{padding:20px;gap:14px;position:relative}
.count{border-radius:21px;background:var(--panel);box-shadow:var(--sh);border:1px solid var(--line)}
.count small{font-size:15px;color:var(--muted);font-weight:600}
.count strong{font-size:26px;letter-spacing:-.6px;line-height:1.23}
.count .icon{height:54px;width:54px;border-radius:18px}.count .icon .i{width:28px;height:28px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.tile{border-radius:20px;text-align:left;min-width:0;gap:13px}
.tile b{font-size:18px}
.folder{width:51px;height:48px}
.blue{color:var(--blue);font-weight:600}.note{color:var(--muted);font-size:13px;margin:12px 6px 0}
.action{justify-content:center;background:var(--blue);color:white;padding:12px 20px;min-height:48px;border-radius:16px;font-weight:700;text-align:center}
.action.ice{background:var(--pale);color:var(--blue)}
.action+.action{margin-top:10px}
.search{background:var(--panel);border-radius:17px;border:1px solid var(--line);color:var(--muted);padding:0 16px;min-height:50px;margin-bottom:14px}
.search input{width:100%;background:transparent;border:none;outline:0;font-size:16px;color:var(--ink)}
.search:focus-within{box-shadow:0 0 0 2px var(--blue)}
.cols{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:24px;align-items:start}
.cols .group:first-child{margin-top:0}
.cols>*{min-width:0}
.banner{background:var(--pale);padding:14px 18px;display:flex;gap:10px;align-items:center;border-radius:18px;color:var(--blue);margin-bottom:18px}
.padded{padding:24px}.spaced{margin-top:18px}
.who{padding:24px;flex-wrap:wrap}.who .avatar{width:62px;height:62px;font-size:24px}
.toggle{height:29px;width:48px;border-radius:30px;background:#c1cad7;padding:3px;display:flex}
.toggle:after{content:'';height:23px;width:23px;background:white;border-radius:50%;box-shadow:0 2px 4px #29405c40;transition:transform .16s}
[aria-checked=true]) .toggle{background:#15b777}
[aria-checked=true]) .toggle:after{transform:translateX(19px)}
.form{display:grid;gap:15px}.form label{display:grid;gap:6px;font-weight:600}
.form input,.form select{display:block;background:var(--bg);border:1px solid var(--line);border-radius:13px;padding:12px;width:100%;font-weight:400;font-size:16px}
.form .action{width:100%}
.status{color:#0a8265;font-size:12px;background:#e0f8f0;padding:4px 10px;border-radius:13px;font-weight:600;flex:none}
.status.wait{color:#9a5a0c;background:#fff2d8}
.center{text-align:center}.metric strong{font-size:30px;display:block;letter-spacing:-1px;color:var(--blue)}
.progress{margin:9px 0;background:var(--line);border-radius:10px;overflow:hidden}.progress i{display:block;height:8px;background:linear-gradient(90deg,#237af5,#51bedf);border-radius:10px}
.tools{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
.tools a{display:flex;align-items:center;justify-content:center;flex-direction:column;padding:18px 4px;text-align:center;gap:9px;font-size:14px;background:var(--panel);border:1px solid var(--line);border-radius:20px;box-shadow:var(--sh);font-weight:600}
.tools .icon{background:linear-gradient(145deg,color-mix(in srgb,var(--c) 65%,white),var(--c) 80%);color:white;box-shadow:inset 0 1px 2px #ffffffad,0 4px 9px color-mix(in srgb,var(--c) 20%,transparent)}
.scanbox{background:linear-gradient(134deg,#1f3353,#0a1426);display:grid;place-items:center;border-radius:22px;color:#c3d5f7;min-height:280px;position:relative;overflow:hidden}
.scanbox .i{width:150px;height:150px;stroke-width:.6}
.scanbox:after{content:'';position:absolute;inset:50% 20% auto;height:2px;background:#33f3d7;box-shadow:0 0 20px 2px #33f3d786}
footer{color:var(--muted);font-size:12px;padding-top:28px;text-align:center}
[hidden]{display:none!important}
@media(hover:hover){a.tile:hover,.count:hover,.tools a:hover,.circle:hover,.back:hover{transform:translateY(-2px);box-shadow:0 5px 20px #22559718}.navlink:hover{background:var(--pale)}.item:is(a,button):hover{color:var(--blue)}}
a:active,button:active{transform:scale(.98)}
@media(max-width:1140px){
 #sidebar{width:98px;padding:22px 11px;gap:22px}
 #sidebar .brand,.profile{justify-content:center;padding-left:0;padding-right:0}
 #sidebar .brand span,.sidehead,.profile .fill,.profile .arrow,.shortcuts{display:none}
 #sidebar .navlink{padding:11px 0;font-size:12px;flex-direction:column;gap:5px}
 #stage{margin-left:98px;padding-inline:3.5%}
 .tile{padding:16px 12px;gap:10px}.grid{gap:11px}.grid:not(.two) .tile{flex-wrap:wrap}
 .grid:not(.two) .tile .folder{width:42px}.tile small{font-size:12px}
 .total{padding:28px}
 .campus{right:-4%}
 .cols{gap:14px}
}
@media(max-width:940px){
 .grid{grid-template-columns:repeat(2,minmax(0,1fr))}.grid:not(.two) .tile .folder{width:48px}
 .tile{padding:17px}.cols{grid-template-columns:100%}.cols>div+div>.group:first-child{margin-top:10px}
 .tools{grid-template-columns:repeat(4,minmax(0,1fr))}
}
@media(max-width:720px){
 :host{--xl:21px}
 #sidebar{display:none}
 #stage{min-height:0;margin:0;padding:0 16px 18px;height:calc(100vh - 79px - env(safe-area-inset-bottom,0px));height:calc(100dvh - 79px - env(safe-area-inset-bottom,0px));overflow-y:auto;overscroll-behavior-y:contain;mask-image:linear-gradient(black calc(100% - 10px),transparent);background:radial-gradient(ellipse 125% 300px at 75% -90px,#badaff70,transparent)}
 #dock{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:5px;position:fixed;z-index:44;left:50%;transform:translateX(-50%);bottom:calc(9px + env(safe-area-inset-bottom,0px));width:min(408px,calc(100% - 26px));border-radius:60px;border:1px solid #ffffffdc;background:linear-gradient(165deg,#ffffffed,#f7fbffb8 45%,#ffffffdf);box-shadow:inset 0 -2px 3px #608db51c,inset 0 1px 4px white,0 6px 24px #24467224,0 1px 4px #2a569817;backdrop-filter:blur(25px) saturate(1.7);-webkit-backdrop-filter:blur(25px) saturate(1.7)}
 #dock .navlink{position:relative;z-index:1;flex-direction:column;justify-content:center;background:none;padding:0;gap:1px;color:#475b76;border-radius:42px;min-height:51px;font-size:11px;line-height:1.25;white-space:nowrap}
 #dock .i{width:23px;height:23px;stroke-width:1.95}
 #dock .active{color:#0066e9}
 #dock .active .i{fill:#187bff18;stroke-width:2.2}
 #dock:before{content:"";position:absolute;top:5px;bottom:5px;left:5px;width:calc((100% - 10px)/var(--n));transform:translateX(calc(var(--pos) * 100%));border-radius:60px;background:linear-gradient(150deg,#d4e8ffba,#b5d4ff80);box-shadow:inset 0 .5px 1px #3081ef21,inset 0 -1px 2px #fff;transition:transform .27s cubic-bezier(.18,.85,.2,1.14)}
 :host(.typing) #dock{display:none}
 footer{display:none}
 :host(.typing) #stage{height:100dvh}
 :host([data-page=grade]) .tile{padding-block:9px}
 :host([data-page=grade]) .grid{row-gap:8px}
 :host([data-page=grade]) .tile .arrow{top:calc(50% - 9px)}
 :host([data-page=settings]) .item{min-height:62px;padding-block:10px}
 :host([data-page=settings]) .group{margin-top:18px}
 :host([data-page=home]) .tools a{padding:13px 2px}
 :host([data-page=me]) .total p{max-width:145px}
 :host([data-page=me]) .total{padding-block:17px}
 :host([data-page=me]) .campus{height:93%;right:-15%}
 :host([data-page=class]) .total p{max-width:145px}
 :host([data-page=class]) .campus{height:85%}
 :host([data-page=class]) .total{padding-block:15px}
 main{padding-top:max(14px,env(safe-area-inset-top))}
 .top{min-height:42px;margin-bottom:17px}.top .avatar,.top .brand{display:flex;justify-content:center;align-items:center}
 .top .school{display:none}.top .row{gap:8px}
 img.logo{width:34px;height:34px;border-radius:11px}.brand{font-size:16px;gap:8px}
 .avatar,.back,.circle{width:41px;height:41px}
 h1{font-size:27px}h2{font-size:18px}.heading{margin-bottom:14px}
 .tag{font-size:12px;padding:7px 11px;gap:5px}.tag .i{width:15px}
 .group{margin:22px 1px 10px}
 .campus{height:100%;right:-8%}
 .total{padding:22px 19px}.total h2{font-size:38px;margin:3px 0}
 .total .label,.total h2 span{font-size:14px}.total p{font-size:12px}
 .numbers{gap:10px;margin-top:10px}
 .count{padding:14px 11px;gap:9px;border-radius:18px}.count strong{font-size:21px}.count small{font-size:13px}
 .count .icon,.icon{width:39px;height:39px;border-radius:13px}.count .icon .i,.icon .i{width:22px;height:22px}
 .grid,.grid.two{gap:10px}.tile{gap:11px;padding:15px;border-radius:18px}
 .grid:not(.two) .tile .folder,.folder{width:42px;height:42px}
 .tile b{font-size:17px}.tile small{font-size:12px;margin-top:1px}
 .tile .arrow,.count .arrow{width:14px!important;position:absolute;right:10px;top:calc(50% - 9px)}
 .tile .arrow{top:16px}
 .panel{padding:2px 15px}.padded{padding:18px}.item{gap:11px;min-height:68px;padding:13px 0}
 .item .arrow{width:15px!important}
 .who{padding:18px}.who .avatar{width:54px;height:54px}
 .tools{grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.tools a{font-size:13px;padding:15px 3px}
 .tools .icon{width:43px;height:43px}
 .metric{padding:16px}.metric strong{font-size:25px}
}
@media(max-width:430px){
 .campus{right:-12%;height:95%}
 .tile{gap:9px;padding:14px 11px}.grid:not(.two) .tile .folder{width:37px}
 .tile .arrow{right:8px;top:14px}
}
@media(max-width:379px){
 #stage{padding-inline:12px}
 .campus{right:-14%;height:84%}
 .grid:not(.two) .tile .folder,.folder{width:31px}
 .tile,.count{gap:6px;padding:13px 9px}.tile small{font-size:11px}.tile .arrow,.count .arrow{display:none}
 .tools a{font-size:12px}.total{padding:19px 15px}.total h2{font-size:34px}
 .item{gap:8px;font-size:14px}.status{font-size:11px;padding:4px 7px}
}
@media(prefers-reduced-motion:no-preference){article{animation:appear .21s ease-out}@keyframes appear{from{opacity:.4;transform:translateY(5px)}}}
:host(.dark){--ink:#ecf4ff;--panel:#192842;--bg:#0e182a;--muted:#b0c0d7;--pale:#1b375f;--blue:#7ebaff;--glass:#142138ed;--line:#2a3c56;color-scheme:dark}
:host(.dark) #stage{background:none}:host(.dark) .action:not(.ice){background:#146be6}
:host(.dark) #dock{background:#16253de8;border-color:#405476;box-shadow:0 3px 10px #0005}
:host(.dark) #dock .navlink{color:var(--muted)}:host(.dark) #dock .active{color:#fff}:host(.dark) #dock:before{background:#2360aa}
.i.demoQR{display:block;margin:24px auto;width:145px;height:145px}

:host #stage{padding:0;margin:0;height:auto;min-height:0;overflow:visible;mask-image:none;background:none}
:host main{padding-top:0}
#sidebar{padding-block:max(24px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-bottom))}
.item,.tile,.group,h1,h2,.heading,.status,.tag,.profile,.banner,small,b{overflow-wrap:anywhere;min-width:0}
.heading{flex-wrap:wrap}.tag{white-space:normal;max-width:100%}
.status{max-width:39%;text-align:center}
.total{max-width:62%}.total p,.total h2{overflow-wrap:anywhere}
.top .row{gap:8px}.top button{min-height:40px}
#sidebar .navlist{margin:0}
a:focus-visible,button:focus-visible{outline-offset:-2px}
#dock .navlink{font-weight:700}
#dock{touch-action:pan-y}
#dock.drag:before{transition:none}
#dock a{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#dock .i{pointer-events:none}
#matches:empty{display:none}
.form label{overflow-wrap:anywhere}
:disabled{opacity:.55;cursor:wait}
.pick{outline:2px solid var(--blue)}
.tools a{position:relative}
.dot{position:absolute;right:6px;top:6px;background:#cf2844;color:white;border-radius:20px;padding:2px 6px;font-size:11px}
.bad{color:#d34657}
.code{word-break:break-all;user-select:all;font:700 22px inter,seed,sans-serif}
.wide{width:100%}
#courseList5{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
#myQR5{background:white;padding:18px;width:fit-content;border-radius:20px;margin:16px auto}
:host(.focus){display:none}
@media(max-width:720px){
 .total{max-width:56%}.heading h1{font-size:25px}
 .top .avatar{display:grid}
 .top .brand{font-size:15px}
 .status{font-size:11px}
 .group small .blue{min-height:36px}
 .top .row{gap:6px}
 .search{margin-bottom:10px}
}
@media(max-width:375px){.brand span{font-size:13px}.top .row{gap:4px}.brand img.logo{width:29px;height:29px}.top .circle,.top .avatar{height:38px;width:38px}}
@media print{ :host{display:none!important} }
`
const by=id=>document.getElementById(id), h=escapeHtml, cfg=()=>STATE.systemConfig||{}
const logo='./icons/scan-180.png'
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

Object.assign(icons,{
 back:'M14 5L7 12L14 19',
 key:'M14 14a6 6 0 1 0-4-4l-7 7v4h4v-3h3v-3z M16 7l.5.5',
 gear:'M9 3l.7-1h4.6L15 5l2 .9 2.7-.6 2.1 4-2.1 2v1.9l2 1.8-2.1 4-2.7-.5L15 19.5 14.3 22H9.7L9 19.5 7 18.5l-2.7.5-2.1-4 2-1.8v-2l-2-1.9 2.1-4 2.7.6L9 5z M15.6 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7 3v4M17 3v4M3 10h18M8 15h2M14 15h2',
 moon:'M20 15a9 9 0 0 1-11-11A9 9 0 1 0 20 15z',
 lock:'M7 10v-3a5 5 0 0 1 10 0v3 M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2 M12 14v3',
 layers:'M12 3L2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 school:'M2 9l10-6 10 6M5 10v10H2m20 0H5M19 10v10M10 20v-6h4v6M12 8v1'
})
const fmt=n=>Number(n).toLocaleString('en-US')
const colors=['#1674ef','#09a389','#8756e7','#ec8126','#df518c','#2688bd']
const ic=(name,cl='')=>`<svg class="i ${cl}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
const badge=(k,c=0)=>`<span class=icon style="--c:${colors[c%6]}">${ic(k)}</span>`,arrow=ic('right','arrow')
function folder(i){
 const c=colors[i-1]
 return `<svg class=folder viewBox="0 0 52 48" aria-hidden="true"><defs><linearGradient id="f${i}" x2=".25" y2="1"><stop stop-color="white" stop-opacity=".55"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient></defs>
 <rect x="7" y="16" width="40" height="29" rx="7" fill="${c}" opacity=".16"/>
 <path fill="${c}" d="M2 12q0-7 7-7h9q3 0 5 3l3 3h17q7 0 7 7v17q0 7-7 7H9q-7 0-7-7Z"/>
 <rect x="6" y="13" width="39" height="21" rx="4" fill="white" opacity=".65" transform="rotate(-6 26 23)"/>
 <rect x="6" y="15" width="40" height="23" rx="4" fill="white"/>
 <rect x="1" y="18" width="50" height="25" rx="7" fill="${c}"/><rect x="1" y="18" width="50" height="25" rx="7" fill="url(#f${i})" stroke="#fff" stroke-opacity=".42"/>
 <path d="M34 35h9" stroke="white" stroke-linecap="round" stroke-width="2.6" opacity=".8"/></svg>`
}

function campus(){
 const wing=(n,x,y,w,h)=>`<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="#f5faff"/>
 <path d="M0 0h${w}v10H0z" fill="#9dc4f5"/><path d="M-12 0l28-20h${w-37}L${w+9} 0Z" fill="url(#roof)"/>
 <rect x="-8" y="-3" width="${w+14}" height="5" rx="2" fill="#e6f6ff"/>
 ${Array.from({length:3},(_,r)=>`<g transform="translate(0 ${r*35+13})">
 ${Array.from({length:n},(_,j)=>`<rect x="${j*w/n+6}" width="${w/n-12}" height="25" rx="1" fill="url(#window)"/><path stroke="#e1f0ff" d="M${j*w/n+w/n/2} 0v25"/>`).join('')}
 <rect y="20" width="${w}" height="8" fill="#d7eaff"/><path d="M0 28h${w}" stroke="#aacbef" stroke-width="3"/></g>`).join('')}</g>`
 const tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-37" rx="21" ry="37" fill="url(#leaves)"/><path d="M0 0v-49m0 31-11-14M0-27l10-13" fill="none" stroke="#316dad" stroke-width="3" stroke-linecap="round"/></g>`
 return `<svg class=campus viewBox="0 0 550 230" aria-hidden="true" style="overflow:hidden">
 <defs>
 <linearGradient id="roof" x2="0" y2="1"><stop stop-color="#5d9df4"/><stop offset="1" stop-color="#1855be"/></linearGradient>
 <linearGradient id="window" x2=".3" y2="1"><stop stop-color="#1a509d"/><stop offset="1" stop-color="#70bbfa"/></linearGradient>
 <linearGradient id="leaves" x2=".4" y2=".9"><stop stop-color="#86e3d1"/><stop offset="1" stop-color="#258fc3"/></linearGradient>
 <linearGradient id="mist"><stop stop-color="#e2f2ff"/><stop offset=".35" stop-color="#e2f2ff" stop-opacity="0"/></linearGradient>
 </defs>
 <circle cx="356" cy="146" r="135" fill="white" opacity=".18"/><circle cx="356" cy="146" r="110" fill="white" opacity=".19"/>
 <g fill="#fff" opacity=".82"><path d="M49 91q3-14 24-14c3-27 43-27 49-7q27-5 32 13 18-2 23 8Z"/><path d="M403 60q3-13 26-12c5-31 49-27 54-3 14-2 28 4 29 15Z"/></g>
 <path d="M0 183Q120 63 221 156T550 86v144H0" fill="#81b7f4" opacity=".55"/>
 <path d="M0 216Q100 110 209 177T550 120v110H0" fill="#6faae5" opacity=".62"/>
 <g fill="none" stroke="#4375ba" stroke-width="2.4" stroke-linecap="round"><path d="M174 46q6-2 11 4 2-7 9-8M205 26q8 0 13 7 4-8 11-8M454 79q6-1 9 4 3-5 10-5"/></g>
 ${tree(122,217,1.25)}${tree(150,199,1.53)}${tree(496,210,1.43)}
 ${wing(4,163,112,140,106)}${wing(4,332,112,140,106)}
 <rect x="254" y="84" width="126" height="134" fill="#bedaff"/>
 <path d="M264 89v127h105V89l-52-31Z" fill="#f7fcff"/>
 <path d="M245 95l72-44 74 44-7 8-67-39-65 39Z" fill="url(#roof)"/>
 <path d="M315 53V9" stroke="#5484be" stroke-width="3"/><path d="M317 10q10-5 21 0t22-1v22q-11 6-22 1t-21 0Z" fill="#ec5874"/>
 <path d="M317 14q10-5 21 0t22-1v14q-11 6-22 1t-21 0Z" fill="#fff"/><path d="M317 18q10-5 21 0t22-1v6q-11 6-22 1t-21 0Z" fill="#264ea0"/>
 <circle cx="317" cy="101" r="18" fill="white" stroke="#3979d2" stroke-width="4"/><path d="M317 89v12l8 4" fill="none" stroke="#174a9d" stroke-width="3" stroke-linecap="round"/>
 <rect x="272" y="131" width="89" height="79" fill="url(#window)"/>
 <path d="M317 131v79M272 170h90" stroke="#dfedff" stroke-width="3"/>
 <path d="M281 131v79M352 131v79" stroke="white" stroke-width="12"/>
 <path d="M259 128h116" stroke="#4989df" stroke-width="8"/>
 <path d="M252 214h130" stroke="white" stroke-width="11"/><path d="M244 222h146" stroke="#aacdf5" stroke-width="7"/>
 ${tree(204,225,.86)}${tree(174,228,1.21)}${tree(432,224,.99)}${tree(475,231,1.5)}${tree(513,218,1.01)}
 <path fill="#328bc7" d="M20 228q77-58 145-19 33-28 76 8l15 13H20M384 230q28-46 72-24 55-6 94-41v65Z"/>
 <path d="M0 230Q94 165 163 225q35-22 89 5M393 230Q483 208 550 182v48Z" fill="url(#leaves)"/>
 <path fill="url(#mist)" d="M0 0h550v230H0z"/></svg>`
}
const staffNav=[['home','home','หน้าหลัก'],['classes','room','ห้องเรียน'],['scan','scan','สแกน'],['users','people','ผู้ใช้'],['settings','gear','ตั้งค่า']]
const pupilNav=[['me','home','หน้าหลัก'],['work','book','งานของฉัน'],['marks','stats','คะแนน'],['personal','person','โปรไฟล์']]
const tools=[['classes','room','ห้องเรียน'],['scan','scan','สแกนรับงาน'],['exam','exam','ตรวจข้อสอบ'],['roster','people','รายชื่อ'],['record','score','บันทึกคะแนน'],['late','clock','งานค้างส่ง'],['attendance','check','เช็กชื่อ'],['analytics','stats','วิเคราะห์ผล'],['grades','grade','ผลการเรียน'],['qr','qr','พิมพ์ QR'],['paper','paper','กระดาษคำตอบ'],['subjects','book','จัดการวิชา'],['export','export','ส่งออกข้อมูล'],['logs','history','ประวัติการตรวจ'],['codes','key','จัดการรหัส']]
const pupilTools=[['marks','stats','เช็กคะแนน'],['work','book','งานของฉัน'],['results','exam','ผลสอบ'],['pending','clock','งานค้างส่ง'],['sent','check','ส่งแล้ว'],['goal','grade','เป้าหมายเกรด'],['growth','stats','พัฒนาการ'],['myqr','qr','QR ของฉัน'],['personal','person','โปรไฟล์']]
const brand=`<div class=brand><img alt="" class=logo src="${logo}"><span>TPS Smart Check</span></div>`
const label=(s)=>`<span class=tag>${ic('calendar')} ${s}</span>`
const group=(title,more='')=>`<div class=group><h2>${title}</h2><small>${more}</small></div>`
const block=s=>`<div class=panel>${s}</div>`,grid=(s,cl='')=>`<div class="grid ${cl}">${s}</div>`
const item=(to,k,title,detail='',color=0,end='')=>`<${to?'a href="#'+to+'"':'div'} class=item>${k?badge(k,color):''}<div class=fill><b>${title}</b>${detail?'<small>'+detail+'</small>':''}</div>${end}${to?arrow:''}</${to?'a':'div'}>`
const action=(to,txt,cl='')=>`<a href="#${to}" class="action ${cl}">${txt}</a>`
const hero=(title,value,unit,sub)=>`<section class=hero>${campus()}<div class=total><div class=label>${title}</div><h2>${value} <span>${unit}</span></h2><p>${sub}</p></div></section>`
const tile=(to,img,title,detail)=>`<a class=tile href="#${to}">${img}<div class=fill><b>${title}</b><small>${detail}</small></div>${arrow}</a>`
const stat=(to,k,name,total,color)=>`<a class=count href="#${to}">${badge(k,color)}<div class=fill><small>${name}</small><strong>${fmt(total)}</strong></div>${arrow}</a>`
const note=s=>`<p class=note>${s}</p>`,hint=(s,k='check')=>`<div class=banner>${ic(k)}<span>${s}</span></div>`
const search=msg=>`<label class=search>${ic('search')}<input type=search id=q placeholder="${msg}" aria-label="${msg}" autocomplete=off></label><div id=matches></div>`
const info=(name,sub,letter)=>`<div class="panel who"><span class=avatar>${letter}</span><div class=fill><h2>${name}</h2><small>${sub}</small></div></div>`

const status=(s,wait=false)=>`<span class="status ${wait?'wait':''}">${s}</span>`

// Page history contains opaque positions only. Never place a student ID or a token in a URL.
const native={home:'overview',classes:'overview',late:'overview',scan:'scan',exam:'omr',paper:'omr',qr:'printqr',analytics:'analytics',
  roster:'classroom',record:'classroom',export:'classroom',logs:'classroom',settings:'settings',preferences:'settings',portal:'settings',term:'settings',share:'settings',system:'settings'}
const subPages={list:'roster',exams:'record',matrix:'export',logs:'logs'}
const studentRoutes=new Set(['me',...pupilTools.map(x=>x[0])])
const adminRoutes=new Set(['users','students','teachers','grade','room','student','teacher','assign','summary','find'])
const q=s=>host?.shadowRoot?.querySelector(s)
const isAdmin=()=>cfg().user==='admin'
const canIssue=()=>Account.studentReady&&(isAdmin()||cfg().courses?.length)
const initial=name=>h(Array.from(String(name||'').replace(/^(คุณครู|ครู|เด็กชาย|เด็กหญิง|นาย|นางสาว)\s*/,''))[0]||'•')
const nameOf=c=>c.displayName||c.username||c.user||'คุณครู'
const sessionScope=()=>[cfg().user,cfg().bookId].join('|')
const dirLabel=s=>String(s||'').trim().replace(/^ห้องสอบ · /,'').split(' · ')[0].match(/^(?:ม\.?\s*)?([1-6])\s*\/\s*(\d{1,2})$/)
const roomKey=name=>{const m=dirLabel(name);return m?m[1]+'/'+Number(m[2]):''}
const school='โรงเรียนตากพิทยาคม'
let host,route='',page='',pupil=false,report=null,summary=null,stack=[],serial=0,navSession=0
let directory=null,dirRequest=null,dirVersion=0,dirScope='',queryFn,editing=false,selected='',activeFilter='',transition=false
const scroller=()=>matchMedia('(max-width:720px)').matches?by(pupil?'studentPortalScreen':'teacherApp'):document.scrollingElement
const visible=()=>!by(pupil?'studentPortalScreen':'teacherApp').classList.contains('hidden')
function forgetDirectory(){
 directory=null;dirRequest=null;dirVersion++;dirScope=''
}
function reset(){
 forgetDirectory();navSession++;stack=[];route=page='';report=summary=queryFn=null
 if(host?.shadowRoot)host.shadowRoot.replaceChildren()
 host=null;pupil=false;editing=false;selected=''
 by('teacherApp').removeAttribute('data-screen')
 by('studentPortalScreen').removeAttribute('data-screen')
}
function layoutAll(){
 if(!host)return
 host.classList.toggle('dark',document.documentElement.classList.contains('dark'))
 host.classList.toggle('focus',!pupil&&document.body.classList.contains('silverFocus'))
}
const observer=new MutationObserver(layoutAll)
for(const el of [document.documentElement,document.body])observer.observe(el,{attributes:true,attributeFilter:['class']})

function mount(el){
 host=el
 const root=host.shadowRoot||host.attachShadow({mode:'open'})
 if(!root.firstChild){
   root.innerHTML='<style>'+skin+'</style><aside id="sidebar"></aside><div id="stage"><main></main></div><nav id="dock" aria-label="เมนูหลัก"></nav>'
   if(!root.hubListeners){
   root.hubListeners=true
   root.addEventListener('click',onClick)
   root.addEventListener('submit',submit)
   root.addEventListener('input',e=>{
     if(e.target.id==='q'&&queryFn){
       stack.at(-1).query=e.target.value
       q('#matches').innerHTML=queryFn(e.target.value.trim().toLowerCase())
     }
   })
   const el=host
   root.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea'))el.classList.add('typing')})
   root.addEventListener('focusout',()=>el.classList.remove('typing'))
   }
   // A drag changes tabs only when the finger is released over the dock.
   const dock=q('#dock')
   let start=null,drag=false,ignore=false
   dock.onpointerdown=e=>{if(e.isPrimary){start=e.clientX;ignore=drag=false}}
   dock.onpointermove=e=>{
     if(!e.isPrimary||start===null||Math.abs(e.clientX-start)<9&&!drag)return
     drag=true;dock.setPointerCapture(e.pointerId)
     const r=dock.getBoundingClientRect()
     dock.classList.add('drag')
     dock.style.setProperty('--pos',Math.max(0,Math.min(dock.children.length-1,Math.floor((e.clientX-r.left-5)/(r.width-10)*dock.children.length))))
   }
   dock.onpointercancel=dock.onpointerup=e=>{
     start=null
     if(!drag)return
     drag=false;ignore=true
     const r=dock.getBoundingClientRect(),idx=Number(dock.style.getPropertyValue('--pos'))
     dock.classList.remove('drag');dock.style.setProperty('--pos',dock.dataset.pos)
     if(e.type==='pointerup'&&e.clientY>=r.top-12&&e.clientY<=r.bottom+12)dock.children[idx]?.click()
   }
   dock.onclick=e=>{if(ignore&&e.isTrusted&&e.detail){ignore=false;e.preventDefault();e.stopPropagation()}}
 }
 layoutAll()
}
function menu(active){
 const me=pupil?'personal':'profile',name=pupil?report.fullName:nameOf(cfg())
 const list=pupil?(report.examOnly?[pupilNav[0],pupilTools[2],pupilNav[3]]:pupilNav):
   staffNav.map(x=>x[0]==='users'&&!isAdmin()?['exam','exam','ข้อสอบ']:x)
 const short=pupil?(report.examOnly?[pupilTools[7]]:[pupilTools[2],pupilTools[3],pupilTools[7]]):
   [isAdmin()?tools[2]:tools[8],tools[4],tools[7]]
 const pos=Math.max(0,list.findIndex(x=>x[0]===active))
 const link=([id,k,t],i)=>'<a href="#'+id+'" class="navlink'+(i===pos?' active':'')+'" '+(i===pos?'aria-current="page"':'')+'>'+ic(k)+t+'</a>'
 const links=list.map(link).join('')
 q('#sidebar').innerHTML=brand+'<nav class=navlist>'+links+'</nav><div class=shortcuts><div class=sidehead>ทางลัด</div>'+short.map(x=>link(x,-1)).join('')+'</div>'+
   '<a href="#'+me+'" class=profile aria-label="โปรไฟล์"><span class=avatar>'+initial(name)+'</span><div class=fill><b>'+h(name)+'</b><small>'+(pupil?'นักเรียน':isAdmin()?'ผู้ดูแลระบบ':'ครูผู้สอน')+'</small></div>'+arrow+'</a>'
 const dock=q('#dock')
 dock.innerHTML=links;dock.style.setProperty('--n',list.length);dock.dataset.pos=pos;dock.style.setProperty('--pos',pos)
}
function screen(title,body='',active='home',back='',right){
 const term=(pupil?report.portalConfig:cfg())?.termLabel
 const me=pupil?'personal':'profile',name=pupil?report.fullName:nameOf(cfg())
 menu(active)
 host.dataset.page=page;host.classList.remove('typing')
 const lead=back?'<a class=back href="#back" aria-label="ย้อนกลับ">'+ic('back')+'</a>':brand
 const refresh='<button class=circle data-cmd="refresh" aria-label="รีเฟรช">'+ic('history')+'</button>'
 const top='<div class=top><div class=row>'+lead+'<span class="school row">'+ic('school')+school+'</span></div><div class=row>'+
  (pupil?refresh:'<button class=circle data-cmd="search" aria-label="ค้นหา">'+ic('search')+'</button>')+
  '<a href="#'+me+'" class=avatar aria-label="โปรไฟล์">'+initial(name)+'</a></div></div>'
 const tag=right??(term?label(h(term)):'')
 q('main').innerHTML=top+'<article><div class=heading><h1 tabindex="-1">'+title+'</h1>'+tag+'</div>'+body+'</article>'
 host.dataset.fallback=back|| (pupil?'me':'home')
 const field=q('#q')
 if(field&&queryFn){
   field.value=stack.at(-1)?.query||''
   q('#matches').innerHTML=queryFn(field.value.trim().toLowerCase())
 }
}
function snapshot(){
 const entry=stack.at(-1)
 if(entry)entry.scroll=scroller().scrollTop
}
function remember(next,replace=false){
 const entry={id:++serial,route:next,scroll:0,version:dirVersion}
 if(replace)stack.pop()
 stack.push(entry)
 try{history[replace?'replaceState':'pushState']({tps52:entry.id},'')}catch{}
}
function back(){
 if(stack.length>1){
   if(history.state?.tps52===stack.at(-1).id)return history.back()
   stack.pop();return go(stack.at(-1).route,true)
 }
 go(host.dataset.fallback||'home')
}
addEventListener('popstate',e=>{
 if(!host||!visible())return
 const idx=stack.findIndex(v=>v.id===e.state?.tps52)
 if(idx<0)return
 if(stack[idx].version!==dirVersion&&/^(assign|student|teacher|summary|issue|room)\//.test(stack[idx].route)){
   stack[idx].route='users';stack[idx].scroll=0
 }
 const dlg=document.querySelector('dialog[open]')
 if(dlg){
   if(dlg.id==='silverPanel')Silver.close()
   else if(dlg.id==='admin41')Account.close()
   else dlg.close()
   history.pushState({tps52:stack.at(-1).id},'')
   return
 }
 if(!mayLeave()){
   history.pushState({tps52:stack.at(-1).id},'');return
 }
 stack.length=idx+1
 go(stack[idx].route,true)
})
function mayLeave(){
 if(!pupil&&STATE.tab==='omr'){
   if(!Smart.canLeave()){showToast('กรุณาจัดการงานตรวจที่ค้างอยู่ก่อน','warning');return false}
   return Smart.confirmLeave()
 }
 return true
}
function go(next,restore=false,fromTab=false){
 if(next==='back')return back()
 let dest=next.split('/')[0]
 if(pupil!==studentRoutes.has(dest))return
 if(!restore&&!fromTab&&!mayLeave())return
 if(!pupil){
   if(adminRoutes.has(dest)&&!isAdmin())return
   if(dest==='scan'&&(!STATE.currentClass||STATE.classData?.sheetName!==STATE.currentClass)){
     dest='classes';next='classes/scan';showToast('เลือกห้องเพื่อเริ่มสแกน','warning')
   }
 }
 if(!restore){
   snapshot()
   if(next!==route||!stack.length)remember(next,!stack.length)
   else stack.at(-1).scroll=0
 }
 route=next;page=dest;editing=false;selected=''
 const tab=native[dest]||'overview'
 if(!pupil){
   if(!fromTab){
     const sub=Object.keys(subPages).find(k=>subPages[k]===dest)
     if(sub){STATE.classSub=sub;syncClassSubUI(sub)}
     transition=true
     try{switchTab(tab)}finally{transition=false}
   }
   if(dest==='late')loadAtRiskStudents()
 }else if(['work','pending','sent'].includes(dest)){
   const mode=dest==='work'?'all':dest==='sent'?'done':'pending'
   if(STATE.studentItemFilter!==mode){
     STATE.studentItemFilter=mode;renderStudentReport(report)
   }
 }
 draw()
 scroller().scrollTop=stack.at(-1)?.scroll||0
}
function chooseClass(name){
 if(!pupil&&page==='classes'&&route!=='classes/scan')return selectClass(name,{stayInTab:'detail'})
 return selectClass(name)
}
function switched(tab){
 if(transition)return
 if(!host||pupil||!host.isConnected){reset();mount(by('teacherHub5'))}
 const next=tab==='classroom'?subPages[STATE.classSub]||'roster':({overview:'home',omr:'exam',printqr:'qr'})[tab]||tab
 go(next,false,true)
}
function teacher(){
 const c=cfg()
 by('issueStudent51').hidden=!canIssue()
 by('manage5').hidden=Array.isArray(c.courses)
 by('courses5').innerHTML=(c.courses||[]).map(r=>'<span class="badge badge-primary">'+h(r.room)+' · '+h(r.subject)+'</span>').join('')
 if(pupil||!host)return
 if(dirScope&&dirScope!==sessionScope()){forgetDirectory();if(adminRoutes.has(page))return go('home')}
 if(!transition&&['home','classes','settings','term','portal','preferences','system','share','security'].includes(page)&&!editing)draw()
 if(page==='profile'&&!q('#name5')&&c.hubVersion===5)draw()
}
function student(d,pending,done,total){
 const fresh=!pupil||!report||report.studentId!==d.studentId||report.sheetName!==d.sheetName||!!report.examOnly!==!!d.examOnly
 if(fresh){reset();pupil=true;route=page='me';remember('me',true)}
 report=d;summary={pending,done,total}
 const el=document.createElement('div');el.id='studentHub5';by('studentResultArea').prepend(el);mount(el)
 draw()
}
function picker(rows){
 const term=pupil?'device':String(cfg().user||'')
 const key='hub52.order.'+(pupil?'s':'t')+'.'+term
 let order=[]
 try{const v=JSON.parse(safeStorageGet(key,'[]'));if(Array.isArray(v))order=v}catch{}
 const ids=rows.map(x=>x[0])
 const list=[...new Set([...order.filter(id=>ids.includes(id)),...ids])]
 activeFilter=key
 const icons=list.map(id=>{
   const i=ids.indexOf(id),[,k,t]=rows[i]
   const n=pupil&&id==='pending'?Number(summary.pending):0
   return '<a href="#'+id+'" class="tile '+(selected===id?'pick':'')+'">'+badge(k,i)+'<span>'+t+'</span>'+(n?'<span class=dot>'+n+'</span>':'')+'</a>'
 }).join('')
 return group(editing?(selected?'เลือกตำแหน่งใหม่':'เลือกเมนูที่จะย้าย'):pupil?'เมนูของฉัน':'เครื่องมือครู','<button class=blue data-cmd="edit">'+(editing?'เสร็จสิ้น':'จัดเรียง')+'</button>')+'<div class=tools>'+icons+'</div>'
}
function onClick(e){
 const el=e.target.closest('a,button')
 if(!el||el.disabled)return
 const id=el.getAttribute('href')?.slice(1)
 if(id){
   e.preventDefault()
   if(editing&&el.closest('.tools')){
     if(!selected)selected=id
     else{
       const a=[...q('.tools').children].map(x=>x.getAttribute('href').slice(1))
       const to=a.indexOf(id)
       a.splice(a.indexOf(selected),1);a.splice(to,0,selected);selected=''
       safeStorageSet(activeFilter,JSON.stringify(a))
     }
     return draw()
   }
   if(runTool(id))return
   go(id)
 }else if(el.dataset.cmd)runTool(el.dataset.cmd)
}
function runTool(id){
 switch(id){
 case 'edit':editing=!editing;selected='';draw();break
 case 'refresh':
   if(!pupil&&!cfg().user&&STATE.tab!=='settings')loadSystemConfigForTeacher()
   refreshActiveViewData(true);break
 case 'theme':toggleDarkMode();draw();break
 case 'autoTheme':Silver.resetTheme();draw();break
 case 'exit':if(pupil){if(Account.hasStudentSession())Account.exit();else{clearSavedStudentProfile();showRoleSelectScreen()}}else lockApp(true);break
 case 'search':if(adminRoutes.has(page))go('find');else Silver.search();break
 case 'subjects':if(Array.isArray(cfg().courses))go('profile');else Registry.teaching();break
 case 'attendance':Silver.roll();break
 case 'grades':if(STATE.currentClass)Silver.grades();else{go('classes');showToast('เลือกห้องก่อนดูเกรด','warning')}break
 case 'schedule':Silver.schedule();break
 case 'invite':if(isAdmin()){Account.invite()}break
 case 'directoryRefresh':forgetDirectory();go('users');break
 case 'registry':Registry.open();break
 case 'backup':School.open('admin');break
 case 'compare':Account.check();break
 case 'history':Account.history();break
 case 'projector':openProjectorQrModal();break
 default:return false
 }
 return true
}

function indexDirectory(data){
 const levels=new Map(),rooms=new Map()
 data.students.forEach((s,i)=>{
   s.index=i
   const key=roomKey(s.room)
   const g=key?Number(key.split('/')[0]):0
   const label=key?'ม.'+key:s.room||'ยังไม่ระบุห้อง'
   if(!levels.has(g))levels.set(g,{g,rooms:[],size:0})
   const level=levels.get(g)
   if(!rooms.has(label)){
     const room={label,people:[],index:rooms.size}
     rooms.set(label,room);level.rooms.push(room)
   }
   level.size++
   rooms.get(label).people.push(s)
 })
 const sorted=[...levels.values()].sort((a,b)=>(a.g||9)-(b.g||9))
 const compare=(a,b)=>a.localeCompare(b,'th',{numeric:true})
 for(const level of sorted){
   level.rooms.sort((a,b)=>compare(a.label,b.label))
   for(const room of level.rooms)room.people.sort((a,b)=>Number(a.no)-Number(b.no)||compare(String(a.ref),String(b.ref)))
 }
 return {...data,levels:sorted,groups:[...rooms.values()]}
}
function loadDirectory(){
 if(!isAdmin())return
 if(dirScope!==sessionScope())forgetDirectory()
 if(directory)return showDirectory(directory)
 screen('ผู้ใช้งาน',hint('กำลังอ่านทะเบียนและบัญชี…','clock'),'users','')
 if(dirRequest)return
 dirScope=sessionScope()
 const version=dirVersion
 dirRequest=apiTeacher('admin5').then(data=>{
   if(version!==dirVersion||!isAdmin()||dirScope!==sessionScope())return
   if(data.book!==cfg().bookId&&cfg().bookId)throw Error('สมุดคะแนนเปลี่ยน กรุณาโหลดระบบใหม่')
   directory=indexDirectory(data)
   if(adminRoutes.has(page))showDirectory(directory)
 }).catch(e=>{
   if(version===dirVersion&&adminRoutes.has(page))screen('ผู้ใช้งาน',hint(h(e.message),'clock')+action('directoryRefresh','ลองใหม่'),'users')
 }).finally(()=>{if(version===dirVersion)dirRequest=null})
}
const empty=()=>'<p class="panel padded center">ไม่พบข้อมูล</p>'
const stateOf=s=>s.registry==='hold'?'พักทะเบียน':s.status||'รอเปิด'
const matches=(a,key)=>[a.name,a.username,a.ref,a.room,roomKey(a.room),...(a.courses||[]).flatMap(r=>[r.room,r.subject])].join(' ').toLowerCase().includes(key)
function nameItem(s){
 const st=stateOf(s)
 return item('student/'+s.index,null,h((s.no?s.no+'. ':'')+(s.name||s.ref)),h([s.room,s.ref].filter(Boolean).join(' · ')),0,status(h(st),st!=='ใช้งาน'))
}
function showDirectory(data){
 const {teachers,students,levels,groups}=data
 const idx=Number(route.split('/')[1])
 const show=(title,body,back,extra)=>screen(title,body,'users',back,extra)
 const count=n=>'<span class=tag>'+fmt(n)+' คน</span>'
 const gradeGrid=()=>grid(levels.map(l=>tile('grade/'+l.g,l.g?folder(l.g):badge('people',5),l.g?'ม.'+l.g:'อื่น ๆ',l.rooms.length+' ห้อง · '+fmt(l.size)+' คน')).join(''))||empty()
 const teacherRow=(a,i)=>item('teacher/'+i,'person',h(a.name||a.username||a.ref),h(a.ref+' · '+(a.ref==='admin'?'ผู้ดูแลระบบ':a.courses==null?'ใช้ห้องเดิม':a.courses.length+' ห้อง')),0,status(h(a.status||'รอสมัคร'),a.status!=='ใช้งาน'))
 const results=(list,key)=>{
   const rows=list.filter(o=>matches(o,key))
   return rows.length?group('รายชื่อนักเรียน',fmt(rows.length)+' คน')+block(rows.map(nameItem).join('')):empty()
 }
 if(page==='users'){
   const total=teachers.length+students.length
   return show('ผู้ใช้งาน',hero('ผู้ใช้ทั้งหมด',fmt(total),'คน',school)+
     '<div class=numbers>'+stat('teachers','person','ครู',teachers.length,0)+stat('students','room','นักเรียน',students.length,1)+'</div>'+
     group('นักเรียนตามระดับชั้น',groups.length+' ห้องเรียน')+gradeGrid()+
     '<div class=spaced>'+block(item('codes','key','รหัสเชิญและเปิดใช้งาน','เชิญครู หรือออกรหัสให้นักเรียน',2))+'</div>'+
     '','', '<button class="tag blue" data-cmd=directoryRefresh aria-label="โหลดทะเบียนล่าสุด">'+ic('history')+h(cfg().termLabel||'โหลดใหม่')+'</button>')
 }
 if(page==='teachers'){
   queryFn=key=>{const list=teachers.map((t,i)=>matches(t,key)?teacherRow(t,i):'').join('');return list?block(list):empty()}
   return show('ครู',search('ค้นหาชื่อครู บัญชี หรือวิชา')+group('เพิ่มครู')+block(item('invite','key','สร้างรหัสเชิญครู','จัดการสถานะบัญชี',2)),'users',count(teachers.length))
 }
 if(page==='students'||page==='find'){
   queryFn=key=>{
     if(!key)return group('เลือกระดับชั้น',groups.length+' ห้องเรียน')+gradeGrid()
     const staff=page==='find'?teachers.map((t,i)=>matches(t,key)?teacherRow(t,i):'').join(''):''
     return (staff?group('ครู')+block(staff):'')+results(students,key)
   }
   return show(page==='students'?'นักเรียน':'ค้นหาผู้ใช้งาน',search('ค้นหาชื่อ รหัส บัญชี หรือห้อง'),'users',page==='students'?count(students.length):'')
 }
 if(page==='grade'){
   const l=levels.find(x=>x.g===idx)
   if(!l)return go('users')
   queryFn=key=>{
     const found=l.rooms.filter(r=>r.label.includes(key))
     return found.length?group('เลือกห้องเรียน',found.length+' ห้อง')+grid(found.map(r=>tile('room/'+r.index,badge('room',idx?idx-1:5),h(r.label),r.people.length+' คน')).join('')):empty()
   }
   return show(idx?'มัธยมศึกษาปีที่ '+idx:'อื่น ๆ',search('ค้นหาห้องเรียน'),'users',count(l.size))
 }
 if(page==='room'){
   const r=groups[idx]
   if(!r)return go('users')
   queryFn=k=>results(r.people,k)
   return show('ห้อง '+h(r.label),search('ค้นหาชื่อหรือรหัสนักเรียน'),'users',count(r.people.length))
 }
 if(page==='teacher'||page==='assign'){
   const a=teachers[idx]
   if(!a)return go('teachers')
   const name=h(a.name||a.username||a.ref)
   if(page==='teacher'){
     const courses=a.courses?.map(r=>item(null,'book',h(r.subject),'ห้อง '+h(r.room))).join('')
     return show('ข้อมูลครู',info(name,h([a.ref,a.username,a.status].filter(Boolean).join(' · ')),initial(a.name||a.ref))+
       group('วิชาและห้องสอน')+(courses?block(courses):note(a.ref==='admin'?'ผู้ดูแลระบบเข้าถึงทุกห้อง':a.courses==null?'ใช้ห้องที่ตั้งค่าไว้เดิม':'ยังไม่ได้กำหนดห้อง'))+
       (a.ref==='admin'?'':'<br>'+action('assign/'+idx,'กำหนดวิชาและห้องสอน')),'teachers')
   }
   if(a.ref==='admin')return go('teachers')
   const fields=data.rooms.map(room=>'<label>ห้อง '+h(room)+'<input maxlength="90" placeholder="ชื่อวิชา" value="'+h(a.courses?.find(x=>x.room===room)?.subject||'')+'"></label>').join('')
   return show('กำหนดห้องสอน',hint(name,'person')+form('assign',note('กรอกชื่อวิชาข้างห้องที่สอน เว้นช่องว่างสำหรับห้องที่ไม่สอน')+'<div id=courseList5>'+fields+'</div>','บันทึกการมอบหมาย'),'teacher/'+idx,'')
 }
 const s=students[idx]
 if(!s)return go('students')
 const key=roomKey(s.room)
 const available=data.rooms.filter(n=>key&&roomKey(n)===key)
 if(page==='summary'){
   const room=available[Number(route.split('/')[2])]
   show('คะแนนและงานที่ส่ง',info(h(s.name||s.ref),h(s.room),initial(s.name))+'<div id=personalResults class=spaced role=status>กำลังอ่านคะแนน…</div>','student/'+idx)
   const slot=q('#personalResults')
   if(!room){slot.textContent='ไม่มีชีตห้องที่ตรงกัน';return}
   apiTeacher('getClassData',{sheetName:room}).then(data=>{
     if(!slot.isConnected)return
     const people=data.students.filter(x=>String(x.studentId).trim()===String(s.ref).trim()&&Number(x.no)===Number(s.no))
     if(data.sheetName!==room||people.length!==1)throw Error('เลขที่หรือรหัสไม่ตรงกับชีต กรุณาตรวจสอบรายชื่อ')
     const person=people[0]
     const lines=data.assignments.map(a=>{
       const v=person.scores[a.colIndex],meta=person.meta?.[a.colIndex]
       const ok=v!=null&&v!==''&&v!==false
       return item(null,'book',h(a.title||a.label),h(meta?.checkedAt||''),ok?1:3,status(ok?a.isCheckbox?'ส่งแล้ว':h(v):meta?.statusTag==='revise'?'รอแก้ไข':'ค้างส่ง',!ok))
     })
     for(const [id,t] of [['midterm','กลางภาค'],['final','ปลายภาค']]){
       const v=person.examScores?.[id]
       if(v!=null&&v!=='')lines.push(item(null,'exam','สอบ'+t,'',2,status(h(v))))
     }
     slot.innerHTML=group(h(room))+(lines.length?block(lines.join('')):note('ยังไม่มีงานหรือคะแนนสอบ'))
   }).catch(e=>{slot.textContent=e.message})
   return
 }
 const enabled=s.registry==='active'&&Account.studentReady&&s.status!=='ระงับ'
 const profile=info(h(s.name||s.ref),h([s.room,s.no?'เลขที่ '+s.no:'','รหัส '+s.ref].filter(Boolean).join(' · ')),initial(s.name))
 const issued=s.status==='ใช้งาน'
 show('ข้อมูลนักเรียน',profile+group('บัญชีผู้ใช้')+block(item(null,'person','สถานะบัญชี',h(stateOf(s)),1)+
  (enabled?item('issue/'+idx,'key',issued?'ออกรหัสกู้บัญชี':'ออกรหัสเปิดใช้งาน',issued?'ใช้ครั้งเดียวภายใน 10 นาที':'ใช้ครั้งเดียวภายใน 7 วัน',2):''))+
  group('ข้อมูลการเรียน')+(available.length?block(available.map((r,i)=>item('summary/'+idx+'/'+i,'stats','คะแนนและงานที่ส่ง',h(r))).join('')):note('ไม่มีชีตคะแนนตรงกับห้องในทะเบียน')),'students')
}
function form(id,fields,label){
 return '<form class="panel padded form" id="'+id+'">'+fields+'<button class=action>'+label+'</button><div role=status id=result></div></form>'
}
async function submit(e){
 e.preventDefault()
 const form=e.target,output=form.querySelector('#result'),submit=form.querySelector('button')
 if(!submit||submit.disabled||pupil)return
 const idx=Number(route.split('/')[1]),scope=sessionScope(),version=navSession
 submit.disabled=true
 try{
   if(form.id==='assign'&&isAdmin()){
     const a=directory.teachers[idx]
     const courses=[...form.querySelectorAll('input')].map((x,i)=>({subject:x.value.trim(),room:directory.rooms[i]})).filter(r=>r.subject)
     if(!confirm('แทนที่ห้องสอนของ '+a.ref+' ด้วย '+courses.length+' ห้อง'+(courses.length?'':' ครูจะไม่เห็นห้องสอน')+' หรือไม่'))return
     const r=await apiTeacher('assign5',{book:directory.book,ref:a.ref,revision:a.revision,courses})
     a.courses=courses;a.revision=r.revision
     if(form.isConnected){showToast('บันทึกแล้ว ให้ครูรีเฟรชข้อมูล','success');back()}
   }else if(form.id==='name5'){
     const r=await apiTeacher('profile5',{displayName:form.elements.displayName.value.trim()})
     if(scope===sessionScope()&&version===navSession){Object.assign(cfg(),r);if(form.isConnected)draw();showToast('บันทึกชื่อแล้ว','success')}
   }else if(form.id==='issue'&&canIssue()){
     const room=form.elements.room.value.trim(),ref=form.elements.ref.value.trim(),reset=form.elements.reset?.value==='yes'
     if(reset&&!isAdmin())return
     if(!confirm('ตรวจสอบตัวตนนักเรียน '+ref+' ห้อง '+room+' แล้ว และต้องการออกรหัส'+(reset?'กู้คืน':'เปิดใช้งาน')+'ใหม่หรือไม่'))return
     output.textContent='กำลังออกรหัส…'
     const r=await apiTeacher('studentCode51',{room,ref,reset})
     if(form.isConnected){
       output.innerHTML=hint('ใช้ได้ครั้งเดียวภายใน '+(reset?'10 นาที':'7 วัน'))+'<div class=code>'+h(r.code)+'</div>'
       if(directory?.students[idx]?.ref===ref&&!reset)directory.students[idx].status='รอสมัคร'
     }
   }
 }catch(err){output.textContent=err.message}
 finally{submit.disabled=false}
}

function draw(){
 if(!host)return
 queryFn=null
 const container=by(pupil?'studentPortalScreen':'teacherApp')
 container.dataset.screen=page
 if(pupil)return studentView()
 if(adminRoutes.has(page)){
   if(isAdmin())return loadDirectory()
   return screen('ไม่มีสิทธิ์เข้าถึง',action('home','หน้าหลัก'))
 }
 const c=cfg(),name=nameOf(c)
 if(page==='home'){
   const rows=tools.filter(r=>r[0]!=='codes'||canIssue())
   const courses=new Set((c.courses||[]).map(x=>x.subject))
   const loaded=by('kpiRooms').textContent!=='-'
   const body='<div class=metrics>'+hero('ห้องที่สอน',loaded?STATE.classes.length:'…','ห้อง',loaded?'นักเรียน '+fmt(by('kpiStudents').textContent)+' คน'+(courses.size?' · '+courses.size+' วิชา':''):'กำลังอ่านข้อมูล')+'</div>'+
     (c.courses?.length===0?note('ยังไม่มีห้องที่ได้รับมอบหมาย กรุณาติดต่อผู้ดูแล'): '')+
     (STATE.overviewError?hint(h(STATE.overviewError),'clock')+action('refresh','ลองอีกครั้ง','ice'):'')+picker(rows)+group('เครื่องมือเพิ่มเติม')+block(item('schedule','calendar','ตารางสอน',h(by('silverToday').textContent),2)+item('projector','qr','QR เช็กคะแนนนักเรียน','',1)+item('refresh','history','โหลดข้อมูลล่าสุด',navigator.onLine?'ออนไลน์':'ออฟไลน์'))
   return screen('สวัสดี '+h(name),body)
 }
 if(page==='class'){
   const data=STATE.classData
   if(!data||data.sheetName!==STATE.currentClass)return screen('ห้องเรียน',action('classes','เลือกห้องเรียน'),'classes','classes')
   const label=h(data.sheetName)
   return screen('ห้อง '+label,hero('นักเรียน',data.students.length,'คน',h(c.termLabel))+
    group('จัดการห้อง')+block(item('roster','people','รายชื่อและการส่งงาน')+item('scan','scan','สแกนรับงาน','',1)+item('record','score','บันทึกคะแนนสอบ','',2)+item('attendance','check','เช็กชื่อ','',3))+
    group('สรุป')+block(item('export','stats','ตารางคะแนนและส่งออก')+item('grades','grade','สรุปเกรด','',2)+item('logs','history','ประวัติการตรวจ','',1)),'classes','classes')
 }
 if(page==='settings'){
   return screen('ตั้งค่า',block(item('profile','person',h(name),isAdmin()?'ผู้ดูแลระบบ · ดูโปรไฟล์':'ครูผู้สอน · ดูโปรไฟล์'))+
     group('การใช้งาน')+block(item('appearance','moon','การแสดงผล',STATE.prefs.dark?'โหมดมืด':'โหมดสว่าง',2)+item('preferences','bell','เสียงและการสั่น','การตอบสนองและการบันทึกขณะสแกน',3)+item('security','lock','บัญชีและความปลอดภัย','การเข้าใช้งานและออกจากระบบ',1))+
     group('โรงเรียน')+block(item('term','calendar','ภาคเรียนและ Google Sheets',h(c.termLabel))+item('subjects','book','วิชาและห้องสอน',h(c.subjectName),1)+item('portal','bell','ประกาศและการแสดงคะแนน','',3)+item('share','qr','ลิงก์และ QR เช็กคะแนน','',2)+item('system','settings','ทะเบียนและการจัดการข้อมูล','',5))+
     (isAdmin()?group('ผู้ดูแลระบบ')+block(item('users','people','ผู้ใช้งาน')+item('codes','key','รหัสเชิญและเปิดใช้งาน','',2)+item('compare','check','ตรวจสูตรและเทียบคะแนน','',1)+item('history','history','สำรองและกู้คืน','',3)):'')+
     '<br>'+action('exit','ออกจากระบบ','ice'),'settings','','')
 }
 if(page==='profile'){
   const courses=c.courses?.map(x=>item(null,'book',h(x.subject),h(x.room))).join('')
   return screen('โปรไฟล์ครู',info(h(name),h(c.user),initial(name))+group('ชื่อของฉัน')+
    (c.hubVersion===5?form('name5','<label>ชื่อที่แสดง<input required maxlength=90 name=displayName value="'+h(c.displayName||'')+'"></label>','บันทึกชื่อ'):'')+
    (courses?group('วิชาและห้องสอน')+block(courses):'')+'<br>'+action('exit','ออกจากระบบ','ice'),'settings','settings','')
 }
 if(page==='appearance')return screen('การแสดงผล',block(item('theme','moon','โหมดมืด',STATE.prefs.dark?'เปิดอยู่ · แตะเพื่อปิด':'ปิดอยู่ · แตะเพื่อเปิด',2)+item('autoTheme','settings','ใช้ธีมตามอุปกรณ์',safeStorageGet('silverTheme','auto')==='auto'?'เปิดอยู่':'แตะเพื่อเปิด')),'settings','settings','')
 if(page==='security')return screen('บัญชีและความปลอดภัย',info(h(name),h(c.user),initial(name))+group('การเข้าสู่ระบบ')+
   block(item('profile','person','ข้อมูลบัญชี')+item(null,'lock','การจำเครื่อง','เลือกจำเครื่องตอนเข้าสู่ระบบบนอุปกรณ์ส่วนตัวเท่านั้น',1)+item(null,'key','ตั้งรหัสผ่านใหม่','ออกจากระบบแล้วเลือก ลืมรหัสผ่าน บนหน้าเข้าสู่ระบบ',2))+'<br>'+action('exit','ออกจากระบบ','ice'),'settings','settings','')
 if(page==='codes'){
   return screen('จัดการรหัส',block((isAdmin()?item('invite','person','รหัสเชิญครูและสถานะบัญชี','เชิญครู ระงับ หรือเปิดใช้งานบัญชี')+item('students','people','เลือกจากรายชื่อนักเรียน','แยกระดับชั้นและห้อง',2):'')+
     (canIssue()?item('issue','key','ออกรหัสนักเรียน','ระบุห้องและรหัสประจำตัว',1):'')),isAdmin()?'users':'settings',isAdmin()?'users':'home','')
 }
 if(page==='issue'&&canIssue()){
   const s=directory?.students[Number(route.split('/')[1])]
   const fixed=s?' readonly':''
   return screen('ออกรหัสนักเรียน',form('issue',
     hint(s?h(s.name||s.ref):'ตรวจสอบตัวตนก่อนส่งรหัสให้เจ้าของบัญชี','lock')+
     '<label>ห้องเรียน<input name=room required placeholder="เช่น 2/4" value="'+h(s?.room||roomKey(STATE.currentClass))+'"'+fixed+'></label>'+
     '<label>รหัสประจำตัว 5 หลัก<input id=ref51 name=ref inputmode=numeric required pattern="[0-9]{5}" maxlength=5 value="'+h(s?.ref||'')+'"'+fixed+'></label>'+
     (isAdmin()?'<label>ประเภทรหัส<select name=reset><option value=no>เปิดใช้งานครั้งแรก · 7 วัน</option><option value=yes '+(s?.status==='ใช้งาน'?'selected':'')+'>กู้คืนบัญชี · 10 นาที</option></select></label>':'')+
     note('รหัสใช้ได้ครั้งเดียว เมื่อออกใหม่รหัสเดิมจะหมดอายุ'),'ยืนยันและออกรหัส'),isAdmin()?'users':'settings','codes','')
 }
 const title={classes:'ห้องเรียน',late:'งานค้างส่ง',roster:'รายชื่อและการส่งงาน',record:'บันทึกคะแนนสอบ',export:'ตารางสรุปคะแนน',logs:'ประวัติการตรวจ',scan:'สแกนรับงาน',exam:'ตรวจข้อสอบ',paper:'กระดาษคำตอบ',analytics:'วิเคราะห์ผล',qr:'พิมพ์ QR',preferences:'การสแกน เสียงและการสั่น',portal:'ประกาศและคะแนนสอบ',system:'การจัดการข้อมูล',term:'ภาคเรียนและวิชา',share:'แชร์ลิงก์นักเรียน'}[page]
 const tab=native[page],sub=tab==='settings',active=sub?'settings':tab==='scan'?'scan':tab==='classroom'||page==='classes'?'classes':tab==='omr'&&!isAdmin()?'exam':'home'
 const btn='<button class=circle data-cmd=refresh aria-label="รีเฟรช">'+ic('history')+'</button>'
 const choose=route==='classes/scan'
 screen(choose?'เลือกห้องเพื่อสแกน':title||'TPS Smart Check',page==='paper'?hint('เลือกวิชาและชุดสอบ จากนั้นเลือกกระดาษคำตอบ','paper'):'',active,sub?'settings':page==='classes'||page==='scan'?'':'home',sub||page==='classes'?'':btn)
}
function studentView(){
 const d=report,examOnly=!!d.examOnly
 const title=h(d.fullName),subtitle=h('ห้อง '+d.sheetName+' · เลขที่ '+d.no)
 const text=v=>v==null||!String(v).trim()||/^[-—#]/.test(String(v))?'รอผล':h(v)
 const courses=examOnly?pupilTools.filter(t=>['results','myqr','personal'].includes(t[0])):pupilTools
 const blockPage=(t,body,tab)=>screen(t,body,tab,'me')
 switch(page){
 case 'me':{
   const metrics=examOnly?hero('ผลสอบที่ประกาศ',d.published?.length||0,'ชุด',subtitle):hero('คะแนนรวม',text(d.grandTotal),'คะแนน','เกรด '+text(d.grade))
   const notice=d.portalConfig?.notice
   return screen('สวัสดี '+h(String(d.fullName||'').replace(/^(เด็กชาย|เด็กหญิง|นาย|นางสาว)/,'').trim().split(/\s+/)[0]),'<div class=metrics>'+metrics+'</div>'+
     (notice?'<div class=spaced>'+hint(h(notice),'bell')+'</div>':'')+picker(courses),'me')
 }
 case 'work':case 'pending':case 'sent':
   return screen('งานของฉัน',hint('ส่งแล้ว '+summary.done+' จาก '+summary.total+' งาน','book'),'work')
 case 'marks':return screen('คะแนนของฉัน',block(item('results','exam','ผลสอบ')+item('growth','stats','ความคืบหน้า','',1)+item('goal','grade','เป้าหมายเกรด','',2))+'<br>','marks')
 case 'results':return blockPage('ผลสอบ',d.published?.length||!examOnly?'':hint('ยังไม่มีผลสอบที่ประกาศ','clock'),examOnly?'results':'marks')
 case 'growth':return blockPage('ความคืบหน้า',block(item(null,'book','ส่งแล้ว '+summary.done+' จาก '+summary.total+' งาน','',1))+'<div class=progress><i style="width:'+Math.round(100*summary.done/Math.max(1,summary.total))+'%"></i></div><br>','marks')
 case 'goal':return blockPage('เป้าหมายเกรด',hint('อิงคะแนนและเกรดล่าสุดจากครู','grade'),'marks')
 case 'myqr':
   blockPage('QR ของฉัน','<div id=myQR5></div>'+info(title,subtitle,initial(d.fullName)),'personal')
   if(d.studentId&&d.sheetName)renderQrImage(q('#myQR5'),d.sheetName+'|'+d.studentId,190)
   return
 case 'personal':return screen('โปรไฟล์',info(title,subtitle+' · '+h(d.studentId),initial(d.fullName))+group('บัญชีของฉัน')+block(item('myqr','qr','QR ของฉัน')+item('theme','moon','โหมดมืด',STATE.prefs.dark?'เปิด':'ปิด',2)+item('refresh','history','โหลดคะแนนล่าสุด','',1))+'<br>'+action('exit','ออกจากระบบ','ice'),'personal','','')
 }
}
function issueStudent(ref,room){
 if(!canIssue())return
 const s=ref&&directory?.students.find(p=>p.ref===ref&&p.room===room)
 go(s?'issue/'+s.index:'issue')
 if(!s&&ref&&q('#ref51')){q('#ref51').value=ref;q('[name=room]').value=room||''}
}
return {teacher,student,profile:()=>go('profile'),admin:()=>go('users'),issueStudent,layoutAll,switched,reset,
  invalidateDirectory:()=>{forgetDirectory();if(adminRoutes.has(page)&&isAdmin())go('users')},
  roomList:()=>go('classes/scan'),chooseClass,
  showClass:()=>go('class'),syncSub:sub=>{if(STATE.tab==='classroom'&&!pupil&&host&&page!==subPages[sub])go(subPages[sub],false,true)},isNavigating:()=>transition,
  refreshing:()=>{if(adminRoutes.has(page)){forgetDirectory();draw();return true}return false}}
})()

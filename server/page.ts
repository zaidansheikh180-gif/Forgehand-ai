export const PAGE_HTML = `<!doctype html>
<html lang="en" data-theme="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark light">
<title>Forgehand</title>
<style>
:root{--bg:#000;--fg:#ececec;--mut:#9a9a9a;--panel:#2a2a2a;--line:#3a3a3a;--accent:#3b82f6;--user:#2f2f2f}
[data-theme=light]{--bg:#fff;--fg:#0d0d0d;--mut:#6b6b6b;--panel:#f1f1f1;--line:#dcdcdc;--accent:#2563eb;--user:#ececec}
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--fg);font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;height:100dvh;max-width:760px;margin:0 auto}
header{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 14px;padding-top:max(12px,env(safe-area-inset-top))}
.pill{background:var(--panel);color:var(--fg);border:0;border-radius:999px;min-height:44px;min-width:44px;padding:0 16px;font:inherit;cursor:pointer}
.pill{white-space:nowrap}
header select{flex:1 1 100%;order:5;min-width:0;text-overflow:ellipsis}
#fetch{margin-left:auto}
main{flex:1;overflow-y:auto;padding:8px 16px;display:flex;flex-direction:column;gap:12px}
.msg{white-space:pre-wrap;word-wrap:break-word;line-height:1.45}
.msg.user{align-self:flex-end;background:var(--user);padding:10px 14px;border-radius:18px;max-width:85%}
.msg.bot{align-self:flex-start;max-width:95%}
.msg.note{color:var(--mut);font-size:.85rem}
.sugg{display:flex;flex-direction:column;gap:6px;padding:0 16px 8px}
.sugg button{background:none;border:0;color:var(--mut);font:inherit;font-size:1.05rem;text-align:left;padding:12px 4px;min-height:44px;cursor:pointer}
form{display:flex;align-items:flex-end;gap:8px;background:var(--panel);margin:8px 12px;margin-bottom:max(12px,env(safe-area-inset-bottom));padding:6px 8px;border-radius:28px}
form textarea{flex:1;border:0;outline:0;background:none;color:var(--fg);font:inherit;resize:none;max-height:140px;padding:10px 6px}
#send{background:var(--accent);color:#fff;border:0;border-radius:999px;min-height:44px;padding:0 18px;font:inherit;font-weight:600;cursor:pointer}
#send:disabled{opacity:.5}
#mode{background:none;border:1px solid var(--line);color:var(--mut);border-radius:999px;min-height:44px;padding:0 12px;font:inherit;font-size:.85rem;cursor:pointer}
#mode[aria-pressed=true]{color:var(--fg);border-color:var(--accent)}
.icon{background:var(--panel);color:var(--fg);border:0;border-radius:999px;width:44px;height:44px;font-size:1.1rem;cursor:pointer;flex:none}
#model{flex:1;min-width:0}
#new{order:3}
#scrim{position:fixed;inset:0;background:rgba(0,0,0,.5);display:none;z-index:9}
#drawer{position:fixed;top:0;bottom:0;left:0;width:min(82vw,340px);background:var(--panel);z-index:10;transform:translateX(-100%);transition:transform .2s;display:flex;flex-direction:column;padding:max(14px,env(safe-area-inset-top)) 16px max(14px,env(safe-area-inset-bottom))}
body.open #drawer{transform:none}body.open #scrim{display:block}
@media (prefers-reduced-motion:reduce){#drawer{transition:none}}
#drawer h2{font-size:1.05rem;margin:18px 0 6px;color:var(--mut);font-weight:600}
#drawer .row{display:flex;gap:8px;align-items:center}
#drawer input{flex:1;min-width:0;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:999px;padding:0 14px;min-height:44px;font:inherit}
.item{background:none;border:0;color:var(--fg);font:inherit;font-weight:600;font-size:1.05rem;text-align:left;padding:12px 0;min-height:44px;width:100%;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
#list{flex:1;overflow-y:auto}
.foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:10px}
#newchat{background:var(--accent);color:#fff;border:0;border-radius:999px;min-height:48px;padding:0 20px;font:inherit;font-weight:700;cursor:pointer}
#avatar{width:44px;height:44px;border-radius:50%;background:#b53a2f;color:#fff;display:grid;place-items:center;font-size:.8rem}
#panel{position:fixed;inset:0;background:var(--bg);z-index:11;display:none;flex-direction:column;padding:max(14px,env(safe-area-inset-top)) 16px 16px;max-width:760px;margin:0 auto;overflow-y:auto}
#panel.show{display:flex}
#panel textarea,#panel input{background:var(--panel);color:var(--fg);border:0;border-radius:14px;padding:12px;font:inherit;width:100%;margin:6px 0}
#panel pre{white-space:pre-wrap;background:var(--panel);padding:12px;border-radius:14px}
.nav{display:flex;flex-direction:column}
.chatrow{display:flex;align-items:center}.chatrow .item{flex:1}.pin{background:none;border:0;color:var(--mut);min-width:44px;min-height:44px;cursor:pointer;font-size:1rem}
</style></head><body>
<div id="scrim"></div>
<section id="panel" aria-label="Panel"></section>
<nav id="drawer" aria-label="Menu">
<div class="row"><input id="search" type="search" placeholder="Search chats" aria-label="Search chats"></div>
<div class="nav">
<button class="item" type="button" data-panel="library">Library</button>
<button class="item" type="button" data-panel="customize">Customize</button>
<button class="item" type="button" data-panel="projects">Projects</button>
</div>
<div id="list" style="flex:1;overflow-y:auto"></div>
<h2>Settings</h2>
<button class="item" id="theme" type="button">Theme: Dark</button>
<button class="item" id="fetch" type="button">Fetch models</button>
<div class="foot">
<form method="post" action="/logout" style="margin:0;display:contents"><button class="item" type="submit" style="width:auto">Log out</button></form>
<button id="newchat" type="button">New chat</button>
<div id="avatar" aria-hidden="true">FH</div>
</div>
</nav>
<header>
<button class="icon" id="menu" aria-label="Open menu">&#9776;</button>
<select id="model" class="pill" aria-label="Model"><option value="">Loading models...</option></select>
<button class="icon" id="new" aria-label="New chat">&#9998;</button>
</header>
<main id="chat" aria-live="polite"></main>
<div class="sugg" id="sugg">
<button type="button" data-p="Build a small to-do web app with HTML, CSS and JavaScript">Build a small app</button>
<button type="button" data-p="Write or edit: ">Write or edit</button>
</div>
<form id="f">
<button type="button" id="mode" aria-pressed="false" title="Run as an agent task that writes files">Build</button>
<textarea id="prompt" rows="1" placeholder="Ask Forgehand" aria-label="Message"></textarea>
<button id="send" type="submit">Send</button>
</form>
<script>
const $=id=>document.getElementById(id);
const root=document.documentElement;
function setTheme(t){root.dataset.theme=t;$("theme").textContent="Theme: "+(t==="dark"?"Dark":"Light");try{localStorage.setItem("fh_theme",t)}catch(e){}}
let saved=null;try{saved=localStorage.getItem("fh_theme")}catch(e){}
setTheme(saved==="light"?"light":"dark");
$("theme").onclick=()=>setTheme(root.dataset.theme==="dark"?"light":"dark");
function add(cls,text){const d=document.createElement("div");d.className="msg "+cls;d.textContent=text;$("chat").appendChild(d);$("chat").scrollTop=1e9;return d}
let chats=[];try{chats=JSON.parse(localStorage.getItem("fh_chats")||"[]")}catch(e){}
let cur=null;
const persist=()=>{try{localStorage.setItem("fh_chats",JSON.stringify(chats.slice(0,50)))}catch(e){}};
function drawer(open){document.body.classList.toggle("open",open)}
$("menu").onclick=()=>drawer(true);$("scrim").onclick=()=>drawer(false);
document.addEventListener("keydown",e=>{if(e.key==="Escape")drawer(false)});
function renderList(){
  const q=$("search").value.toLowerCase();
  const rows=[];
  const mk=(c)=>{
    const w=document.createElement("div");w.className="chatrow";
    const b=document.createElement("button");b.className="item";b.type="button";b.textContent=(c.project?c.project+": ":"")+c.title;
    b.onclick=()=>{cur=c;$("chat").replaceChildren();c.msgs.forEach(m=>add(m.k,m.t));$("sugg").hidden=c.msgs.length>0;drawer(false)};
    const p=document.createElement("button");p.className="pin";p.type="button";p.textContent=c.pin?"Unpin":"Pin";p.setAttribute("aria-label",(c.pin?"Unpin ":"Pin ")+c.title);
    p.onclick=()=>{c.pin=!c.pin;persist();renderList()};
    w.append(b,p);return w};
  const hs=(t)=>{const h=document.createElement("h2");h.textContent=t;return h};
  const f=chats.filter(c=>c.title.toLowerCase().includes(q));
  const pinned=f.filter(c=>c.pin),rest=f.filter(c=>!c.pin);
  if(pinned.length){rows.push(hs("Pinned"),...pinned.map(mk))}
  rows.push(hs("Chats"),...rest.map(mk));
  $("list").replaceChildren(...rows);
}
$("search").oninput=renderList;
function newChat(){cur=null;$("chat").replaceChildren();$("sugg").hidden=false;drawer(false);$("prompt").focus()}
$("newchat").onclick=newChat;$("new").onclick=newChat;
let project="";try{project=localStorage.getItem("fh_project")||""}catch(e){}
let instr="";try{instr=localStorage.getItem("fh_instr")||""}catch(e){}
let lib=[];try{lib=JSON.parse(localStorage.getItem("fh_lib")||"[]")}catch(e){}
let projects=[];try{projects=JSON.parse(localStorage.getItem("fh_projects")||"[]")}catch(e){}
const save=(k,v)=>{try{localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v))}catch(e){}};
function panel(title,...nodes){
  const h=document.createElement("h1");h.textContent=title;
  const c=document.createElement("button");c.className="pill";c.type="button";c.textContent="Close";c.onclick=()=>$("panel").classList.remove("show");
  $("panel").replaceChildren(c,h,...nodes);$("panel").classList.add("show");drawer(false);
}
const el=(t,txt,cls)=>{const e=document.createElement(t);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
const openers={
  library(){
    if(!lib.length)return panel("Library",el("p","Finished Build tasks show up here."));
    panel("Library",...lib.map(x=>{const b=el("button",x.title,"item");b.onclick=()=>panel(x.title,el("pre",x.text));return b}));
  },
  customize(){
    const t=el("textarea");t.rows=6;t.value=instr;t.placeholder="Custom instructions sent with every chat message";
    const b=el("button","Save","pill");b.onclick=()=>{instr=t.value;save("fh_instr",instr);$("panel").classList.remove("show")};
    panel("Customize",t,b);
  },
  projects(){
    const i=el("input");i.placeholder="New project name";
    const add=el("button","Add project","pill");add.onclick=()=>{const n=i.value.trim().replace(/[^A-Za-z0-9 ._-]/g,"").slice(0,40);if(n&&!projects.includes(n)){projects.push(n);save("fh_projects",projects)}openers.projects()};
    const none=el("button",(project?"":"> ")+"No project","item");none.onclick=()=>{project="";save("fh_project","");openers.projects()};
    panel("Projects",el("p","Build tasks write files into the active project's folder."),none,...projects.map(n=>{const b=el("button",(project===n?"> ":"")+n,"item");b.onclick=()=>{project=n;save("fh_project",n);openers.projects()};return b}),i,add);
  }
};
document.querySelectorAll("[data-panel]").forEach(b=>{b.onclick=()=>openers[b.dataset.panel]()});
function record(k,t){if(!cur){cur={id:Date.now(),title:t.slice(0,40),msgs:[],project};chats.unshift(cur)}cur.msgs.push({k,t});persist();renderList()}
renderList();
$("sugg").onclick=e=>{const p=e.target.dataset&&e.target.dataset.p;if(p){$("prompt").value=p;$("prompt").focus()}};
$("mode").onclick=()=>{const on=$("mode").getAttribute("aria-pressed")!=="true";$("mode").setAttribute("aria-pressed",on);};
$("fetch").onclick=async()=>{
  try{
    const r=await fetch("/api/models");const j=await r.json();
    if(!r.ok)throw new Error(j.error||r.status);
    $("model").replaceChildren(...j.models.map(m=>{const o=document.createElement("option");o.textContent=m;return o}));
    if(!j.models.length)add("note","No models returned.");
    drawer(false);
  }catch(e){$("model").replaceChildren(Object.assign(document.createElement("option"),{textContent:"No models: "+e.message}))}
};
$("f").onsubmit=async ev=>{
  ev.preventDefault();
  const prompt=$("prompt").value.trim(),model=$("model").value;
  if(!prompt)return;
  if(!model){add("note","No model yet. Open the menu and tap Fetch models.");return}
  $("sugg").hidden=true;$("prompt").value="";$("send").disabled=true;
  add("user",prompt);record("user",prompt);
  const out=add("bot","...");
  try{
    if($("mode").getAttribute("aria-pressed")==="true"){
      const r=await fetch("/api/tasks",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({model,prompt,project:project||undefined})});
      const j=await r.json();if(!r.ok)throw new Error(j.error||r.status);
      for(;;){
        const s=await (await fetch("/api/tasks/"+j.taskId)).json();
        out.textContent="Task "+s.taskId+": "+s.status+"\\n"+s.steps.map(x=>"- "+x.description+" ("+x.status+")").join("\\n");
        if(!["pending","planning","running"].includes(s.status)){lib.unshift({title:prompt.slice(0,40),text:out.textContent});save("fh_lib",lib.slice(0,30));break}
        await new Promise(x=>setTimeout(x,2000));
      }
    }else{
      const r=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({model,prompt:(instr?"Instructions: "+instr+"\\n\\n":"")+prompt})});
      if(!r.ok){const j=await r.json();throw new Error(j.error||r.status)}
      out.textContent="";
      const rd=r.body.getReader(),dec=new TextDecoder();
      for(;;){const {done,value}=await rd.read();if(done)break;out.textContent+=dec.decode(value,{stream:true});$("chat").scrollTop=1e9}
    }
  }catch(e){out.className="msg note";out.textContent="Error: "+e.message}
  if(out.textContent&&out.textContent!=="...")record(out.className.includes("note")?"note":"bot",out.textContent);
  $("send").disabled=false;
};
$("fetch").onclick();
</script></body></html>`;

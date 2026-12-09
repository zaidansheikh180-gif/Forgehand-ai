export const PAGE_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Forgehand</title>
<style>
body{font-family:system-ui,sans-serif;margin:0;padding:16px;background:#111;color:#eee;max-width:640px}
button,select,textarea{font:inherit;width:100%;margin:6px 0;padding:10px;border-radius:8px;border:1px solid #444;background:#1c1c1c;color:#eee}
button{background:#3b6ef5;border:0}
pre{white-space:pre-wrap;background:#1c1c1c;padding:10px;border-radius:8px;min-height:80px}
small{color:#9a9a9a}
</style></head><body>
<h1>Forgehand</h1>
<button id="fetch">Fetch models</button>
<select id="model" aria-label="Model"><option value="">No models fetched yet</option></select>
<textarea id="prompt" rows="4" placeholder="Type a prompt"></textarea>
<button id="send">Send</button>
<small id="meta"></small>
<pre id="out"></pre>
<script>
const $=id=>document.getElementById(id);
$("fetch").onclick=async()=>{
  $("meta").textContent="Fetching...";
  try{
    const r=await fetch("/api/models");const j=await r.json();
    if(!r.ok)throw new Error(j.error||r.status);
    $("model").innerHTML=j.models.map(m=>"<option>"+m.replace(/[<>&]/g,"")+"</option>").join("")||"<option value=''>No models</option>";
    $("meta").textContent=j.models.length+" models";
  }catch(e){$("meta").textContent="Error: "+e.message}
};
$("send").onclick=async()=>{
  $("out").textContent="";$("meta").textContent="Sending...";
  try{
    const r=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({model:$("model").value,prompt:$("prompt").value})});
    if(!r.ok){const j=await r.json();throw new Error(j.error||r.status)}
    $("meta").textContent="Routed via: "+(r.headers.get("x-routed-via")||"unknown");
    const rd=r.body.getReader(),dec=new TextDecoder();
    for(;;){const {done,value}=await rd.read();if(done)break;$("out").textContent+=dec.decode(value,{stream:true})}
  }catch(e){$("meta").textContent="Error: "+e.message}
};
</script></body></html>`;

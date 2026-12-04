const box=document.getElementById("status");
async function send(command){box.textContent="جارٍ التنفيذ...";try{const r=await chrome.runtime.sendMessage({target:"page",command});if(!r?.ok)throw new Error(r?.error||"Unknown error");box.textContent=typeof r.result==="string"?r.result:JSON.stringify(r.result,null,2).slice(0,5000);}catch(e){box.textContent="خطأ: "+e.message;}}
document.getElementById("read").onclick=()=>send({action:"read"});
document.getElementById("move").onclick=()=>send({action:"move",x:150,y:150});
document.getElementById("type").onclick=()=>send({action:"type",text:document.getElementById("text").value});
document.getElementById("tabs").onclick=async()=>{try{const r=await chrome.tabs.query({});box.textContent=r.map(t=>(t.active?"● ":"")+t.id+" "+t.title+"\n"+t.url).join("\n\n");}catch(e){box.textContent=e.message;}};
document.getElementById("stop").onclick=async()=>{const r=await chrome.runtime.sendMessage({type:"emergency_stop"});box.textContent=r?.ok?"STOP فعّال: تم إلغاء الأوامر المنتظرة. الأمر الجاري قد لا يمكن قطعه إذا بدأ داخل الصفحة.":r?.error;};
document.getElementById("resume").onclick=async()=>{const r=await chrome.runtime.sendMessage({type:"resume"});box.textContent=r?.ok?"تم استئناف استقبال الأوامر.":r?.error;};
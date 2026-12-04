const box=document.getElementById("status");
const updates=document.getElementById("updates");
const CURRENT_VERSION=chrome.runtime.getManifest().version;
const RELEASES_API="https://api.github.com/repos/yasrkazy5-lang/Cloud-controls-my-Kiwi-mobile-browser-/releases/latest";
async function send(command){box.textContent="جارٍ التنفيذ...";try{const r=await chrome.runtime.sendMessage({target:"page",command});if(!r?.ok)throw new Error(r?.error||"Unknown error");box.textContent=typeof r.result==="string"?r.result:JSON.stringify(r.result,null,2).slice(0,5000);}catch(e){box.textContent="خطأ: "+e.message;}}
document.getElementById("read").onclick=()=>send({action:"read"});
document.getElementById("move").onclick=()=>send({action:"move",x:150,y:150});
document.getElementById("type").onclick=()=>send({action:"type",text:document.getElementById("text").value});
document.getElementById("tabs").onclick=async()=>{try{const r=await chrome.tabs.query({});box.textContent=r.map(t=>(t.active?"● ":"")+t.id+" "+t.title+"\\n"+t.url).join("\\n\\n");}catch(e){box.textContent=e.message;}};
document.getElementById("stop").onclick=async()=>{const r=await chrome.runtime.sendMessage({type:"emergency_stop"});box.textContent=r?.ok?"STOP فعّال: تم إلغاء الأوامر المنتظرة. الأمر الجاري قد لا يمكن قطعه إذا بدأ داخل الصفحة.":r?.error;};
document.getElementById("resume").onclick=async()=>{const r=await chrome.runtime.sendMessage({type:"resume"});box.textContent=r?.ok?"تم استئناف استقبال الأوامر.":r?.error;};
document.getElementById("updatesBtn").onclick=async()=>{
  updates.style.display=updates.style.display==="block"?"none":"block";
  if(updates.dataset.loaded==="1")return;
  updates.textContent="جارٍ فحص الإصدار...";
  try{
    const response=await fetch(RELEASES_API,{headers:{"Accept":"application/vnd.github+json"}});
    if(!response.ok)throw new Error("لا يوجد Release منشور بعد ("+response.status+")");
    const release=await response.json();
    const latest=(release.tag_name||"").replace(/^v/,"");
    const newer=latest&&latest!==CURRENT_VERSION;
    const lines=["الإصدار المثبت: V"+CURRENT_VERSION,"أحدث إصدار: "+(latest?"V"+latest:"غير معروف"),"الحالة: "+(newer?"يتوفر تحديث جديد":"أنت على أحدث إصدار منشور"),"","مواصفات التحديث:",(release.body||"لا توجد ملاحظات منشورة.").slice(0,4500),"","تاريخ النشر: "+(release.published_at||"غير متاح")];
    updates.textContent=lines.join("\\n");
    const link=document.createElement("a");link.href=release.html_url;link.target="_blank";link.rel="noopener";link.textContent="فتح صفحة الإصدار وتنزيل ZIP";updates.appendChild(document.createElement("br"));updates.appendChild(link);
    updates.dataset.loaded="1";
  }catch(error){
    const lines=["الإصدار المثبت: V"+CURRENT_VERSION,"لا يوجد Release منشور بعد.","","مواصفات V5 الحالية:","- قراءة ذكية للصفحات وتقليل النص المرسل.","- إدارة التبويبات والتنقل والبحث متعدد الصفحات.","- لقطة شاشة ومؤشر أزرق وتوضيح العناصر.","- إدخال يدوي آمن لكلمات المرور ورموز التحقق.","- موافقة قبل تغييرات إعدادات الراوتر.","- زر STOP لإلغاء الأوامر المنتظرة.","",error.message];
    updates.textContent=lines.join("\\n");
    const download=document.createElement("a");download.href="https://github.com/yasrkazy5-lang/Cloud-controls-my-Kiwi-mobile-browser-/raw/main/releases/Claude-Kiwi-V5.zip";download.textContent="تنزيل ملف V5 ZIP من المستودع";download.target="_blank";download.rel="noopener";updates.appendChild(document.createElement("br"));updates.appendChild(download);
  }
};
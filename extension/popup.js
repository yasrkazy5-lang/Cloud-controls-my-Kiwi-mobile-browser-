const box=document.getElementById("status");
const updates=document.getElementById("updates");
const help=document.getElementById("help");
const CURRENT_VERSION=chrome.runtime.getManifest().version;
const RELEASES_API="https://api.github.com/repos/yasrkazy5-lang/Cloud-controls-my-Kiwi-mobile-browser-/releases/latest";
const BRIDGE_STATUS="http://127.0.0.1:8765/status";
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function getBridgeStatus(){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),3000);
  try{
    const response=await fetch(BRIDGE_STATUS,{cache:"no-store",signal:controller.signal});
    if(!response.ok)throw new Error("Bridge HTTP "+response.status);
    return await response.json();
  }finally{clearTimeout(timer);}
}
async function send(command){box.textContent="جارٍ التنفيذ...";try{const r=await chrome.runtime.sendMessage({target:"page",command});if(!r?.ok)throw new Error(r?.error||"Unknown error");box.textContent=typeof r.result==="string"?r.result:JSON.stringify(r.result,null,2).slice(0,5000);}catch(e){box.textContent="خطأ: "+e.message;}}
document.getElementById("read").onclick=()=>send({action:"read"});
document.getElementById("move").onclick=()=>send({action:"move",x:150,y:150});
document.getElementById("type").onclick=()=>send({action:"type",text:document.getElementById("text").value});
document.getElementById("tabs").onclick=async()=>{try{const r=await chrome.tabs.query({});box.textContent=r.map(t=>(t.active?"● ":"")+t.id+" "+t.title+"\n"+t.url).join("\n\n");}catch(e){box.textContent=e.message;}};
document.getElementById("stop").onclick=async()=>{const r=await chrome.runtime.sendMessage({type:"emergency_stop"});box.textContent=r?.ok?"STOP فعّال: تم إلغاء الأوامر المنتظرة. الأمر الجاري قد لا يمكن قطعه إذا بدأ داخل الصفحة.":r?.error;};
document.getElementById("resume").onclick=async()=>{const r=await chrome.runtime.sendMessage({type:"resume"});box.textContent=r?.ok?"تم استئناف استقبال الأوامر.":r?.error;};
document.getElementById("helpBtn").onclick=()=>{help.style.display=help.style.display==="block"?"none":"block";};
document.getElementById("diagnose").onclick=async()=>{
  const button=document.getElementById("diagnose");button.disabled=true;button.textContent="جارٍ فحص الاتصال...";
  try{
    let status;
    try{status=await getBridgeStatus();}
    catch(e){box.textContent="Bridge غير متاح على 127.0.0.1:8765. شغّل الخدمات من Termux بالأمر: bash scripts/start.sh. التفاصيل: "+e.message;return;}
    if(Number(status.waitingBrowsers)>0){
      box.textContent="الاتصال سليم. waitingBrowsers: "+status.waitingBrowsers+" | queued: "+status.queued+" | savedResults: "+status.savedResults;return;
    }
    if(Number(status.queued)>0){
      box.textContent="المتصفح غير متصل، وهناك "+status.queued+" أوامر معلّقة. لم أعد تحميل الصفحة حتى لا تُنفذ أوامر قديمة دون مراجعتك. راجع الأوامر في Claude، واستخدم STOP إذا لزم، ثم أعد الفحص.";return;
    }
    const tabs=await chrome.tabs.query({active:true,lastFocusedWindow:true});
    const tab=tabs[0];
    if(!tab?.id||!tab.url||/^(chrome|kiwi|about|edge):\/\//i.test(tab.url)){
      box.textContent="Bridge يعمل لكن الصفحة الحالية داخلية أو غير مدعومة. افتح موقعًا عاديًا مثل https://www.google.com ثم أعد الفحص.";return;
    }
    const approved=confirm("الاتصال غير موجود. سيُعاد تحميل التبويب الحالي لإعادة تشغيل content.js. احفظ أي تغييرات غير مرسلة في الصفحة أولًا. هل تريد المتابعة؟");
    if(!approved){box.textContent="تم إلغاء الإصلاح. لم يتم تغيير الصفحة.";return;}
    box.textContent="جارٍ إعادة تحميل التبويب وانتظار اتصال الإضافة...";
    await chrome.tabs.reload(tab.id);
    for(let i=0;i<24;i++){
      await sleep(750);
      try{status=await getBridgeStatus();}catch{}
      if(Number(status?.waitingBrowsers)>0){
        box.textContent="تم الإصلاح: المتصفح اتصل بالـ Bridge. waitingBrowsers: "+status.waitingBrowsers+" | queued: "+status.queued;return;
      }
    }
    box.textContent="Bridge يعمل لكن لم يظهر اتصال خلال 18 ثانية. افتح kiwi://extensions، أعد تحميل الإضافة، ثم حدّث صفحة عادية. لم يتم مسح الطابور.";
  }catch(e){box.textContent="تعذر إكمال التشخيص: "+e.message;}
  finally{button.disabled=false;button.textContent="فحص الاتصال وإصلاحه تلقائيًا";}
};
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
    updates.textContent=lines.join("\n");
    const link=document.createElement("a");link.href=release.html_url;link.target="_blank";link.rel="noopener";link.textContent="فتح صفحة الإصدار وتنزيل ZIP";updates.appendChild(document.createElement("br"));updates.appendChild(link);
    updates.dataset.loaded="1";
  }catch(error){
    const lines=["الإصدار المثبت: V"+CURRENT_VERSION,"لا يوجد Release منشور بعد.","","مواصفات V5 الحالية:","- إعادة اتصال تلقائية مع Heartbeat ومحاولات متدرجة.","- تشخيص حالة Bridge وwaitingBrowsers من داخل الإضافة.","- إصلاح اتصال بموافقتك عبر تحديث التبويب الحالي.","- عرض خطوات حل مشكلة انقطاع الاتصال.","- قراءة ذكية للصفحات وتقليل النص المرسل.","- إدارة التبويبات والتنقل والبحث متعدد الصفحات.","- إدخال يدوي آمن لكلمات المرور ورموز التحقق.","- موافقة قبل تغييرات إعدادات الراوتر.","- زر STOP لإيقاف الأوامر المنتظرة.","",error.message];
    updates.textContent=lines.join("\n");
    const download=document.createElement("a");download.href="https://github.com/yasrkazy5-lang/Cloud-controls-my-Kiwi-mobile-browser-/raw/main/releases/Claude-Kiwi-V5.zip";download.textContent="تنزيل ملف V5 ZIP من المستودع";download.target="_blank";download.rel="noopener";updates.appendChild(document.createElement("br"));updates.appendChild(download);
  }
};
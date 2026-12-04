(() => {
  if (window.__claudeKiwiInstalled) return;
  window.__claudeKiwiInstalled = true;

  const history = [];
  const readCache = new Map();
  const log = (action, detail = "") => {
    history.push({ at: new Date().toISOString(), action, detail: String(detail).slice(0, 180) });
    if (history.length > 50) history.shift();
  };
  const cursor = document.createElement("div");
  cursor.id = "claude-kiwi-cursor";
  cursor.style.cssText = "position:fixed;left:0;top:0;width:25px;height:32px;z-index:2147483647;pointer-events:none;display:none;transform:translate(-2px,-2px);filter:drop-shadow(1px 2px 2px #0009)";
  cursor.innerHTML = '<svg width="25" height="32" viewBox="0 0 25 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L22 17 Z" fill="#168cff" stroke="white" stroke-width="1.8"/></svg>';
  document.documentElement.appendChild(cursor);
  const assistant = document.createElement("div");
  assistant.id = "claude-kiwi-assistant";
  assistant.style.cssText = "position:fixed;right:12px;bottom:18px;z-index:2147483645;font:12px Arial;color:#fff;background:#10283d;border:1px solid #168cff;border-radius:18px;padding:6px 10px;box-shadow:0 2px 10px #0005;display:flex;align-items:center;gap:6px;max-width:170px;opacity:.92;cursor:pointer";
  assistant.innerHTML = '<span style="position:relative;font-size:19px">🤖<i style="position:absolute;left:1px;right:1px;top:9px;height:5px;background:#111;border-radius:4px"></i></span><span id="ck-assistant-state">جاهز</span>';
  document.documentElement.appendChild(assistant);
  const setAssistantState = state => { const el=assistant.querySelector("#ck-assistant-state"); if(el)el.textContent=state; };
  assistant.addEventListener("click",()=>{const panel=document.getElementById("ck-assistant-log");if(panel){panel.remove();return;}const p=document.createElement("div");p.id="ck-assistant-log";p.style.cssText="position:fixed;right:10px;bottom:56px;z-index:2147483645;background:#10283d;color:white;border:1px solid #168cff;border-radius:10px;padding:9px;max-width:230px;max-height:180px;overflow:auto;font:11px Arial;white-space:pre-wrap";p.textContent=history.slice(-10).map(x=>x.action+": "+x.detail).join("\n")||"لا توجد عمليات بعد";document.documentElement.appendChild(p);});


  const visible = el => {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const describe = (el, i) => {
    const r = el.getBoundingClientRect();
    const type=el.getAttribute("type")||"";
    const name=el.getAttribute("name")||"";
    const isSensitive=type==="password"||/(pass|token|secret|otp|auth|verification|security.?code)/i.test(name+" "+(el.getAttribute("autocomplete")||""));
    const label = el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.innerText || el.title || el.getAttribute("alt") || name || "";
    let selector = el.id ? "#" + CSS.escape(el.id) : "";
    if (!selector && name) selector = el.tagName.toLowerCase() + '[name="' + CSS.escape(name) + '"]';
    if (!selector) selector = el.tagName.toLowerCase() + (el.classList.length ? "." + [...el.classList].slice(0,2).map(CSS.escape).join(".") : "") + ":nth-of-type(" + (i + 1) + ")";
    const currentValue=isSensitive?"[REDACTED]":(el.matches("input[type=checkbox],input[type=radio]")?(el.checked?"checked":"unchecked"):(el.tagName==="SELECT"?(el.options[el.selectedIndex]?.text||el.value):("value" in el?String(el.value||"").slice(0,100):"")));
    const choices=el.tagName==="SELECT"?[...el.options].slice(0,12).map(o=>({label:o.text,value:o.value,selected:o.selected})):undefined;
    return {tag:el.tagName.toLowerCase(),role:el.getAttribute("role")||"",text:String(label).trim().replace(/\s+/g," ").slice(0,100),selector,x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),type,sensitive:isSensitive,currentValue,choices};
  };
  const find = selector => { try { return selector ? document.querySelector(selector) : null; } catch { return null; } };
  const move = (x,y) => { cursor.style.display="block"; cursor.style.left=x+"px"; cursor.style.top=y+"px"; };
  const click = (el,x,y,approved=false) => {
    setAssistantState("ينقر");
    if (!el) throw new Error("Element not found");
    const actionLabel=(el.innerText||el.value||el.getAttribute("aria-label")||"").trim().toLowerCase();
    if (!approved && ((typeof isRouterPage==="function" && isRouterPage() && el.matches("input,select,[role=switch],[role=checkbox]")) || el.matches("button[type=submit],input[type=submit]") || /^(pay|purchase|buy|delete|remove|send|submit|confirm payment|place order|save|apply|update|reboot|restart|factory reset|restore|enable|disable|حفظ|تطبيق|تأكيد|إعادة تشغيل|إعادة ضبط|حذف|إرسال|شراء|دفع|تفعيل|تعطيل)/i.test(actionLabel))) throw new Error("Sensitive action blocked: use the explicit on-page approval tool.");
    const r=el.getBoundingClientRect(); x ??= r.left+r.width/2; y ??= r.top+r.height/2;
    move(x,y);
    const ring=document.createElement("div");
    ring.style.cssText="position:fixed;left:"+x+"px;top:"+y+"px;width:12px;height:12px;border:3px solid #168cff;border-radius:50%;transform:translate(-50%,-50%);z-index:2147483646;pointer-events:none;transition:all .4s";
    document.documentElement.appendChild(ring);
    requestAnimationFrame(()=>{ring.style.width="46px";ring.style.height="46px";ring.style.opacity="0"});
    setTimeout(()=>ring.remove(),450);
    el.click(); log("click", el.tagName); readCache.clear(); setAssistantState("جاهز");
    const link=el.closest("a[href]");
    return {dispatched:true,element:el.tagName,text:(el.innerText||el.getAttribute("aria-label")||"").slice(0,160),href:link?.href||null,navigationExpected:!!link};
  };
  const read = (options = {}) => {
    const cacheKey=JSON.stringify([location.href,options.selector||"",options.includeText!==false,options.textLimit||1200,options.limit||15]);
    const cached=readCache.get(cacheKey);if(cached&&Date.now()-cached.at<5000)return cached.value;
    const selector=options.selector||'a,button,input,textarea,select,[role="button"],[role="link"],[contenteditable="true"],summary';
    let elements=[];
    try{elements=[...document.querySelectorAll(selector)].filter(visible).slice(0,Math.min(Number(options.limit||15),30));}
    catch{throw new Error("Invalid CSS selector");}
    setAssistantState("يقرأ الصفحة");
    const result={url:location.href,title:document.title,interactive:elements.map(describe),truncated:elements.length>=Math.min(Number(options.limit||30),50)};
    if(options.includeText!==false)result.text=(document.body?.innerText||"").slice(0,Math.min(Number(options.textLimit||1200),2500));
    setAssistantState("جاهز");
    readCache.set(cacheKey,{at:Date.now(),value:result});if(readCache.size>10)readCache.delete(readCache.keys().next().value);
    return result;
  };
  const isSensitiveField = el => {
    const type=String(el?.getAttribute?.("type")||"").toLowerCase();
    const hint=[el?.getAttribute?.("name"),el?.getAttribute?.("autocomplete"),el?.getAttribute?.("aria-label"),el?.getAttribute?.("placeholder")].join(" ");
    return type==="password" || /(pass(word)?|token|secret|otp|one.?time|auth|verification|security.?code)/i.test(hint);
  };
  const isEditableField = el => !!el && (
    el.isContentEditable ||
    el.matches?.('textarea,input:not([type="password"]):not([type="hidden"]):not([type="file"]),[role="textbox"],[role="searchbox"]')
  );
  const resolveTypeTarget = selector => {
    if(selector){const el=find(selector);if(!el)throw new Error("Input not found: "+selector);return el;}
    const active=document.activeElement;
    if(isEditableField(active)&&visible(active)&&!isSensitiveField(active))return active;
    const candidates=[...document.querySelectorAll('input:not([type="password"]):not([type="hidden"]):not([type="file"]),textarea,[role="textbox"],[role="searchbox"],[contenteditable="true"]')].filter(el=>visible(el)&&!el.disabled&&!el.readOnly&&!isSensitiveField(el));
    if(!candidates.length)throw new Error("No visible editable field found. Click the intended field or provide a CSS selector.");
    const score=el=>{
      const hint=[el.type,el.name,el.id,el.placeholder,el.getAttribute("aria-label"),el.getAttribute("role")].join(" ").toLowerCase();
      return (el.getAttribute("role")==="searchbox"?100:0)+(el.type==="search"?80:0)+(/search|بحث|query|keyword|^q$/.test(hint)?35:0)+(el.tagName==="TEXTAREA"?10:0)+(el===document.activeElement?50:0);
    };
    return candidates.sort((a,b)=>score(b)-score(a))[0];
  };
  const typeInto = (el,text) => {
    setAssistantState("يكتب");
    if (!el) throw new Error("Input not found");
    if(!isEditableField(el))throw new Error("Target is not an editable input, textarea, textbox or contenteditable field.");
    if(isSensitiveField(el))throw new Error("Sensitive field blocked; enter passwords and verification codes manually.");
    if(el.disabled||el.readOnly)throw new Error("Target field is disabled or read-only.");
    const value=String(text??"");
    el.focus();
    try{el.dispatchEvent(new InputEvent("beforeinput",{inputType:"insertText",data:value,bubbles:true,cancelable:true,composed:true}));}catch{}
    if(el.isContentEditable){
      const selection=window.getSelection();
      const range=document.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);
      let inserted=false;
      try{inserted=document.execCommand("insertText",false,value);}catch{}
      if(!inserted)el.textContent=value;
    } else {
      let proto=Object.getPrototypeOf(el), setter=null;
      while(proto&&!setter){const descriptor=Object.getOwnPropertyDescriptor(proto,"value");if(descriptor?.set)setter=descriptor.set;proto=Object.getPrototypeOf(proto);}
      if(!setter)throw new Error("Native value setter is unavailable for this field.");
      setter.call(el,value);
      try{el.setSelectionRange(value.length,value.length);}catch{}
    }
    try{el.dispatchEvent(new InputEvent("input",{inputType:"insertText",data:value,bubbles:true,composed:true}));}
    catch{el.dispatchEvent(new Event("input",{bubbles:true,composed:true}));}
    el.dispatchEvent(new Event("change",{bubbles:true}));
    const actual=el.isContentEditable?(el.innerText||el.textContent||""):String(el.value??"");
    if(actual!==value)throw new Error("Typing could not be verified; the website may be controlling this field.");
    log("type",el.tagName+" verified "+value.length+" characters");
    readCache.clear();
    setAssistantState("جاهز");
    return {typed:true,verified:true,tag:el.tagName.toLowerCase(),length:value.length};
  };


  const overlay=(id,html)=>{document.getElementById(id)?.remove();const el=document.createElement("div");el.id=id;el.style.cssText="position:fixed;inset:0;z-index:2147483647;background:#061321aa;display:flex;align-items:center;justify-content:center;padding:18px;font:14px Arial";el.innerHTML=html;document.documentElement.appendChild(el);return el;};
  const askUser=options=>new Promise(resolve=>{
    setAssistantState("والله ما أشوف");
    const el=overlay("ck-user-question",'<div style="background:#10283d;color:white;border:2px solid #168cff;border-radius:14px;padding:16px;width:min(360px,95%)"><div style="font-size:25px">🙈 <b>والله ما أشوف</b></div><p id="ck-q"></p><input id="ck-a" type="text" autocomplete="off" style="width:100%;box-sizing:border-box;padding:12px;background:#071827;color:white;border:1px solid #168cff;border-radius:8px"><p style="font-size:11px;color:#b9cce0">لا تدخل كلمة مرور أو رمز تحقق هنا؛ أدخل الأسرار يدويًا في الموقع.</p><button id="ck-send" style="padding:10px;background:#168cff;color:white;border:0;border-radius:8px">إرسال</button> <button id="ck-cancel" style="padding:10px;background:#475569;color:white;border:0;border-radius:8px">إلغاء</button></div>');
    el.querySelector("#ck-q").textContent=String(options.prompt||"محتاج معلومة منك");
    let timer;const finish=value=>{clearTimeout(timer);el.remove();setAssistantState("جاهز");resolve(value);};timer=setTimeout(()=>finish({submitted:false,timeout:true}),300000);
    el.querySelector("#ck-send").onclick=()=>finish({submitted:true,value:el.querySelector("#ck-a").value});
    el.querySelector("#ck-cancel").onclick=()=>finish({submitted:false,cancelled:true});
    el.querySelector("#ck-a").focus();
  });
  const manualEntry=options=>new Promise(resolve=>{
    const target=find(options.selector);
    if(!target)throw new Error("Field not found: "+options.selector);
    target.scrollIntoView({behavior:"smooth",block:"center"});
    const oldOutline=target.style.outline,oldShadow=target.style.boxShadow;
    target.style.outline="3px solid #168cff";target.style.boxShadow="0 0 0 5px #168cff55";
    setAssistantState("والله ما أشوف");
    const panel=document.createElement("div");panel.id="ck-manual-entry";
    panel.style.cssText="position:fixed;right:10px;bottom:70px;z-index:2147483647;width:min(300px,88vw);background:#10283d;color:white;border:2px solid #168cff;border-radius:13px;padding:13px;box-shadow:0 5px 24px #0009;font:13px Arial";
    const face=document.createElement("div");face.textContent="🤖 🙈 والله ما أشوف";face.style.cssText="font-size:17px;font-weight:bold;margin-bottom:8px";
    const message=document.createElement("div");message.textContent=String(options.prompt||"أدخل المطلوب بنفسك في الخانة المحددة بالموقع. لن أقرأ القيمة.");message.style.cssText="line-height:1.5;margin-bottom:10px";
    const done=document.createElement("button");done.textContent="دخلتها بنفسي — تم";done.style.cssText="padding:9px 12px;background:#168cff;color:white;border:0;border-radius:8px";
    const cancel=document.createElement("button");cancel.textContent="إلغاء";cancel.style.cssText="padding:9px 12px;margin-right:7px;background:#475569;color:white;border:0;border-radius:8px";
    panel.append(face,message,done,cancel);document.documentElement.appendChild(panel);
    let timer;const finish=value=>{clearTimeout(timer);target.style.outline=oldOutline;target.style.boxShadow=oldShadow;panel.remove();setAssistantState("جاهز");resolve(value);};
    done.onclick=()=>finish({completed:true,manualEntry:true});cancel.onclick=()=>finish({completed:false,cancelled:true});timer=setTimeout(()=>finish({completed:false,timeout:true}),300000);
  });
  const explain=options=>{
    const el=overlay("ck-explanation",'<div style="background:#10283d;color:white;border:2px solid #168cff;border-radius:14px;padding:18px;width:min(440px,95%);max-height:80vh;overflow:auto"><h3 id="ck-ex-title" style="color:#69baff"></h3><div id="ck-ex-body" style="line-height:1.7;white-space:pre-wrap"></div><button id="ck-ex-close" style="margin-top:14px;padding:10px;background:#168cff;color:white;border:0;border-radius:8px">إغلاق</button></div>');
    el.querySelector("#ck-ex-title").textContent=String(options.title||"شرح");
    el.querySelector("#ck-ex-body").textContent=String(options.body||"");
    el.querySelector("#ck-ex-close").onclick=()=>el.remove();
    return {shown:true};
  };
  const highlight=selector=>{
    const el=find(selector);if(!el)throw new Error("Element not found: "+selector);
    el.scrollIntoView({behavior:"smooth",block:"center"});const r=el.getBoundingClientRect();
    document.getElementById("ck-highlight")?.remove();document.getElementById("ck-highlight-label")?.remove();
    const box=document.createElement("div");box.id="ck-highlight";box.style.cssText="position:fixed;left:"+r.left+"px;top:"+r.top+"px;width:"+r.width+"px;height:"+r.height+"px;border:3px solid #168cff;border-radius:7px;box-shadow:0 0 0 9999px #06132144,0 0 18px #168cff;z-index:2147483646;pointer-events:none";document.documentElement.appendChild(box);
    const label=document.createElement("div");label.id="ck-highlight-label";label.textContent=(el.getAttribute("aria-label")||el.getAttribute("placeholder")||el.innerText||el.tagName).trim().slice(0,100);label.style.cssText="position:fixed;left:"+Math.max(8,Math.min(r.left,innerWidth-220))+"px;top:"+Math.max(8,r.top-34)+"px;background:#087bd1;color:white;padding:7px 10px;border-radius:7px;z-index:2147483647;font:12px Arial";document.documentElement.appendChild(label);
    move(r.left+r.width/2,r.top+r.height/2);setTimeout(()=>{box.remove();label.remove();},12000);log("highlight",selector);
    return {highlighted:true,tag:el.tagName,text:label.textContent,selector};
  };
  const isRouterPage=()=>/^(https?:\/\/)?(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|router\.|tplinkwifi\.net|tplinkmodem\.net|fritz\.box|asusrouter)/i.test(location.href);
  const confirmAndFill=options=>new Promise(resolve=>{
    setAssistantState("ينتظر موافقتك");
    const fields=Array.isArray(options.fields)?options.fields:[];
    const el=overlay("ck-confirm-fill",'<div style="background:#10283d;color:white;border:2px solid #e3a52b;border-radius:14px;padding:16px;width:min(430px,95%);max-height:80vh;overflow:auto"><h3 style="color:#ffd27a;margin-top:0">مراجعة تغييرات الإعدادات</h3><div id="ck-fill-list"></div><p id="ck-fill-reason"></p><button id="ck-fill-yes" style="padding:10px;background:#16834b;color:white;border:0;border-radius:8px">أوافق على تنفيذ التغييرات</button> <button id="ck-fill-no" style="padding:10px;background:#475569;color:white;border:0;border-radius:8px">رفض</button></div>');
    const list=el.querySelector("#ck-fill-list");
    for(const field of fields){const row=document.createElement("p");row.style.cssText="border-bottom:1px solid #486078;padding-bottom:8px;line-height:1.5";row.textContent=String(field.label||field.selector)+" | الحالي: "+String(field.oldValue??"غير معروف")+" | الجديد: "+String(field.newValue??"");list.appendChild(row);}
    el.querySelector("#ck-fill-reason").textContent="السبب: "+String(options.reason||"تغيير إعدادات الراوتر/الموقع");
    const finish=approved=>{
      el.remove();setAssistantState("جاهز");
      if(!approved){resolve({approved:false,cancelled:true});return;}
      try{
        const done=[];
        for(const field of fields){
          const target=find(field.selector);if(!target)throw new Error("الحقل غير موجود: "+field.selector);
          if(target.matches?.('input[type="password"]'))throw new Error("كلمات المرور يجب إدخالها يدويًا في الموقع.");
          if(target.tagName==="SELECT"){target.focus();target.value=String(field.newValue);target.dispatchEvent(new Event("input",{bubbles:true}));target.dispatchEvent(new Event("change",{bubbles:true}));}
          else typeInto(target,String(field.newValue));
          done.push(field.label||field.selector);
        }
        readCache.clear();const save=find(options.saveSelector);if(!save)throw new Error("زر الحفظ غير موجود: "+options.saveSelector);
        click(save,undefined,undefined,true);resolve({approved:true,updated:done,saved:true});
      }catch(e){resolve({approved:true,saved:false,error:e.message});}
    };
    el.querySelector("#ck-fill-yes").onclick=()=>finish(true);el.querySelector("#ck-fill-no").onclick=()=>finish(false);
  });
  const confirmAndClick=options=>new Promise(resolve=>{
    setAssistantState("ينتظر موافقتك");
    const el=overlay("ck-confirm-change",'<div style="background:#10283d;color:white;border:2px solid #e3a52b;border-radius:14px;padding:16px;width:min(390px,95%)"><h3 style="color:#ffd27a">تأكيد تغيير إعداد</h3><p id="ck-c-setting"></p><p id="ck-c-old"></p><p id="ck-c-new"></p><p id="ck-c-reason"></p><button id="ck-c-yes" style="padding:10px;background:#16834b;color:white;border:0;border-radius:8px">أوافق على التغيير</button> <button id="ck-c-no" style="padding:10px;background:#475569;color:white;border:0;border-radius:8px">رفض</button></div>');
    el.querySelector("#ck-c-setting").textContent="الإعداد: "+String(options.setting||"غير محدد");
    el.querySelector("#ck-c-old").textContent="القيمة الحالية: "+String(options.oldValue??"غير معروفة");
    el.querySelector("#ck-c-new").textContent="القيمة الجديدة: "+String(options.newValue??"غير معروفة");
    el.querySelector("#ck-c-reason").textContent="السبب: "+String(options.reason||"تغيير إعداد في الموقع");
    const finish=approved=>{el.remove();setAssistantState("جاهز");if(!approved){resolve({approved:false,cancelled:true});return;}try{const target=find(options.selector);if(!target)throw new Error("زر الحفظ غير موجود");click(target,undefined,undefined,true);resolve({approved:true,clicked:true});}catch(e){resolve({approved:true,clicked:false,error:e.message});}};
    el.querySelector("#ck-c-yes").onclick=()=>finish(true);el.querySelector("#ck-c-no").onclick=()=>finish(false);
  });

  chrome.runtime.onMessage.addListener((msg,sender,sendResponse) => {
    (async()=>{
      const a=msg.action; let result=null;
      if(a==="read") result=read(msg.options||msg);
      else if(a==="highlight")result=highlight(String(msg.selector||""));
      else if(a==="ask_user")result=await askUser(msg);
      else if(a==="manual_entry")result=await manualEntry(msg);
      else if(a==="explain")result=explain(msg);
      else if(a==="confirm_change")result=await confirmAndClick(msg);
      else if(a==="confirm_fill")result=await confirmAndFill(msg);
      else if(a==="move"){move(Number(msg.x??innerWidth/2),Number(msg.y??innerHeight/2));result="cursor moved";}
      else if(a==="hide"){cursor.style.display="none";result="cursor hidden";}
      else if(a==="history_back"){history.back();result="went back";}
      else if(a==="history_forward"){history.forward();result="went forward";}
      else if(a==="click"){const el=msg.selector?find(msg.selector):document.elementFromPoint(Number(msg.x??innerWidth/2),Number(msg.y??innerHeight/2));result=click(el,msg.x,msg.y);}
      else if(a==="click_text"){const wanted=String(msg.text||"").trim().toLowerCase();const el=[...document.querySelectorAll("a,button,[role=button],input[type=submit]")].find(e=>visible(e)&&(e.innerText||e.value||e.getAttribute("aria-label")||"").trim().toLowerCase().includes(wanted));result=click(el);}
      else if(a==="type"){if(isRouterPage())throw new Error("Router settings require browser_confirm_and_fill_settings so you can review old and new values first.");result=typeInto(resolveTypeTarget(msg.selector),String(msg.text??""));}
      else if(a==="fill_form"){if(isRouterPage())throw new Error("Router settings require browser_confirm_and_fill_settings so you can review old and new values first.");const outcomes=[];for(const item of (msg.fields||[])){const el=find(item.selector);if(!el) {outcomes.push({selector:item.selector,ok:false,error:"not found"});continue;}try{if(el.tagName==="SELECT"){el.value=String(item.value);el.dispatchEvent(new Event("change",{bubbles:true}));}else typeInto(el,String(item.value));outcomes.push({selector:item.selector,ok:true});}catch(e){outcomes.push({selector:item.selector,ok:false,error:e.message});}}result=outcomes;}
      else if(a==="scroll"){setAssistantState("يمرر");const delta=msg.direction==="up"?-Math.abs(Number(msg.amount||550)):Math.abs(Number(msg.amount||550));window.scrollBy({top:delta,behavior:"smooth"});log("scroll",msg.direction);setAssistantState("جاهز");result="scrolled";}
      else if(a==="scroll_metrics"){const root=document.scrollingElement||document.documentElement;result={scrollX:window.scrollX,scrollY:window.scrollY,scrollWidth:root.scrollWidth,scrollHeight:root.scrollHeight,clientWidth:root.clientWidth,clientHeight:root.clientHeight,maxScrollY:Math.max(0,root.scrollHeight-root.clientHeight)};}
      else if(a==="wheel"){const deltaX=Number(msg.deltaX||0),deltaY=Number(msg.deltaY||0);if(!Number.isFinite(deltaX)||!Number.isFinite(deltaY)||(!deltaX&&!deltaY))throw new Error("A non-zero deltaX or deltaY is required");const x=Math.min(Math.max(Number(msg.x??innerWidth/2),0),innerWidth-1),y=Math.min(Math.max(Number(msg.y??innerHeight/2),0),innerHeight-1);const target=document.elementFromPoint(x,y)||document;const event=new WheelEvent("wheel",{deltaX,deltaY,bubbles:true,cancelable:true,clientX:x,clientY:y});const accepted=target.dispatchEvent(event);window.scrollBy({left:deltaX,top:deltaY,behavior:"auto"});result={dispatched:true,synthetic:true,deltaX,deltaY,scrollY:window.scrollY,defaultPrevented:!accepted||event.defaultPrevented};log("wheel",deltaY);}

      else if(a==="key"){setAssistantState("لوحة المفاتيح");const target=document.activeElement||document.body;const key=String(msg.key||"Enter");for(const type of ["keydown","keyup"])target.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
      // Do not auto-submit forms; submission remains a separate user-approved action.
      result="key dispatched: "+key;log("key",key);setAssistantState("جاهز");}
      else if(a==="wait"){setAssistantState("ينتظر");const selector=String(msg.selector||"");const timeout=Math.min(Math.max(Number(msg.timeout||10000),100),30000);const start=Date.now();while(Date.now()-start<timeout){const el=find(selector);if(el&&visible(el)){result={found:true,selector};break;}await new Promise(r=>setTimeout(r,200));}if(!result)throw new Error("Timed out waiting for "+selector);setAssistantState("جاهز");log("wait",selector);}
      else if(a==="history") result=history.slice(-30);
      else if(a==="find_text"){
        const wanted=String(msg.text||"").trim();if(!wanted)throw new Error("Search text is empty");
        const needle=msg.caseSensitive?wanted:wanted.toLowerCase();
        const matches=[...document.querySelectorAll("body *")].filter(el=>visible(el)&&el.children.length===0).filter(el=>{const t=(el.innerText||el.textContent||"").trim();return msg.caseSensitive?t.includes(needle):t.toLowerCase().includes(needle);}).slice(0,Math.min(Number(msg.limit||20),50));
        result={count:matches.length,matches:matches.map(el=>({tag:el.tagName.toLowerCase(),text:(el.innerText||el.textContent||"").trim().slice(0,240),selector:el.id?"#"+CSS.escape(el.id):el.tagName.toLowerCase()}))};
      }
      else if(a==="read_selection"){result={text:String(window.getSelection()?.toString()||"").slice(0,5000)};}
      else if(a==="extract_links"){const limit=Math.min(Math.max(Number(msg.limit||50),1),100);result=[...document.querySelectorAll("a[href]")].filter(visible).slice(0,limit).map(a=>({text:(a.innerText||a.getAttribute("aria-label")||"").trim().slice(0,180),url:a.href,title:a.title||""}));}
      else if(a==="extract_images"){const limit=Math.min(Math.max(Number(msg.limit||40),1),100);result=[...document.images].filter(visible).slice(0,limit).map(i=>({src:i.currentSrc||i.src,alt:i.alt||"",width:i.naturalWidth,height:i.naturalHeight}));}
      else if(a==="extract_tables"){result=[...document.querySelectorAll("table")].slice(0,10).map((table,index)=>({index,caption:table.caption?.innerText||"",rows:[...table.rows].slice(0,25).map(row=>[...row.cells].slice(0,12).map(cell=>(cell.innerText||"").trim().slice(0,300)))}));}
      else if(a==="page_metadata"){const meta=n=>document.querySelector('meta[name="'+n+'"],meta[property="'+n+'"]')?.content||"";result={url:location.href,title:document.title,description:meta("description")||meta("og:description"),siteName:meta("og:site_name"),image:meta("og:image"),canonical:document.querySelector('link[rel="canonical"]')?.href||"",language:document.documentElement.lang||"",published:meta("article:published_time")};}
      else if(a==="form_fields"){result=[...document.querySelectorAll("input,textarea,select,button")].filter(visible).slice(0,100).map((el,index)=>{const type=(el.type||el.tagName).toLowerCase(),sensitive=isSensitiveField(el);return {index,tag:el.tagName.toLowerCase(),type,name:el.name||"",id:el.id||"",label:el.labels?.[0]?.innerText||el.getAttribute("aria-label")||el.placeholder||"",required:!!el.required,disabled:!!el.disabled,sensitive,value:sensitive?"[REDACTED]":(el.tagName==="SELECT"?el.value:("value" in el?String(el.value||"").slice(0,120):""))};});}
      else if(a==="focus_field"){const el=find(msg.selector);if(!el)throw new Error("Element not found");if(isSensitiveField(el))throw new Error("Sensitive fields must be handled manually");el.scrollIntoView({behavior:"smooth",block:"center"});el.focus();result={focused:true,tag:el.tagName};}
      else if(a==="clear_field"){if(isRouterPage())throw new Error("Router settings require explicit review and approval.");const el=find(msg.selector);if(!el)throw new Error("Element not found");if(isSensitiveField(el))throw new Error("Sensitive fields cannot be cleared automatically");if(!isEditableField(el))throw new Error("Target is not editable");typeInto(el,"");result={cleared:true};}
      else if(a==="select_option"){if(isRouterPage())throw new Error("Router settings require explicit review and approval.");const el=find(msg.selector);if(!el||el.tagName!=="SELECT")throw new Error("SELECT element not found");if(el.disabled)throw new Error("SELECT is disabled");const value=String(msg.value??"");if(![...el.options].some(o=>o.value===value))throw new Error("Option value not found");const setter=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value")?.set;setter?setter.call(el,value):el.value=value;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));result={selected:true,value,label:el.options[el.selectedIndex]?.text||""};}
      else if(a==="set_checked"){if(isRouterPage())throw new Error("Router settings require explicit review and approval.");const el=find(msg.selector);if(!el||!el.matches('input[type="checkbox"],input[type="radio"],[role="checkbox"],[role="switch"]'))throw new Error("Checkbox or switch not found");const checked=!!msg.checked;if("checked" in el){const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"checked")?.set;setter?setter.call(el,checked):el.checked=checked;}else el.setAttribute("aria-checked",String(checked));el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));result={checked};}
      else if(a==="scroll_to_text"){const wanted=String(msg.text||"").trim().toLowerCase();if(!wanted)throw new Error("Text is empty");const el=[...document.querySelectorAll("body *")].find(e=>visible(e)&&e.children.length===0&&(e.innerText||e.textContent||"").toLowerCase().includes(wanted));if(!el)throw new Error("Text not found");el.scrollIntoView({behavior:"smooth",block:"center"});result={scrolled:true,text:(el.innerText||el.textContent||"").trim().slice(0,200)};}
      else if(a==="scroll_to_selector"){const el=find(msg.selector);if(!el)throw new Error("Element not found");el.scrollIntoView({behavior:"smooth",block:msg.block||"center"});result={scrolled:true,selector:msg.selector};}
      else if(a==="wait_text"){const wanted=String(msg.text||"").trim().toLowerCase();if(!wanted)throw new Error("Text is empty");const timeout=Math.min(Math.max(Number(msg.timeout||10000),100),30000),start=Date.now();while(Date.now()-start<timeout){const el=[...document.querySelectorAll("body *")].find(e=>visible(e)&&e.children.length===0&&(e.innerText||e.textContent||"").toLowerCase().includes(wanted));if(el){result={found:true,text:(el.innerText||el.textContent||"").trim().slice(0,200)};break;}await new Promise(r=>setTimeout(r,250));}if(!result)throw new Error("Timed out waiting for text: "+wanted);}
      else if(a==="get_element_text"){const el=find(msg.selector);if(!el)throw new Error("Element not found");result={text:(el.innerText||el.textContent||"").trim().slice(0,Math.min(Number(msg.limit||3000),10000))};}
      else if(a==="count_elements"){try{result={count:document.querySelectorAll(msg.selector).length};}catch{throw new Error("Invalid CSS selector");}}
      else if(a==="read_jsonld"){result=[...document.querySelectorAll('script[type="application/ld+json"]')].slice(0,20).map(s=>{try{return JSON.parse(s.textContent);}catch{return {parseError:true,preview:s.textContent.slice(0,500)};}});}
            else throw new Error("Unsupported page action: "+a);
      sendResponse({ok:true,result});
    })().catch(e=>sendResponse({ok:false,error:e.message}));
    return true;
  });
})();

// Keep one bridge port per page and reconnect after navigation/runtime disconnect.
(() => {
  if(window.__claudeKiwiReconnectStarted)return;
  window.__claudeKiwiReconnectStarted=true;
  let port=null,timer=null,heartbeat=null,delay=500,stopped=false;
  const clear=()=>{if(heartbeat)clearInterval(heartbeat);heartbeat=null;};
  const schedule=()=>{if(stopped||timer)return;clear();timer=setTimeout(()=>{timer=null;connect();},delay);delay=Math.min(Math.round(delay*1.7),10000);};
  function connect(){if(stopped||port)return;try{const p=chrome.runtime.connect({name:"kiwi-bridge"});port=p;p.onDisconnect.addListener(()=>{if(port===p)port=null;schedule();});p.onMessage.addListener(m=>{if(m?.type==="heartbeat_ack")delay=500;});heartbeat=setInterval(()=>{try{p.postMessage({type:"heartbeat",at:Date.now()});}catch{if(port===p)port=null;schedule();}},20000);delay=500;}catch{port=null;schedule();}}
  connect();
  window.addEventListener("pagehide",()=>{stopped=true;if(timer)clearTimeout(timer);timer=null;clear();try{port?.disconnect();}catch{}port=null;});
  window.addEventListener("pageshow",()=>{if(!stopped)return;stopped=false;delay=500;connect();});
})();
(() => {
  if (window.__claudeKiwiInstalled) return;
  window.__claudeKiwiInstalled = true;

  const history = [];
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
  assistant.innerHTML = '<span style="font-size:18px">🤖</span><span id="ck-assistant-state">جاهز</span>';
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
    const isPassword = el.matches && el.matches('input[type="password"]');
    const label = el.getAttribute("aria-label") || el.getAttribute("placeholder") ||
      el.innerText || (isPassword ? "" : el.value) || el.title || el.getAttribute("alt") || "";
    let selector = el.id ? "#" + CSS.escape(el.id) : "";
    if (!selector && el.getAttribute("name")) selector = el.tagName.toLowerCase() + '[name="' + CSS.escape(el.getAttribute("name")) + '"]';
    if (!selector) selector = el.tagName.toLowerCase() + (el.classList.length ? "." + [...el.classList].slice(0,2).map(CSS.escape).join(".") : "") + ":nth-of-type(" + (i + 1) + ")";
    return { tag: el.tagName.toLowerCase(), role: el.getAttribute("role") || "", text: String(label).trim().replace(/\\s+/g," ").slice(0,120), selector, x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2), type: el.getAttribute("type") || "", sensitive: !!isPassword };
  };
  const find = selector => { try { return selector ? document.querySelector(selector) : null; } catch { return null; } };
  const move = (x,y) => { cursor.style.display="block"; cursor.style.left=x+"px"; cursor.style.top=y+"px"; };
  const click = (el,x,y) => {
    setAssistantState("ينقر");
    if (!el) throw new Error("Element not found");
    const actionLabel=(el.innerText||el.value||el.getAttribute("aria-label")||"").trim().toLowerCase();
    if (el.matches("button[type=submit],input[type=submit]") || /^(pay|purchase|buy|delete|remove|send|submit|confirm payment|place order)/i.test(actionLabel)) throw new Error("Sensitive action blocked: complete this action manually after reviewing it.");
    const r=el.getBoundingClientRect(); x ??= r.left+r.width/2; y ??= r.top+r.height/2;
    move(x,y);
    const ring=document.createElement("div");
    ring.style.cssText="position:fixed;left:"+x+"px;top:"+y+"px;width:12px;height:12px;border:3px solid #168cff;border-radius:50%;transform:translate(-50%,-50%);z-index:2147483646;pointer-events:none;transition:all .4s";
    document.documentElement.appendChild(ring);
    requestAnimationFrame(()=>{ring.style.width="46px";ring.style.height="46px";ring.style.opacity="0"});
    setTimeout(()=>ring.remove(),450);
    el.click(); log("click", el.tagName); setAssistantState("جاهز");
    return {clicked:el.tagName,text:(el.innerText||el.getAttribute("aria-label")||"").slice(0,160)};
  };
  const read = () => {
    setAssistantState("يقرأ الصفحة");
    const selector = 'a,button,input,textarea,select,[role="button"],[role="link"],[contenteditable="true"],summary';
    const elements=[...document.querySelectorAll(selector)].filter(visible).slice(0,100);
    setAssistantState("جاهز");
    return {url:location.href,title:document.title,text:(document.body?.innerText||"").slice(0,12000),interactive:elements.map(describe),truncated:elements.length>=100};
  };
  const typeInto = (el,text) => {
    setAssistantState("يكتب");
    if (!el) throw new Error("Input not found");
    if (el.matches && el.matches('input[type="password"]')) throw new Error("Password entry is blocked; enter credentials manually.");
    el.focus();
    if (el.isContentEditable) el.textContent=text;
    else if ("value" in el) {
      const proto=el.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
      const setter=Object.getOwnPropertyDescriptor(proto,"value")?.set;
      if(setter) setter.call(el,text); else el.value=text;
    } else throw new Error("Target is not an input");
    el.dispatchEvent(new Event("input",{bubbles:true}));
    el.dispatchEvent(new Event("change",{bubbles:true}));
    log("type",el.tagName);
    setAssistantState("جاهز");
    return "text entered";
  };

  chrome.runtime.onMessage.addListener((msg,sender,sendResponse) => {
    (async()=>{
      const a=msg.action; let result=null;
      if(a==="read") result=read();
      else if(a==="move"){move(Number(msg.x??innerWidth/2),Number(msg.y??innerHeight/2));result="cursor moved";}
      else if(a==="hide"){cursor.style.display="none";result="cursor hidden";}
      else if(a==="click"){const el=msg.selector?find(msg.selector):document.elementFromPoint(Number(msg.x??innerWidth/2),Number(msg.y??innerHeight/2));result=click(el,msg.x,msg.y);}
      else if(a==="click_text"){const wanted=String(msg.text||"").trim().toLowerCase();const el=[...document.querySelectorAll("a,button,[role=button],input[type=submit]")].find(e=>visible(e)&&(e.innerText||e.value||e.getAttribute("aria-label")||"").trim().toLowerCase().includes(wanted));result=click(el);}
      else if(a==="type") result=typeInto(msg.selector?find(msg.selector):document.activeElement,String(msg.text??""));
      else if(a==="fill_form"){const outcomes=[];for(const item of (msg.fields||[])){const el=find(item.selector);if(!el) {outcomes.push({selector:item.selector,ok:false,error:"not found"});continue;}try{if(el.tagName==="SELECT"){el.value=String(item.value);el.dispatchEvent(new Event("change",{bubbles:true}));}else typeInto(el,String(item.value));outcomes.push({selector:item.selector,ok:true});}catch(e){outcomes.push({selector:item.selector,ok:false,error:e.message});}}result=outcomes;}
      else if(a==="scroll"){setAssistantState("يمرر");const delta=msg.direction==="up"?-Math.abs(Number(msg.amount||550)):Math.abs(Number(msg.amount||550));window.scrollBy({top:delta,behavior:"smooth"});log("scroll",msg.direction);setAssistantState("جاهز");result="scrolled";}
      else if(a==="key"){setAssistantState("لوحة المفاتيح");const target=document.activeElement||document.body;const key=String(msg.key||"Enter");for(const type of ["keydown","keyup"])target.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}));\n      // Do not auto-submit forms; submission remains a separate user-approved action.\n      result="key dispatched: "+key;log("key",key);setAssistantState("جاهز");}
      else if(a==="wait"){setAssistantState("ينتظر");const selector=String(msg.selector||"");const timeout=Math.min(Math.max(Number(msg.timeout||10000),100),30000);const start=Date.now();while(Date.now()-start<timeout){const el=find(selector);if(el&&visible(el)){result={found:true,selector};break;}await new Promise(r=>setTimeout(r,200));}if(!result)throw new Error("Timed out waiting for "+selector);setAssistantState("جاهز");log("wait",selector);}
      else if(a==="history") result=history.slice(-30);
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
let pollingTask=null,pollingController=null;
const bridgePorts=new Set();
let emergencyStopped=false;

const SEARCH_ENGINES = {
  google: "https://www.google.com/search?q=",
  bing: "https://www.bing.com/search?q=",
  duckduckgo: "https://duckduckgo.com/?q=",
  brave: "https://search.brave.com/search?q=",
  ecosia: "https://www.ecosia.org/search?q="
};

function sleep(ms,signal){return new Promise((resolve,reject)=>{if(signal.aborted)return reject(new Error("aborted"));const t=setTimeout(resolve,ms);signal.addEventListener("abort",()=>{clearTimeout(t);reject(new Error("aborted"));},{once:true});});}
async function activeTabId(){const tabs=await chrome.tabs.query({active:true,lastFocusedWindow:true});if(!tabs[0]?.id)throw new Error("No active tab");return tabs[0].id;}
async function pageCommand(command){
  if(emergencyStopped)throw new Error("Emergency STOP is active. Resume explicitly before sending commands.");
  const tabId=command.tabId??await activeTabId();
  const tab=await chrome.tabs.get(tabId);
  if(!tab||!tab.url||/^(chrome|kiwi|about|edge):\/\//i.test(tab.url))throw new Error("This browser page does not allow extension scripting");
  await chrome.scripting.executeScript({target:{tabId},files:["content.js"]});
  return chrome.tabs.sendMessage(tabId,command);
}
async function waitForTabComplete(tabId,timeout=20000){
  const current=await chrome.tabs.get(tabId);
  if(current.status==="complete")return;
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{chrome.tabs.onUpdated.removeListener(listener);reject(new Error("Page load timeout for tab "+tabId));},timeout);
    function listener(id,info){if(id===tabId&&info.status==="complete"){clearTimeout(timer);chrome.tabs.onUpdated.removeListener(listener);resolve();}}
    chrome.tabs.onUpdated.addListener(listener);
  });
}
async function researchTabs(urls){
  if(!Array.isArray(urls)||urls.length<1||urls.length>4)throw new Error("Provide 1 to 4 URLs");
  const results=new Array(urls.length);let next=0;
  async function worker(){while(true){const index=next++;if(index>=urls.length)return;let tab;
    try{tab=await chrome.tabs.create({url:urls[index],active:false});await waitForTabComplete(tab.id);results[index]={tabId:tab.id,...await pageCommand({action:"read",tabId:tab.id})};}
    catch(e){results[index]={url:urls[index],tabId:tab?.id,error:e.message};}
  }}
  await Promise.all(Array.from({length:Math.min(2,urls.length)},worker));
  return results;
}
async function handleCommand(command){
  if(command.action==="set_search_engine"){
    const engine=String(command.engine||"");
    if(!Object.prototype.hasOwnProperty.call(SEARCH_ENGINES,engine))throw new Error("Unsupported search engine");
    await chrome.storage.local.set({claudeKiwiSearchEngine:engine});
    return {saved:true,engine};
  }
  if(command.action==="search"){
    const query=String(command.query||"").trim();
    if(!query)throw new Error("Search query is empty");
    const stored=await chrome.storage.local.get("claudeKiwiSearchEngine");
    const engine=command.engine||stored.claudeKiwiSearchEngine||"google";
    const base=SEARCH_ENGINES[engine];
    if(!base)throw new Error("Unsupported search engine");
    const id=command.tabId??await activeTabId();
    const url=base+encodeURIComponent(query);
    await chrome.tabs.update(id,{url});
    return {searching:true,engine,tabId:id,url};
  }
  if(command.action==="tab_duplicate"){const t=await chrome.tabs.duplicate(Number(command.tabId));return {id:t.id,url:t.url,title:t.title};}
  if(command.action==="tab_reload"){const id=command.tabId??await activeTabId();await chrome.tabs.reload(id,{bypassCache:!!command.bypassCache});return {reloading:true,tabId:id};}
  if(command.action==="tab_info"){const id=command.tabId??await activeTabId();const t=await chrome.tabs.get(id);const zoom=await chrome.tabs.getZoom(id);const scroll=await pageCommand({action:"scroll_metrics",tabId:id}).catch(()=>null);return {id:t.id,url:t.url,title:t.title,status:t.status,active:t.active,pinned:t.pinned,muted:!!t.mutedInfo?.muted,zoom,scroll};}
  if(command.action==="tab_set_zoom"){const id=command.tabId??await activeTabId();const zoom=Number(command.zoom);if(!Number.isFinite(zoom)||zoom<0.25||zoom>5)throw new Error("Zoom must be between 0.25 and 5");await chrome.tabs.setZoom(id,zoom);return {tabId:id,zoom};}
  if(command.action==="tab_get_zoom"){const id=command.tabId??await activeTabId();return {tabId:id,zoom:await chrome.tabs.getZoom(id)};}
  if(command.action==="tab_mute"){const id=command.tabId??await activeTabId();await chrome.tabs.update(id,{muted:!!command.muted});return {tabId:id,muted:!!command.muted};}
  if(command.action==="tab_pin"){const id=command.tabId??await activeTabId();await chrome.tabs.update(id,{pinned:!!command.pinned});return {tabId:id,pinned:!!command.pinned};}
  if(command.action==="tab_move"){const id=command.tabId??await activeTabId();const props={index:Math.max(0,Number(command.index)||0)};if(Number.isInteger(command.windowId))props.windowId=command.windowId;const t=await chrome.tabs.move(id,props);return {tabId:t.id,index:t.index,windowId:t.windowId};}
  if(command.action==="tab_wait_url"){const id=command.tabId??await activeTabId();const contains=String(command.contains||"");if(!contains)throw new Error("URL substring is required");const timeout=Math.min(Math.max(Number(command.timeout)||15000,500),60000);const current=await chrome.tabs.get(id);if((current.url||"").includes(contains))return {matched:true,url:current.url};return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{chrome.tabs.onUpdated.removeListener(listener);reject(new Error("Timed out waiting for URL containing: "+contains));},timeout);function listener(tabId,change,tab){if(tabId===id&&tab.url?.includes(contains)){clearTimeout(timer);chrome.tabs.onUpdated.removeListener(listener);resolve({matched:true,url:tab.url});}}chrome.tabs.onUpdated.addListener(listener);});}
  if(command.action==="tab_wait_complete"){const id=command.tabId??await activeTabId();await waitForTabComplete(id,Math.min(Math.max(Number(command.timeout)||20000,500),60000));const t=await chrome.tabs.get(id);return {complete:true,tabId:id,url:t.url,title:t.title};}
  if(command.action==="research_tabs")return researchTabs(command.urls);
  if(command.action==="tabs_list"){
    const all=await chrome.tabs.query({});
    const active=all.find(t=>t.active)||null;
    const limit=Math.min(Math.max(Number(command.limit)||8,1),20);
    const ordered=active?[active,...all.filter(t=>t.id!==active.id)]:all;
    return {total:all.length,activeTab:active?{id:active.id,title:active.title,url:active.url,status:active.status}:null,tabs:ordered.slice(0,limit).map(t=>({id:t.id,title:t.title,url:t.url,active:!!t.active,status:t.status})),truncated:all.length>limit};
  }
  if(command.action==="tab_open"){const t=await chrome.tabs.create({url:command.url,active:command.active!==false});return {id:t.id,url:t.url};}
  if(command.action==="tab_switch"){await chrome.tabs.update(Number(command.tabId),{active:true});return {switched:Number(command.tabId)};}
  if(command.action==="tab_close"){await chrome.tabs.remove(Number(command.tabId));return {closed:Number(command.tabId)};}
  if(command.action==="navigate"){const id=command.tabId??await activeTabId();await chrome.tabs.update(id,{url:command.url});return {navigating:true,tabId:id,url:command.url};}
  if(command.action==="go_back"||command.action==="go_forward"){const id=command.tabId??await activeTabId();await pageCommand({action:command.action==="go_back"?"history_back":"history_forward",tabId:id});return {navigated:command.action,tabId:id};}
  if(command.action==="screenshot"){const id=command.tabId??await activeTabId();const t=await chrome.tabs.get(id);if(!t.url||/^(chrome|kiwi|about|edge):\/\//i.test(t.url))throw new Error("Screenshot is unavailable for browser-internal pages");if(!t.active)await chrome.tabs.update(id,{active:true});let active=false;for(let i=0;i<20;i++){const current=await chrome.tabs.query({active:true,windowId:t.windowId});if(current[0]?.id===id){active=true;break;}await new Promise(resolve=>setTimeout(resolve,100));}if(!active)throw new Error("Could not activate the requested tab for screenshot capture");try{const dataUrl=await chrome.tabs.captureVisibleTab(t.windowId,{format:"jpeg",quality:65});if(!dataUrl||!dataUrl.startsWith("data:image/"))throw new Error("Browser returned an empty screenshot");return {dataUrl,tabId:id};}catch(e){throw new Error("Screenshot capture failed for tab "+id+": "+e.message);}}
  return pageCommand(command);
}
async function pollBridge(signal){
  while(bridgePorts.size>0&&!signal.aborted){
    try{
      const r=await fetch("http://127.0.0.1:8765/next",{cache:"no-store",signal});
      if(!r.ok)throw new Error("Bridge HTTP "+r.status);
      const cmd=await r.json();if(cmd?.stopped){await sleep(1000,signal);continue;}if(!cmd?.id)continue;
      let result;
      try{result=await handleCommand(cmd);}catch(e){result={ok:false,error:e.message};}
      if(signal.aborted)break;
      await fetch("http://127.0.0.1:8765/result",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:cmd.id,result}),signal});
    }catch(e){if(signal.aborted)break;try{await sleep(1000,signal);}catch{break;}}
  }
}
function startPolling(){if(pollingTask||!bridgePorts.size)return;const c=new AbortController();pollingController=c;pollingTask=pollBridge(c.signal).finally(()=>{if(pollingController===c)pollingController=null;pollingTask=null;if(bridgePorts.size)startPolling();});}
chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=="kiwi-bridge")return;
  bridgePorts.add(port);startPolling();
  port.onMessage.addListener(m=>{if(m?.type==="heartbeat")try{port.postMessage({type:"heartbeat_ack",at:Date.now()});}catch{}});
  port.onDisconnect.addListener(()=>{bridgePorts.delete(port);if(!bridgePorts.size&&pollingController)pollingController.abort();});
});
chrome.runtime.onMessage.addListener((msg,sender,sendResponse)=>{
  (async()=>{try{
    if(msg?.type==="emergency_stop"){emergencyStopped=true;await fetch("http://127.0.0.1:8765/stop",{method:"POST"}).catch(()=>{});sendResponse({ok:true,stopped:true});return;}
    if(msg?.type==="resume"){emergencyStopped=false;await fetch("http://127.0.0.1:8765/resume",{method:"POST"}).catch(()=>{});sendResponse({ok:true,resumed:true});return;}
    if(msg?.target==="page"){const r=await handleCommand(msg.command);sendResponse({ok:true,result:r});return;}
    sendResponse({ok:false,error:"Unknown message"});
  }catch(e){sendResponse({ok:false,error:e.message});}})();return true;
});
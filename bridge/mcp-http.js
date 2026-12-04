const http=require("http");
const {McpServer}=require("@modelcontextprotocol/sdk/server/mcp.js");
const {StreamableHTTPServerTransport}=require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const {z}=require("zod");
const BASE="http://127.0.0.1:8765",PORT=8787;
async function bridgePost(path,data={}){const r=await fetch(BASE+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||"Bridge HTTP "+r.status);return j;}
async function browserCommand(action,extra={}){
 const cmd=await bridgePost("/command",{action,...extra});
 const deadline=Date.now()+90000;
 while(Date.now()<deadline){
  const r=await fetch(BASE+"/result/"+encodeURIComponent(cmd.id)+"?wait=25000",{cache:"no-store"});
  if(r.status===204)continue;
  if(r.ok){const d=await r.json();if(d.result?.ok===false)throw new Error(d.result.error||"Browser action failed");return d.result?.ok===true&&Object.prototype.hasOwnProperty.call(d.result,"result")?d.result.result:d.result;}
  if(r.status!==404)throw new Error("Bridge result HTTP "+r.status);
 }
 throw new Error("Browser response timeout after 90 seconds");
}
function createServer(){
 const s=new McpServer({name:"claude-kiwi-browser",version:"6.0.0-beta.2"});
 function tool(name,desc,schema,action){s.tool(name,desc,schema,async args=>{try{return{content:[{type:"text",text:JSON.stringify(await browserCommand(action,args))}]};}catch(e){return{isError:true,content:[{type:"text",text:e.message}]};}});}
 tool("browser_read","Low-token page inspection. Returns title, URL and compact visible controls. Can limit to a CSS selector and cap body text.",{selector:z.string().optional(),includeText:z.boolean().optional(),textLimit:z.number().int().min(0).max(5000).optional(),limit:z.number().int().min(1).max(60).optional()},"read");
 tool("browser_highlight","Scroll to a page field and outline it in blue with its label.",{selector:z.string(),tabId:z.number().optional()},"highlight");
 tool("browser_ask_user","Show an input box on the webpage and wait for the user's answer. Never ask for passwords or one-time codes; ask the user to enter secrets manually.",{prompt:z.string(),tabId:z.number().optional()},"ask_user");
 tool("browser_manual_entry","For passwords, one-time codes, CAPTCHA or other secrets: highlight the real website field, let the user enter it directly on the page, and wait for the user to confirm. Never read or return the secret.",{selector:z.string(),prompt:z.string().optional(),tabId:z.number().optional()},"manual_entry");
 tool("browser_explain","Show a readable explanation box on the webpage.",{title:z.string(),body:z.string(),tabId:z.number().optional()},"explain");
 tool("browser_confirm_setting_change","Show current and proposed setting values and wait for the user to approve on the page before clicking the Apply/Save button.",{selector:z.string(),setting:z.string(),oldValue:z.string(),newValue:z.string(),reason:z.string().optional(),tabId:z.number().optional()},"confirm_change");
 tool("browser_confirm_and_fill_settings","Router-safe workflow: show every setting name and old/new value on the page, wait for the user to approve, then fill the fields and click the specified Save/Apply button. Password fields are never filled.",{fields:z.array(z.object({selector:z.string(),label:z.string(),oldValue:z.string(),newValue:z.string()})).min(1).max(10),saveSelector:z.string(),reason:z.string().optional(),tabId:z.number().optional()},"confirm_fill");
 tool("browser_click","Click page coordinates or a CSS selector.",{x:z.number().optional(),y:z.number().optional(),selector:z.string().optional(),tabId:z.number().optional()},"click");
 tool("browser_click_text","Click a visible link or button by its text.",{text:z.string(),tabId:z.number().optional()},"click_text");
 tool("browser_type","Enter non-sensitive text into the focused or best-matching visible field, including search inputs and textareas. Verifies the resulting value; sensitive fields are blocked.",{text:z.string(),selector:z.string().optional(),tabId:z.number().optional()},"type");
 tool("browser_fill_form","Fill a list of fields using CSS selectors and values.",{fields:z.array(z.object({selector:z.string(),value:z.string()})),tabId:z.number().optional()},"fill_form");
 tool("browser_scroll","Scroll the page up or down.",{direction:z.enum(["up","down"]),amount:z.number().optional(),tabId:z.number().optional()},"scroll");
 tool("browser_scroll_metrics","Read the current scroll position and page dimensions.",{tabId:z.number().optional()},"scroll_metrics");
 tool("browser_wheel","Dispatch a synthetic wheel event at page coordinates and scroll by the requested delta. This is not a physical device mouse wheel.",{deltaX:z.number().optional(),deltaY:z.number(),x:z.number().optional(),y:z.number().optional(),tabId:z.number().optional()},"wheel");
 tool("browser_key","Dispatch a keyboard key such as Enter, Tab, Escape or ArrowDown.",{key:z.string(),tabId:z.number().optional()},"key");
 tool("browser_wait","Wait for a CSS selector to become visible (max 30 seconds).",{selector:z.string(),timeout:z.number().optional(),tabId:z.number().optional()},"wait");
 tool("browser_move","Move the visible blue cursor.",{x:z.number(),y:z.number(),tabId:z.number().optional()},"move");
 tool("browser_history","Read the recent action log for the active page.",{tabId:z.number().optional()},"history");
 tool("browser_research_tabs","Open up to four URLs in background tabs with bounded concurrency and read each page independently.",{urls:z.array(z.string().url()).min(1).max(4)},"research_tabs");
 tool("browser_tabs","Fast tab overview only: returns the active tab and up to 8 tab summaries. Does not inspect page contents. Use browser_read only on the specific tab needed.",{limit:z.number().int().min(1).max(20).optional()},"tabs_list");
 tool("browser_tab_open","Open a URL in a new tab.",{url:z.string().url(),active:z.boolean().optional()},"tab_open");
 tool("browser_tab_switch","Switch to a tab by ID.",{tabId:z.number()},"tab_switch");
 tool("browser_tab_close","Close a tab by ID.",{tabId:z.number()},"tab_close");
 tool("browser_search","Search the web in the current tab using the configured search provider. This navigates to search results; it does not type into Kiwi's browser chrome.",{query:z.string().min(1).max(500),engine:z.enum(["google","bing","duckduckgo","brave","ecosia"]).optional(),tabId:z.number().optional()},"search");
 tool("browser_set_search_engine","Set the search provider used by browser_search when no engine is supplied.",{engine:z.enum(["google","bing","duckduckgo","brave","ecosia"])},"set_search_engine");
 tool("browser_navigate","Navigate the selected/current tab to a URL.",{url:z.string().url(),tabId:z.number().optional()},"navigate");
 tool("browser_back","Go back in the selected/current tab.",{tabId:z.number().optional()},"go_back");
 tool("browser_forward","Go forward in the selected/current tab.",{tabId:z.number().optional()},"go_forward");
 tool("browser_find_text","Find visible text on the active page and return matching snippets.",{text:z.string().min(1),caseSensitive:z.boolean().optional(),limit:z.number().int().min(1).max(50).optional(),tabId:z.number().optional()},"find_text");
 tool("browser_read_selection","Read text currently selected by the user on the page.",{,tabId:z.number().optional()},"read_selection");
 tool("browser_extract_links","Extract visible links and their destination URLs.",{limit:z.number().int().min(1).max(100).optional(),tabId:z.number().optional()},"extract_links");
 tool("browser_extract_images","Extract visible image URLs, alt text and dimensions.",{limit:z.number().int().min(1).max(100).optional(),tabId:z.number().optional()},"extract_images");
 tool("browser_extract_tables","Extract visible page tables as structured rows and cells.",{,tabId:z.number().optional()},"extract_tables");
 tool("browser_page_metadata","Read page title, description, canonical URL, Open Graph metadata and language.",{,tabId:z.number().optional()},"page_metadata");
 tool("browser_form_fields","List visible form fields and labels while redacting sensitive values.",{,tabId:z.number().optional()},"form_fields");
 tool("browser_focus_field","Scroll to and focus a field by CSS selector.",{selector:z.string(),tabId:z.number().optional()},"focus_field");
 tool("browser_clear_field","Clear a non-sensitive editable field by CSS selector.",{selector:z.string(),tabId:z.number().optional()},"clear_field");
 tool("browser_select_option","Choose an existing option in a SELECT element.",{selector:z.string(),value:z.string(),tabId:z.number().optional()},"select_option");
 tool("browser_set_checked","Set a checkbox, radio or switch state. Router pages require the approval workflow.",{selector:z.string(),checked:z.boolean(),tabId:z.number().optional()},"set_checked");
 tool("browser_scroll_to_text","Find visible text and scroll it into view.",{text:z.string().min(1),tabId:z.number().optional()},"scroll_to_text");
 tool("browser_scroll_to_selector","Scroll a CSS-selected element into view.",{selector:z.string(),block:z.enum(["start","center","end","nearest"]).optional(),tabId:z.number().optional()},"scroll_to_selector");
 tool("browser_wait_text","Wait until text appears visibly on the page (up to 30 seconds).",{text:z.string().min(1),timeout:z.number().optional(),tabId:z.number().optional()},"wait_text");
 tool("browser_get_element_text","Read text from one CSS-selected element.",{selector:z.string(),limit:z.number().int().min(1).max(10000).optional(),tabId:z.number().optional()},"get_element_text");
 tool("browser_count_elements","Count elements matching a CSS selector.",{selector:z.string(),tabId:z.number().optional()},"count_elements");
 tool("browser_read_jsonld","Extract and parse JSON-LD structured data from the page.",{,tabId:z.number().optional()},"read_jsonld");
 tool("browser_tab_duplicate","Duplicate a browser tab.",{tabId:z.number()},"tab_duplicate");
 tool("browser_tab_reload","Reload a tab, optionally bypassing cache.",{tabId:z.number().optional(),bypassCache:z.boolean().optional()},"tab_reload");
 tool("browser_tab_info","Get status, URL, title, pin/mute state and zoom for a tab.",{tabId:z.number().optional()},"tab_info");
 tool("browser_tab_set_zoom","Set tab zoom between 25% and 500%.",{zoom:z.number().min(0.25).max(5),tabId:z.number().optional()},"tab_set_zoom");
 tool("browser_tab_get_zoom","Read the current zoom level for a tab.",{tabId:z.number().optional()},"tab_get_zoom");
 tool("browser_tab_mute","Mute or unmute a tab.",{muted:z.boolean(),tabId:z.number().optional()},"tab_mute");
 tool("browser_tab_pin","Pin or unpin a tab.",{pinned:z.boolean(),tabId:z.number().optional()},"tab_pin");
 tool("browser_tab_move","Move a tab to a new index, optionally in another window.",{index:z.number().int().min(0),tabId:z.number().optional(),windowId:z.number().int().optional()},"tab_move");
 tool("browser_tab_wait_url","Wait for a tab URL to contain a specific string.",{contains:z.string().min(1),timeout:z.number().optional(),tabId:z.number().optional()},"tab_wait_url");
 tool("browser_tab_wait_complete","Wait for a tab to finish loading.",{timeout:z.number().optional(),tabId:z.number().optional()},"tab_wait_complete");
 s.tool("browser_screenshot","Capture the visible tab as an image for visual inspection. Use only when DOM reading is insufficient.",{tabId:z.number().optional()},async args=>{try{const result=await browserCommand("screenshot",args);const match=String(result.dataUrl||result.result?.dataUrl||"").match(/^data:image\/(jpeg|png);base64,(.+)$/);if(!match)throw new Error("Invalid screenshot data");return {content:[{type:"image",data:match[2],mimeType:"image/"+match[1]}]};}catch(e){return {isError:true,content:[{type:"text",text:e.message}]};}});
 s.tool("browser_stop","Emergency stop: clear queued commands and block new browser commands until resumed.",{},async()=>{try{return{content:[{type:"text",text:JSON.stringify(await bridgePost("/stop"))}]};}catch(e){return{isError:true,content:[{type:"text",text:e.message}]};}});
 s.tool("browser_resume","Resume browser commands after an emergency stop.",{},async()=>{try{return{content:[{type:"text",text:JSON.stringify(await bridgePost("/resume"))}]};}catch(e){return{isError:true,content:[{type:"text",text:e.message}]};}});
 s.tool("browser_status","Check Bridge state and queue status.",{},async()=>{try{const r=await fetch(BASE+"/status");return{content:[{type:"text",text:await r.text()}]};}catch(e){return{isError:true,content:[{type:"text",text:e.message}]};}});
 return s;
}
const server=http.createServer(async(req,res)=>{
 if(req.url!=="/mcp"){res.writeHead(404).end("Not Found");return;}
 if(req.method!=="POST"){res.writeHead(405,{"Content-Type":"application/json"}).end(JSON.stringify({error:"POST required"}));return;}
 let body="";req.on("data",c=>{body+=c;if(body.length>1024*1024)req.destroy();});
 req.on("end",async()=>{let mcp,transport;try{mcp=createServer();transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined});transport.onerror=e=>console.error("MCP transport:",e);await mcp.connect(transport);await transport.handleRequest(req,res,body?JSON.parse(body):undefined);res.on("close",()=>{transport.close();mcp.close();});}catch(e){console.error("MCP HTTP:",e);if(!res.headersSent)res.writeHead(500,{"Content-Type":"application/json"}).end(JSON.stringify({error:"Internal server error"}));if(transport)await transport.close().catch(()=>{});if(mcp)await mcp.close().catch(()=>{});}});
});
server.listen(PORT,"127.0.0.1",()=>console.log("Claude Kiwi V6 Beta 2 MCP ready at http://127.0.0.1:"+PORT+"/mcp"));
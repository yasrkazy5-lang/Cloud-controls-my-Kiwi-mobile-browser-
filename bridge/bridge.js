const http=require("http");
const {randomUUID}=require("crypto");
const queue=[],waiters=[],results=new Map();
let stopped=false;
function json(res,code,data){if(res.destroyed||res.writableEnded)return;res.writeHead(code,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(data));}
function readBody(req){return new Promise((resolve,reject)=>{let b="";req.on("data",c=>{b+=c;if(b.length>1024*1024)reject(new Error("Body too large"));});req.on("end",()=>resolve(b));req.on("error",reject);});}
const server=http.createServer(async(req,res)=>{
  res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Access-Control-Allow-Headers","Content-Type");res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");
  if(req.method==="OPTIONS")return res.writeHead(204).end();
  if(req.url==="/health")return json(res,200,{ok:true,version:"5.0.0"});
  if(req.url==="/status")return json(res,200,{ok:true,version:"5.0.0",stopped,queued:queue.length,waitingBrowsers:waiters.length,savedResults:results.size});
  if(req.url==="/stop"&&req.method==="POST"){stopped=true;queue.length=0;return json(res,200,{ok:true,stopped:true,cancelledQueued:true});}
  if(req.url==="/resume"&&req.method==="POST"){stopped=false;return json(res,200,{ok:true,stopped:false});}
  if(req.url==="/command"&&req.method==="POST"){
    if(stopped)return json(res,423,{ok:false,error:"Emergency STOP is active"});
    try{const data=JSON.parse(await readBody(req));const cmd={...data,id:randomUUID()};let sent=false;
      while(waiters.length){const w=waiters.shift();if(!w.destroyed&&!w.writableEnded){json(w,200,cmd);sent=true;break;}}
      if(!sent)queue.push(cmd);return json(res,200,{ok:true,id:cmd.id});
    }catch(e){return json(res,400,{error:e.message==="Body too large"?"Body too large":"Invalid JSON"});}
  }
  if(req.url==="/next"&&req.method==="GET"){
    if(stopped)return json(res,200,{stopped:true});
    const cmd=queue.shift();if(cmd)return json(res,200,cmd);
    waiters.push(res);res.on("close",()=>{const i=waiters.indexOf(res);if(i!==-1)waiters.splice(i,1);});return;
  }
  if(req.url==="/result"&&req.method==="POST"){
    try{const d=JSON.parse(await readBody(req));if(!d.id)return json(res,400,{error:"Missing id"});results.set(d.id,d);return json(res,200,{ok:true});}catch{return json(res,400,{error:"Invalid JSON"});}
  }
  if(req.url.startsWith("/result/")&&req.method==="GET"){const id=decodeURIComponent(req.url.slice(8));const d=results.get(id);if(!d)return json(res,404,{error:"Result not ready"});results.delete(id);return json(res,200,d);}
  return json(res,404,{error:"Not found"});
});
server.listen(8765,"127.0.0.1",()=>console.log("Claude Kiwi V5 bridge ready on 127.0.0.1:8765"));
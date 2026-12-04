const http = require("http");
const { randomUUID } = require("crypto");

const queue = [];
const waiters = [];
const results = new Map();

function json(res, code, data) {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

  if (req.method === "OPTIONS") return res.writeHead(204).end();

  if (req.url === "/health")
    return json(res, 200, {ok:true, version:"4.0.0"});

  if (req.url === "/status")
    return json(res, 200, {
      ok:true,
      version:"4.0.0",
      queued:queue.length,
      waitingBrowsers:waiters.length,
      savedResults:results.size
    });

  if (req.url === "/command" && req.method === "POST") {
    let body = "";
    req.on("data", c => body += c);
    req.on("end", () => {
      try {
        const command = {...JSON.parse(body), id:randomUUID()};
        let delivered = false;

        while (waiters.length) {
          const waiter = waiters.shift();
          if (!waiter.destroyed && !waiter.writableEnded) {
            json(waiter, 200, command);
            delivered = true;
            break;
          }
        }

        if (!delivered) queue.push(command);
        json(res, 200, {ok:true, id:command.id});
      } catch {
        json(res, 400, {error:"Invalid JSON"});
      }
    });
    return;
  }

  if (req.url === "/next" && req.method === "GET") {
    const command = queue.shift();
    if (command) return json(res, 200, command);

    waiters.push(res);
    res.on("close", () => {
      const i = waiters.indexOf(res);
      if (i !== -1) waiters.splice(i, 1);
    });
    return;
  }

  if (req.url === "/result" && req.method === "POST") {
    let body = "";
    req.on("data", c => body += c);
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        if (!data.id) return json(res, 400, {error:"Missing id"});
        results.set(data.id, data);
        json(res, 200, {ok:true});
      } catch {
        json(res, 400, {error:"Invalid JSON"});
      }
    });
    return;
  }

  if (req.url.startsWith("/result/") && req.method === "GET") {
    const id = decodeURIComponent(req.url.slice(8));
    const result = results.get(id);
    if (!result) return json(res, 404, {error:"Result not ready"});
    results.delete(id);
    return json(res, 200, result);
  }

  json(res, 404, {error:"Not found"});
});

server.listen(8765, "127.0.0.1", () => {
  console.log("Claude Kiwi V4 bridge ready");
});
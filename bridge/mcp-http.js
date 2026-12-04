const http = require("http");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StreamableHTTPServerTransport } = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const { z } = require("zod");

const BASE = "http://127.0.0.1:8765";
const PORT = 8787;

async function browserCommand(action, extra = {}) {
  const response = await fetch(BASE + "/command", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...extra })
  });

  if (!response.ok) throw new Error("Bridge HTTP " + response.status);
  const command = await response.json();

  for (let i = 0; i < 30; i++) {
    const r = await fetch(BASE + "/result/" + encodeURIComponent(command.id));
    if (r.ok) return (await r.json()).result;
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  throw new Error("Browser response timeout");
}

function createServer() {
  const server = new McpServer({
    name: "claude-kiwi-browser",
    version: "1.0.0"
  });

  function addTool(name, description, schema, action) {
    server.tool(name, description, schema, async args => {
      try {
        const result = await browserCommand(action, args);
        return {
          content: [{ type: "text", text: JSON.stringify(result) }]
        };
      } catch (e) {
        return {
          isError: true,
          content: [{ type: "text", text: e.message }]
        };
      }
    });
  }

  addTool("browser_read", "Read the active browser page", {}, "read");

  addTool("browser_click", "Click at page coordinates", {
    x: z.number(),
    y: z.number()
  }, "click");

  addTool("browser_type", "Type text into the active page", {
    text: z.string()
  }, "type");

  addTool("browser_scroll", "Scroll the active page", {
    direction: z.enum(["up", "down"]).default("down")
  }, "scroll");

  addTool("browser_move", "Move the visible cursor", {
    x: z.number(),
    y: z.number()
  }, "move");

  server.tool("browser_status", "Check the browser bridge", {}, async () => {
    try {
      const r = await fetch(BASE + "/status");
      return {
        content: [{ type: "text", text: await r.text() }]
      };
    } catch (e) {
      return {
        isError: true,
        content: [{ type: "text", text: e.message }]
      };
    }
  });

  return server;
}

const httpServer = http.createServer(async (req, res) => {
  if (req.url !== "/mcp") {
    res.writeHead(404).end("Not Found");
    return;
  }

  if (req.method === "GET" || req.method === "DELETE") {
    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed" },
      id: null
    }));
    return;
  }

  if (req.method !== "POST") {
    res.writeHead(405).end("Method Not Allowed");
    return;
  }

  let body = "";

  req.on("data", chunk => {
    body += chunk;
    if (body.length > 1024 * 1024) req.destroy();
  });

  req.on("end", async () => {
    let server;
    let transport;

    try {
      const parsedBody = body ? JSON.parse(body) : undefined;

      server = createServer();

      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined
      });

      transport.onerror = error => {
        console.error("MCP TRANSPORT ERROR:", error);
      };

      await server.connect(transport);
      await transport.handleRequest(req, res, parsedBody);

      res.on("close", () => {
        transport.close();
        server.close();
      });
    } catch (error) {
      console.error("MCP HTTP ERROR:", error);

      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error" },
          id: null
        }));
      }

      if (transport) await transport.close().catch(() => {});
      if (server) await server.close().catch(() => {});
    }
  });
});

httpServer.listen(PORT, "127.0.0.1", () => {
  console.log("MCP HTTP ready: http://127.0.0.1:" + PORT + "/mcp");
});
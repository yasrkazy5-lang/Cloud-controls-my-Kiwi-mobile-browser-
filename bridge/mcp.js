const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");

const BASE = "http://127.0.0.1:8765";

const server = new McpServer({
  name: "claude-kiwi-browser",
  version: "1.0.0"
});

async function browserCommand(action, extra = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(BASE + "/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error("Bridge HTTP " + response.status);

    const command = await response.json();

    for (let i = 0; i < 20; i++) {
      const resultResponse = await fetch(
        BASE + "/result/" + encodeURIComponent(command.id)
      );

      if (resultResponse.ok) {
        const data = await resultResponse.json();
        return data.result;
      }

      await new Promise(resolve => setTimeout(resolve, 500));
    }

    throw new Error("Browser response timeout");
  } finally {
    clearTimeout(timer);
  }
}

function addTool(name, description, schema, action, mapArgs = x => x) {
  server.tool(name, description, schema, async args => {
    try {
      const result = await browserCommand(action, mapArgs(args));
      return {
        content: [{ type: "text", text: JSON.stringify(result) }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: error.message }]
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

server.tool("browser_status", "Check the local browser bridge", {}, async () => {
  try {
    const response = await fetch(BASE + "/status");
    return {
      content: [{ type: "text", text: await response.text() }]
    };
  } catch (error) {
    return {
      isError: true,
      content: [{ type: "text", text: error.message }]
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(error => {
  console.error("MCP error:", error);
  process.exit(1);
});
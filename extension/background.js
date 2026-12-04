let pollingTask = null;
let pollingController = null;
const bridgePorts = new Set();

async function sendToPage(command) {
  const tabs = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  });

  if (!tabs.length || !tabs[0].id)
    throw new Error("No active tab");

  const tabId = tabs[0].id;

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["content.js"]
  });

  return await chrome.tabs.sendMessage(tabId, command);
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error("Polling stopped"));
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new Error("Polling stopped"));
    }, { once: true });
  });
}

async function pollBridge(signal) {
  while (bridgePorts.size > 0 && !signal.aborted) {
    try {
      const response = await fetch("http://127.0.0.1:8765/next", {
        cache: "no-store",
        signal
      });
      if (!response.ok) throw new Error("Bridge HTTP " + response.status);

      const command = await response.json();
      if (!command || !command.id) continue;

      let result;
      try {
        result = await sendToPage(command);
      } catch (error) {
        result = { ok: false, error: error.message };
      }

      if (signal.aborted) break;

      await fetch("http://127.0.0.1:8765/result", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: command.id, result }),
        signal
      });
    } catch (error) {
      if (signal.aborted) break;
      try {
        await delay(1200, signal);
      } catch {
        break;
      }
    }
  }
}

function startPolling() {
  if (pollingTask || bridgePorts.size === 0) return;

  const controller = new AbortController();
  pollingController = controller;

  pollingTask = pollBridge(controller.signal).finally(() => {
    if (pollingController === controller) pollingController = null;
    pollingTask = null;

    // A page may reconnect while the previous long-poll request is closing.
    if (bridgePorts.size > 0) startPolling();
  });
}

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== "kiwi-bridge") return;

  bridgePorts.add(port);
  startPolling();

  port.onMessage.addListener(message => {
    if (message?.type === "heartbeat") {
      try {
        port.postMessage({ type: "heartbeat_ack", at: Date.now() });
      } catch {
        // The port may be closing; content.js will reconnect automatically.
      }
    }
  });

  port.onDisconnect.addListener(() => {
    bridgePorts.delete(port);
    if (bridgePorts.size === 0 && pollingController) {
      pollingController.abort();
    }
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.target !== "page") return;

  (async () => {
    try {
      const result = await sendToPage(msg.command);
      sendResponse({ ok: true, result });
    } catch (error) {
      sendResponse({ ok: false, error: error.message });
    }
  })();

  return true;
});

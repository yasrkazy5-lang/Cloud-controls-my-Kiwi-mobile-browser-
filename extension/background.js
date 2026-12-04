let polling = false;
let connected = 0;

async function sendToPage(command) {
  const tabs = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  });

  if (!tabs.length || !tabs[0].id)
    throw new Error("No active tab");

  const tabId = tabs[0].id;

  await chrome.scripting.executeScript({
    target: {tabId},
    files: ["content.js"]
  });

  return await chrome.tabs.sendMessage(tabId, command);
}

async function pollBridge() {
  if (polling || connected === 0) return;
  polling = true;

  while (connected > 0) {
    try {
      const response = await fetch("http://127.0.0.1:8765/next");
      const command = await response.json();

      let result;
      try {
        result = await sendToPage(command);
      } catch (e) {
        result = {ok:false, error:e.message};
      }

      await fetch("http://127.0.0.1:8765/result", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          id:command.id,
          result
        })
      });
    } catch (e) {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  polling = false;
}

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== "kiwi-bridge") return;

  connected++;
  pollBridge();

  port.onDisconnect.addListener(() => {
    connected = Math.max(0, connected - 1);
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.target !== "page") return;

  (async () => {
    try {
      const result = await sendToPage(msg.command);
      sendResponse({ok:true, result});
    } catch (e) {
      sendResponse({ok:false, error:e.message});
    }
  })();

  return true;
});
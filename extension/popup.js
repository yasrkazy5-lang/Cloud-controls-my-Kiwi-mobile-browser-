const statusBox = document.getElementById("status");

async function send(command) {
  statusBox.textContent = "جارٍ التنفيذ...";
  try {
    const response = await chrome.runtime.sendMessage({
      target: "page",
      command
    });
    if (!response?.ok) throw new Error(response?.error || "Unknown error");
    statusBox.textContent = typeof response.result === "string"
      ? response.result.slice(0, 1000)
      : JSON.stringify(response.result);
  } catch (e) {
    statusBox.textContent = "خطأ: " + e.message;
  }
}

document.getElementById("read").onclick =
  () => send({ action: "read" });

document.getElementById("move").onclick =
  () => send({ action: "move", x: 150, y: 150 });

document.getElementById("click").onclick =
  () => send({ action: "click" });

document.getElementById("type").onclick =
  () => send({
    action: "type",
    text: document.getElementById("text").value
  });

document.getElementById("hide").onclick =
  () => send({ action: "hide" });
(() => {
  if (window.__claudeKiwiInstalled) return;
  window.__claudeKiwiInstalled = true;

  const cursor = document.createElement("div");
  cursor.id = "claude-kiwi-cursor";
  cursor.style.cssText = `
    position:fixed;left:0;top:0;width:25px;height:32px;
    z-index:2147483647;pointer-events:none;display:none;
    transform:translate(-2px,-2px);
    filter:drop-shadow(1px 2px 2px #0009);
  `;
  cursor.innerHTML = `
    <svg width="25" height="32" viewBox="0 0 25 32">
      <path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L22 17 Z"
      fill="#168cff" stroke="white" stroke-width="1.8"/>
    </svg>
  `;
  document.documentElement.appendChild(cursor);

  function move(x, y) {
    cursor.style.display = "block";
    cursor.style.visibility = "visible";
    cursor.style.opacity = "1";
    cursor.style.left = x + "px";
    cursor.style.top = y + "px";
  }

  function clickEffect(x, y) {
    move(x, y);
    const ring = document.createElement("div");
    ring.style.cssText = `
      position:fixed;left:${x}px;top:${y}px;
      width:12px;height:12px;border:3px solid #168cff;
      border-radius:50%;transform:translate(-50%,-50%);
      z-index:2147483646;pointer-events:none;
      animation:ck-ring .45s ease-out forwards;
    `;
    if (!document.getElementById("ck-style")) {
      const style = document.createElement("style");
      style.id = "ck-style";
      style.textContent = `
        @keyframes ck-ring {
          to {width:48px;height:48px;opacity:0}
        }
      `;
      document.documentElement.appendChild(style);
    }
    document.documentElement.appendChild(ring);
    setTimeout(() => ring.remove(), 500);
  }

  function findElement(selector) {
    if (!selector) return null;
    try { return document.querySelector(selector); }
    catch { return null; }
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    try {
      let result = null;

      if (msg.action === "read") {
        result = {
          url: location.href,
          title: document.title,
          text: document.body.innerText.slice(0, 20000)
        };
      }

      if (msg.action === "move") {
        move(msg.x ?? innerWidth / 2, msg.y ?? innerHeight / 2);
        result = "cursor moved";
      }

      if (msg.action === "hide") {
        cursor.style.display = "none";
        result = "cursor hidden";
      }

      if (msg.action === "click") {
        const x = Number(msg.x ?? innerWidth / 2);
        const y = Number(msg.y ?? innerHeight / 2);
        clickEffect(x, y);
        const el = msg.selector
          ? findElement(msg.selector)
          : document.elementFromPoint(x, y);

        if (!el) throw new Error("Element not found");
        el.click();
        result = {
          clicked: el.tagName,
          text: (el.innerText || el.getAttribute("aria-label") || "").slice(0, 200)
        };
      }

      if (msg.action === "type") {
        const el = msg.selector
          ? findElement(msg.selector)
          : document.activeElement;

        if (!el) throw new Error("Input not found");
        el.focus();

        if (el.isContentEditable) {
          el.textContent = msg.text || "";
        } else if ("value" in el) {
          const setter = Object.getOwnPropertyDescriptor(
            Object.getPrototypeOf(el), "value"
          )?.set;
          if (setter) setter.call(el, msg.text || "");
          else el.value = msg.text || "";
        } else {
          throw new Error("Element is not writable");
        }

        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        result = "text entered";
      }

      if (msg.action === "scroll") {
        window.scrollBy({
          left: Number(msg.x || 0),
          top: Number(msg.y || 500),
          behavior: "smooth"
        });
        result = "scrolled";
      }

      if (msg.action === "screenshot") {
        result = "Screenshot requires the extension capture API";
      }

      sendResponse({ ok: true, result });
    } catch (e) {
      sendResponse({ ok: false, error: e.message });
    }
    return true;
  });
})();

if (!window.__claudeKiwiBridgePort) {
  window.__claudeKiwiBridgePort =
    chrome.runtime.connect({name:"kiwi-bridge"});
}
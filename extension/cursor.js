(() => {
  if (document.getElementById("claude-kiwi-cursor")) return;

  const cursor = document.createElement("div");
  cursor.id = "claude-kiwi-cursor";

  cursor.style.cssText = `
    position: fixed;
    z-index: 2147483647;
    width: 22px;
    height: 22px;
    pointer-events: none;
    display: none;
    transform: translate(-2px,-2px);
  `;

  cursor.innerHTML = `
    <svg width="22" height="22" viewBox="0 0 24 24">
      <path d="M4 2 L4 19 L9 14 L13 22 L16 20 L12 12 L20 12 Z"
      fill="#20aaff" stroke="white" stroke-width="1.5"/>
    </svg>
  `;

  document.documentElement.appendChild(cursor);

  window.claudeKiwiMove = (x, y) => {
    cursor.style.display = "block";
    cursor.style.left = x + "px";
    cursor.style.top = y + "px";
  };

  window.claudeKiwiClick = () => {
    cursor.animate([
      {scale: "1"},
      {scale: "1.6"},
      {scale: "1"}
    ], {duration: 250});
  };

  window.claudeKiwiHide = () => {
    cursor.style.display = "none";
  };
})();
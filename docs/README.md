# Project Guide

## Runtime setup (Termux / Android)

From the repository root in Termux, run:

```bash
cd ~/claude-kiwi
bash scripts/start.sh
```

If you cloned the repository into a different folder, replace `~/claude-kiwi` with that folder's path. The script locates the `bridge/` folder automatically and avoids starting duplicate services.

The script starts the local Bridge on `127.0.0.1:8765`, MCP HTTP on `127.0.0.1:8787/mcp`, and a Cloudflare Quick Tunnel. It prints the current MCP connector URL.

Stop tracked services with:

```bash
bash scripts/stop.sh
```

Logs are written to `logs/`; PID files are written to `.pids/`. Quick Tunnel URLs are temporary and may change after restart. Never commit tunnel URLs, tokens, or credentials.

## Bridge connection recovery

The extension's content script automatically reconnects its `kiwi-bridge` Port after disconnects, using a bounded retry delay (500 ms up to 10 seconds) and a heartbeat every 20 seconds. The background worker cancels its pending long-poll request when the last page disconnects and starts polling again when a page reconnects.

The extension popup now includes:
- **فحص الاتصال وإصلاحه تلقائيًا** — checks Bridge status and `waitingBrowsers`. If the Bridge is running, no browser is waiting, and the queue is empty, it asks permission before refreshing the active normal website tab and waits for reconnection.
- **معلومات الاتصال وحل المشاكل** — shows the recovery steps below.

### What the status values mean

- `waitingBrowsers: 1` or higher: at least one extension page is waiting for the next command.
- `waitingBrowsers: 0`: no active long-poll request from the extension; check the page and extension connection.
- `queued: N`: N commands are waiting in Bridge memory. Do not reconnect blindly when N is greater than zero; queued commands may execute as soon as the browser reconnects.
- `savedResults: N`: results waiting to be collected by MCP.

### Manual recovery steps

1. Open a normal website tab such as Google. Browser-internal pages like `kiwi://extensions` cannot host the content script.
2. Open the extension popup and run **فحص الاتصال وإصلاحه تلقائيًا**.
3. If the Bridge is unavailable, open Termux in the project directory and run `bash scripts/start.sh`.
4. If the popup reports no browser connection, save any unsent work in the current page and approve the one-tab refresh when prompted.
5. If it still fails, open `kiwi://extensions`, reload Claude Kiwi once, then refresh the normal website tab.
6. Recheck `http://127.0.0.1:8765/status`. A healthy connected page should make `waitingBrowsers` greater than zero.

**Do not restart Bridge as the first fix.** The queue and saved results are in memory; restarting Bridge clears them. The popup repair does not restart Bridge and refuses to refresh automatically when `queued` is greater than zero.

## Safety and limitations

- A page refresh can discard unsaved form content; the popup asks for confirmation first.
- Restricted browser pages cannot run extension content scripts.
- Automatic reconnection does not bypass user approval for sensitive actions.
- Passwords, OTPs, and CAPTCHA responses remain manual.
- Real-device testing on Kiwi for Android is still required after packaging a new ZIP.

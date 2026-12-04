# Project Guide

## Current baseline

V4 remains the preserved local baseline. V5 development is committed on the `main` branch.

The runtime uses:
- Kiwi Browser extension (Manifest V3)
- Node.js bridge on `127.0.0.1:8765`
- MCP HTTP server on `127.0.0.1:8787/mcp`
- Cloudflare Tunnel for remote MCP access

Keep the bridge, MCP server, and tunnel configuration separate. Never publish live tunnel URLs, bearer tokens, or other credentials in this repository.

## V5.0.0 — automatic bridge reconnection

- Content scripts reconnect their `kiwi-bridge` port automatically after a disconnect.
- Reconnection uses bounded exponential backoff (500 ms to 10 seconds).
- A lightweight heartbeat is sent every 20 seconds while a page is open.
- The background worker aborts its pending long-poll request when the last connected page disconnects, then starts polling again after a page reconnects.
- Page navigation creates a fresh content-script connection automatically.
- Existing V4 page actions and popup behavior are retained.

### Known boundaries

- The extension must be reloaded once after installing this update so Kiwi loads the new files.
- Pages already open before the extension reload may need one normal refresh to load the updated content script.
- Browser-internal pages (such as `kiwi://`) and restricted pages cannot host content scripts.
- This update improves bridge reconnection; it does not yet implement full multi-tab command routing.
- Actual reliability must still be verified on the user's Kiwi/Android build.

## V5 roadmap

1. Smart page reading: interactive elements, labels, selectors, coordinates, and concise output.
2. Tab management: create, switch, close, and track tabs independently.
3. Parallel research with bounded concurrency and per-tab context.
4. Visible blue cursor, click feedback, and live activity log.
5. Compact assistant character with truthful states: idle, thinking, searching, clicking, typing, waiting, needs-user, stopped, and error.
6. Emergency Stop that cancels queued work and prevents new actions.
7. Token and latency efficiency: DOM-first reading, targeted extraction, caching, and screenshots only when needed.
8. Tests for each feature before release.

## Safety behavior

Automatic mode is the default interaction style, but it must not silently perform sensitive actions. Require explicit approval before payments, purchases, destructive operations, sending messages/forms, or submitting passwords and authentication codes.

## Release checklist

- [ ] Test on Kiwi Browser for Android.
- [ ] Confirm existing V4 commands still work.
- [ ] Test reconnect/reload behavior.
- [ ] Test emergency Stop.
- [ ] Check that no secrets or personal data are committed.
- [ ] Update version, changelog, and installation instructions.

## Troubleshooting

After updating the extension, reload it once from `kiwi://extensions`. Then open or refresh a normal website tab. The content script should reconnect to the local bridge automatically. Check `http://127.0.0.1:8765/status` from Termux; `waitingBrowsers` should be greater than zero while a normal page is open.

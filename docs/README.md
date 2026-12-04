# Project Guide

## Runtime setup (Termux / Android)

From the repository root in Termux, run:

```bash
cd ~/claude-kiwi
bash scripts/start.sh
```

If you cloned the repository into a different folder, replace `~/claude-kiwi` with that folder's path. The script is run from the repository root; it locates the `bridge/` folder automatically. You only need to start it once after opening Termux; it checks for already-running services before starting duplicates.

The script checks Node.js/npm/curl, installs the bridge dependencies, starts the local Bridge on `127.0.0.1:8765`, starts MCP HTTP on `127.0.0.1:8787/mcp`, and starts a Cloudflare Quick Tunnel if one is not already running. It prints the current MCP connector URL.

Stop processes started and tracked by this script with:

```bash
bash scripts/stop.sh
```

Logs are written to `logs/`; PID files are written to `.pids/`. Quick Tunnel URLs are temporary and may change after a restart. Never commit tunnel URLs, tokens, or credentials. If Cloudflared installation fails because Termux package signatures cannot be verified, repair the Termux package/keyring configuration; do not disable signature verification.

## Current baseline

V4 remains the preserved local baseline. V5 development is in progress on `main`.

The runtime uses:
- Kiwi Browser extension (Manifest V3)
- Node.js bridge on `127.0.0.1:8765`
- MCP HTTP server on `127.0.0.1:8787/mcp`
- Cloudflare Tunnel for remote MCP access

## V5.0.0 — automatic bridge reconnection

- Content scripts reconnect their `kiwi-bridge` port after a disconnect.
- Reconnection uses bounded backoff (500 ms to 10 seconds).
- A lightweight heartbeat is sent every 20 seconds while a page is open.
- The background worker aborts its pending long-poll request when the last connected page disconnects.
- Page navigation creates a fresh content-script connection.
- Existing V4 page actions and popup behavior are retained.

Known boundaries:
- Reload the extension once after installing an update.
- Pages open before reload may need one normal refresh.
- Browser-internal and restricted pages cannot host content scripts.
- Full multi-tab command routing is not implemented yet.
- Reconnection still requires real-device testing.

## V5 roadmap

1. Smart page reading: interactive elements, labels, selectors, coordinates, concise output.
2. Tab management: create, switch, close, and track tabs independently.
3. Parallel research with bounded concurrency and per-tab context.
4. Visible blue cursor, click feedback, and live activity log.
5. Compact assistant character with truthful activity states.
6. Emergency Stop that cancels queued work and prevents new actions.
7. DOM-first reading, targeted extraction, caching, and screenshots only when needed.
8. Automated tests for each feature before release.

## Safety behavior

Automatic mode must still require explicit approval before payments, purchases, destructive operations, sending messages/forms, or submitting passwords and authentication codes.

## Release checklist

- [ ] Test on Kiwi Browser for Android.
- [ ] Confirm V4 commands still work.
- [ ] Test automatic reconnect.
- [ ] Test tab management and page targeting.
- [ ] Test screenshot capture.
- [ ] Test emergency Stop.
- [ ] Verify no secrets or personal data are committed.
- [ ] Update version, changelog, and installation instructions.

## Troubleshooting

After updating the extension, reload it once from `kiwi://extensions`, then open or refresh a normal website tab. Check `http://127.0.0.1:8765/status`; `waitingBrowsers` should be greater than zero while a normal page is open.

# Project Guide

## Current baseline

The local V4 setup uses:
- Kiwi Browser extension (Manifest V3)
- Node.js bridge on `127.0.0.1:8765`
- MCP HTTP server on `127.0.0.1:8787/mcp`
- Cloudflare Tunnel for remote MCP access

Keep the bridge, MCP server, and tunnel configuration separate. Never publish live tunnel URLs, bearer tokens, or other credentials in this repository.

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

When the extension stops polling the bridge, first reload the extension from `kiwi://extensions`, then check the bridge status endpoint. Avoid restarting unrelated services unless diagnostics show they are affected.
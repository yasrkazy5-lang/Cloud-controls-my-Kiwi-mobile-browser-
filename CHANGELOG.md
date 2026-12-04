# Changelog

## Runtime update — 2026-12-04

- Increased the Cloudflare Quick Tunnel URL wait window to 45 seconds.
- Clear the old Cloudflare log before creating a new tunnel so startup does not print a stale URL.
- Keep an already-running tunnel untouched and reuse its current URL from the log.
- Documented the exact Termux startup command.

## V5.0.0 — 2026-12-04

- Automatic bridge reconnection with bounded backoff and heartbeat.
- DOM-first compact page reading to reduce token usage, with interactive controls and sensitive-value redaction.
- Blue cursor, field highlighting, element explanations, and recent action history.
- Tab listing, opening, switching, closing, navigation, back, and forward.
- Bounded multi-tab research and visible-tab JPEG screenshots when needed.
- Manual-only password, one-time-code, and CAPTCHA entry.
- Explicit review of old/new values before router setting changes.
- Emergency STOP and explicit resume controls.
- V5 release notes and GitHub Release packaging.

**Status:** Automated source checks passed. Real-device testing on the target Kiwi Browser and Android version is still required.

## V4.0.0

- Preserved baseline browser bridge and page-control functionality.

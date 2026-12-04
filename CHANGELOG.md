## V6.0.0-beta.1 — 2026-12-04
- First public beta candidate for Kiwi Android testing.
- Includes compact tab listing, lower-token page reads, cached reads, and long-poll result delivery.
- Final release is blocked on real-device testing and remote endpoint security review.

# Changelog

## V6 development — speed and token optimization
- Compact tab overview: active tab plus up to 8 summaries by default.
- Lower default page-read limits and a 5-second read cache.
- Event-driven result waiting replaces 500 ms polling loops.

# Changelog

## V6.0.0 development — 2026-12-04

- Added 30 browser-control additions and fixes; see [V6 release notes](docs/RELEASE_NOTES_V6.md).
- Improved automatic target detection and verified text entry for search boxes, textareas, and modern editable fields.
- Added configurable web search providers and structured page extraction tools.
- Added expanded tab management, zoom, mute, pin, and loading-wait tools.
- Added one-command Termux installation into a separate `~/claude-kiwi-v6` folder.
- Added Android installation guide and version-tag-only release packaging to preserve V5.
- **Not yet published:** source validation and real-device testing are still required.

## Connection diagnostics and recovery — 2026-12-04

- Added an in-extension Bridge status check and waitingBrowsers diagnostics.
- Added a user-approved active-tab refresh recovery path when the Bridge is healthy and the command queue is empty.
- Prevented automatic page refresh while queued commands exist, avoiding accidental execution of stale commands.
- Added Arabic in-popup troubleshooting instructions and documented the previous Port/polling disconnect failure.
- The published V5 ZIP still needs to be rebuilt from the updated extension source before distribution.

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

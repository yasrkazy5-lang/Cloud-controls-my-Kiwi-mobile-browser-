# V5.0.0 — Feature implementation status

Implemented in source on `main` (requires device testing):

- Automatic content-script bridge reconnect with bounded backoff and heartbeat.
- DOM-first page reading with visible interactive controls, labels, selectors and viewport coordinates.
- Click by CSS selector, coordinates, or visible button/link text.
- Text entry, multi-field form filling, scrolling, keyboard events, and wait-for-visible-selector.
- Tab listing, opening, switching, closing, URL navigation, back and forward.\n- Bounded multi-tab research: opens up to four URLs with at most two page loads/read operations in flight.
- Visible-tab JPEG screenshot capture through the extension background.
- Per-page recent action history.
- Emergency stop clears queued commands and rejects new bridge commands until resumed.
- Popup includes basic read, tab list, cursor, STOP and resume controls.
- Termux one-command scripts: `bash scripts/start.sh` and `bash scripts/stop.sh`.

## Safety and limitations

- Password-field entry is blocked. Submit buttons and common payment/destructive/send actions are blocked for manual review.
- The Enter key helper dispatches key events but does not automatically submit a form.
- STOP clears queued work and blocks new work. It cannot guarantee interruption of JavaScript already executing in a page.
- Screenshot output is a JPEG data URL and may be large; use only when visual inspection is needed.
- Multiple-tab routing is implemented by tab ID but has not yet been stress-tested for parallel operations.
- Form submission and sensitive actions remain manual. Do not use unattended automation for purchases, destructive actions, credential submission, or sending forms.
- This is source implementation, not a verified release. Test on the target Kiwi/Android version before relying on it.

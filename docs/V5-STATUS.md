# V5.0.0 — Feature implementation status

Implemented in source on `main` (requires device testing):

- Automatic content-script bridge reconnect with bounded backoff and heartbeat.
- Low-token DOM-first reading with compact visible controls, safe current values, and credential redaction.
- Blue field highlighting, an on-page user input box for non-secret details, a help/explanation panel, and a blindfolded assistant character saying “والله ما أشوف” when user input is needed.\n- Manual secret/CAPTCHA flow: highlights the actual website field, lets the user type directly into it, and waits for a Done confirmation without reading the secret.
- Router-safe changes: review all old/new values in an on-page confirmation, then approve before fields are changed and Save/Apply is clicked. Direct typing/filling on recognized router pages is blocked.
- Click by CSS selector, coordinates, or visible button/link text.
- Text entry, multi-field form filling, scrolling, keyboard events, and wait-for-visible-selector.
- Tab listing, opening, switching, closing, URL navigation, back and forward.
- Bounded multi-tab research: opens up to four URLs with at most two page loads/read operations in flight.
- Visible-tab JPEG screenshot returned as an image, used only when DOM inspection is insufficient.
- Per-page recent action history.
- Emergency stop clears queued commands and rejects new bridge commands until resumed.
- Popup includes basic read, tab list, cursor, STOP and resume controls.
- Termux one-command scripts: `bash scripts/start.sh` and `bash scripts/stop.sh`.

## Safety and limitations

- Password-field entry is blocked. Passwords and one-time verification codes must be entered manually by the user.
- Generic Save/Apply, payment, destructive, and send-like clicks are blocked. Router changes use the dedicated approval overlay showing old/new values.
- The Enter key helper dispatches key events but does not automatically submit a form.
- STOP clears queued work and blocks new work. It cannot guarantee interruption of JavaScript already executing in a page.
- Screenshot output is a JPEG data URL and may be large; use only when visual inspection is needed.
- Multiple-tab routing is implemented by tab ID but has not yet been stress-tested for parallel operations.
- Non-router form filling remains available, but final submission is not automated. Do not use unattended automation for purchases, destructive actions, credential submission, or sending forms.
- This is source implementation, not a verified release. Test on the target Kiwi/Android version before relying on it. Router changes must be reviewed on the page; never enter router passwords or one-time codes into the assistant input overlay.

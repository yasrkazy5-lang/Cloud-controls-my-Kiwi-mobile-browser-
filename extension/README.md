# Kiwi Browser extension

Manifest V3 source for Claude Kiwi V5.

Implemented source capabilities:
- automatic bridge reconnect, heartbeat and retry backoff;
- concise DOM reading plus interactive element labels, selectors and coordinates;
- click by selector, coordinates or visible text;
- text entry, multi-field form filling, keyboard events, scrolling and wait-for-element;
- tab list/open/switch/close/navigation/back/forward through the background worker;
- visible-tab JPEG screenshot capture;
- recent page action history;
- emergency STOP and resume controls in the popup.

Install/update: reload once from `kiwi://extensions`; existing tabs may need one refresh. Browser-internal and restricted pages cannot host content scripts.

These capabilities are source implementations and require testing on the target Kiwi/Android version. STOP clears queued work and blocks new commands; it cannot guarantee interruption of a page script already running. Password entry and submit-like actions are blocked for manual review. Do not use unattended automation for purchases, destructive actions, credential submission, or sending forms.

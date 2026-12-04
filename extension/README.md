# Kiwi Browser extension

This directory contains the Manifest V3 extension source.

## V5.0.0

The background worker and content script include automatic bridge reconnection:
- reconnect after a port disconnect;
- retry with bounded exponential backoff;
- send a heartbeat every 20 seconds;
- restart bridge polling when a page reconnects.

After replacing the extension files, reload the extension once from `kiwi://extensions`. Normal page navigation should then reconnect without manually reloading the extension or toggling the cursor.

The extension cannot inject into browser-internal or restricted pages.
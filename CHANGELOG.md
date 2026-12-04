# Changelog

## V5.0.0 — 2026-12-04

- Added automatic content-script bridge reconnection with bounded exponential backoff.
- Added a 20-second bridge heartbeat.
- Made background long-polling abort cleanly when all connected pages disconnect and restart after reconnection.
- Preserved existing V4 page actions and popup behavior.
- Requires one extension reload to install the update; normal page navigation should reconnect automatically afterward.

## V4.0.0

- Baseline browser bridge and page-control functionality.

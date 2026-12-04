# Cloud Controls My Kiwi Mobile Browser

An Android-first browser-control extension that connects Kiwi Browser to Claude through a local Node.js bridge and an MCP HTTP server.

## Project status

- Preserved baseline: V4.
- Current development version: V5.0.0 (automatic bridge reconnection).
- V5 direction: fully automatic task mode with an emergency Stop control, visible cursor/activity, multi-tab research, efficient page reading, and a compact assistant status character.
- Sensitive actions such as payments, destructive actions, and submitting credentials must require explicit user approval.

## Repository layout

- `extension/` — Kiwi Browser extension source.
- `bridge/` — local Node.js bridge and MCP server.
- `docs/` — setup, usage, troubleshooting, architecture, and release notes.

## V5 implemented source features

See [V5 feature status](docs/V5-STATUS.md) for the implemented capabilities and known limitations.

## Development rules

1. Preserve the working V4 baseline before changing behavior.
2. Make focused changes and test each feature on Kiwi for Android.
3. Update the version and changelog for every release.
4. Never commit API keys, bearer tokens, Cloudflare credentials, personal data, or local secrets.
5. Document known limitations and tested Android/Kiwi versions.

## Setup

See [the guide](docs/README.md).

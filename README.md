# Cloud Controls My Kiwi Mobile Browser

An Android-first browser-control extension that connects Kiwi Browser to Claude through a local Node.js bridge and an MCP HTTP server.

## Download V5

- **Latest release and update notes:** [GitHub Releases](https://github.com/yasrkazy5-lang/Cloud-controls-my-Kiwi-mobile-browser-/releases/latest)
- **Source ZIP in the repository:** [releases/Claude-Kiwi-V5.zip](releases/Claude-Kiwi-V5.zip)

Download the ZIP from the V5 Release **Assets**, extract it, then load the `extension/` folder in Kiwi Browser from `kiwi://extensions`.

The extension popup includes **التحديثات ومواصفات الإصدار**. It checks the latest GitHub Release and displays its version, publication date, and release notes when a Release is published.

## Project status

- Preserved baseline: V4.
- Current development version: V5.0.0.
- V5 direction: automatic task mode with an emergency Stop control, visible cursor/activity, multi-tab research, efficient page reading, and a compact assistant status character.
- Sensitive actions such as payments, destructive actions, and submitting credentials require explicit user approval or manual user action.

## Repository layout

- `extension/` — Kiwi Browser extension source.
- `bridge/` — local Node.js bridge and MCP server.
- `docs/` — setup, usage, troubleshooting, architecture, and release notes.
- `releases/` — downloadable ZIP packages.

## V5 implemented source features

See [V5 feature status](docs/V5-STATUS.md) and [V5 release notes](docs/RELEASE_NOTES_V5.md) for implemented capabilities and known limitations.

## Development rules

1. Preserve the working V4 baseline before changing behavior.
2. Make focused changes and test each feature on Kiwi for Android.
3. Update the version and changelog for every release.
4. Never commit API keys, bearer tokens, Cloudflare credentials, personal data, or local secrets.
5. Document known limitations and tested Android/Kiwi versions.

## Start the local services (Termux / Android)

Open Termux in the cloned repository folder and run:

```bash
cd ~/claude-kiwi
bash scripts/start.sh
```

The script starts Bridge, MCP HTTP, and Cloudflare Tunnel, then prints the MCP URL ending in `/mcp`. Full setup and stop instructions: [Project Guide](docs/README.md).

## Setup

See [the guide](docs/README.md).

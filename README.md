# Cloud Controls My Kiwi Mobile Browser

An Android-first browser-control extension that connects Kiwi Browser to Claude through a local Node.js bridge and an MCP HTTP server.

## Download V5

- **Latest release and update notes:** [GitHub Releases](https://github.com/yasrkazy5-lang/Cloud-controls-my-Kiwi-mobile-browser-/releases/latest)
- **Source ZIP in the repository:** [releases/Claude-Kiwi-V5.zip](releases/Claude-Kiwi-V5.zip)

Download the ZIP from the V5 Release Assets, extract it, then load the `extension/` folder in Kiwi Browser from `kiwi://extensions`.

The extension popup includes update notes and connection diagnostics. It can check the local Bridge, explain `waitingBrowsers`, and—only after confirmation and only when no commands are queued—refresh the active normal website tab to trigger a fresh content-script connection.

## Project status

- Preserved baseline: V4.
- Current published package: V5.0.0.
- V5 source maintenance: connection diagnostics and safe, user-approved reconnection recovery.
- Sensitive actions such as payments, destructive actions, and submitting credentials require explicit user approval or manual user action.

**Packaging note:** The V5 ZIP/Release asset must be rebuilt from the updated `extension/` source before distributing these popup changes. The source branch and documentation are the working copy until that package is rebuilt and tested.

## Repository layout

- `extension/` — Kiwi Browser extension source.
- `bridge/` — local Node.js bridge and MCP server.
- `docs/` — setup, usage, troubleshooting, architecture, and release notes.
- `releases/` — downloadable ZIP packages.

## Start local services

```bash
cd ~/claude-kiwi
bash scripts/start.sh
```

See [Project Guide](docs/README.md) for setup, recovery, and troubleshooting.

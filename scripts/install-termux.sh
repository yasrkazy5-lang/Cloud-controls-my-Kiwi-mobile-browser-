#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

REPO="yasrkazy5-lang/Cloud-controls-my-Kiwi-mobile-browser-"
REF="${1:-v6.0.0}"
TARGET="$HOME/claude-kiwi-v6"
ARCHIVE_URL="https://github.com/$REPO/archive/refs/tags/$REF.tar.gz"

say() { printf '\n[Claude Kiwi Installer] %s\n' "$*"; }
fail() { say "ERROR: $*"; exit 1; }

[[ -n "${PREFIX:-}" ]] || fail "This installer is intended for Termux on Android."
command -v pkg >/dev/null 2>&1 || fail "Termux package manager (pkg) was not found."
command -v curl >/dev/null 2>&1 || { say "Installing curl..."; pkg install curl -y; }
command -v node >/dev/null 2>&1 || { say "Installing Node.js LTS..."; pkg install nodejs-lts -y; }
command -v tar >/dev/null 2>&1 || fail "tar is missing. Run: pkg install tar"

[[ ! -e "$TARGET" ]] || fail "$TARGET already exists. Move it or back it up before installing; existing files were not changed."

TMP="$(mktemp -d)"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT

mkdir -p "$TARGET"
say "Downloading Claude Kiwi $REF..."
if ! curl -fL --retry 3 --connect-timeout 20 "$ARCHIVE_URL" | tar -xz --strip-components=1 -C "$TARGET"; then
  rm -rf "$TARGET"
  fail "Download or extraction failed. Check the release tag and internet connection."
fi

[[ -f "$TARGET/bridge/package.json" ]] || { rm -rf "$TARGET"; fail "The downloaded archive is missing bridge/package.json."; }
[[ -f "$TARGET/scripts/start.sh" ]] || { rm -rf "$TARGET"; fail "The downloaded archive is missing scripts/start.sh."; }

say "Installing Node dependencies..."
npm --prefix "$TARGET/bridge" install --omit=dev --no-audit --no-fund
chmod +x "$TARGET"/scripts/*.sh

say "Installation complete."
printf '\nProject: %s\n' "$TARGET"
printf 'Start all services: bash %s/scripts/start.sh\n' "$TARGET"
printf 'Stop services:      bash %s/scripts/stop.sh\n' "$TARGET"
printf '\nNext: install the extension from %s/extension in Kiwi Browser.\n' "$TARGET"

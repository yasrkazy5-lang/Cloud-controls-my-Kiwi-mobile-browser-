#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BRIDGE_DIR="$ROOT/bridge"
LOG_DIR="$ROOT/logs"
PID_DIR="$ROOT/.pids"
mkdir -p "$LOG_DIR" "$PID_DIR"

say() { printf '\n[Claude Kiwi] %s\n' "$*"; }
fail() { say "ERROR: $*"; exit 1; }

command -v node >/dev/null 2>&1 || fail "Node.js is missing. Install it with: pkg install nodejs"
command -v npm >/dev/null 2>&1 || fail "npm is missing."
command -v curl >/dev/null 2>&1 || fail "curl is missing. Install it with: pkg install curl"

[[ -f "$BRIDGE_DIR/package.json" ]] || fail "Missing bridge/package.json. Download/sync the repository files first."
[[ -f "$BRIDGE_DIR/bridge.js" ]] || fail "Missing bridge/bridge.js."
[[ -f "$BRIDGE_DIR/mcp-http.js" ]] || fail "Missing bridge/mcp-http.js."

if ! command -v cloudflared >/dev/null 2>&1; then
  say "Cloudflared is missing; trying the Termux package."
  if ! pkg install cloudflared -y; then
    fail "Could not install cloudflared. Repair Termux repository/keyring first; signature checks were not bypassed."
  fi
fi

say "Checking/installing Node dependencies..."
npm --prefix "$BRIDGE_DIR" install --omit=dev

start_process() {
  local name="$1" file="$2" health_url="$3"
  if curl -fsS --max-time 2 "$health_url" >/dev/null 2>&1; then
    say "$name is already responding."
    return
  fi

  if [[ -f "$PID_DIR/$name.pid" ]]; then
    local oldpid
    oldpid="$(cat "$PID_DIR/$name.pid" 2>/dev/null || true)"
    if [[ -n "$oldpid" ]] && kill -0 "$oldpid" 2>/dev/null; then
      say "$name process exists; waiting for its endpoint."
    else
      rm -f "$PID_DIR/$name.pid"
    fi
  fi

  if [[ ! -f "$PID_DIR/$name.pid" ]]; then
    say "Starting $name..."
    (cd "$BRIDGE_DIR" && nohup node "$file" >> "$LOG_DIR/$name.log" 2>&1 & echo $! > "$PID_DIR/$name.pid")
  fi

  for _ in $(seq 1 20); do
    if curl -fsS --max-time 2 "$health_url" >/dev/null 2>&1; then
      say "$name is ready."
      return
    fi
    sleep 1
  done
  fail "$name did not become ready. Inspect $LOG_DIR/$name.log"
}

start_process "bridge" "bridge.js" "http://127.0.0.1:8765/health"

# MCP has no health endpoint; check its listening HTTP response.
if ! curl -sS --max-time 2 -o /dev/null http://127.0.0.1:8787/mcp; then
  if [[ -f "$PID_DIR/mcp.pid" ]]; then
    oldpid="$(cat "$PID_DIR/mcp.pid" 2>/dev/null || true)"
    if [[ -n "$oldpid" ]] && kill -0 "$oldpid" 2>/dev/null; then
      say "MCP process exists; waiting for HTTP listener."
    else
      rm -f "$PID_DIR/mcp.pid"
    fi
  fi
  if [[ ! -f "$PID_DIR/mcp.pid" ]]; then
    say "Starting MCP HTTP..."
    (cd "$BRIDGE_DIR" && nohup node mcp-http.js >> "$LOG_DIR/mcp.log" 2>&1 & echo $! > "$PID_DIR/mcp.pid")
  fi
  ready=0
  for _ in $(seq 1 20); do
    if curl -sS --max-time 2 -o /dev/null http://127.0.0.1:8787/mcp; then ready=1; break; fi
    sleep 1
  done
  [[ "$ready" == "1" ]] || fail "MCP did not start. Inspect $LOG_DIR/mcp.log"
else
  say "MCP is already responding."
fi

if pgrep -f '[c]loudflared tunnel --url http://127.0.0.1:8787' >/dev/null 2>&1; then
  say "Cloudflare Tunnel process is already running; leaving it untouched."
else
  say "Starting Cloudflare Quick Tunnel..."
  : > "$LOG_DIR/cloudflared.log"
  nohup cloudflared tunnel --url http://127.0.0.1:8787 --no-autoupdate >> "$LOG_DIR/cloudflared.log" 2>&1 &
  echo $! > "$PID_DIR/cloudflared.pid"
fi

say "Waiting for Cloudflare URL..."
URL=""
for _ in $(seq 1 45); do
  URL="$(grep -Eo 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$LOG_DIR/cloudflared.log" 2>/dev/null | tail -n 1 || true)"
  [[ -n "$URL" ]] && break
  sleep 1
done

say "Bridge status:"
curl -fsS http://127.0.0.1:8765/status || true
printf '\n'
if [[ -n "$URL" ]]; then
  say "MCP connector URL: $URL/mcp"
else
  say "Tunnel URL not detected yet. Check $LOG_DIR/cloudflared.log"
fi
say "Startup complete. Logs: $LOG_DIR"

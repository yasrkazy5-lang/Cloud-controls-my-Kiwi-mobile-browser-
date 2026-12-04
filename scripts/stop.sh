#!/data/data/com.termux/files/usr/bin/bash
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_DIR="$ROOT/.pids"

for name in cloudflared mcp bridge; do
  file="$PID_DIR/$name.pid"
  if [[ -f "$file" ]]; then
    pid="$(cat "$file" 2>/dev/null || true)"
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      echo "Stopped $name (PID $pid)"
    else
      echo "$name was not running"
    fi
    rm -f "$file"
  else
    echo "No PID file for $name; left any untracked process untouched"
  fi
done

#!/bin/zsh
cd "${0:A:h}"
if ! command -v npm >/dev/null; then
  path=(/opt/homebrew/bin /usr/local/bin "$HOME"/.local/share/pi-node/node-*/bin(N) $path)
fi
if ! command -v npm >/dev/null; then
  echo "Install Node.js and npm, then reopen this launcher."
  exit 1
fi
if ! curl -fsS http://localhost:4173/ 2>/dev/null | grep -q '<title>Echofall'; then
  [[ -x node_modules/.bin/vite ]] || npm ci || exit 1
  (for attempt in {1..30}; do
    if curl -fsS http://localhost:4173/ 2>/dev/null | grep -q '<title>Echofall'; then
      open http://localhost:4173/
      exit
    fi
    sleep 1
  done) &
  npm run play
else
  open http://localhost:4173/
fi

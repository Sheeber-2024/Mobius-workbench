#!/bin/bash
cd "$(dirname "$0")" || exit 1
if curl -fsS --max-time 2 http://127.0.0.1:18753/status | grep -q '"key"'; then
  open http://127.0.0.1:18753/
else
  exec python3 server.py --open --lan
fi

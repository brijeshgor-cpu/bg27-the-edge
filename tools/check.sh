#!/usr/bin/env bash
# Run every check locally before merging to main: the rules simulation and the every-mode UI check.
# Usage: tools/check.sh [games]   (default 100; serves the site on :8765 if nothing is there)
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/stamp.py >/dev/null
node test/sim.mjs "${1:-100}"
if ! curl -s -o /dev/null http://localhost:8765/; then python3 -m http.server 8765 >/dev/null 2>&1 & sleep 1; fi
node test/ui_modes.cjs http://localhost:8765/

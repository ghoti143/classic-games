#!/usr/bin/env bash
# Clears the best scores and game settings for the current user.
set -euo pipefail

pkill -U "$(id -u)" -x ClassicGames 2>/dev/null || true
if defaults delete com.family.ClassicGames savedData 2>/dev/null; then
  echo "Best scores and settings cleared."
else
  echo "Nothing saved yet; nothing to clear."
fi

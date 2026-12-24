#!/usr/bin/env bash
# Removes Classic Games.
set -euo pipefail

APP_NAME="Classic Games.app"
IDENT="com.family.ClassicGames"

pkill -U "$(id -u)" -x ClassicGames 2>/dev/null || true
for d in /Applications "$HOME/Applications"; do
  if [ -d "$d/$APP_NAME" ]; then
    echo "Removing $d/$APP_NAME"
    rm -rf "${d:?}/${APP_NAME:?}" 2>/dev/null || sudo rm -rf "${d:?}/${APP_NAME:?}"
  fi
done
# Forget the .pkg installer receipt, if it was installed that way.
if pkgutil --pkg-info "$IDENT" >/dev/null 2>&1; then
  sudo pkgutil --forget "$IDENT" >/dev/null || true
fi

if defaults read "$IDENT" savedData >/dev/null 2>&1; then
  read -r -p "Also delete this account's best scores? [y/N] " ans || ans=""
  case "$ans" in
    y|Y|yes|YES) defaults delete "$IDENT"; echo "Scores deleted." ;;
    *) echo "Scores kept." ;;
  esac
fi
echo "Uninstalled."

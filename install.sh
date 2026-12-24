#!/usr/bin/env bash
# Installs Classic Games, or upgrades it in place. Best scores and settings are kept.
# Works from the unzipped download, or from a source checkout (which builds it first).
set -euo pipefail

APP_NAME="Classic Games.app"
EXE="ClassicGames"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# In a source checkout, never install a build that is older than the code.
if [ -d "$HERE/Sources" ]; then
  BUILT="$HERE/build/$APP_NAME/Contents/MacOS/$EXE"
  if [ ! -f "$BUILT" ] || [ -n "$(find "$HERE/Sources" "$HERE/Resources" "$HERE/build.sh" -type f -newer "$BUILT")" ]; then
    echo "The build is missing or older than the code; building first."
    "$HERE/build.sh"
  fi
fi

SRC=""
for c in "$HERE/$APP_NAME" "$HERE/build/$APP_NAME"; do
  if [ -d "$c" ]; then SRC="$c"; break; fi
done
if [ -z "$SRC" ]; then
  echo "Could not find '$APP_NAME' next to this script. Unzip the whole download first." >&2
  exit 1
fi

# /Applications if possible (asking for an admin password if needed), else this user's own folder.
OLD="/Applications/$APP_NAME"
if [ -w /Applications ] && { [ ! -d "$OLD" ] || [ -w "$OLD/Contents" ]; }; then
  DEST_DIR="/Applications"; SUDO=""
elif sudo -n true 2>/dev/null || { [ -t 0 ] && echo "Installing for everyone needs an admin password." && sudo -v; }; then
  DEST_DIR="/Applications"; SUDO="sudo"
else
  DEST_DIR="$HOME/Applications"; SUDO=""
  mkdir -p "$DEST_DIR"
fi
DEST="$DEST_DIR/$APP_NAME"

# Close a running copy so the new one is what opens next.
pkill -U "$(id -u)" -x "$EXE" 2>/dev/null || true

echo "Installing to $DEST"
$SUDO rm -rf "${DEST_DIR:?}/${APP_NAME:?}"
$SUDO ditto "$SRC" "$DEST"
$SUDO xattr -dr com.apple.quarantine "$DEST" 2>/dev/null || true
# Keep only one copy, so an old version can't be opened by mistake.
if [ "$DEST_DIR" = /Applications ]; then rm -rf "${HOME:?}/Applications/${APP_NAME:?}"; fi

VERSION="$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$DEST/Contents/Info.plist")"
echo "Installed Classic Games $VERSION. Open it from $DEST_DIR."

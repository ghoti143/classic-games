#!/usr/bin/env bash
# Builds a universal (Intel + Apple Silicon) build/Classic Games.app, and dist/ClassicGames.zip
# with the app and the install scripts.
# Needs only the Xcode Command Line Tools.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD="$ROOT/build"
APP="$BUILD/Classic Games.app"
EXE="ClassicGames"
TARGET_OS="11.0"

rm -rf "$BUILD"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" "$BUILD/AppIcon.iconset"

for ARCH in x86_64 arm64; do
  echo "==> Compiling $ARCH"
  xcrun swiftc -O -swift-version 5 -target "$ARCH-apple-macos$TARGET_OS" \
    -module-name "$EXE" "$ROOT"/Sources/ClassicGames/*.swift -o "$BUILD/$EXE-$ARCH"
done
lipo -create "$BUILD/$EXE-x86_64" "$BUILD/$EXE-arm64" -output "$APP/Contents/MacOS/$EXE"

echo "==> Adding games and icon"
cp "$ROOT/Resources/Info.plist" "$APP/Contents/Info.plist"
cp -R "$ROOT/Resources/web" "$APP/Contents/Resources/web"
for S in 16 32 128 256 512; do
  sips -z $S $S "$ROOT/Resources/AppIcon.png" --out "$BUILD/AppIcon.iconset/icon_${S}x${S}.png" >/dev/null
  sips -z $((S * 2)) $((S * 2)) "$ROOT/Resources/AppIcon.png" --out "$BUILD/AppIcon.iconset/icon_${S}x${S}@2x.png" >/dev/null
done
iconutil -c icns "$BUILD/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"

echo "==> Ad-hoc signing"
codesign --force --sign - "$APP"

echo "==> Zipping"
mkdir -p "$BUILD/ClassicGames" "$ROOT/dist"
ditto "$APP" "$BUILD/ClassicGames/Classic Games.app"
cp "$ROOT"/{install,uninstall,reset}.sh "$ROOT/README.md" "$BUILD/ClassicGames/"
ditto -c -k --keepParent --norsrc --noextattr --noacl "$BUILD/ClassicGames" "$ROOT/dist/ClassicGames.zip"

echo "App: $APP"
echo "Zip: $ROOT/dist/ClassicGames.zip"
lipo -info "$APP/Contents/MacOS/$EXE"

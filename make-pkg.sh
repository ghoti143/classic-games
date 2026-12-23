#!/usr/bin/env bash
# Builds dist/ClassicGames-<version>.pkg: a double-clickable installer for Intel and
# Apple Silicon Macs (macOS 11+). Builds the app first.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IDENT="com.family.ClassicGames"
VERSION="$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$ROOT/Resources/Info.plist")"
WORK="$ROOT/build/pkg"
OUT="$ROOT/dist/ClassicGames-$VERSION.pkg"

"$ROOT/build.sh"
mkdir -p "$WORK/root/Applications" "$ROOT/dist"
ditto "$ROOT/build/Classic Games.app" "$WORK/root/Applications/Classic Games.app"

# Always install to /Applications; never "relocate" onto some other copy of the app.
pkgbuild --analyze --root "$WORK/root" "$WORK/component.plist" >/dev/null
plutil -replace 0.BundleIsRelocatable -bool NO "$WORK/component.plist"
pkgbuild --root "$WORK/root" --component-plist "$WORK/component.plist" \
  --identifier "$IDENT" --version "$VERSION" --install-location / "$WORK/component.pkg"

cat > "$WORK/distribution.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<installer-gui-script minSpecVersion="2">
    <title>Classic Games $VERSION</title>
    <options customize="never" hostArchitectures="x86_64,arm64"/>
    <domains enable_localSystem="true"/>
    <volume-check>
        <allowed-os-versions><os-version min="11.0"/></allowed-os-versions>
    </volume-check>
    <choices-outline><line choice="$IDENT"/></choices-outline>
    <choice id="$IDENT" visible="false"><pkg-ref id="$IDENT"/></choice>
    <pkg-ref id="$IDENT" version="$VERSION" onConclusion="none">component.pkg</pkg-ref>
</installer-gui-script>
EOF
productbuild --distribution "$WORK/distribution.xml" --package-path "$WORK" "$OUT"
echo "Installer: $OUT"

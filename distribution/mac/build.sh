#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
base="$PWD"
out="$base/dist/mac"
mkdir -p "$out"
work=$(mktemp -d "$base/dist/mac-build.XXXXXX")
node distribution/desktop.js mac "$work"
app="$work/image/QuizPlatform.app"
bin="$app/Contents/MacOS"
src="$base/distribution/mac"
dmg="$out/QuizPlatform-macOS-Universal.dmg"
cd "$work"
iconutil -c icns Signal.iconset -o "$app/Contents/Resources/Signal.icns"
plutil -lint "$app/Contents/Info.plist"
version=$(node -p 'process.version')
test "$version" = v24.16.0
url="https://nodejs.org/dist/$version"
curl -fsSL "$url/SHASUMS256.txt" -o sums
for arch in arm64 x86_64; do
  swiftc -swift-version 5 -target "$arch-apple-macosx13.5" -O "$src/Launcher.swift" -o "launcher-$arch"
  runtime=$arch
  if [[ "$arch" = x86_64 ]]; then runtime=x64; fi
  name="node-$version-darwin-$runtime"
  curl -fsSL "$url/$name.tar.gz" -o "$name.tar.gz"
  grep -F "  $name.tar.gz" sums | shasum -a 256 -c -
  tar xzf "$name.tar.gz" "$name/bin/node"
  lipo "$name/bin/node" -verify_arch "$arch"
  cp "$name/bin/node" "node-$arch"
done
lipo -create launcher-arm64 launcher-x86_64 -output "$bin/QuizPlatform"
lipo -create node-arm64 node-x86_64 -output "$bin/node"
chmod 755 "$bin/node" "$bin/QuizPlatform"
for file in "$bin/"*; do lipo "$file" -verify_arch arm64 x86_64; done
identity=-
flags=(--timestamp=none)
if [[ -n "${MAC_CERT_P12:-}" ]]; then
  : "${MAC_CERT_PASSWORD:?}" "${MAC_IDENTITY:?}" "${MAC_APPLE_ID:?}" "${MAC_APP_PASSWORD:?}" "${MAC_TEAM_ID:?}"
  keychain="$work/build.keychain-db"
  password=$(openssl rand -hex 32)
  original=$(security default-keychain -d user | tr -d '"' | sed 's/^ *//')
  cleanup() {
    security list-keychains -d user -s "$original"
    security delete-keychain "$keychain" || true
    rm -f "$work/cert.p12"
  }
  security create-keychain -p "$password" "$keychain"
  trap cleanup EXIT
  security unlock-keychain -p "$password" "$keychain"
  security list-keychains -d user -s "$keychain" "$original"
  printf '%s' "$MAC_CERT_P12" | base64 -D > cert.p12
  security import cert.p12 -k "$keychain" -P "$MAC_CERT_PASSWORD" -T /usr/bin/codesign
  security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$password" "$keychain" >/dev/null
  identity=$MAC_IDENTITY
  flags=(--timestamp --options runtime)
fi
codesign --force --sign "$identity" "${flags[@]}" --entitlements "$src/entitlements.plist" "$bin/node"
codesign --force --sign "$identity" "${flags[@]}" "$app"
codesign --verify --deep --strict "$app"
ln -s /Applications image/Applications
hdiutil create -ov -volname QuizPlatform -srcfolder image -format UDZO "$dmg"
if [[ "$identity" != - ]]; then
  codesign --timestamp --sign "$identity" "$dmg"
  xcrun notarytool submit "$dmg" --apple-id "$MAC_APPLE_ID" --password "$MAC_APP_PASSWORD" --team-id "$MAC_TEAM_ID" --wait
  xcrun stapler staple "$dmg"
  xcrun stapler validate "$dmg"
  echo "signing=Developer ID signed and notarized" >> "${GITHUB_OUTPUT:-/dev/stdout}"
else
  echo "signing=ad-hoc signed app, unsigned disk image, no notarization" >> "${GITHUB_OUTPUT:-/dev/stdout}"
fi
hdiutil verify "$dmg"
mkdir mount
hdiutil attach -readonly -nobrowse -mountpoint "$work/mount" "$dmg"
trap 'hdiutil detach "$work/mount"; if [[ "$identity" != - ]]; then cleanup; fi' EXIT
node "$base/distribution/verify-desktop.js" "$work/mount/QuizPlatform.app/Contents/Resources/App" "$work/mount/QuizPlatform.app/Contents/MacOS/node"

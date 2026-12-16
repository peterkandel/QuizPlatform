#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
base="$PWD"
out="$base/dist/linux"
mkdir -p "$out"
work=$(mktemp -d "$base/dist/linux-build.XXXXXX")
test "$(uname -m)" = x86_64
test "$(node -v)" = v24.16.0
version=$(node -p "require('./distribution/version').version")
node distribution/desktop.js linux "$work"
cd "$work"
lib=pkg/usr/lib/quizplatform
cp "$(node -p process.execPath)" "$lib/node"
cc -Wall -O2 -DVERSION="\"$version\"" "$base/distribution/linux/launcher.c" -o "$lib/QuizPlatform" $(pkg-config --cflags --libs gtk+-3.0)
mkdir -p pkg/usr/bin
ln -s ../lib/quizplatform/QuizPlatform pkg/usr/bin/quizplatform
desktop-file-validate pkg/usr/share/applications/quizplatform.desktop
deb="$out/QuizPlatform-Linux-amd64.deb"
dpkg-deb --root-owner-group -Zxz --build pkg "$deb"
dpkg-deb --info "$deb"
dpkg-deb -x "$deb" extracted
node "$base/distribution/verify-desktop.js" "$work/extracted/usr/lib/quizplatform/App" "$work/extracted/usr/lib/quizplatform/node"
mkdir AppDir
cp -a pkg/usr AppDir/
cp "$base/distribution/AppImage-LICENSE.txt" AppDir/
mkdir AppDir/notices
cp "$base/distribution/linux/NOTICES.txt" AppDir/notices/
# Retain the LGPL library source and the upstream runtime's relinking instructions.
curl -fsSL --retry 3 https://github.com/libfuse/libfuse/releases/download/fuse-3.15.0/fuse-3.15.0.tar.xz -o AppDir/notices/fuse-3.15.0.tar.xz
echo '70589cfd5e1cff7ccd6ac91c86c01be340b227285c5e200baa284e401eea2ca0  AppDir/notices/fuse-3.15.0.tar.xz' | sha256sum -c -
curl -fsSL --retry 3 https://github.com/AppImage/type2-runtime/archive/refs/tags/20251108.tar.gz -o AppDir/notices/type2-runtime-20251108.tar.gz
cp pkg/usr/share/applications/quizplatform.desktop AppDir/
cp "$lib/quizplatform.png" AppDir/
ln -s usr/lib/quizplatform/QuizPlatform AppDir/AppRun
ln -s quizplatform.png AppDir/.DirIcon
curl -fsSL --retry 3 https://github.com/AppImage/type2-runtime/releases/download/20251108/runtime-x86_64 -o runtime
echo '2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d  runtime' | sha256sum -c -
image="$out/QuizPlatform-Linux-x86_64.AppImage"
mksquashfs AppDir payload.squashfs -noappend -all-root -comp gzip -no-progress
cat runtime payload.squashfs > "$image"
chmod 755 "$image"
"$image" --appimage-extract >/dev/null
test -x squashfs-root/AppRun
node "$base/distribution/verify-desktop.js" "$work/squashfs-root/usr/lib/quizplatform/App" "$work/squashfs-root/usr/lib/quizplatform/node"
if [[ "${RUNNER_ENVIRONMENT:-}" = github-hosted ]]; then
  sudo dpkg -i "$deb"
  test -x /usr/bin/quizplatform
  xvfb-run -a bash -ec '
    export HOME="$(mktemp -d)" XDG_DATA_HOME="$(mktemp -d)"
    quizplatform &
    pid=$!
    trap "kill $pid || true" EXIT
    curl --retry 8 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8787/qr | grep -q "<svg"
    test -s "$XDG_DATA_HOME/quizplatform/event.sqlite"
  '
  sudo dpkg -r quizplatform
  test ! -e /usr/bin/quizplatform
fi

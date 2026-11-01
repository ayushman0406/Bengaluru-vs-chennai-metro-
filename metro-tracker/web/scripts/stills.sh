#!/bin/sh
# Captures the page's still pictures from the 3D train (see src/three/stills.js).
# Needs the dev server on :5173 and Google Chrome. Writes public/images/<name>.jpg.
set -e
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/images"
TMP="$(mktemp -d)"
shot() {
  name=$1; size=$2; longest=$3
  "$CHROME" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader \
    --hide-scrollbars --force-device-scale-factor=1 --window-size="$size" --virtual-time-budget=15000 \
    --user-data-dir="$TMP/profile" --screenshot="$TMP/$name.png" "http://localhost:5173/?still=$name" >/dev/null 2>&1
  sips -s format jpeg -s formatOptions 82 -Z "$longest" "$TMP/$name.png" --out "$OUT/$name.jpg" >/dev/null
  echo "$OUT/$name.jpg"
}
shot nose 1200,1200 1000
shot head-on 1200,1500 1000
shot stripes 1500,1000 1300
shot doors 1500,1000 1300
shot track 1500,1000 1300
rm -rf "$TMP"

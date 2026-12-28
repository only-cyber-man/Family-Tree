#!/usr/bin/env bash
# bundle.sh <checkout> <out file>: the app's JavaScript for iPhone, driving itself (Stress.tsx), for the local stand-in server.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; out="$PWD/$2"
cp "$here/Stress.tsx" "$1/mobile/src/Stress.tsx"
python3 "$here/inject.py" "$1"
cd "$1/mobile"
yarn install --frozen-lockfile --network-timeout 600000 2>&1 | tail -2
export EXPO_PUBLIC_POCKETBASE_URL=http://localhost:3218 NODE_ENV=production CI=1 EXPO_NO_TELEMETRY=1
mkdir -p /tmp/js
node_modules/.bin/expo export:embed --platform ios --entry-file node_modules/expo-router/entry.js --bundle-output /tmp/js/main.js --assets-dest /tmp/js --dev false --minify true 2>&1 | tail -3
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -emit-binary -O -w -out "$out" /tmp/js/main.js
grep -c "beat/" /tmp/js/main.js; ls -l "$out"

#!/usr/bin/env bash
# bundle.sh <out file>: the app's JavaScript for an iPhone simulator, talking to server.mjs on this machine.
# Replaces main.jsbundle inside a simulator build whose native code is the same.
set -euo pipefail
out="$PWD/$1"; cd "$(dirname "$0")/../../../mobile"
yarn install --frozen-lockfile --network-timeout 600000 2>&1 | tail -2
export EXPO_PUBLIC_POCKETBASE_URL=http://localhost:3218 NODE_ENV=production CI=1 EXPO_NO_TELEMETRY=1
js="$(mktemp -d)"
node_modules/.bin/expo export:embed --platform ios --entry-file node_modules/expo-router/entry.js --bundle-output "$js/main.js" --assets-dest "$js" --dev false --minify true 2>&1 | tail -3
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -emit-binary -O -w -out "$out" "$js/main.js"
grep -c "localhost:3218" "$js/main.js"; ls -l "$out"

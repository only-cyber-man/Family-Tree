#!/usr/bin/env bash
# Builds the app from $1 (the mobile folder) for the simulator into $2.
set -euo pipefail
out="$PWD/$2"
mkdir -p "$out"
xcodebuild -version
cd "$1"
yarn install --frozen-lockfile --network-timeout 600000 2>&1 | tail -3
# Expo reads this when it bundles the JavaScript.
echo "EXPO_PUBLIC_POCKETBASE_URL=http://localhost:3218" > .env.production.local
CI=1 npx expo prebuild --platform ios 2>&1 | tail -25
cd ios
workspace=$(ls -d ./*.xcworkspace | head -1)
scheme=$(basename "$workspace" .xcworkspace)
xcodebuild -workspace "$workspace" -scheme "$scheme" -configuration Release -sdk iphonesimulator \
	-destination "generic/platform=iOS Simulator" -derivedDataPath build ARCHS="$(uname -m)" ONLY_ACTIVE_ARCH=NO \
	CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO DEVELOPMENT_TEAM= COMPILER_INDEX_STORE_ENABLE=NO > /tmp/build.log 2>&1 || {
	grep -E "error:|fatal" /tmp/build.log | head -40
	tail -40 /tmp/build.log
	exit 1
}
cp -R build/Build/Products/Release-iphonesimulator/*.app "$out/"
ls "$out"

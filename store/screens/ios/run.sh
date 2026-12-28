#!/usr/bin/env bash
# run.sh <built .app> <iphone|ipad> [languages]: takes the store pictures in a simulator, into /tmp/shots.
# The app must be a simulator build with EXPO_PUBLIC_POCKETBASE_URL=http://localhost:3218.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; app="$1"; device="$2"; langs="${3:-en pl de fr es pt hi af}"
[ "$device" = ipad ] && want="iPad Pro 13-inch" || want="Pro Max"
# No house ads in the pictures, and no false views in the ad statistics.
grep -q ads.cyber-man.pl /etc/hosts || echo "127.0.0.1 ads.cyber-man.pl" | sudo tee -a /etc/hosts > /dev/null
node "$here/../server.mjs" > /tmp/shots-server.log 2>&1 &
server=$!; trap 'kill $server' EXIT
udid=$(xcrun simctl list devices available | grep "$want" | tail -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot "$udid" 2> /dev/null || true
xcrun simctl bootstatus "$udid" -b > /dev/null
xcrun simctl status_bar "$udid" override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100
xcrun simctl install "$udid" "$app"
gem list -i xcodeproj > /dev/null || gem install xcodeproj --no-document
ruby "$here/project.rb"
TEST_RUNNER_DEVICE="$device" TEST_RUNNER_LANGS="$langs" xcodebuild test -project "$here/Shots.xcodeproj" -scheme Shots -destination "id=$udid" -derivedDataPath /tmp/shots-dd -collect-test-diagnostics never -test-timeouts-enabled NO 2>&1 | tee /tmp/shots-build.log | grep --line-buffered -E "SHOTS\||error:|Test Case|TEST|Failing"
find /tmp/shots -name '*.png' | sort | xargs ls -l | awk '{print $5, $9}'

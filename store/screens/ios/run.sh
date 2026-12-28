#!/usr/bin/env bash
# run.sh <built .app> <iphone|ipad|duo> [languages]: takes the store pictures in a simulator, into /tmp/shots.
# The app is a simulator build with main.jsbundle replaced by what bundle.sh makes.
# Build it with CODE_SIGN_IDENTITY=- (not with signing switched off: then it cannot save its session and stays signed out).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; app="$1"; device="$2"; langs="${3:-en pl de fr es pt hi af}"
case "$device" in ipad) want="iPad Pro 13-inch" ;; duo) want="iPhone Duo" ;; *) want="Pro Max" ;; esac
grep -aq "localhost:3218" "$app/main.jsbundle" && ! grep -aq "ads.cyber-man.pl" "$app/main.jsbundle" || { echo "error: main.jsbundle is not the one from bundle.sh"; exit 1; }
node "$here/../server.mjs" > /tmp/shots-server.log 2>&1 &
server=$!
udid=$(xcrun simctl list devices available | grep "$want" | tail -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot "$udid" 2> /dev/null || true
xcrun simctl bootstatus "$udid" -b > /dev/null
xcrun simctl status_bar "$udid" override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100
xcrun simctl uninstall "$udid" pl.cyberman.familytree 2> /dev/null || true
xcrun simctl install "$udid" "$app"
# The test writes "dark" or "light" here when it wants the other look.
rm -f /tmp/shots-look
(old=""; while sleep 0.5; do new=$(cat /tmp/shots-look 2> /dev/null || true); [ "$new" = "$old" ] || { xcrun simctl ui "$udid" appearance "$new"; old="$new"; }; done) &
look=$!; trap 'kill $server $look' EXIT
gem list -i xcodeproj > /dev/null || gem install xcodeproj --no-document
ruby "$here/project.rb"
TEST_RUNNER_DEVICE="$device" TEST_RUNNER_LANGS="$langs" xcodebuild test -project "$here/Shots.xcodeproj" -scheme Shots -destination "id=$udid" -derivedDataPath /tmp/shots-dd -collect-test-diagnostics never -test-timeouts-enabled NO 2>&1 | tee /tmp/shots-build.log | grep --line-buffered -E "SHOTS\||error:|Test Case|TEST|Failing"
find /tmp/shots -name '*.png' | sort | xargs ls -l | awk '{print $5, $9}'

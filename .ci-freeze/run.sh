#!/usr/bin/env bash
# Installs the built app in a simulator and runs the test; evidence goes to /tmp/ft.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
app="$1"
mkdir -p /tmp/ft && : > /tmp/ft/log.txt
node "$here/server.mjs" > /tmp/ft/server.log 2>&1 &
udid=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
d=json.load(sys.stdin)["devices"]; want=[]
for runtime,list_ in d.items():
    for x in list_:
        if x["name"]=="iPhone 18 Pro": want.append((runtime,x["udid"]))
print(sorted(want)[-1][1])')
echo "simulator $udid"; xcrun simctl list devices | grep "$udid"
xcrun simctl boot "$udid"; xcrun simctl bootstatus "$udid" -b
xcrun simctl install "$udid" "$app"
(
	while sleep 1; do
		for f in /tmp/ft/need-*; do
			[ -e "$f" ] || continue
			n="${f#/tmp/ft/need-}"
			[ -e "/tmp/ft/done-$n" ] && continue
			pid=$(xcrun simctl spawn "$udid" launchctl list | awk '/pl.cyberman.familytree/ {print $1}' | head -1)
			echo "looking into $n, process $pid"
			sample "$pid" 3 -file "/tmp/ft/$n-threads.txt" > /dev/null 2>&1
			sudo timeout 60 lldb -p "$pid" --batch \
				-o 'expr -l objc -O -- [[[[[UIApplication sharedApplication] connectedScenes] anyObject] valueForKey:@"windows"] valueForKey:@"recursiveDescription"]' \
				-o 'expr -l objc -O -- [[[[[[[UIApplication sharedApplication] connectedScenes] anyObject] keyWindow] rootViewController] _printHierarchy] description]' \
				-o detach > "/tmp/ft/$n-views.txt" 2>&1
			touch "/tmp/ft/done-$n"
		done
	done
) &
watcher=$!
ruby "$here/make-project.rb" || { gem install xcodeproj --no-document && ruby "$here/make-project.rb"; }
xcodebuild test -project "$here/Freeze.xcodeproj" -scheme Freeze -destination "id=$udid" -derivedDataPath /tmp/freeze-dd -collect-test-diagnostics never 2>&1 | tee /tmp/ft/xcodebuild.log | grep -E "FT\||error:|warning: unre|Test Case|TEST|Failing" 
status=${PIPESTATUS[0]}
kill "$watcher"
echo "==== result"; grep -E "OK |FROZEN|SKIPPED|frozen:" /tmp/ft/log.txt
exit "$status"

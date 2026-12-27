#!/usr/bin/env bash
# Installs the built app in a simulator and runs the test; evidence goes to /tmp/ft.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
app="$1"
mkdir -p /tmp/ft && : > /tmp/ft/log.txt
# A 12 megapixel photo, like the ones phones take.
python3 - <<'PY'
import random, struct
w, h = 4032, 3024
random.seed(1)
noise = bytes(120 + random.randrange(22) for _ in range(65536))
with open("/tmp/photo.bmp", "wb") as f:
    size = w * 3 * h
    f.write(b"BM" + struct.pack("<IHHI", 54 + size, 0, 0, 54) + struct.pack("<IiiHHIIiiII", 40, w, h, 1, 24, 0, size, 2835, 2835, 0, 0))
    for y in range(h):
        o = (y * 977) % 50000
        row = bytearray(noise[o:o + w % 8192] * 3)
        f.write(bytes(row[: w * 3]))
PY
sips -s format jpeg -s formatOptions 70 /tmp/photo.bmp --out /tmp/photo.jpg > /dev/null; ls -l /tmp/photo.jpg
PHOTO=/tmp/photo.jpg node "$here/server.mjs" > /tmp/ft/server.log 2>&1 &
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
			sudo lldb -p "$pid" --batch \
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

#!/usr/bin/env bash
# Installs the built app in a simulator and runs the test; evidence goes to /tmp/ft.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
app="$1"
mkdir -p /tmp/ft && : > /tmp/ft/log.txt
[ "${PART:-}" = tree ] && touch /tmp/ft/only-tree
[ "${PART:-}" = hold ] && touch /tmp/ft/only-hold && export SAVE_DELAY_MS=2500
[ "${PART:-}" = again ] && touch /tmp/ft/only-again && export SAVE_DELAY_MS=2500
[ "${PART:-}" = photos ] && touch /tmp/ft/only-photos && export SAVE_DELAY_MS=300
photo=/tmp/photo.jpg
[ "${PART:-}" = real ] && touch /tmp/ft/only-real && photo= && export TIDY=1 DELAY_MS=200 SAVE_DELAY_MS=250
[ "${PART:-}" = lost ] && touch /tmp/ft/only-lost && photo= && export LOSE=1 DELAY_MS=200
[ "${PART:-}" = sheets ] && touch /tmp/ft/only-sheets && photo= && export DELAY_MS=200 SAVE_DELAY_MS=250
case "${PART:-}" in wild*) echo "${PART#wild}" > /tmp/ft/only-wild; photo=; export DELAY_MS=200 SAVE_DELAY_MS=250 ;; esac
case "${PART:-}" in stress*) echo "${PART#stress}" > /tmp/ft/only-stress; echo idle > /tmp/ft/mode; photo=; export DELAY_MS=40 SAVE_DELAY_MS=30 JITTER_MS=250 ;; esac
[ "${PART:-}" = double ] && touch /tmp/ft/only-double && export SAVE_DELAY_MS=700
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
PHOTO=$photo node "$here/server.mjs" > /tmp/ft/server.log 2>&1 &
xcrun simctl list runtimes | tee /tmp/ft/runtimes.txt
if [ -n "${JS:-}" ]; then
	ls -l "$app/main.jsbundle" "$JS"
	cp "$JS" "$app/main.jsbundle"
	codesign --force --sign - --preserve-metadata=entitlements "$app" 2>&1 | tail -1
fi
udid=$(xcrun simctl list devices available -j | python3 -c '
import json,re,sys
want=sys.argv[1]; found=[]
for runtime,phones in json.load(sys.stdin)["devices"].items():
    name=re.fullmatch(r"iOS-(\d+)-(\d+)",runtime.rsplit(".",1)[-1])
    if not name: continue
    version=tuple(int(x) for x in name.groups())
    if want and version[0]!=int(want): continue
    for x in phones:
        if x["name"].endswith(" Pro Max") and x["name"].startswith("iPhone"): found.append((version,x["name"],x["udid"]))
print(max(found)[2] if found else "")' "${IOS:-}")
if [ -z "$udid" ]; then echo "no iPhone with iOS ${IOS:-} here" | tee -a /tmp/ft/log.txt; exit 0; fi
echo "simulator $udid"; xcrun simctl list devices | grep "$udid"
xcrun simctl boot "$udid"; xcrun simctl bootstatus "$udid" -b
xcrun simctl install "$udid" "$app"
# The first start on a cold machine can take longer than the test is willing to wait.
for try in 1 2 3 4; do
	xcrun simctl launch "$udid" pl.cyberman.familytree && break
	sleep 5
done
sleep 20; xcrun simctl terminate "$udid" pl.cyberman.familytree || true
(
	while sleep 1; do
		for f in /tmp/ft/cpu-*; do
			case "$f" in *'*' | *.txt) continue ;; esac
			[ -e "$f.txt" ] && continue
			pid=$(xcrun simctl spawn "$udid" launchctl list | awk '/pl.cyberman.familytree/ {print $1}' | head -1)
			: > "$f.txt"
			sample "$pid" 10 -file "$f.txt" > /dev/null 2>&1 &
		done
		for f in /tmp/ft/need-*; do
			[ -e "$f" ] || continue
			n="${f#/tmp/ft/need-}"
			[ -e "/tmp/ft/done-$n" ] && continue
			pid=$(xcrun simctl spawn "$udid" launchctl list | awk '/pl.cyberman.familytree/ {print $1}' | head -1)
			echo "looking into $n, process $pid"
			sample "$pid" 3 -file "/tmp/ft/$n-threads.txt" > /dev/null 2>&1
			read -r px py < "$f" || true
			if [ -n "${py:-}" ]; then
				cat > /tmp/hit.lldb <<L
expr -l objc -- @import UIKit
expr -l objc -O -- NSMutableString *\$s = [NSMutableString string]; for (UIWindow *w in (NSArray *)[(id)[[[UIApplication sharedApplication] connectedScenes] anyObject] valueForKey:@"windows"]) { [\$s appendFormat:@"window %@ hidden=%d level=%.0f\\n", [w class], (int)w.hidden, w.windowLevel]; UIView *v = [w hitTest:CGPointMake($px, $py) withEvent:nil]; while (v) { [\$s appendFormat:@"  %@ %@ alpha=%.2f label=%@ id=%@ gestures=%d\\n", [v class], NSStringFromCGRect(v.frame), v.alpha, v.accessibilityLabel, v.accessibilityIdentifier, (int)v.gestureRecognizers.count]; v = v.superview; } } \$s
expr -l objc -O -- id \$w = (id)[(id)[(id)[(id)[(id)[UIApplication sharedApplication] connectedScenes] anyObject] valueForKey:@"windows"] firstObject]; id \$o = (id)[NSMutableString string]; id \$v = (id)[\$w hitTest:(struct CGPoint){$px, $py} withEvent:(id)nil]; while (\$v) { (void)[\$o appendString:(id)[\$v description]]; (void)[\$o appendString:@"\\n"]; \$v = (id)[\$v superview]; } \$o
detach
L
				sudo lldb -p "$pid" --batch -s /tmp/hit.lldb > "/tmp/ft/$n-hit.txt" 2>&1
			fi
			sudo lldb -p "$pid" --batch \
				-o 'expr -l objc -O -- [[[[[UIApplication sharedApplication] connectedScenes] anyObject] valueForKey:@"windows"] valueForKey:@"recursiveDescription"]' \
				-o 'expr -l objc -O -- [[[[[[[UIApplication sharedApplication] connectedScenes] anyObject] keyWindow] rootViewController] _printHierarchy] description]' \
				-o detach > "/tmp/ft/$n-views.txt" 2>&1
			touch "/tmp/ft/done-$n"
		done
	done
) &
watcher=$!
# Memory and processor use, every few seconds.
(
	while sleep 3; do
		pid=$(pgrep -x FamilyTree | head -1); [ -n "$pid" ] || continue
		echo "$(date -u +%H:%M:%S) cpu $(ps -o %cpu= -p "$pid" | tr -d ' ') $(footprint -p "$pid" 2>/dev/null | grep -iE 'phys_footprint(_peak)?:' | tr -s ' \t' ' ' | tr '\n' ' ')"
	done
) > /tmp/ft/memory.txt 2>&1 &
meter=$!
# The hang detector: a second of every two or three, kept when the main thread was busy.
(
	n=0
	while [ -e /tmp/ft/only-stress ]; do sleep 60; done
	while :; do
		pid=$(pgrep -x FamilyTree | head -1); [ -n "$pid" ] || { sleep 1; continue; }
		at=$(date -u +%H:%M:%S)
		sample "$pid" 1 10 -file /tmp/now.txt > /dev/null 2>&1 || { sleep 1; continue; }
		read -r all idle < <(awk '/com.apple.main-thread|: Main Thread/ && !m {m=1; all=$1; next} m && /Thread_/ {exit} m && /__CFRunLoopServiceMachPort/ && !i {for (k=1;k<=NF;k++) if ($k ~ /^[0-9]+$/) {i=$k; break}} END {print all+0, i+0}' /tmp/now.txt)
		[ "${all:-0}" -gt 0 ] || continue
		busy=$((100 - 100 * idle / all))
		echo "$at main thread busy $busy%" >> /tmp/ft/busy.txt
		if [ "$busy" -ge 70 ] && [ "$n" -lt 60 ]; then n=$((n + 1)); cp /tmp/now.txt "/tmp/ft/busy-$(echo "$at" | tr -d :)-$busy.txt"; fi
	done
) &
detector=$!
ruby "$here/make-project.rb" || { gem install xcodeproj --no-document && ruby "$here/make-project.rb"; }
xcodebuild test -project "$here/Freeze.xcodeproj" -scheme Freeze -destination "id=$udid" -derivedDataPath /tmp/freeze-dd -collect-test-diagnostics never -test-timeouts-enabled NO 2>&1 | tee /tmp/ft/xcodebuild.log | grep --line-buffered -E "FT\||error:|warning: unre|Test Case|TEST|Failing" 
status=${PIPESTATUS[0]}
kill "$watcher" "$meter" "$detector"
cp ~/Library/Logs/DiagnosticReports/FamilyTree* /tmp/ft/ 2>/dev/null && echo "the app crashed at least once"
echo "==== server: $(curl -s http://localhost:3218/count)" | tee -a /tmp/ft/log.txt; grep -E "LOST|relationships/records|nodes/records" /tmp/ft/server.log | grep -v GET | tail -30
echo "==== result"; grep -E "OK |LOST|Try again|FROZEN|CRASHED|SKIPPED|STALL|SHEET|STRESS|DEAF|SILENT|frozen:" /tmp/ft/log.txt
exit "$status"

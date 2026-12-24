#!/usr/bin/env bash
# Sends a push notification to everyone who has the Family Tree app, allows
# notifications and keeps "Messages from Family Tree" on in Settings.
#
#   ./notify.sh "Title" "Description"
#   ./notify.sh "Title" "Description" --lang pl     only phones using the app in Polish
#   ./notify.sh "Title" "Description" --me          only your own phones, to see how it looks
#   ./notify.sh "Title" "Description" --dry-run     count the phones, send nothing
#
# Asks for your Family Tree admin password every time; it is not stored.
# Needs the keys in .notify/ (see scripts/notify.mjs).
exec node "$(dirname "$(readlink -f "$0")")/scripts/notify.mjs" "$@"

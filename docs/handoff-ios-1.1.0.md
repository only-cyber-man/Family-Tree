# Handoff: Family Tree 1.1.0 for iPhone and iPad (MacBook agent)

Version 1.1.0 adds **gifts**: the app reminds the user about a relative's birthday or family day, the user picks a mood, and our website opens inside the app, already signed in, to make and send a card or a magazine. The website and the database are live. Android 1.1.0 (5) is sent through Google Play with managed publishing on. **Your job is the iOS app: build it, test it, fix what is broken on iOS, upload it and submit it for review.** The older `docs/handoff-ios.md` still holds for App Store Connect details (contacts, privacy label, age rating); where the two differ, this file wins.

## Start

1. `git pull` on `master`. Read `mobile/CLAUDE.md`, `mobile/README.md`, `store/release-1.1.0.md`.
2. `cd mobile && yarn install && node_modules/.bin/tsc --noEmit && node_modules/.bin/jest` (213 tests pass).
3. `npx expo prebuild --platform ios --clean`, `pod install` in `ios/`, then build in Xcode. `ios/` is generated and git-ignored: put native changes in `app.json` or a config plugin.

Version `1.1.0`, `ios.buildNumber` `3`, bundle id `pl.cyberman.familytree`. App Store Connect refuses a build number it has seen, so raise it for each new upload.

## Rules

- Pushing `master` deploys the **website** to production. Change only `mobile/`, `store/` and `docs/` unless a website bug blocks iOS. If the deploy fails in `next/font` with "reading '1'", re-run it: that is a Google Fonts hiccup.
- Do not change the PocketBase schema or existing data. If you ever import collections there, turn on "Merge with the existing collections" first; without it the import deletes every other project's collections.
- Commit messages must not have a `Co-Authored-By` line. The commit is refused.
- Never type the review account's password yourself, and never write it down. The user signs in on the simulator or phone.
- Gifts are visible only to the owner (`ja@cyber-man.pl`, verified) and the review account `familytree-review`. Any other account sees the old app; that is not a bug.

## Test on iOS (nothing here has run on an iPhone yet)

Sign in as `familytree-review`, then Settings → "This is me" → Anna Wiśniewska.

1. **Permission:** iOS asks about notifications. After "Allow", reminders are planned at once, without restarting the app. After "Don't allow", Settings → Celebrations says how to turn them on.
2. **Reminder:** set the device's date to the day before someone's birthday, before 10:00, open the app, close it, wait for 10:00. The reminder arrives and holding it shows the mood buttons.
3. **Mood button:** opens the website straight away, signed in, with that mood chosen. Try it with the app closed, in the background and open. The bare notification opens the mood chooser.
4. **Website inside the app** (Safari view): the user lands in the studio, not on the sign-in page or `/trees`. Add a photo from the library and from the camera. Preview fills the screen. Check the notch, the home indicator and the keyboard.
5. **Send:** the iOS share sheet opens with the link. After it the price question appears ($0, $5, $10, $20) and the answer is accepted.
6. **Back in the app:** closing the page returns to the app and the row says "Gift sent". The 9:00 reminder on the day itself must not come after that.
7. **Opening a second gift** while a page is still open replaces the first one (`mobile/src/services/gifts.ts` dismisses it before opening).
8. **Recipient:** open the link in Safari on a phone that is not signed in. Tap to open, turn the pages, try all five openings if you can. Then delete the gift in My gifts; the link must say it is gone. Delete every test gift.
9. **iPad:** both orientations, split view, share sheet anchored correctly.
10. **Languages and themes:** at least English, Polish and Hindi, light and dark. Large text size in iOS settings.
11. **Old features:** sign in and out, tree, add a person with a photo, Dates, exporting a calendar file.

Large headings got more line height in 1.1.0 because Android cut off letters like "g". Check that headings still sit well on iOS.

## App Store Connect

- **What's New** in English and Polish, and the reviewer note: `store/release-1.1.0.md`.
- **Privacy label:** add *Usage Data → Other Usage Data*, purpose *Analytics*, linked to the user, not used for tracking. It covers gift statistics and the price answer. Google Play already says the same.
- **Export compliance:** already answered in `app.json`.
- **Release:** choose **Manually release this version**. Then submit.

## Launch, after both stores have approved

1. Website admin → Gifts → open gifts to everyone (sets `ft_gift_settings` `open` = `1`).
2. Release the iOS version, and publish the waiting changes in Google Play → Publishing overview.
3. Check with an ordinary account that "Make a gift" appears.

Report what you tested with screenshots, what you fixed, and anything you could not check.

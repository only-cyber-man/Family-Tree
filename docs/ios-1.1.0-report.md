# iOS 1.2.0 (1): test and upload report, 2026-12-24

Tested on simulators only: iPhone 18 Pro, iPad Pro 13-inch (M5) and iPhone Duo, all iOS 27.2. No physical device was used.

## Android 1.1.0 (5) needs a fix

**A person cannot be saved with a photo.** Expo's `fetch` refuses the `{ uri, name, type }` file part, so nothing is sent and the form says "you're offline". The code is shared and has been there since the first mobile version. It was reproduced on iOS only; confirm it on Android and send a new build before publishing 1.1.0.

## Fixed

| Problem | Fix | Android |
| --- | --- | --- |
| Saving a person with a photo always failed | `src/lib/nodeForm.ts` sends an `expo-file-system` `File`; regression test added | Same shared code, needs it |
| The "save failed" message was scrolled out of view | Pinned under the sheet header (add person, link two people) | Useful there too |
| After "Don't allow", Settings did not say reminders were blocked | A notice with an "Open settings" button | Useful there too |
| ↔ and ✝ were drawn as colour emoji | Text variation selector | iOS only, harmless on Android |

## Tests

| # | Result | Notes |
| --- | --- | --- |
| 1 Permission | Passed after a fix | Allow: iPhone. Don't allow: Duo |
| 2 Reminder | Passed, iPhone | The 10:00 reminder arrived. Done by running the app in another time zone, not by changing the device date |
| 3 Mood button | Passed, iPhone | Closed, background and open, using simulated notifications. The bare notification opens the chooser |
| 4 Website in the app | Passed, iPhone; camera not tested | Simulators have no camera |
| 5 Send | Passed, iPhone | Share sheet, price question and answer |
| 6 Back in the app | Passed, iPhone | "Gift sent"; both reminders for that day were removed |
| 7 Second gift | Passed, iPhone | |
| 8 Recipient | Passed, iPhone Safari; sealed letter not tested | Cake opened from the real link; gift box, flower and parcel in the studio preview on iPad. The deleted link says the gift is gone |
| 9 iPad | Partly | Portrait and landscape passed. Split view and the share sheet position not tested |
| 10 iPhone Duo | Partly | Closed: nothing covered. Open and folding not tested |
| 11 Languages and themes | Passed, iPhone | English light, Polish light, Hindi dark with large text. Headings are not clipped |
| 12 Old features | Passed, iPhone; sign out not tested | Sign in, tree, add a person with a photo, remove, Dates, calendar file |

## App Store page

- The review note told Apple to pick Anna Wiśniewska under "This is me". The review account is linked to Krystyna Zielińska, so that is impossible. `store/release-1.1.0.md` has a corrected note; use it, and correct the Play note too.
- No screenshot shows gifts. The current ones are still accurate.

## Left as is

- Website: Safari zooms in a little when a text field in the studio is tapped, probably because its text is under 16px.
- The review account has a gift for Jan Kowalski, made at 00:42 on 24 December by someone else. It was not touched.
- The test gift and the test person were deleted. The anonymous-survey row of the test gift ($0) stays in `ft_gift_stats`.

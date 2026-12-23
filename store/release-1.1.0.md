# Release 1.1.0 (Android versionCode 5, iOS build 3)

## What's New

**EN**
Gifts for your family (beta). Family Tree reminds you the day before a birthday, Mother's Day, Father's Day, Grandparents' Day and other family days. Pick a mood, make a card or a whole magazine about one person, and send it with a private link. Reminders are on for close family; change them any time in Settings.

**PL**
Prezenty dla rodziny (beta). Family Tree przypomni Ci dzień wcześniej o urodzinach, Dniu Matki, Dniu Ojca, Dniu Babci i Dziadka oraz innych rodzinnych świętach. Wybierz nastrój, zrób kartkę albo cały magazyn o jednej osobie i wyślij prywatny link. Przypomnienia są włączone dla bliskiej rodziny; zmienisz je w Ustawieniach.

## Order of release

1. Upload both builds with **manual** release turned on. Reviewers sign in as `familytree-review`, which already sees gifts.
2. When both stores have approved, open gifts to everyone in the site's admin, tab Gifts.
3. Release both builds.

## Note for the reviewers

Gifts are in beta and free. To try one: in Settings choose “This is me” (for example Anna Wiśniewska), then open Home and tap “Make a gift” on the next celebration, or tap a reminder. The gift is made on our website, opened inside the app and already signed in. The question "How much would you pay?" is a survey; nothing is sold or charged.

## iOS, on the Mac

`git pull`, then `cd mobile && yarn install && npx expo prebuild --platform ios --clean`, and archive in Xcode. Not run on an iPhone yet. Check there: the permission question, a reminder with its mood buttons, the website opening signed in, sharing the link, coming back to "Gift sent".

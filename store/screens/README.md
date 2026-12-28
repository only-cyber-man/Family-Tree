# Store pictures

Everything here works on made-up families (`families.mjs`, faces from `portraits.mjs`), so no real tree ever gets into a picture.

1. `node server.mjs` is a stand-in for the server: `curl localhost:3218/family/pl` picks the family of the next app start. Sign in as `demo` with any password.
2. Raw screens. iPhone, iPad, iPhone Duo: `ios/bundle.sh`, then `ios/run.sh <app> <iphone|ipad|duo>` on a Mac. Android: an emulator with a build that talks to `http://localhost:3218` (`adb reverse`), the same screens, status bar in demo mode.
3. Magazine covers: the website's `/celebrate/sample` page (development only) with `?to=&from=&birth=&date=&children=&grandchildren=`.
4. `render.mjs` puts screens, covers and `captions.mjs` together; `fold.mjs` does the three shapes for foldables, `banners.mjs` the Google Play banner, `event.mjs` an App Store event, `header.mjs` the App Store's header and search picture.

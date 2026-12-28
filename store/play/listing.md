# Store listings: Family Tree (pl.cyberman.familytree)

Category: Lifestyle · Contact email: family-tree@cyber-man.pl · Website: https://family-tree.cyber-man.pl
Privacy policy: https://family-tree.cyber-man.pl/privacy · Account deletion: https://family-tree.cyber-man.pl/delete-account

- **Texts** of both stores in every language: `store/listings/texts.json` (which store language uses which text is at the top). Check them with `node store/listings/check.mjs`.
- **Pictures** of both stores: made by `store/screens/` from a demo server with made-up families, never from a real tree.
- **Google Play pages:** the default one; "Family tree searches, tree first" for people who search "family tree" and the like (short text `play_short_tree`, pictures tree, path, link, home, dates, gift, dark), shown to half of them as a test; "Gifts for relatives" for links with `&listing=gifts` (short text `play_short_gifts`, pictures gift, home, dates, tree, path, link, dark).
- **App Store pages:** the default one, and three for people who come with one thing in mind: "Gifts" (`page_gifts`, pictures gift, home, dates, tree, path, link, dark), "How are we related" (`page_related`, pictures path, tree, link, home, dates, gift, dark) and "Birthdays" (`page_dates`, pictures dates, home, gift, tree, path, link, dark). Their pictures are rendered in that order (last argument of `render.mjs`), so the line runs through all of them. They have no search banner on purpose: a search then shows the page's own first pictures. Keywords (`page_gifts_keywords` and so on) can only be picked from the version that is live. Pictures for the iPhone Duo: the default page still has three old English ones, the extra pages have none; Apple will require them from April 2027.
- The app shows the owner's own banners, so say "no third-party ads", never "no ads".

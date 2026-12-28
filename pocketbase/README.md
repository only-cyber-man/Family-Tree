# Collections for celebrations

`celebrations.json` holds the four collections and two views behind gifts. They
are additional: nothing here changes an existing collection. Replace `_USERS_`
with the id of `ft_users` before importing, and turn on "Merge with
the existing collections" before importing: it is off by default, and without it the
import deletes every other collection. The preview must list six additions only.

| Name | What | Who |
| --- | --- | --- |
| `ft_gifts` | The gift and its photos, one year | The sender; anyone with the token (`?token=`), read only |
| `ft_gift_stats` | Statistics without words, photos or names; same id as the gift | The sender and the admin |
| `ft_gift_opens` | One record when a gift is first opened | Created with the gift's token |
| `ft_gift_settings` | `open` = `1` opens the feature for everyone, `testers` = user ids, `off:<text key>` = a text that is switched off | Read by all, written by the admin |
| `ft_gift_expired` | Ids of gifts past their year; anyone may delete those, and the web server does | Public |
| `ft_admin_gifts` | Statistics with the sender's email and when it was opened | The admin |

Deleting an account cascades to its gifts, statistics and opens.

# Push addresses

`push.json` holds one collection, `ft_push`: one record per signed-in phone that
allows notifications (user, push token, platform, app language). The app writes
and deletes its own; the admin can read them and delete dead ones, which is what
`notify.sh` in the repository root does. Import it the same way: replace
`_USERS_`, turn on "Merge with the existing collections", and the preview must
list one addition only.

# Photo sizes

`ft_nodes.picture` lists the thumb sizes `100x100`, `200x200` (website) and
`300x300` (app): collection `ft_nodes`, field `picture`, "Thumb sizes" (set in
production on 2026-12-28). PocketBase always serves `100x100`; any other size
that is not on the list comes back as the original, up to 5 MB per person.
Nothing has to be converted: it makes a size when it is first asked. Cloudflare
keeps what it once served for 30 days.

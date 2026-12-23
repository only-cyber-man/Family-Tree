# Writing the card texts

One relative sends another a card or a magazine. These are the words. A sender
may post one unchanged, so each must be good enough to send as it is.

Files: `src/lib/celebrations/texts/<locale>/<relation>.<occasion>.json`, one per
key in `KEYS` of `scripts/check-celebration-texts.mjs`. The relation is **who
receives it**. Shape (tones in this order, four texts each):

```json
{ "tender": [{ "title": "…", "body": "…" }], "funny": [], "proud": [], "nostalgic": [], "short": [] }
```

`title` is the front of the card, `body` is inside. The sender's name is added
below, so never sign it, and never use the recipient's name or placeholders.

## Voice (approved by the owner; read `en/` and `pl/` mother + grandmother first)

- Small, concrete scenes: the stair that creaks, the coat that smells of cold
  air, "have you looked properly?". Never "you are always there for me" or any
  line that is already on a thousand cards.
- Dry, affectionate humour. The joke is on the sender or on a habit everyone
  knows, never on age, weight, looks, money, drinking, wrinkles or intelligence.
- Every text has its own idea. No idea, image, opening or punchline twice
  within a language, across all 46 files. A sister's card must not work for a
  brother with one word changed.
- Written natively, from that culture's own homes, food, sayings, school,
  weather and holidays. Do not translate from English or Polish. A native
  speaker should never suspect a foreign original.
- Plain, spoken language. Informal address, the way a family talks.
- No rhymes, no proverbs, no quotations, no religion, no politics.

## Tones

tender: warm and quiet. funny: makes them laugh out loud. proud: admiration
with a reason. nostalgic: one shared scene, likely true for most families.
short: one or two sentences with weight.

## What we do not know (never state or imply it)

- Age, job, health, house, car, pets, where they live, who else is in the
  family, whether anyone has died. "Next year", "round birthday" are out too.
- That the sender is a man or a woman. Where grammar shows the **sender's**
  gender, write both forms as `{male|female}`, e.g. `Jestem {dumny|dumna}`. The
  recipient's gender is fixed by the relation.
- That they grew up together: safe memories are small and general. For in-laws,
  godparents, aunts, uncles, nieces, nephews and cousins be warm but lighter.
- `partner_f` / `partner_m`: may be a spouse, fiancé(e) or partner of either
  sex. No "wife", "husband", wedding, or children. Romantic, never sexual.
- Children (daughter, son, grandchildren, godchildren, niece, nephew) may be
  four or forty, except on `childrens_day` for grandchildren and godchildren,
  who are under 18. For a daughter or son on `childrens_day`, "you are always
  my child, at any age" is the point, but say it freshly.
- In-laws: do not assume what the sender calls them, or tension. No
  mother-in-law jokes.
- `womens_day` / `mens_day`: about the person, not about gender roles.

## Format

- title at most 64 characters, no full stop unless it is a full sentence that
  needs one. body 100-380 characters (short: 8-150).
- Mention the occasion in most bodies, in varied places and words.
- The language's own typographic quotes and apostrophes. No dashes as
  punctuation, no emoji, no line breaks, at most one exclamation mark.

Check with `node scripts/check-celebration-texts.mjs <locale>`.

# The words around the texts

Four files per language. English is the model for the first, third and fourth:
same keys, same `{placeholders}`, native wording rather than translation.

| File | What it is |
| --- | --- |
| `src/lib/celebrations/words/<locale>/common.json` | What the recipient sees around the text, for **any** relative of any age |
| `src/lib/celebrations/words/<locale>/relations.json` | The magazine's editorial voice, one entry for each of the 24 relations |
| `src/lib/celebrations/words/<locale>/ui.json` | The sender's web pages, and the privacy policy section |
| `mobile/src/i18n/celebrate/<locale>.json` | Notifications and screens of the phone app |

Three kinds of marks:

- `{name}`, `{from}`, `{n}`, `{age}`, `{year}`, `{date}`, `{weekday}`, `{names}`: filled in.
  `{name}` and `{from}` are first names and are **never inflected**, so build
  sentences where the name stands in its base form. `{years}` may replace
  `{age}` in `common.covers.news.birthday` and gives "76 lat" from `years`.
- `{he|she}` style: the **sender's** gender.
- `[he|she]` style: the **recipient's** gender (only needed in `common.json`;
  each relation in `relations.json` has a fixed one).

`relations.json` keys, shown by mother and grandmother in `en` and `pl`:
`masthead` (magazine name, one short word, at most 11 characters: what the
sender calls them, or for a partner something loving), `coverLead` + `coverSub`
(cover headline, sub with `{from}`), `who` (three short pieces of a headline),
`profile` + `profile2` (the mock-serious portrait, after a line saying when they
were born), `news` (a newspaper snippet with `{from}` and `{name}`), `science`
(conclusion of a study), `comic` (comic caption: "Meanwhile, …"), `saying`
(shown when the sender gives none, so it must be likely), `tree` (under a small
tree of their descendants, so for whoever has them), `memory` (shown when the
sender writes none), `coupons` (three: what, and the small print), `back`.
The rules above hold: nothing we do not know, children may be four or forty,
no two relations share a joke.

`ui.json` and the app file are interface texts: short, plain, friendly, the
same informal address the app already uses (see `src/i18n/<locale>.ts` and
`mobile/src/i18n/<locale>.ts`). Titles of notifications stay under 60
characters. `privacy` must keep the exact meaning of the English.

Check with `node scripts/check-celebration-words.mjs <locale>`.

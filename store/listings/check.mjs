// node store/listings/check.mjs: do the texts fit the stores' limits, and do they avoid claims that are not true?
import { readFileSync } from "node:fs";

const { stores, texts } = JSON.parse(readFileSync(new URL("./texts.json", import.meta.url), "utf8"));
const LIMITS = { play_title: 30, play_short: 80, play_short_tree: 80, play_short_gifts: 80, apple_name: 30, apple_subtitle: 30, apple_keywords: 100, promo: 170, page_gifts: 170, page_related: 170, page_dates: 170, whats_new_132: 500, whats_new_133: 500, whats_new_ios_133: 4000, description: 4000 };
// The app shows the owner's own banners, so only "no third-party ads" is true; Apple wants no prices in its texts.
const UNTRUE = /(?<!third-party )\bno ads\b|bez reklam(?! innych firm)|werbefrei|sans publicité(?! de tiers)|sin anuncios(?! de terceros)|sem anúncios(?! de terceiros)|\bfree\b|za darmo|kostenlos|gratuit|gratis|grátis/i;
let bad = 0;
const complain = (...words) => (bad++, console.log(...words));
for (const [lang, all] of Object.entries(texts)) {
	const apple = Object.values(stores.apple).includes(lang);
	for (const [name, limit] of Object.entries(LIMITS)) {
		const text = all[name];
		if (!text) {
			if (apple || !/^(apple|promo|page|whats_new_132|whats_new_ios)/.test(name)) complain(`${lang}: ${name} is missing`);
		} else if ([...text].length > limit) complain(`${lang}: ${name} has ${[...text].length} characters, ${limit} fit`);
		else if (UNTRUE.test(text)) complain(`${lang}: ${name} says "${UNTRUE.exec(text)[0]}"`);
	}
	if (!apple) continue;
	// An extra page can only pick from the app's own keywords, and each one works for a single page.
	const left = new Set(all.apple_keywords.split(","));
	for (const page of ["page_gifts", "page_related", "page_dates"])
		for (const word of (all[`${page}_keywords`] ?? "").split(",")) if (!left.delete(word)) complain(`${lang}: ${page} cannot use the keyword "${word}"`);
}
for (const [store, locales] of Object.entries(stores)) for (const [locale, lang] of Object.entries(locales)) if (!texts[lang]) complain(`${store} ${locale}: no texts for "${lang}"`);
console.log(bad ? `${bad} to fix` : "all texts fit");
process.exitCode = bad ? 1 : 0;

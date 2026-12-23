import type { Locale } from "@/i18n/config";
import { fill, type CommonWords } from "./words";
import type { Gift } from "./types";

const utc = (day: string) => {
	const [y, m, d] = day.split("-").map(Number);
	const date = new Date(0);
	date.setUTCFullYear(y, m - 1, d);
	return date;
};

export const ageOn = (birth: string, day: string) => {
	const b = utc(birth);
	const d = utc(day);
	const before = d.getUTCMonth() < b.getUTCMonth() || (d.getUTCMonth() === b.getUTCMonth() && d.getUTCDate() < b.getUTCDate());
	return d.getUTCFullYear() - b.getUTCFullYear() - (before ? 1 : 0);
};

/** Age on the day of the gift, or null when the birth date is unknown or private. */
export const ageOf = (gift: Gift) => (gift.to.birth ? ageOn(gift.to.birth, gift.date) : null);
export const yearOf = (gift: Gift) => (gift.to.birth ? String(Number(gift.to.birth.slice(0, 4))) : null);

export const daysAlive = (birth: string, day: string) => Math.round((utc(day).getTime() - utc(birth).getTime()) / 86_400_000);
export const weekdayOf = (day: string) => utc(day).getUTCDay();

const TAGS: Record<Locale, string> = { en: "en-GB", pl: "pl-PL", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-BR", af: "af-ZA", hi: "hi-IN" };

export const formatDate = (day: string, locale: Locale, options: Intl.DateTimeFormatOptions) =>
	new Intl.DateTimeFormat(TAGS[locale], { timeZone: "UTC", ...options }).format(utc(day));

export const formatNumber = (n: number, locale: Locale) => new Intl.NumberFormat(TAGS[locale]).format(n);

/** "76 lat", "1 year": the form the language needs for that number. */
export const formatYears = (n: number, locale: Locale, words: CommonWords) =>
	fill(words.years[new Intl.PluralRules(TAGS[locale]).select(n)] ?? words.years.other, { n });

/** Letters as people count them: "ł" and "श्री" are not split. */
const letters = (name: string) => {
	const clean = name.normalize("NFC").replace(/[^\p{L}\p{M}]/gu, "");
	return typeof Intl.Segmenter === "function" ? Array.from(new Intl.Segmenter().segment(clean)).length : Array.from(clean).length;
};

export interface Fact {
	figure: string;
	text: string;
}

const SEASON = (month: number) => (month < 2 || month === 11 ? 0 : month < 5 ? 1 : month < 8 ? 2 : 3);

/**
 * Facts worked out from the birth date and the tree, so there is something
 * true and personal to read even when the sender adds nothing.
 */
export const factsFor = (gift: Gift, words: CommonWords): Fact[] => {
	const { locale, to, date } = gift;
	const f = words.factList;
	const n = (v: number) => formatNumber(v, locale);
	const facts: Fact[] = [];
	const age = ageOf(gift);
	if (age !== null) {
		const days = daysAlive(to.birth, date);
		facts.push({ figure: formatDate(to.birth, locale, { weekday: "short" }).replace(".", ""), text: fill(f.weekday, { weekday: words.onWeekday[weekdayOf(to.birth)] }) });
		facts.push({ figure: n(days), text: f.days });
		if (age >= 25) {
			facts.push({ figure: n(Math.round(days * 1.8)), text: f.cups });
		}
		if (days > 60) {
			facts.push({ figure: n(Math.floor(days / 29.53)), text: f.moons });
		}
		if (age >= 5) {
			facts.push({ figure: n(age), text: f.seasons[SEASON(utc(to.birth).getUTCMonth())] });
		}
	}
	const family = gift.descendants.reduce((sum, g) => sum + g.length, 0);
	if (family > 1) {
		facts.push({ figure: n(family), text: f.family });
	}
	const name = letters(to.name.trim().split(/\s+/)[0] ?? "");
	if (facts.length < 6 && name > 1) {
		facts.push({ figure: n(name), text: f.letters });
	}
	if (facts.length < 4) {
		facts.push({ figure: n(daysAlive(`${date.slice(0, 4)}-01-01`, date) + 1), text: f.dayOfYear });
	}
	facts.push({ figure: "1", text: f.one });
	return facts;
};

import { ageInfo } from "./dates";
import { en, type Dict } from "../i18n/en";
import type { CalendarDate, Person } from "./types";

/** "Anna Wiśniewska" -> "AW", "tomek" -> "T". */
export function initials(name: string): string {
	const words = name.trim().split(/\s+/).filter(Boolean);
	if (words.length === 0) return "?";
	const first = Array.from(words[0])[0] ?? "";
	if (words.length === 1) return first.toUpperCase();
	const last = Array.from(words[words.length - 1])[0] ?? "";
	return (first + last).toUpperCase();
}

export function firstName(name: string): string {
	return name.trim().split(/\s+/)[0] ?? name;
}

/** About how wide the text is, in ems of the bold body font: "Emma" takes more room than "Oliver". */
function widthInEms(text: string): number {
	let width = 0;
	for (const ch of text.normalize("NFD")) {
		// Accents and Hindi vowel signs sit on the letter before them.
		if (/[\u0300-\u036f\u0900-\u0903\u093a-\u094f]/.test(ch)) continue;
		if (/[mwMW]/.test(ch)) width += 0.87;
		else if (/[ijlI .'’-]/.test(ch)) width += 0.26;
		else if (/[frtłJ]/.test(ch)) width += 0.42;
		else if (/[acksvxyz]/.test(ch)) width += 0.56;
		else width += ch === ch.toLowerCase() ? 0.62 : 0.69;
	}
	return width;
}

/** The name on a card in the tree: in full where it fits, otherwise the first name. */
export function cardName(name: string): string {
	const fits = (s: string) => s.length <= 12 && widthInEms(s) <= 6.45;
	if (fits(name)) return name;
	let short = firstName(name);
	if (fits(short)) return short;
	while (short.length > 1 && !fits(short + "…")) short = short.slice(0, -1);
	return short.replace(/-$/, "") + "…";
}

/** "1948 · 78" for the living, "1921 – †1998" for the deceased. */
export function yearsLabel(p: Pick<Person, "birth" | "death">, today: CalendarDate): string {
	if (!p.birth) return p.death ? `† ${p.death.year}` : "";
	if (p.death) return `${p.birth.year} – †${p.death.year}`;
	const info = ageInfo(p.birth, null, today);
	return info ? `${p.birth.year} · ${info.age}` : String(p.birth.year);
}

/** "just now", "yesterday", "2 days ago", "3 weeks ago", "5 months ago", "2 years ago". */
export function relativeTime(iso: string, now: Date = new Date(), L: Dict = en): string {
	const t = Date.parse(iso.replace(" ", "T"));
	if (Number.isNaN(t)) return "";
	const diff = Math.max(0, now.getTime() - t);
	const min = 60_000;
	const hour = 60 * min;
	const day = 24 * hour;
	const T = L.time;
	if (diff < min) return T.justNow;
	if (diff < hour) return T.minutesAgo(Math.floor(diff / min));
	if (diff < day) return T.hoursAgo(Math.floor(diff / hour));
	const days = Math.floor(diff / day);
	if (days === 1) return T.yesterday;
	if (days < 7) return T.daysAgo(days);
	if (days < 30) return T.weeksAgo(Math.floor(days / 7));
	if (days < 365) return T.monthsAgo(Math.floor(days / 30));
	return T.yearsAgo(Math.floor(days / 365));
}

export function plural(n: number, word: string, pluralWord = word + "s"): string {
	return `${n} ${n === 1 ? word : pluralWord}`;
}

/** "in 8 days", "tomorrow", "today" */
export function inDays(n: number, L: Dict = en): string {
	if (n <= 0) return L.time.today;
	if (n === 1) return L.time.tomorrow;
	return L.time.inDays(n);
}

export function capitalize(s: string): string {
	return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

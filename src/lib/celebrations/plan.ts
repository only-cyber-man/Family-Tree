// Who can be celebrated soon. Pure: shared with the mobile app
// (scripts/sync-celebrations.mjs).

import { nextHoliday, type Day, type Holiday } from "./holidays";
import { EXTENDED, holidaysFor, kinOf, type Kin, type KinLink, type Sex } from "./kin";

export type Occasion = "birthday" | Holiday;
export const OCCASIONS: Occasion[] = ["birthday", "mothers_day", "fathers_day", "grandmothers_day", "grandfathers_day", "womens_day", "mens_day", "childrens_day"];

/** Who receives the gift, as the texts are filed. */
export const RELATIONS = [
	"mother", "father", "grandmother", "grandfather", "partner_f", "partner_m", "daughter", "son", "sister", "brother", "granddaughter", "grandson",
	"mother_in_law", "father_in_law", "godmother", "godfather", "goddaughter", "godson", "aunt", "uncle", "niece", "nephew", "cousin_f", "cousin_m",
] as const;
export type Relation = (typeof RELATIONS)[number];

const RELATION: Record<Kin, [Relation, Relation]> = {
	partner: ["partner_f", "partner_m"],
	parent: ["mother", "father"],
	child: ["daughter", "son"],
	sibling: ["sister", "brother"],
	grandparent: ["grandmother", "grandfather"],
	grandchild: ["granddaughter", "grandson"],
	parent_in_law: ["mother_in_law", "father_in_law"],
	godparent: ["godmother", "godfather"],
	godchild: ["goddaughter", "godson"],
	aunt_uncle: ["aunt", "uncle"],
	niece_nephew: ["niece", "nephew"],
	cousin: ["cousin_f", "cousin_m"],
};

export const relationFor = (kin: Kin, gender: Sex): Relation => RELATION[kin][gender === "female" ? 0 : 1];

export interface PlanPerson {
	id: string;
	name: string;
	gender: Sex;
	birth: Day | null;
	dead: boolean;
}

export interface Celebration {
	personId: string;
	name: string;
	relation: Relation;
	occasion: Occasion;
	date: Day;
	daysUntil: number;
	/** Age they turn, on a birthday. */
	turns: number | null;
}

export interface PlanOptions {
	/** ISO country code: decides the dates of the holidays. */
	country: string;
	/** Also aunts, uncles, cousins, nieces and nephews. */
	extended: boolean;
	/** People the user switched off. */
	muted?: string[];
	horizonDays?: number;
}

const time = (d: Day) => {
	const t = new Date(0);
	t.setUTCFullYear(d.year, d.month - 1, d.day);
	return t.getTime();
};
const daysTo = (from: Day, to: Day) => Math.round((time(to) - time(from)) / 86_400_000);
const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
/** 29 February is kept on 28 February in other years, like the app's date list. */
const inYear = (d: Day, year: number): Day => ({ year, month: d.month, day: d.month === 2 && d.day === 29 && !isLeap(year) ? 28 : d.day });

export const isoDay = (d: Day) => `${String(d.year).padStart(4, "0")}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;

/** The nearest day of each occasion for everyone the user may celebrate. */
export const celebrationsFor = (me: string, people: PlanPerson[], links: KinLink[], today: Day, options: PlanOptions): Celebration[] => {
	const horizon = options.horizonDays ?? 366;
	const muted = new Set(options.muted);
	const kin = kinOf(me, links);
	const out: Celebration[] = [];
	for (const p of people) {
		const tie = kin.get(p.id);
		if (!tie || p.dead || muted.has(p.id) || (!options.extended && EXTENDED.includes(tie))) {
			continue;
		}
		const relation = relationFor(tie, p.gender);
		const taken = new Set<string>();
		const add = (occasion: Occasion, date: Day, turns: number | null) => {
			const daysUntil = daysTo(today, date);
			// A birthday that falls on a holiday is a birthday.
			if (daysUntil >= 0 && daysUntil <= horizon && !taken.has(isoDay(date))) {
				taken.add(isoDay(date));
				out.push({ personId: p.id, name: p.name, relation, occasion, date, daysUntil, turns });
			}
		};
		if (p.birth) {
			let date = inYear(p.birth, today.year);
			if (daysTo(today, date) < 0) {
				date = inYear(p.birth, today.year + 1);
			}
			if (date.year > p.birth.year) {
				add("birthday", date, date.year - p.birth.year);
			}
		}
		const ageOn = (d: Day) => {
			if (!p.birth) {
				return null;
			}
			const had = d.month > p.birth.month || (d.month === p.birth.month && d.day >= p.birth.day);
			return d.year - p.birth.year - (had ? 0 : 1);
		};
		// The age is taken on the day itself: next Children's Day they may be 18.
		for (const holiday of ["mothers_day", "fathers_day", "grandmothers_day", "grandfathers_day", "womens_day", "mens_day", "childrens_day"] as const) {
			const date = nextHoliday(holiday, options.country, today);
			if (!date) {
				continue;
			}
			const age = ageOn(date);
			if ((age === null || age >= 0) && holidaysFor(tie, p.gender, age).includes(holiday)) {
				add(holiday, date, null);
			}
		}
	}
	return out.sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name));
};

/** "pl-PL" → "PL"; a bare language falls back to where most of its speakers here live. */
export const countryOf = (languageTag: string | null | undefined): string => {
	const parts = (languageTag ?? "").split(/[-_]/);
	const region = parts.slice(1).find((x) => /^[A-Za-z]{2}$/.test(x));
	const byLanguage: Record<string, string> = { pl: "PL", es: "ES", fr: "FR", de: "DE", pt: "BR", af: "ZA", hi: "IN", en: "GB" };
	return region?.toUpperCase() ?? byLanguage[parts[0].toLowerCase()] ?? "GB";
};

/** Offered in the settings; every other country works too, with the usual dates. */
export const COUNTRIES = "AR AT AU BE BR CA CH CZ DE DK ES FI FR GB HR HU IE IN IT LT MX NL NO NZ PL PT RO SE SK UA US ZA".split(" ");

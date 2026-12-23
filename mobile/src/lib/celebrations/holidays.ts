// When each country celebrates. Pure and dependency-free: this file is shared
// with the mobile app (scripts/sync-celebrations.mjs copies it).

export type Day = { year: number; month: number; day: number };

export type Holiday =
	| "mothers_day"
	| "fathers_day"
	| "grandmothers_day"
	| "grandfathers_day"
	| "womens_day"
	| "mens_day"
	| "childrens_day";

export const HOLIDAYS: Holiday[] = ["mothers_day", "fathers_day", "grandmothers_day", "grandfathers_day", "womens_day", "mens_day", "childrens_day"];

const utc = (year: number, month: number, day: number) => {
	const t = new Date(0);
	t.setUTCFullYear(year, month - 1, day);
	return t;
};
const toDay = (t: Date): Day => ({ year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() });

/** Gregorian Easter Sunday (Meeus/Jones/Butcher). */
export const easter = (year: number): Day => {
	const a = year % 19;
	const b = Math.floor(year / 100);
	const c = year % 100;
	const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
	const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
	const m = Math.floor((a + 11 * h + 22 * l) / 451);
	const n = h + l - 7 * m + 114;
	return { year, month: Math.floor(n / 31), day: (n % 31) + 1 };
};

type Rule = (year: number) => Day;

const fixed = (month: number, day: number): Rule => (year) => ({ year, month, day });
/** nth weekday (0 = Sunday) of a month. */
const nth = (n: number, weekday: number, month: number): Rule => (year) => {
	const first = utc(year, month, 1).getUTCDay();
	return { year, month, day: 1 + ((weekday - first + 7) % 7) + (n - 1) * 7 };
};
const last = (weekday: number, month: number): Rule => (year) => {
	const end = utc(year, month + 1, 0);
	return toDay(utc(year, month, end.getUTCDate() - ((end.getUTCDay() - weekday + 7) % 7)));
};
const fromEaster = (offset: number): Rule => (year) => {
	const e = easter(year);
	return toDay(utc(year, e.month, e.day + offset));
};
/** France: last Sunday of May, moved to the first Sunday of June when that is Pentecost. */
const frenchMothers: Rule = (year) => {
	const day = last(0, 5)(year);
	const pentecost = fromEaster(49)(year);
	return day.month === pentecost.month && day.day === pentecost.day ? nth(1, 0, 6)(year) : day;
};
/** US and Canada: the Sunday after Labor Day (first Monday of September). */
const afterLaborDay: Rule = (year) => ({ year, month: 9, day: nth(1, 1, 9)(year).day + 6 });

const by = (rule: Rule, countries: string) => countries.split(" ").map((c): [string, Rule] => [c, rule]);

const RULES: Record<Holiday, { countries: Map<string, Rule>; other: Rule | null }> = {
	mothers_day: {
		countries: new Map([
			...by(fixed(5, 26), "PL"),
			...by(fromEaster(-21), "GB IE"),
			...by(nth(1, 0, 5), "ES PT HU LT RO AO MZ CV"),
			...by(frenchMothers, "FR"),
			...by(last(0, 5), "SE DO"),
			...by(fixed(5, 10), "MX GT SV"),
			...by(nth(2, 0, 2), "NO"),
			...by(nth(3, 0, 10), "AR"),
		]),
		other: nth(2, 0, 5),
	},
	fathers_day: {
		countries: new Map([
			...by(fixed(6, 23), "PL"),
			...by(fromEaster(39), "DE"),
			...by(nth(2, 0, 6), "AT BE"),
			...by(nth(1, 0, 6), "CH LT"),
			...by(fixed(3, 19), "ES PT IT HR AO MZ CV"),
			...by(nth(2, 0, 8), "BR"),
			...by(nth(1, 0, 9), "AU NZ"),
			...by(nth(2, 0, 11), "SE NO FI EE IS"),
			...by(fixed(6, 5), "DK"),
			...by(nth(2, 0, 5), "RO"),
		]),
		other: nth(3, 0, 6),
	},
	// No worldwide date for grandparents: elsewhere there is simply no reminder.
	grandmothers_day: {
		countries: new Map([
			...by(fixed(1, 21), "PL"),
			...by(nth(1, 0, 3), "FR"),
			...by(afterLaborDay, "US CA"),
			...by(nth(1, 0, 10), "GB IE"),
			...by(fixed(10, 2), "IT"),
			...by(fixed(7, 26), "ES PT BR"),
			...by(nth(2, 0, 10), "DE"),
			...by(fixed(8, 28), "MX"),
		]),
		other: null,
	},
	grandfathers_day: {
		countries: new Map([
			...by(fixed(1, 22), "PL"),
			...by(nth(1, 0, 10), "FR GB IE"),
			...by(afterLaborDay, "US CA"),
			...by(fixed(10, 2), "IT"),
			...by(fixed(7, 26), "ES PT BR"),
			...by(nth(2, 0, 10), "DE"),
			...by(fixed(8, 28), "MX"),
		]),
		other: null,
	},
	womens_day: { countries: new Map(by(fixed(8, 9), "ZA")), other: fixed(3, 8) },
	// Poland: Dzień Chłopaka, the counterpart people really keep.
	mens_day: { countries: new Map([...by(fixed(9, 30), "PL"), ...by(fixed(7, 15), "BR")]), other: fixed(11, 19) },
	childrens_day: {
		countries: new Map([
			...by(fixed(6, 1), "PL DE AT PT CZ SK RO UA LT LV EE BG HR AO MZ CV"),
			...by(nth(2, 0, 6), "US"),
			...by(fixed(10, 12), "BR"),
			...by(fixed(11, 14), "IN"),
			...by(fixed(4, 30), "MX"),
			...by(nth(1, 6, 11), "ZA"),
			...by(nth(3, 0, 8), "AR"),
		]),
		other: fixed(11, 20),
	},
};

/** The day in that year, or null where the country does not keep it. */
export const holidayIn = (holiday: Holiday, country: string, year: number): Day | null => {
	const { countries, other } = RULES[holiday];
	const rule = countries.get(country.toUpperCase()) ?? other;
	return rule ? rule(year) : null;
};

/** The next one on or after `today`. */
export const nextHoliday = (holiday: Holiday, country: string, today: Day): Day | null => {
	const day = holidayIn(holiday, country, today.year);
	if (!day) {
		return null;
	}
	const passed = day.month < today.month || (day.month === today.month && day.day < today.day);
	return passed ? holidayIn(holiday, country, today.year + 1) : day;
};

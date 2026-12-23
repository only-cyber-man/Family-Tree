import { readFileSync } from "fs";
import { join } from "path";
import { easter, holidayIn, nextHoliday, type Holiday } from "../celebrations/holidays";
import { celebrationsFor, countryOf, isoDay, type PlanPerson } from "../celebrations/plan";
import { holidaysFor, kinOf, type KinLink } from "../celebrations/kin";

const iso = (d: { year: number; month: number; day: number } | null) => d && `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
const on = (h: Holiday, c: string, y: number) => iso(holidayIn(h, c, y));
const link = (source: string, name: string, target: string): KinLink => ({ source, name, target });

describe("shared celebration code", () => {
	it.each(["holidays.ts", "kin.ts", "plan.ts"])("%s matches the web copy", (file) => {
		const read = (dir: string) => readFileSync(join(__dirname, dir, file), "utf8");
		expect(read("../celebrations")).toBe(read("../../../../src/lib/celebrations"));
	});
});

describe("holidays", () => {
	it("computes Easter", () => {
		expect([2024, 2025, 2026, 2027, 2038].map((y) => iso(easter(y)))).toEqual(["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28", "2038-04-25"]);
	});

	it("follows each country's own dates", () => {
		expect(on("mothers_day", "PL", 2027)).toBe("2027-05-26");
		expect(on("mothers_day", "US", 2027)).toBe("2027-05-09");
		expect(on("mothers_day", "GB", 2027)).toBe("2027-03-07");
		expect(on("mothers_day", "ES", 2027)).toBe("2027-05-02");
		expect(on("fathers_day", "PL", 2027)).toBe("2027-06-23");
		expect(on("fathers_day", "DE", 2027)).toBe("2027-05-06");
		expect(on("fathers_day", "US", 2027)).toBe("2027-06-20");
		expect(on("fathers_day", "BR", 2027)).toBe("2027-08-08");
		expect(on("grandmothers_day", "PL", 2027)).toBe("2027-01-21");
		expect(on("grandfathers_day", "PL", 2027)).toBe("2027-01-22");
		expect(on("grandmothers_day", "US", 2027)).toBe("2027-09-12");
		expect(on("childrens_day", "PL", 2027)).toBe("2027-06-01");
		expect(on("mens_day", "PL", 2027)).toBe("2027-09-30");
	});

	it("moves French Mother's Day when it meets Pentecost", () => {
		expect(on("mothers_day", "FR", 2023)).toBe("2023-06-04");
		expect(on("mothers_day", "FR", 2026)).toBe("2026-05-31");
	});

	it("stays silent where grandparents have no day", () => {
		expect(on("grandmothers_day", "ZA", 2027)).toBeNull();
	});

	it("rolls over to next year, and keeps today", () => {
		expect(iso(nextHoliday("mothers_day", "PL", { year: 2026, month: 12, day: 23 }))).toBe("2027-05-26");
		expect(iso(nextHoliday("mothers_day", "PL", { year: 2027, month: 5, day: 26 }))).toBe("2027-05-26");
	});
});

describe("kin", () => {
	const links = [
		link("maria", "IS_MOTHER_OF", "anna"),
		link("jan", "IS_FATHER_OF", "anna"),
		link("maria", "IS_MOTHER_OF", "tomasz"),
		link("anna", "IS_MOTHER_OF", "zofia"),
		link("anna", "IS_MOTHER_OF", "kuba"),
		link("piotr", "IS_MARRIED_TO", "anna"),
		link("piotr", "IS_FATHER_OF", "zofia"),
		link("tomasz", "IS_GODPARENT_OF", "zofia"),
		link("ewa", "IS_MARRIED_TO", "tomasz"),
		link("tomasz", "IS_FATHER_OF", "ola"),
		link("adam", "IS_STEPPARENT_OF", "kuba"),
		link("roommate", "LIVES_WITH", "zofia"),
		link("bob", "IS_PARTNER_OF", "zofia"),
	];

	it("names each relative by their closest tie", () => {
		expect(Object.fromEntries(kinOf("zofia", links))).toEqual({
			bob: "partner",
			anna: "parent",
			piotr: "parent",
			kuba: "sibling",
			maria: "grandparent",
			jan: "grandparent",
			tomasz: "godparent",
			ewa: "aunt_uncle",
			ola: "cousin",
		});
	});

	it("sees in-laws, grandchildren and nieces from the other side", () => {
		const piotr = kinOf("piotr", links);
		expect(piotr.get("maria")).toBe("parent_in_law");
		const maria = kinOf("maria", links);
		expect([maria.get("zofia"), maria.get("piotr")]).toEqual(["grandchild", undefined]);
		expect(kinOf("tomasz", links).get("kuba")).toBe("niece_nephew");
	});

	it("does not call a godfather a father", () => {
		expect(kinOf("x", [link("g", "IS_GODFATHER_OF", "x")]).get("g")).toBe("godparent");
	});

	it("survives loops in hand-entered data", () => {
		expect(() => kinOf("a", [link("a", "IS_FATHER_OF", "b"), link("b", "IS_FATHER_OF", "a"), link("a", "IS_FATHER_OF", "a")])).not.toThrow();
	});

	it("picks the holidays that fit", () => {
		expect(holidaysFor("parent", "female", 50)).toEqual(["mothers_day", "womens_day"]);
		expect(holidaysFor("grandparent", "male", 80)).toEqual(["grandfathers_day", "mens_day"]);
		expect(holidaysFor("child", "male", 8)).toEqual(["childrens_day"]);
		expect(holidaysFor("grandchild", "female", 30)).toEqual([]);
		expect(holidaysFor("parent_in_law", "male", 60)).toEqual(["fathers_day"]);
	});
});

describe("celebrationsFor", () => {
	const person = (id: string, gender: "male" | "female", birth: [number, number, number] | null, dead = false): PlanPerson => ({
		id,
		name: id,
		gender,
		birth: birth && { year: birth[0], month: birth[1], day: birth[2] },
		dead,
	});
	const people = [
		person("me", "male", [1990, 1, 1]),
		person("mum", "female", [1960, 5, 26]),
		person("dad", "male", [1958, 2, 29], false),
		person("gran", "female", [1930, 4, 4], true),
		person("kid", "female", [2010, 6, 1]),
		person("aunt", "female", [1965, 7, 7]),
		person("grandpa", "male", null),
	];
	const links = [
		link("mum", "IS_MOTHER_OF", "me"),
		link("dad", "IS_FATHER_OF", "me"),
		link("gran", "IS_MOTHER_OF", "mum"),
		link("gran", "IS_MOTHER_OF", "aunt"),
		link("grandpa", "IS_FATHER_OF", "mum"),
		link("me", "IS_FATHER_OF", "kid"),
	];
	const today = { year: 2027, month: 1, day: 10 };
	const plan = (o = {}) => celebrationsFor("me", people, links, today, { country: "PL", extended: false, ...o });
	const of = (id: string, o = {}) => plan(o).filter((c) => c.personId === id).map((c) => `${c.occasion} ${isoDay(c.date)}`);

	it("lists every occasion once, nearest first", () => {
		// Her birthday is Mother's Day in Poland: one event, the birthday.
		expect(of("mum")).toEqual(["womens_day 2027-03-08", "birthday 2027-05-26"]);
		expect(of("mum", { country: "US" })).toEqual(["womens_day 2027-03-08", "mothers_day 2027-05-09", "birthday 2027-05-26"]);
		const days = plan().map((c) => c.daysUntil);
		expect(days).toEqual([...days].sort((a, b) => a - b));
	});
	it("keeps 29 February on the 28th", () => expect(of("dad")[0]).toBe("birthday 2027-02-28"));
	it("leaves out the dead, the user and muted people", () => {
		expect(of("gran")).toEqual([]);
		expect(of("me")).toEqual([]);
		expect(of("mum", { muted: ["mum"] })).toEqual([]);
	});
	it("needs the switch for aunts", () => {
		expect(of("aunt")).toEqual([]);
		expect(of("aunt", { extended: true })).toEqual(["birthday 2027-07-07"]);
	});
	it("works without a birth date", () => expect(of("grandpa")).toEqual(["grandfathers_day 2027-01-22", "mens_day 2027-09-30"]));
	it("uses the age on the day", () => expect(of("kid")).toEqual(["birthday 2027-06-01"]));
	it("reads the country", () => {
		expect([countryOf("pl-PL"), countryOf("en-Latn-US"), countryOf("pt"), countryOf(null)]).toEqual(["PL", "US", "BR", "GB"]);
	});
});

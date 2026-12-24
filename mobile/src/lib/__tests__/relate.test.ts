import { readFileSync } from "fs";
import { join } from "path";
import { candidatesFor, CHILD_OF, choicesFor, linksFor, readFamily, SIBLING_OF, suggestionsFor, whyNot, type RelLink, type RelPerson } from "../relate";
import { hiddenText, relateWords } from "../relateWords";

const TYPES = ["IS_FATHER_OF", "IS_MOTHER_OF", "IS_MARRIED_TO", "LIVES_WITH", "IS_PARTNER_OF", "IS_ENGAGED_TO", "IS_GODPARENT_OF", "IS_FRIEND_OF", "IS_STEPPARENT_OF"];
const today = { year: 2026, month: 12, day: 24 };
const day = (s?: string) => (s ? { year: +s.slice(0, 4), month: +s.slice(5, 7) || 1, day: +s.slice(8, 10) || 1 } : null);
const p = (id: string, gender: "male" | "female", birth?: string, death?: string, name = id): RelPerson => ({ id, name, gender, birth: day(birth), death: day(death) });
const l = (source: string, name: string, target: string): RelLink => ({ source, name, target });
const F = "IS_FATHER_OF";
const M = "IS_MOTHER_OF";
const W = "IS_MARRIED_TO";

const people = [
	p("opa", "male", "1940"),
	p("jan", "male", "1965"),
	p("ewa", "female", "1967"),
	p("anna", "female", "1992"),
	p("piotr", "male", "1995"),
	p("adam", "male", "1990"),
	p("kid", "female", "2020"),
];
const byId = Object.fromEntries(people.map((x) => [x.id, x]));
const base = [l("opa", F, "jan"), l("jan", F, "anna"), l("ewa", M, "anna"), l("jan", W, "ewa"), l("jan", F, "piotr")];
const fam = (links = base, extra: RelPerson[] = []) => readFamily([...people, ...extra], links, today);
const why = (a: string, c: string, b: string, f = fam()) => whyNot(f, f.byId.get(a)!, c, f.byId.get(b)!);

it.each(["relate.ts", "relateWords.ts"])("%s matches the web copy", (file) => {
	const read = (dir: string) => readFileSync(join(__dirname, dir, file), "utf8");
	expect(read("..")).toBe(read("../../../../src/lib"));
});

describe("parents", () => {
	it("keeps fathers male and mothers female", () => {
		expect(why("ewa", F, "piotr")).toBe("gender");
		expect(why("opa", M, "kid")).toBe("gender");
		expect(why("ewa", M, "piotr")).toBeNull();
		expect(choicesFor(fam(), byId.ewa, TYPES)).not.toContain(F);
		expect(choicesFor(fam(), byId.jan, TYPES)).not.toContain(M);
	});

	it("needs a parent to be old enough", () => {
		expect(why("kid", M, "ewa")).toBe("dates");
		expect(why("adam", F, "anna")).toBe("dates");
		expect(why("adam", F, "kid")).toBeNull();
		const f = fam([], [p("a", "male", "2000-06-15"), p("b", "male", "2012-06-14"), p("c", "male", "2012-06-16")]);
		expect(why("a", F, "b", f)).toBe("dates");
		expect(why("a", F, "c", f)).toBeNull();
	});

	it("needs a parent of the same era", () => {
		const f = fam([], [p("w", "female", "1800"), p("m", "male", "1800"), p("late", "male", "1890"), p("later", "male", "1950")]);
		expect(why("w", M, "late", f)).toBe("dates");
		expect(why("m", F, "late", f)).toBeNull();
		expect(why("m", F, "later", f)).toBe("dates");
	});

	it("lets a father, not a mother, die before the birth", () => {
		const f = fam([], [p("m", "female", "1900", "1930-01-10"), p("d", "male", "1900", "1930-01-10"), p("x", "male", "1930-08-01"), p("same", "male", "1930-01-10"), p("late", "male", "1932")]);
		expect(why("m", M, "x", f)).toBe("dates");
		expect(why("m", M, "same", f)).toBeNull();
		expect(why("d", F, "x", f)).toBeNull();
		expect(why("d", F, "late", f)).toBe("dates");
	});

	it("allows one father and one mother, and no circles", () => {
		expect(why("adam", F, "anna", fam(base, []))).toBe("dates");
		expect(why("old", F, "anna", fam(base, [p("old", "male", "1950")]))).toBe("taken");
		expect(why("opa", F, "jan")).toBe("duplicate");
		expect(why("opa", F, "anna")).toBe("family");
	});

	it("keeps people without dates in the list", () => {
		const f = fam(base, [p("nodate", "female")]);
		expect(why("nodate", M, "piotr", f)).toBeNull();
	});
});

describe("child of", () => {
	it("is saved as the parent's relationship", () => {
		expect(linksFor(fam(), byId.piotr, CHILD_OF, byId.ewa)).toEqual([{ source: "ewa", target: "piotr", name: M }]);
		expect(linksFor(fam([]), byId.piotr, CHILD_OF, byId.jan)).toEqual([{ source: "jan", target: "piotr", name: F }]);
	});

	it("disappears once both parents are known", () => {
		expect(choicesFor(fam(), byId.anna, TYPES)).not.toContain(CHILD_OF);
		expect(choicesFor(fam(), byId.piotr, TYPES)).toContain(CHILD_OF);
	});
});

describe("sibling of", () => {
	it("passes on the parents only one of them has, both ways", () => {
		const f = fam([l("jan", F, "anna"), l("ewa", M, "piotr")]);
		expect(linksFor(f, byId.piotr, SIBLING_OF, byId.anna)).toEqual([
			{ source: "jan", target: "piotr", name: F },
			{ source: "ewa", target: "anna", name: M },
		]);
	});

	it("knows full, half and impossible siblings", () => {
		expect(linksFor(fam(), byId.piotr, SIBLING_OF, byId.anna)).toEqual([{ source: "ewa", target: "piotr", name: M }]);
		expect(why("piotr", SIBLING_OF, "anna", fam([...base, l("ewa", M, "piotr")]))).toBe("duplicate");
		expect(why("jan", SIBLING_OF, "anna")).toBe("family");
		expect(why("anna", SIBLING_OF, "x", fam([...base, l("pa", F, "x"), l("ma", M, "x")], [p("x", "male", "1991"), p("pa", "male", "1960"), p("ma", "female", "1960")]))).toBe("taken");
		// The shared parent would be too young.
		expect(why("anna", SIBLING_OF, "opa")).toBe("family");
		expect(why("anna", SIBLING_OF, "aunt", fam(base, [p("aunt", "female", "1950")]))).toBe("dates");
	});

	it("saves nothing while neither has a parent", () => {
		expect(why("anna", SIBLING_OF, "piotr", fam([]))).toBeNull();
		expect(linksFor(fam([]), byId.anna, SIBLING_OF, byId.piotr)).toEqual([]);
	});
});

describe("partners and others", () => {
	it("never offers close relatives, children or people of another century", () => {
		const f = fam(base, [p("past", "male", "1800", "1850")]);
		expect(why("anna", W, "piotr", f)).toBe("family");
		expect(why("opa", W, "anna", f)).toBe("family");
		expect(why("adam", W, "kid", f)).toBe("dates");
		expect(why("anna", W, "past", f)).toBe("dates");
		expect(why("anna", W, "adam", f)).toBeNull();
	});

	it("lets the engaged marry but not the other way round", () => {
		expect(why("anna", W, "adam", fam([...base, l("adam", "IS_ENGAGED_TO", "anna")]))).toBeNull();
		expect(why("ewa", "IS_ENGAGED_TO", "jan")).toBe("duplicate");
		expect(why("ewa", W, "jan")).toBe("duplicate");
	});

	it("offers a small child only what a child can be", () => {
		expect(choicesFor(fam(), byId.kid, TYPES)).toEqual([CHILD_OF, SIBLING_OF, "LIVES_WITH", "IS_FRIEND_OF"]);
	});

	it("lets a child live with a parent and wants godparents older", () => {
		expect(why("anna", "LIVES_WITH", "jan")).toBeNull();
		expect(why("kid", "IS_GODPARENT_OF", "anna")).toBe("dates");
		expect(why("adam", "IS_GODPARENT_OF", "kid")).toBeNull();
		expect(why("jan", "IS_GODPARENT_OF", "anna")).toBe("family");
	});
});

describe("candidates", () => {
	it("puts the likely ones first", () => {
		const f = fam(base, [p("other", "female", "1966")]);
		expect(candidatesFor(f, byId.piotr, CHILD_OF).people.map((x) => x.id)[0]).toBe("ewa");
		expect(candidatesFor(fam([l("jan", F, "anna"), l("ewa", M, "anna")]), byId.jan, W).people[0].id).toBe("ewa");
		const names = [p("k", "female", "1990", undefined, "Zofia Kowalska"), p("n", "female", "1990", undefined, "Alicja Nowak"), p("me", "male", "1992", undefined, "Jan Kowalski")];
		expect(candidatesFor(readFamily(names, [], today), names[2], SIBLING_OF).people[0].id).toBe("k");
	});

	it("explains who is left out", () => {
		const { hidden } = candidatesFor(fam(base, [p("old", "male", "1950", undefined, "Olek")]), byId.piotr, CHILD_OF);
		const old = hidden.find((h) => h.person.id === "old")!;
		expect(hiddenText(relateWords.en, CHILD_OF, old.person, old.reason)).toBe("Olek: there is already a father");
	});
});

describe("suggestions", () => {
	it("finds the missing parent through a sibling", () => {
		expect(suggestionsFor(fam(), "piotr", TYPES)).toEqual([{ source: "ewa", target: "piotr", name: M, why: "siblings", via: "anna" }]);
		expect(suggestionsFor(fam(), "ewa", TYPES)).toHaveLength(1);
		expect(suggestionsFor(fam(), "adam", TYPES)).toEqual([]);
		expect(suggestionsFor(fam(), null, TYPES)).toHaveLength(1);
	});

	it("finds it through a marriage", () => {
		expect(suggestionsFor(fam([l("jan", F, "piotr"), l("ewa", W, "jan")]), "piotr", TYPES)).toEqual([{ source: "ewa", target: "piotr", name: M, why: "couple", via: "jan" }]);
	});

	it("offers to marry parents who share a child", () => {
		expect(suggestionsFor(fam([l("jan", F, "anna"), l("ewa", M, "anna")]), "jan", TYPES)).toEqual([{ source: "jan", target: "ewa", name: W, why: "child", via: "anna" }]);
	});

	it("skips step-parents and impossible dates", () => {
		expect(suggestionsFor(fam([l("jan", F, "piotr"), l("ewa", W, "jan"), l("ewa", "IS_STEPPARENT_OF", "piotr")]), "piotr", TYPES)).toEqual([]);
		expect(suggestionsFor(fam([l("jan", F, "piotr"), l("anna", W, "jan")]), "piotr", TYPES)).toEqual([]);
	});
});

it("handles a large tree quickly", () => {
	const many = Array.from({ length: 1500 }, (_, i) => p(`n${i}`, i % 2 ? "female" : "male", String(1700 + Math.floor(i / 5)).padStart(4, "0")));
	const links = many.slice(300).map((x, i) => l(many[i].id, i % 2 ? M : F, x.id));
	const f = readFamily(many, links, today);
	const start = Date.now();
	for (const c of choicesFor(f, many[900], TYPES)) candidatesFor(f, many[900], c);
	suggestionsFor(f, null, TYPES);
	expect(Date.now() - start).toBeLessThan(1500);
});

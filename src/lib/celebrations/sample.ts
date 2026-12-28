import type { Gift, Occasion, Relation } from "./types";

// Made-up people for the development sample at /celebrate/sample.

const WOMEN = /mother|_f$|daughter|sister|niece|^aunt/;
const BIRTH: Partial<Record<Relation, string>> = {
	grandmother: "1951-10-03", grandfather: "1949-02-11", mother: "1976-05-22", father: "1974-11-30", daughter: "2012-06-08", son: "2009-12-19",
	granddaughter: "2018-03-14", grandson: "2015-08-27", niece: "2011-01-09", nephew: "2013-07-01", goddaughter: "2016-04-18", godson: "2014-10-23",
};
const DATE: Record<Occasion, string> = {
	birthday: "", mothers_day: "2027-05-26", fathers_day: "2027-06-23", grandmothers_day: "2027-01-21", grandfathers_day: "2027-01-22",
	womens_day: "2027-03-08", mens_day: "2027-09-30", childrens_day: "2027-06-01",
};

/** Names from the address, for store pictures in every language: ?to=…&from=…&birth=…&date=…&children=A,B&grandchildren=C */
export type SampleNames = Partial<Record<"to" | "from" | "birth" | "date" | "children" | "grandchildren", string>>;
const below = (names?: string) => (names ? names.split(",").map((name) => ({ name, parent: 0 })) : []);

export const sampleBasis = (relation: Relation, occasion: Occasion, names: SampleNames = {}) => {
	const woman = WOMEN.test(relation);
	const birth = names.birth || (BIRTH[relation] ?? "1988-09-12");
	const senior = Number(birth.slice(0, 4)) < 1980;
	return {
		tree: "",
		person: "",
		relation,
		occasion,
		date: names.date || DATE[occasion] || `2027${birth.slice(4)}`,
		to: { name: names.to || (woman ? "Maria Kowalska" : "Tomasz Kowalski"), gender: woman ? ("female" as const) : ("male" as const), birth },
		from: { name: names.from || "Zofia Wiśniewska", gender: "female" as const },
		descendants: names.children ? [below(names.children), below(names.grandchildren)] : senior ? [[{ name: "Anna", parent: 0 }, { name: "Piotr", parent: 0 }], [{ name: "Zofia", parent: 0 }, { name: "Kuba", parent: 0 }]] : [],
	};
};

const KEY = "ft-gift-sample";

export const saveGift = (gift: Gift): string => {
	localStorage.setItem(KEY, JSON.stringify(gift));
	return "1";
};

export const loadGift = (_id: string): Gift | null => {
	try {
		return JSON.parse(localStorage.getItem(KEY) ?? "null");
	} catch {
		return null;
	}
};

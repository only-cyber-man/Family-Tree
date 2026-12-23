// Who a person is to the user, and what they can be congratulated on. Pure and
// dependency-free: shared with the mobile app (scripts/sync-celebrations.mjs).

import type { Holiday } from "./holidays";

export type Sex = "male" | "female";

export type Kin =
	| "partner"
	| "parent"
	| "child"
	| "sibling"
	| "grandparent"
	| "grandchild"
	| "parent_in_law"
	| "godparent"
	| "godchild"
	| "aunt_uncle"
	| "niece_nephew"
	| "cousin";

export const CLOSE: Kin[] = ["partner", "parent", "child", "sibling", "grandparent", "grandchild", "parent_in_law", "godparent", "godchild"];
export const EXTENDED: Kin[] = ["aunt_uncle", "niece_nephew", "cousin"];

export interface KinPerson {
	id: string;
	gender: Sex;
	/** Has a death date. */
	dead: boolean;
}

/** One relationship record with its type name, e.g. IS_MOTHER_OF. */
export interface KinLink {
	source: string;
	target: string;
	name: string;
}

type Graph = Record<"parents" | "children" | "partners" | "spouses" | "siblings" | "godparents" | "godchildren", Map<string, Set<string>>>;

const put = (map: Map<string, Set<string>>, key: string, value: string) => {
	if (key === value) {
		return;
	}
	const set = map.get(key) ?? new Set<string>();
	set.add(value);
	map.set(key, set);
};

const read = (links: KinLink[]): Graph => {
	const g: Graph = { parents: new Map(), children: new Map(), partners: new Map(), spouses: new Map(), siblings: new Map(), godparents: new Map(), godchildren: new Map() };
	const parent = (p: string, c: string) => {
		put(g.parents, c, p);
		put(g.children, p, c);
	};
	for (const { source, target, name } of links) {
		const n = name.toUpperCase();
		// Checked before parents: IS_GODFATHER_OF also ends in FATHER_OF.
		if (/GOD(MOTHER|FATHER|PARENT)_OF$/.test(n)) {
			put(g.godparents, target, source);
			put(g.godchildren, source, target);
		} else if (/GOD(SON|DAUGHTER|CHILD)_OF$/.test(n)) {
			put(g.godparents, source, target);
			put(g.godchildren, target, source);
		} else if (/STEP|FOSTER|IN_LAW|EX_|DIVORCED/.test(n)) {
			// Too delicate to guess what these people call each other.
		} else if (/(MOTHER|FATHER|PARENT)_OF$/.test(n) && !/GRAND/.test(n)) {
			parent(source, target);
		} else if (/(SON|DAUGHTER|CHILD)_OF$/.test(n) && !/GRAND/.test(n)) {
			parent(target, source);
		} else if (/MARRIED|SPOUSE|WIFE|HUSBAND/.test(n)) {
			for (const map of [g.spouses, g.partners]) {
				put(map, source, target);
				put(map, target, source);
			}
		} else if (/PARTNER|ENGAGED/.test(n)) {
			// LIVES_WITH is left out on purpose: flatmates and relatives use it too.
			put(g.partners, source, target);
			put(g.partners, target, source);
		} else if (/SIBLING|BROTHER|SISTER/.test(n)) {
			put(g.siblings, source, target);
			put(g.siblings, target, source);
		}
	}
	return g;
};

/** Children by parent, from the same links. */
export const childrenOf = (links: KinLink[]): Map<string, Set<string>> => read(links).children;

/** Everyone we have words for, by their closest tie to `me`. */
export const kinOf = (me: string, links: KinLink[]): Map<string, Kin> => {
	const g = read(links);
	const of = (map: Map<string, Set<string>>, ids: Iterable<string>) => {
		const out = new Set<string>();
		for (const id of Array.from(ids)) {
			map.get(id)?.forEach((x) => out.add(x));
		}
		return out;
	};
	const siblingsOf = (ids: Iterable<string>) => {
		const list = Array.from(ids);
		const out = of(g.siblings, list);
		of(g.children, of(g.parents, list)).forEach((x) => out.add(x));
		list.forEach((x) => out.delete(x));
		return out;
	};
	const self = [me];
	const partners = of(g.partners, self);
	const parents = of(g.parents, self);
	const children = of(g.children, self);
	const siblings = siblingsOf(self);
	const auntsUncles = siblingsOf(parents);
	const out = new Map<string, Kin>();
	const add = (ids: Set<string>, kin: Kin) =>
		ids.forEach((id) => {
			if (id !== me && !out.has(id)) {
				out.set(id, kin);
			}
		});
	// Closest first: the first tie found wins.
	add(partners, "partner");
	add(parents, "parent");
	add(children, "child");
	add(siblings, "sibling");
	add(of(g.parents, parents), "grandparent");
	add(of(g.children, children), "grandchild");
	add(of(g.parents, of(g.spouses, self)), "parent_in_law");
	add(of(g.godparents, self), "godparent");
	add(of(g.godchildren, self), "godchild");
	add(auntsUncles, "aunt_uncle");
	add(of(g.spouses, auntsUncles), "aunt_uncle");
	add(of(g.children, siblings), "niece_nephew");
	add(of(g.children, auntsUncles), "cousin");
	return out;
};

/** Holidays on which this relative is congratulated by the user. */
export const holidaysFor = (kin: Kin, gender: Sex, age: number | null): Holiday[] => {
	const out: Holiday[] = [];
	const woman = gender === "female";
	const grown = age === null || age >= 18;
	if (kin === "parent" || kin === "parent_in_law") {
		out.push(woman ? "mothers_day" : "fathers_day");
	}
	if (kin === "grandparent") {
		out.push(woman ? "grandmothers_day" : "grandfathers_day");
	}
	// Your own child at any age; other people's children while they are children.
	if (kin === "child" || ((kin === "grandchild" || kin === "godchild") && age !== null && age < 18)) {
		out.push("childrens_day");
	}
	if (grown && (kin === "partner" || kin === "parent" || kin === "sibling" || kin === "child" || kin === "grandparent")) {
		out.push(woman ? "womens_day" : "mens_day");
	}
	return out;
};

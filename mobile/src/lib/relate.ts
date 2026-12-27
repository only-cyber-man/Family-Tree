// Which relationships are possible between two people, who is most likely meant,
// and which relationships already follow from the tree. Pure and
// dependency-free: shared with the mobile app (scripts/sync-celebrations.mjs).

export type Sex = "male" | "female";

/** A calendar day; only what is needed to compare two of them. */
export interface Day {
	year: number;
	/** 1-12 */
	month: number;
	day: number;
}

export interface RelPerson {
	id: string;
	name: string;
	gender: Sex;
	birth: Day | null;
	death: Day | null;
}

/** One relationship record with its type name, e.g. IS_MOTHER_OF. */
export interface RelLink {
	source: string;
	target: string;
	name: string;
}

/**
 * What the user picks, always read from the first person: a type name from the
 * database, or one of the two that are saved as something else. CHILD_OF is
 * saved as the other person's IS_FATHER_OF / IS_MOTHER_OF, SIBLING_OF as the
 * parents the two share.
 */
export type Choice = string;
export const CHILD_OF = "CHILD_OF";
export const SIBLING_OF = "SIBLING_OF";

const FATHER = "IS_FATHER_OF";
const MOTHER = "IS_MOTHER_OF";
const MARRIED = "IS_MARRIED_TO";
const DIVORCED = "IS_DIVORCED_TO";
const COUPLE = [MARRIED, "IS_ENGAGED_TO", "IS_PARTNER_OF"];
/** Couples and former couples: rules out blood relations. */
const EVER_COUPLE = [...COUPLE, DIVORCED];
const TOGETHER = [...COUPLE, "LIVES_WITH"];

/** The order they are offered in. */
const ORDER = [CHILD_OF, FATHER, MOTHER, MARRIED, SIBLING_OF, "IS_PARTNER_OF", "IS_ENGAGED_TO", DIVORCED, "LIVES_WITH", "IS_FATHER_IN_LAW_TO", "IS_MOTHER_IN_LAW_TO", "IS_STEPPARENT_OF", "IS_GODPARENT_OF", "IS_CLOSE_FRIEND_TO", "IS_FRIEND_OF", "ROOMATE_WITH"];

const isInLaw = (choice: Choice) => /(FATHER|MOTHER|PARENT)_IN_LAW_(TO|OF)$/.test(choice);

/** Types are data, so whose they are is read from the name: IS_FATHER_IN_LAW_TO is a man's. */
const genderOf = (choice: Choice): Sex | null =>
	/(FATHER|HUSBAND|BROTHER|UNCLE|NEPHEW|SON)(_|$)/.test(choice) ? "male" : /(MOTHER|WIFE|SISTER|AUNT|NIECE|DAUGHTER)(_|$)/.test(choice) ? "female" : null;

/** The youngest a parent can be, in years. */
export const MIN_PARENT_AGE = 12;
/** The oldest, generously: records are 74 for mothers and 96 for fathers. */
const MAX_PARENT_AGE: Record<Slot, number> = { mother: 75, father: 100 };
/** The youngest someone can be to have a partner, a stepchild or a godchild, in years. */
const MIN_ADULT_AGE = 14;

/**
 * Why a relationship is not possible:
 * same      - the same person twice
 * duplicate - already in the tree
 * dates     - the birth or death dates rule it out
 * taken     - the child already has a father (or mother)
 * family    - they are already related in a way that rules it out
 * spouse    - an in-law who cannot be a parent of the spouse in the tree
 * gender    - a woman as a father, a man as a mother-in-law
 */
export type Reason = "same" | "duplicate" | "dates" | "taken" | "family" | "spouse" | "gender";

type Slot = "father" | "mother";
const slotOf = (p: RelPerson): Slot => (p.gender === "male" ? "father" : "mother");
const parentType = (p: RelPerson) => (p.gender === "male" ? FATHER : MOTHER);

export interface Family {
	people: RelPerson[];
	byId: Map<string, RelPerson>;
	links: RelLink[];
	parents: Map<string, Map<string, Slot>>;
	children: Map<string, Set<string>>;
	/** Couples today, without the divorced. */
	couples: Map<string, Set<string>>;
	/** Everyone who is or was a couple. */
	everCouples: Map<string, Set<string>>;
	today: Day;
}

export const readFamily = (people: RelPerson[], links: RelLink[], today: Day): Family => {
	const f: Family = { people, byId: new Map(people.map((p) => [p.id, p])), links, parents: new Map(), children: new Map(), couples: new Map(), everCouples: new Map(), today };
	const add = (map: Map<string, Set<string>>, key: string, value: string) => map.set(key, (map.get(key) ?? new Set<string>()).add(value));
	const divorced = new Set(links.filter((l) => l.name === DIVORCED).flatMap((l) => [`${l.source}|${l.target}`, `${l.target}|${l.source}`]));
	for (const { source, target, name } of links) {
		if (name === FATHER || name === MOTHER) {
			f.parents.set(target, (f.parents.get(target) ?? new Map<string, Slot>()).set(source, name === FATHER ? "father" : "mother"));
			add(f.children, source, target);
		} else if (TOGETHER.includes(name)) {
			// LIVES_WITH is a couple only when it can be one; a child can live with a parent.
			if (!divorced.has(`${source}|${target}`)) {
				add(f.couples, source, target);
				add(f.couples, target, source);
			}
		}
		if (EVER_COUPLE.includes(name)) {
			add(f.everCouples, source, target);
			add(f.everCouples, target, source);
		}
	}
	return f;
};

/** The same family with a few more relationships. */
export const withLinks = (f: Family, more: RelLink[]): Family => readFamily(f.people, [...f.links, ...more], f.today);

const parentIds = (f: Family, id: string) => Array.from(f.parents.get(id)?.keys() ?? []);
const childIds = (f: Family, id: string) => Array.from(f.children.get(id) ?? []);
const parentIn = (f: Family, id: string, slot: Slot) => {
	for (const [parent, s] of Array.from(f.parents.get(id) ?? [])) {
		if (s === slot) {
			return parent;
		}
	}
	return undefined;
};

/** True when `top` is a parent, grandparent, … of `id`. */
const isAncestor = (f: Family, top: string, id: string): boolean => {
	const seen = new Set<string>();
	const queue = parentIds(f, id);
	while (queue.length) {
		const next = queue.pop()!;
		if (next === top) {
			return true;
		}
		if (!seen.has(next)) {
			seen.add(next);
			queue.push(...parentIds(f, next));
		}
	}
	return false;
};

const directLine = (f: Family, a: string, b: string) => isAncestor(f, a, b) || isAncestor(f, b, a);
const shareParent = (f: Family, a: string, b: string) => parentIds(f, a).some((p) => f.parents.get(b)?.has(p));
const linked = (f: Family, a: string, b: string, names: string[]) =>
	f.links.some((l) => names.includes(l.name) && ((l.source === a && l.target === b) || (l.source === b && l.target === a)));

/** Days as a decimal year; close enough for ages, exact for ordering. */
const at = (d: Day) => d.year + (d.month - 1) / 12 + (d.day - 1) / 372;
/** Years from the first birth to the second; null when either is unknown. */
const gap = (older: RelPerson, younger: RelPerson) => (older.birth && younger.birth ? at(younger.birth) - at(older.birth) : null);

/** False only when the dates prove they never lived at the same time. */
const livedTogether = (a: RelPerson, b: RelPerson) =>
	!((a.death && b.birth && at(a.death) < at(b.birth)) || (b.death && a.birth && at(b.death) < at(a.birth)));

const isCouple = (f: Family, a: string, b: string) => linked(f, a, b, COUPLE) && !linked(f, a, b, [DIVORCED]);

const oldEnough = (f: Family, p: RelPerson) => !p.birth || at(p.death ?? f.today) - at(p.birth) >= MIN_ADULT_AGE;

const datesAllowParent = (parent: RelPerson, child: RelPerson) => {
	const years = gap(parent, child);
	if (years !== null && (years < MIN_PARENT_AGE || years > MAX_PARENT_AGE[slotOf(parent)])) {
		return false;
	}
	if (parent.death && child.birth) {
		// A father can die during the pregnancy, a mother cannot. A day of slack for birth and death dates on one day.
		return at(child.birth) - at(parent.death) <= (parent.gender === "male" ? 0.85 : 0.003);
	}
	return true;
};

const whyNotParent = (f: Family, parent: RelPerson, child: RelPerson): Reason | null => {
	if (parent.id === child.id) {
		return "same";
	}
	if (f.parents.get(child.id)?.has(parent.id)) {
		return "duplicate";
	}
	if (!datesAllowParent(parent, child)) {
		return "dates";
	}
	if (
		directLine(f, parent.id, child.id) ||
		shareParent(f, parent.id, child.id) ||
		linked(f, parent.id, child.id, [...EVER_COUPLE, "IS_STEPPARENT_OF", "IS_GODPARENT_OF", "IS_FATHER_IN_LAW_TO", "IS_MOTHER_IN_LAW_TO"])
	) {
		return "family";
	}
	return parentIn(f, child.id, slotOf(parent)) ? "taken" : null;
};

export interface NewLink {
	source: string;
	target: string;
	name: string;
}

/**
 * The parent links that make two people siblings: each gets the parents only
 * the other one has. Null when they cannot be siblings; an empty list when
 * neither has a parent in the tree yet.
 */
const siblingLinks = (f: Family, a: RelPerson, b: RelPerson): NewLink[] | Reason => {
	if (a.id === b.id) {
		return "same";
	}
	if (directLine(f, a.id, b.id) || linked(f, a.id, b.id, [...EVER_COUPLE, "IS_STEPPARENT_OF", "IS_FATHER_IN_LAW_TO", "IS_MOTHER_IN_LAW_TO"])) {
		return "family";
	}
	const links: NewLink[] = [];
	let shared = false;
	let blocked: Reason | null = null;
	for (const slot of ["father", "mother"] as Slot[]) {
		const pa = parentIn(f, a.id, slot);
		const pb = parentIn(f, b.id, slot);
		if (pa && pb) {
			shared = shared || pa === pb;
			blocked = pa === pb ? blocked : blocked ?? "taken";
			continue;
		}
		const parent = f.byId.get(pa ?? pb ?? "");
		if (!parent) {
			continue;
		}
		const child = pa ? b : a;
		const why = whyNotParent(f, parent, child);
		if (!why) {
			links.push({ source: parent.id, target: child.id, name: slot === "father" ? FATHER : MOTHER });
		} else {
			blocked = blocked ?? why;
		}
	}
	if (links.length) {
		return links;
	}
	return shared ? "duplicate" : blocked ?? [];
};

/** A parent-in-law is a parent of the husband or wife, when that one is in the tree. */
const whyNotInLaw = (f: Family, from: RelPerson, to: RelPerson): Reason | null => {
	const age = from.birth ? at(from.death ?? f.today) - at(from.birth) : null;
	// Old enough to have a child who is old enough to have a partner.
	if ((age !== null && age < MIN_PARENT_AGE + MIN_ADULT_AGE) || !oldEnough(f, to)) {
		return "dates";
	}
	const already = f.links.some((l) => l.source === to.id && l.target === from.id && isInLaw(l.name));
	if (already || directLine(f, from.id, to.id) || shareParent(f, from.id, to.id) || linked(f, from.id, to.id, [...EVER_COUPLE, "IS_STEPPARENT_OF"])) {
		return "family";
	}
	const spouses = Array.from(f.everCouples.get(to.id) ?? []).flatMap((id) => f.byId.get(id) ?? []);
	const possible = spouses.some((s) => {
		const why = whyNotParent(f, from, s);
		// A parent-in-law record with the spouse's own parent is what we want.
		return why === null || why === "duplicate";
	});
	return spouses.length === 0 || possible ? null : "spouse";
};

/** Null when `from` can be `choice` to `to`; otherwise why not. */
export const whyNot = (f: Family, from: RelPerson, choice: Choice, to: RelPerson): Reason | null => {
	if (from.id === to.id) {
		return "same";
	}
	if (choice === CHILD_OF) {
		return whyNotParent(f, to, from);
	}
	if (choice === SIBLING_OF) {
		const links = siblingLinks(f, from, to);
		return typeof links === "string" ? links : null;
	}
	if (choice === FATHER || choice === MOTHER) {
		return choice === parentType(from) ? whyNotParent(f, from, to) : "gender";
	}
	const only = genderOf(choice);
	if (only && only !== from.gender) {
		return "gender";
	}
	if (linked(f, from.id, to.id, [choice])) {
		return "duplicate";
	}
	if (isInLaw(choice)) {
		return whyNotInLaw(f, from, to);
	}
	if (!livedTogether(from, to)) {
		return "dates";
	}
	if (EVER_COUPLE.includes(choice)) {
		if (directLine(f, from.id, to.id) || shareParent(f, from.id, to.id)) {
			return "family";
		}
		// Partners get engaged, the engaged marry; a married couple does not go back, but can divorce.
		if (choice !== MARRIED && choice !== DIVORCED && linked(f, from.id, to.id, [MARRIED])) {
			return "duplicate";
		}
		return oldEnough(f, from) && oldEnough(f, to) ? null : "dates";
	}
	if ((choice === "IS_STEPPARENT_OF" || choice === "IS_GODPARENT_OF") && !oldEnough(f, from)) {
		return "dates";
	}
	if (choice === "IS_STEPPARENT_OF") {
		return directLine(f, from.id, to.id) || shareParent(f, from.id, to.id) || linked(f, from.id, to.id, EVER_COUPLE) ? "family" : null;
	}
	if (choice === "IS_GODPARENT_OF") {
		const years = gap(from, to);
		if (years !== null && years <= 0) {
			return "dates";
		}
		return f.parents.get(to.id)?.has(from.id) || f.parents.get(from.id)?.has(to.id) ? "family" : null;
	}
	return null;
};

/** The records to save. For siblings the list can be empty: neither has a parent yet. */
export const linksFor = (f: Family, from: RelPerson, choice: Choice, to: RelPerson): NewLink[] => {
	if (whyNot(f, from, choice, to)) {
		return [];
	}
	if (choice === CHILD_OF) {
		return [{ source: to.id, target: from.id, name: parentType(to) }];
	}
	if (choice === SIBLING_OF) {
		return siblingLinks(f, from, to) as NewLink[];
	}
	return [{ source: from.id, target: to.id, name: choice }];
};

/** What `from` can still be to someone in the tree, in a fixed order. */
export const choicesFor = (f: Family, from: RelPerson, typeNames: string[]): Choice[] => {
	const known = new Set(typeNames);
	const all = [...ORDER, ...typeNames.filter((n) => !ORDER.includes(n)).sort()];
	return all.filter((c) => {
		const exists = c === CHILD_OF || c === SIBLING_OF ? known.has(FATHER) && known.has(MOTHER) : known.has(c);
		return exists && f.people.some((p) => !whyNot(f, from, c, p));
	});
};

/** Family name reduced so that Kowalski matches Kowalska. */
const surname = (name: string) => {
	const parts = name.trim().toLowerCase().split(/\s+/);
	return parts.length > 1 ? parts[parts.length - 1].replace(/(sk|ck|dzk)[ia]$/, "$1") : "";
};

const near = (years: number | null, ideal: number, width: number) => (years === null ? 0.3 : Math.max(0, 1 - Math.abs(years - ideal) / width));

const score = (f: Family, a: RelPerson, choice: Choice, b: RelPerson): number => {
	const sameName = surname(a.name) !== "" && surname(a.name) === surname(b.name) ? 1 : 0;
	const loose = !f.links.some((l) => l.source === b.id || l.target === b.id) ? 0.4 : 0;
	const partners = Array.from(f.couples.get(a.id) ?? []);
	if (choice === CHILD_OF || choice === FATHER || choice === MOTHER) {
		const [parent, child] = choice === CHILD_OF ? [b, a] : [a, b];
		const mates = [...Array.from(f.couples.get(parent.id) ?? []), ...Array.from(f.everCouples.get(parent.id) ?? [])];
		const viaPartner = mates.some((m) => f.parents.get(child.id)?.has(m)) ? 3 : 0;
		// Siblings of the child who already have this parent.
		const viaSibling = parentIds(f, child.id).some((p) => childIds(f, p).some((c) => f.parents.get(c)?.has(parent.id))) ? 3 : 0;
		return viaPartner + viaSibling + sameName * 1.2 + loose + 1.5 * near(gap(parent, child), 28, 22);
	}
	if (choice === SIBLING_OF) {
		return sameName * 1.5 + loose + (shareParent(f, a.id, b.id) ? 3 : 0) + (parentIds(f, b.id).length || parentIds(f, a.id).length ? 0.5 : 0) + 1.5 * near(gap(a, b), 0, 20);
	}
	if (choice === DIVORCED) {
		return (isCouple(f, a.id, b.id) ? 5 : 0) + (childIds(f, a.id).some((c) => f.parents.get(c)?.has(b.id)) ? 4 : 0) + (a.gender !== b.gender ? 0.3 : 0) + 2 * near(gap(a, b), 0, 18);
	}
	if (isInLaw(choice)) {
		const spouses = Array.from(f.everCouples.get(b.id) ?? []);
		return (spouses.some((x) => f.parents.get(x)?.has(a.id)) ? 5 : 0) + (spouses.length ? 1 : 0) + near(gap(a, b), 28, 25);
	}
	if (TOGETHER.includes(choice)) {
		if (linked(f, a.id, b.id, [DIVORCED])) {
			return -1;
		}
		const child = childIds(f, a.id).some((c) => f.parents.get(c)?.has(b.id)) ? 4 : 0;
		const already = partners.includes(b.id) ? 3 : 0;
		const free = f.couples.get(b.id)?.size ? 0 : 0.8;
		return child + already + free + loose + (a.gender !== b.gender ? 0.3 : 0) + 2 * near(gap(a, b), 0, 18);
	}
	if (choice === "IS_STEPPARENT_OF") {
		return (parentIds(f, b.id).some((p) => partners.includes(p)) ? 4 : 0) + near(gap(a, b), 28, 25);
	}
	if (choice === "IS_GODPARENT_OF") {
		const auntOrUncle = parentIds(f, b.id).some((p) => shareParent(f, p, a.id)) ? 2 : 0;
		return auntOrUncle + near(gap(a, b), 28, 25);
	}
	return near(gap(a, b), 0, 25);
};

export interface Candidates {
	/** Possible people, most likely first. */
	people: RelPerson[];
	/** Everyone left out, with the reason. */
	hidden: { person: RelPerson; reason: Reason }[];
}

export const candidatesFor = (f: Family, from: RelPerson, choice: Choice): Candidates => {
	const people: { person: RelPerson; score: number }[] = [];
	const hidden: Candidates["hidden"] = [];
	for (const person of f.people) {
		const reason = whyNot(f, from, choice, person);
		if (!reason) {
			people.push({ person, score: score(f, from, choice, person) });
		} else if (reason !== "same") {
			hidden.push({ person, reason });
		}
	}
	people.sort((x, y) => y.score - x.score || x.person.name.localeCompare(y.person.name));
	return { people: people.map((x) => x.person), hidden };
};

/** Who else can be a parent of `child` once `first` is one, most likely first. */
export const secondParents = (f: Family, child: RelPerson, first: RelPerson): RelPerson[] =>
	whyNotParent(f, first, child) ? [] : candidatesFor(withLinks(f, [{ source: first.id, target: child.id, name: parentType(first) }]), child, CHILD_OF).people;

export interface Suggestion extends NewLink {
	/**
	 * couple   - `source` and `via` are a couple, and `via` is the other parent
	 * siblings - `target` and `via` are siblings, and `via` has this parent
	 * child    - `source` and `target` have the child `via`
	 */
	why: "couple" | "siblings" | "child";
	via: string;
}

/** The same for A-B and B-A when the relationship goes both ways; also remembers what the user turned down. */
export const suggestionKey = (s: NewLink) => (s.name === MARRIED ? `${s.name}|${[s.source, s.target].sort().join("|")}` : `${s.name}|${s.source}|${s.target}`);

/** Relationships that follow from the tree and are still missing, for one person or for everyone; never the `skipped` ones. */
export const suggestionsFor = (f: Family, id: string | null, typeNames: string[], skipped: string[] = [], limit = 3): Suggestion[] => {
	const known = new Set(typeNames);
	const skip = new Set(skipped);
	const found = new Map<string, Suggestion & { rank: number }>();
	const put = (s: Suggestion, rank: number) => {
		const key = suggestionKey(s);
		const old = found.get(key);
		if (!skip.has(key) && known.has(s.name) && (id === null || s.source === id || s.target === id) && (!old || old.rank < rank)) {
			found.set(key, { ...s, rank });
		}
	};
	const offerParent = (parentId: string, childId: string, why: Suggestion["why"], via: string, rank: number) => {
		const parent = f.byId.get(parentId);
		const child = f.byId.get(childId);
		if (parent && child && !whyNotParent(f, parent, child)) {
			put({ source: parentId, target: childId, name: parentType(parent), why, via }, rank);
		}
	};
	for (const child of f.people) {
		const parents = parentIds(f, child.id);
		if (parents.length === 1) {
			const [parent] = parents;
			// A brother or sister through this parent has the other one: the surest sign.
			for (const sibling of childIds(f, parent)) {
				if (sibling !== child.id) {
					parentIds(f, sibling)
						.filter((p) => p !== parent)
						.forEach((p) => offerParent(p, child.id, "siblings", sibling, isCouple(f, p, parent) ? 4 : 2));
				}
			}
			f.links
				.filter((l) => COUPLE.includes(l.name) && (l.source === parent || l.target === parent) && isCouple(f, l.source, l.target))
				.forEach((l) => offerParent(l.source === parent ? l.target : l.source, child.id, "couple", parent, l.name === MARRIED ? 3 : 1.5));
		}
		const father = parentIn(f, child.id, "father");
		const mother = parentIn(f, child.id, "mother");
		if (father && mother && !linked(f, father, mother, [...TOGETHER, DIVORCED])) {
			const [a, b] = [f.byId.get(father), f.byId.get(mother)];
			if (a && b && !whyNot(f, a, MARRIED, b)) {
				put({ source: father, target: mother, name: MARRIED, why: "child", via: child.id }, 1);
			}
		}
	}
	return Array.from(found.values())
		.sort((a, b) => b.rank - a.rank)
		.slice(0, limit)
		.map(({ rank: _rank, ...s }) => s);
};

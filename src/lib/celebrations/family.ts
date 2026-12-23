import type PocketBase from "pocketbase";
import { childrenOf, type KinLink } from "./kin";
import type { Day } from "./holidays";
import type { PlanPerson } from "./plan";
import type { Descendant } from "./types";
import { firstName } from "./render";

export interface FamilyPerson extends PlanPerson {
	/** Linked account, "" when none. */
	user: string;
}

/** One tree, reduced to what celebrations need. Plain data: it crosses to the browser. */
export interface Family {
	id: string;
	name: string;
	people: FamilyPerson[];
	links: KinLink[];
}

export const parseDay = (value: unknown): Day | null => {
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
	return m ? { year: +m[1], month: +m[2], day: +m[3] } : null;
};

export const loadFamily = async (pb: PocketBase, id: string): Promise<Family> => {
	const filter = pb.filter("tree.id = {:id}", { id });
	const [tree, nodes, relationships, names] = await Promise.all([
		pb.collection("ft_trees").getOne(id),
		pb.collection("ft_nodes").getFullList({ filter }),
		pb.collection("ft_relationships").getFullList({ filter }),
		pb.collection("ft_relationships_names").getFullList(),
	]);
	const nameOf = new Map(names.map((n) => [n.id, String(n.name)]));
	return {
		id: tree.id,
		name: tree.name,
		people: nodes.map((n) => ({ id: n.id, name: n.name, gender: n.gender === "female" ? "female" : "male", birth: parseDay(n.birthDate), dead: !!n.deathDate, user: n.user || "" })),
		links: relationships.map((r) => ({ source: r.sourceNode, target: r.targetNode, name: nameOf.get(r.relationshipName) ?? "" })),
	};
};

/** Children, grandchildren and great-grandchildren with who belongs to whom. */
export const descendantsOf = (id: string, family: Family): Descendant[][] => {
	const children = childrenOf(family.links);
	const people = new Map(family.people.map((p) => [p.id, p]));
	const seen = new Set([id]);
	const rows: Descendant[][] = [];
	let above = [id];
	for (let depth = 0; depth < 3; depth++) {
		const row: Descendant[] = [];
		const ids: string[] = [];
		above.forEach((parentId, parent) => {
			const kids = Array.from(children.get(parentId) ?? [])
				.filter((kid) => people.has(kid) && !seen.has(kid))
				.sort((a, b) => (people.get(a)!.birth?.year ?? 9999) - (people.get(b)!.birth?.year ?? 9999));
			for (const kid of kids) {
				seen.add(kid);
				ids.push(kid);
				row.push({ name: firstName(people.get(kid)!.name), parent });
			}
		});
		if (row.length === 0) {
			break;
		}
		rows.push(row);
		above = ids;
	}
	return rows;
};

/** The signed-in person in this tree: their linked record, or the one they chose. */
export const findMe = (family: Family, userId: string, chosen: (string | null | undefined)[]): string | null =>
	family.people.find((p) => p.user && p.user === userId)?.id ?? chosen.find((id) => id && family.people.some((p) => p.id === id)) ?? null;

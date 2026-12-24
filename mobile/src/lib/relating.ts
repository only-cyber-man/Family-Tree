import { en, type Dict } from "../i18n/en";
import { CHILD_OF, readFamily, SIBLING_OF, type Choice, type Family, type Suggestion } from "./relate";
import { arrow, groupGlyph, relationChipLabel, typeSentence } from "./relations";
import type { CalendarDate, Gender, Graph, RelationshipGroup, RelationshipNameRecord } from "./types";

// The app's side of relate.ts: the graph in, labels and record ids out.

export const familyOf = (g: Graph, today: CalendarDate): Family =>
	readFamily(
		g.persons,
		g.edges.map((e) => ({ source: e.source, target: e.target, name: e.name })),
		today,
	);

export const choiceGroup = (choice: Choice, types: RelationshipNameRecord[]): RelationshipGroup =>
	choice === CHILD_OF || choice === SIBLING_OF ? "BIOLOGICAL" : (types.find((x) => x.name === choice)?.group ?? "IRRELEVANT");

/** "Son of →", "Mother of →", "Married to ↔". */
export function choiceLabel(choice: Choice, gender: Gender, types: RelationshipNameRecord[], L: Dict = en): string {
	if (choice === CHILD_OF) return `${L.relate.child(gender)} ${arrow(false)}`;
	if (choice === SIBLING_OF) return `${L.relate.sibling(gender)} ${arrow(true)}`;
	return relationChipLabel(choice, types.find((x) => x.name === choice)?.isBidirectional ?? false, L);
}

export function choiceVerb(choice: Choice, gender: Gender, L: Dict = en): string {
	if (choice === CHILD_OF) return L.relate.childVerb(gender);
	if (choice === SIBLING_OF) return L.relate.siblingVerb(gender);
	return typeSentence(choice, gender, L);
}

export const choiceGlyph = (choice: Choice, types: RelationshipNameRecord[]) => groupGlyph(choiceGroup(choice, types));

/** "Jan and Ewa are a couple", for the line under a suggestion. */
export function suggestionReason(s: Suggestion, g: Graph, L: Dict = en): string {
	const name = (id: string) => g.byId[id]?.name ?? "…";
	if (s.why === "couple") return L.relate.whyCouple(name(s.source), name(s.via));
	if (s.why === "siblings") return L.relate.whySiblings(name(s.target), name(s.via));
	return L.relate.whyChild(name(s.via));
}


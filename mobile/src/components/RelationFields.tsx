import { Check } from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { firstName, yearsLabel } from "../lib/format";
import { newRecordId } from "../lib/ids";
import { candidatesFor, CHILD_OF, choicesFor, linksFor, secondParents, SIBLING_OF, withLinks, whyNot, type Choice, type Family, type NewLink, type RelPerson } from "../lib/relate";
import { choiceGlyph, choiceGroup, choiceLabel, choiceVerb } from "../lib/relating";
import { hiddenText } from "../lib/relateWords";
import type { CalendarDate, Graph, Person, RelationshipGroup, RelationshipNameRecord } from "../lib/types";
import { useTheme } from "../theme/useTheme";
import { useT } from "../i18n";
import { Chip } from "./Chip";
import { PersonPicker } from "./PersonPicker";
import { Text } from "./Text";

const FIRST = 6;

export interface RelationDraft {
	/** Undefined until the first person is known. */
	from: RelPerson | undefined;
	choice: Choice | null;
	to: Person | undefined;
	/** Chosen earlier, but not possible with this relation. */
	dropped: Person | undefined;
	choices: Choice[];
	/** Everything "Add" will save; empty while the choice is incomplete. */
	links: NewLink[];
	/** Son / daughter of: the other parent, and who that can be (most likely first). */
	second: Person | undefined;
	seconds: Person[];
	setSecond: (id: string | null) => void;
	/** Siblings only: the parents they will share, before any is unticked. */
	shared: NewLink[];
	off: ReadonlySet<string>;
	setChoice: (c: Choice | null) => void;
	setTo: (id: string | null) => void;
	toggleParent: (key: string) => void;
}

const keyOf = (l: NewLink) => `${l.source}|${l.target}|${l.name}`;

/**
 * The relation and the second person, always consistent with the first one: a
 * choice that stops being possible (another person, a changed birth date) is
 * dropped instead of saved.
 */
export function useRelationDraft(family: Family | null, from: RelPerson | undefined, types: RelationshipNameRecord[], graph: Graph | null, initialTo?: string): RelationDraft {
	const [choice, setChoiceRaw] = useState<Choice | null>(null);
	const [to, setTo] = useState<string | null>(initialTo ?? null);
	const [second, setSecond] = useState<string | null>(null);
	const [off, setOff] = useState<ReadonlySet<string>>(new Set());
	const choices = useMemo(() => (family && from ? choicesFor(family, from, types.map((x) => x.name)) : []), [family, from, types]);
	const picked = choice && choices.includes(choice) ? choice : null;
	const target = to ? graph?.byId[to] : undefined;
	const valid = family && from && target && picked && !whyNot(family, from, picked, target) ? target : undefined;
	const all = useMemo(() => (family && from && valid && picked ? linksFor(family, from, picked, valid) : []), [family, from, valid, picked]);
	const seconds = useMemo(
		() => (family && from && valid && graph && picked === CHILD_OF ? secondParents(family, from, valid).flatMap((p) => graph.byId[p.id] ?? []) : []),
		[family, from, valid, graph, picked],
	);
	const other = seconds.find((p) => p.id === second);
	return {
		from,
		choice: picked,
		// Before a relation is chosen the second person can be anyone.
		to: picked ? valid : target,
		dropped: picked && !valid ? target : undefined,
		choices,
		links: other && family && from ? [...all, ...linksFor(withLinks(family, all), from, CHILD_OF, other)] : all.filter((l) => picked !== SIBLING_OF || !off.has(keyOf(l))),
		second: other,
		seconds,
		setSecond,
		shared: picked === SIBLING_OF ? all : [],
		off,
		setChoice: (c) => {
			setChoiceRaw(c);
			setOff(new Set());
		},
		setTo: (id) => {
			setTo(id);
			setOff(new Set());
		},
		toggleParent: (key) =>
			setOff((s) => {
				const next = new Set(s);
				if (!next.delete(key)) next.add(key);
				return next;
			}),
	};
}

/**
 * Turns drafted links into records. One id per relationship for the lifetime of
 * the form: "Try again" after a lost response cannot create it twice.
 */
export function useLinkRecords(types: RelationshipNameRecord[]) {
	const ids = useRef(new Map<string, string>()).current;
	return (links: NewLink[], tree: string) =>
		links.flatMap((l) => {
			const type = types.find((x) => x.name === l.name);
			if (!type) return [];
			const key = keyOf(l);
			if (!ids.has(key)) ids.set(key, newRecordId());
			return [{ id: ids.get(key)!, sourceNode: l.source, targetNode: l.target, relationshipName: type.id, tree }];
		});
}

export function RelationSentence({ draft, fromName }: { draft: RelationDraft; fromName: string }) {
	const t = useTheme();
	const T = useT();
	return (
		<View style={[styles.sentence, { backgroundColor: t.c.surface2 }]} accessibilityLiveRegion="polite">
			<Text serif size={17} style={{ lineHeight: 24 }}>
				<Text serif size={17} weight={600}>
					{fromName}
				</Text>{" "}
				{draft.choice && draft.from ? choiceVerb(draft.choice, draft.from.gender, T) : T.addRel.isRelatedTo}
				{T.addRel.sentenceJoin}
				<Text serif size={17} weight={600}>
					{[draft.to?.name ?? "…", draft.second?.name].filter(Boolean).join(" & ")}
				</Text>
				{draft.to ? "." : null}
			</Text>
		</View>
	);
}

/** Relation chips and the second person: only what is possible, most likely first. */
export function RelationFields({ draft, family, graph, types, today, pictures }: { draft: RelationDraft; family: Family; graph: Graph; types: RelationshipNameRecord[]; today: CalendarDate; pictures?: Record<string, string> }) {
	const t = useTheme();
	const T = useT();
	const [more, setMore] = useState(false);
	const { from, choice, choices } = draft;
	const { persons, missing } = useMemo(() => {
		if (!from || !choice) return { persons: graph.persons.filter((p) => p.id !== from?.id), missing: [] };
		const found = candidatesFor(family, from, choice);
		return {
			persons: found.people.map((p) => graph.byId[p.id]),
			missing: found.hidden.flatMap(({ person, reason }) => {
				const text = hiddenText(T.relate, choice, person, reason);
				return text ? [{ person: graph.byId[person.id], text }] : [];
			}),
		};
	}, [from, choice, family, graph, T]);
	const dropped = missing.find((m) => m.person.id === draft.dropped?.id)?.text;
	if (!from) return <Text variant="small">{T.relate.chooseFirst}</Text>;

	const colorOf = (g: RelationshipGroup) => (g === "BIOLOGICAL" ? t.c.bio : g === "IN-LAW" ? t.c.inlaw : g === "CHURCH" ? t.c.church : t.c.other);
	const shown = more || choices.length <= FIRST + 1 ? choices : choices.filter((c, i) => i < FIRST || c === choice);
	return (
		<>
			<View style={{ gap: 8 }}>
				<Text variant="label">{T.addRel.relation}</Text>
				<View style={styles.chips}>
					{shown.map((c) => (
						<Chip
							key={c}
							height={38}
							selected={choice === c}
							glyph={choiceGlyph(c, types)}
							glyphColor={colorOf(choiceGroup(c, types))}
							label={choiceLabel(c, from.gender, types, T)}
							onPress={() => draft.setChoice(choice === c ? null : c)}
						/>
					))}
					{choices.length > FIRST + 1 ? <Chip height={38} label={more ? T.addRel.fewer : T.addRel.more} onPress={() => setMore((m) => !m)} /> : null}
				</View>
			</View>

			<View style={{ gap: 6 }}>
				<Text variant="label">{T.addRel.to}</Text>
				{dropped ? <Text variant="caption">{dropped}</Text> : null}
				<PersonPicker inSheet ranked={!!choice} persons={persons} missing={missing} value={draft.to?.id ?? null} onChange={draft.setTo} today={today} pictures={pictures} limit={5} />
			</View>

			{draft.seconds.length ? (
				<View style={{ gap: 6 }}>
					<Text variant="label">{T.relate.secondParent}</Text>
					<PersonPicker inSheet ranked persons={draft.seconds} value={draft.second?.id ?? null} onChange={(id) => draft.setSecond(id === draft.second?.id ? null : id)} today={today} pictures={pictures} limit={3} />
				</View>
			) : null}

			{choice === SIBLING_OF && draft.to ? (
				draft.shared.length === 0 ? (
					<Text size={14} color={t.c.ink2} style={{ lineHeight: 20 }}>
						{T.relate.noParents(firstName(from.name) || T.addPerson.newPerson, firstName(draft.to.name))}
					</Text>
				) : (
					<View style={{ gap: 6 }}>
						<Text variant="label">{T.relate.sharedParents}</Text>
						{draft.shared.map((l) => {
							const parent = graph.byId[l.source];
							const on = !draft.off.has(keyOf(l));
							return (
								<Pressable
									key={keyOf(l)}
									onPress={() => draft.toggleParent(keyOf(l))}
									accessibilityRole="checkbox"
									accessibilityState={{ checked: on }}
									style={[styles.parent, { borderColor: on ? t.c.accent : t.c.border, backgroundColor: on ? t.c.accentSoft : "transparent" }]}
								>
									<View style={[styles.box, { borderColor: on ? t.c.accent : t.c.borderStrong, backgroundColor: on ? t.c.accent : "transparent" }]}>
										{on ? <Check size={14} color={t.c.surface} strokeWidth={3} /> : null}
									</View>
									<Text size={15} weight={600} style={{ flex: 1 }} numberOfLines={1}>
										{parent?.name}
									</Text>
									<Text size={12} color={t.c.ink3}>
										{parent ? yearsLabel(parent, today) : ""}
									</Text>
								</Pressable>
							);
						})}
					</View>
				)
			) : null}
		</>
	);
}

const styles = StyleSheet.create({
	sentence: { padding: 14, borderRadius: 12 },
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	parent: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 12 },
	box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});

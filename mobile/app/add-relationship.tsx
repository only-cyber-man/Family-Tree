import { useLocalSearchParams } from "expo-router";
import { Check, Plus, X } from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, View } from "react-native";
import { Avatar } from "../src/components/Avatar";
import { Notice, OfflineWriteHint, SaveFailed, saveErrorMessage } from "../src/components/Feedback";
import { PersonPicker } from "../src/components/PersonPicker";
import { RelationFields, RelationSentence, useLinkRecords, useRelationDraft } from "../src/components/RelationFields";
import { RouteSheet, SheetHeader } from "../src/components/Sheet";
import { Text } from "../src/components/Text";
import { useClose } from "../src/hooks/useClose";
import { useCanWrite, useGraph, useIsOwner, usePictures, useToday } from "../src/hooks/useTreeData";
import { yearsLabel } from "../src/lib/format";
import { suggestionKey, suggestionsFor, type Suggestion } from "../src/lib/relate";
import { familyOf, suggestionReason } from "../src/lib/relating";
import { typeSentence } from "../src/lib/relations";
import { createSingleRunner } from "../src/lib/serial";
import { haptics } from "../src/services/haptics";
import { useSettings } from "../src/store/settings";
import { toast } from "../src/store/toast";
import { useTree } from "../src/store/tree";
import { tokens } from "../src/theme/tokens";
import { useTheme } from "../src/theme/useTheme";
import { useT } from "../src/i18n";

/** Suggestions from the tree, then: who, what they are, and to whom (only what is possible). */
export default function AddRelationship() {
	const t = useTheme();
	const T = useT();
	const params = useLocalSearchParams<{ from?: string; to?: string }>();
	const full = useTree((s) => s.full);
	const addRelationship = useTree((s) => s.addRelationship);
	const removeRelationship = useTree((s) => s.removeRelationship);
	const graph = useGraph();
	const canWrite = useCanWrite();
	// Bound when the form opens.
	// The tree this form writes to: bound as soon as it is known (also when it
	// finishes loading after the form opened), so switching trees mid-form
	// cannot redirect the write.
	const boundTree = useRef<string | null>(full?.tree.id ?? null);
	if (!boundTree.current && full) boundTree.current = full.tree.id;
	const [failed, setFailed] = useState<{ message: string; retry: () => void } | null>(null);
	const pictures = usePictures();
	const today = useToday();
	const owner = useIsOwner();
	const [from, setFrom] = useState<string | null>(params.from ?? null);
	const [pickFrom, setPickFrom] = useState(!params.from);
	const [busy, setBusy] = useState(false);
	const [single] = useState(createSingleRunner);
	const [adding, setAdding] = useState<string | null>(null);
	/** The last one-tap change, shown in the form itself: on an iPhone the sheet covers toasts. */
	const [done, setDone] = useState<{ text: string; undo: () => Promise<void> | void } | null>(null);
	const skipped = useSettings((s) => (full ? s.skipped[full.tree.id] : undefined));
	const setSkipped = useSettings((s) => s.setSkipped);
	const close = useClose();

	const types = useMemo(() => full?.relationshipNames ?? [], [full]);
	const family = useMemo(() => (graph ? familyOf(graph, today) : null), [graph, today]);
	const fromP = from ? graph?.byId[from] : undefined;
	const draft = useRelationDraft(family, fromP, types, graph, params.to);
	const records = useLinkRecords(types);
	const suggestions = useMemo(() => (family ? suggestionsFor(family, from, types.map((x) => x.name), skipped) : []), [family, from, types, skipped]);
	const treeId = () => boundTree.current ?? useTree.getState().full?.tree.id ?? null;

	/**
	 * Saves the records one by one. If it stops halfway, "Try again" carries on
	 * with exactly the ones left, whatever the form shows by then.
	 */
	const write = (list: ReturnType<typeof records>, what: "form" | string, after: () => void) =>
		single(async () => {
			setFailed(null);
			if (what === "form") setBusy(true);
			else setAdding(what);
			let saved = 0;
			try {
				for (const record of list) {
					await addRelationship(record);
					saved++;
				}
				haptics.success();
				after();
			} catch (e) {
				haptics.error();
				// "Relationship added" is about the one before.
				setDone(null);
				setFailed({ message: saveErrorMessage(e, T.save.theRelationship), retry: () => write(list.slice(saved), what, after) });
			} finally {
				setBusy(false);
				setAdding(null);
			}
		});

	const save = () => {
		if (!draft.links.length || busy || adding) return;
		const tree = treeId();
		if (!tree) {
			haptics.error();
			setFailed({ message: T.save.noTree, retry: () => setFailed(null) });
			return;
		}
		write(records(draft.links, tree), "form", () => {
			Keyboard.dismiss();
			close();
			// After the sheet is gone: nothing else moves while it is being removed.
			setTimeout(() => toast(T.addRel.added, "success"), 350);
		});
	};

	/** One tap: saved at once, with Undo; the sheet stays open for the next one. */
	const accept = (s: Suggestion) => {
		const tree = treeId();
		const [record] = tree ? records([s], tree) : [];
		if (!record || busy || adding) return;
		write([record], suggestionKey(s), () => setDone({ text: T.addRel.added, undo: () => removeRelationship(record.id, record.tree) }));
	};

	/** Never suggested again, on this phone. */
	const dismiss = (s: Suggestion) => {
		const tree = full!.tree.id;
		const key = suggestionKey(s);
		haptics.select();
		setSkipped(tree, key, true);
		setDone({ text: T.relate.dismissed, undo: () => setSkipped(tree, key, false) });
	};

	const undo = () =>
		single(async () => {
			if (!done || adding || busy) return;
			setAdding("undo");
			try {
				await done.undo();
				setFailed(null);
				setDone(null);
			} catch (e) {
				// The Undo button itself is the retry.
				haptics.error();
				setFailed({ message: saveErrorMessage(e, T.save.theRelationship), retry: () => setFailed(null) });
			} finally {
				setAdding(null);
			}
		});

	if (!full || !graph || !family || !owner) {
		return (
			<RouteSheet snapPoints={["92%"]} header={<SheetHeader title={T.addRel.title} onCancel={close} />}>
				<Notice tone="neutral">{T.addRel.viewerOnly}</Notice>
			</RouteSheet>
		);
	}

	return (
		<RouteSheet
			snapPoints={tokens.mobile.sheetSnapPoints.addPerson as unknown as string[]}
			header={<SheetHeader title={T.addRel.title} onCancel={close} action={T.common.add} onAction={save} busy={busy} actionDisabled={!draft.links.length || !!adding || !canWrite} />}
			notice={failed ? <SaveFailed message={failed.message} onRetry={failed.retry} busy={busy || !canWrite} /> : null}
		>
			<OfflineWriteHint />
			{done ? (
				<View style={[styles.done, { backgroundColor: t.c.surface2 }]} accessibilityLiveRegion="polite">
					<Check size={18} color={t.c.primary} strokeWidth={2.5} />
					<Text size={14} weight={600} style={{ flex: 1 }}>
						{done.text}
					</Text>
					<Pressable onPress={undo} disabled={!!adding || busy} hitSlop={12} accessibilityRole="button">
						<Text size={14} weight={700} color={t.c.accent}>
							{T.common.undo}
						</Text>
					</Pressable>
				</View>
			) : null}
			{suggestions.length ? (
				<View style={{ gap: 8 }}>
					<View style={{ gap: 2 }}>
						<Text variant="label">{T.relate.suggestions}</Text>
						<Text variant="small">{T.relate.suggestionsHint}</Text>
					</View>
					{suggestions.map((s) => {
						const a = graph.byId[s.source];
						const b = graph.byId[s.target];
						const key = suggestionKey(s);
						return (
							<View key={key} style={[styles.suggestion, { borderColor: t.c.border, backgroundColor: t.c.bg, opacity: canWrite ? 1 : 0.5 }]}>
								<Pressable
									onPress={() => accept(s)}
									disabled={!canWrite || busy || !!adding}
									accessibilityRole="button"
									accessibilityLabel={`${T.common.add}: ${a.name} ${typeSentence(s.name, a.gender, T)}${T.addRel.sentenceJoin}${b.name}. ${suggestionReason(s, graph, T)}`}
									style={({ pressed }) => [styles.accept, pressed && { backgroundColor: t.c.accentSoft }]}
								>
									<View style={styles.pair}>
										<Avatar name={a.name} gender={a.gender} size={36} uri={pictures[a.id]} deceased={!!a.death} />
										<View style={{ marginLeft: -12 }}>
											<Avatar name={b.name} gender={b.gender} size={36} uri={pictures[b.id]} deceased={!!b.death} />
										</View>
									</View>
									<View style={{ flex: 1, gap: 2 }}>
										<Text size={15} style={{ lineHeight: 20 }}>
											<Text size={15} weight={600}>
												{a.name}
											</Text>{" "}
											{typeSentence(s.name, a.gender, T)}
											{T.addRel.sentenceJoin}
											<Text size={15} weight={600}>
												{b.name}
											</Text>
										</Text>
										<Text variant="caption">{suggestionReason(s, graph, T)}</Text>
									</View>
									<View style={[styles.plus, { backgroundColor: t.c.accentSoft }]}>
										{adding === key ? <ActivityIndicator size="small" color={t.c.accent} /> : <Plus size={18} color={t.c.accent} strokeWidth={2.5} />}
									</View>
								</Pressable>
								<Pressable onPress={() => dismiss(s)} disabled={busy || !!adding} accessibilityRole="button" accessibilityLabel={T.relate.dismiss} style={({ pressed }) => [styles.dismiss, { borderLeftColor: t.c.border }, pressed && { backgroundColor: t.c.surface2 }]}>
									<X size={16} color={t.c.ink3} strokeWidth={2} />
								</Pressable>
							</View>
						);
					})}
				</View>
			) : null}

			<View style={{ gap: 6 }}>
				<Text variant="label">{T.addRel.from}</Text>
				{fromP && !pickFrom ? (
					<View style={[styles.selected, { borderColor: t.c.border, backgroundColor: t.c.bg }]}>
						<Avatar name={fromP.name} gender={fromP.gender} size={36} uri={pictures[fromP.id]} deceased={!!fromP.death} />
						<View style={{ flex: 1 }}>
							<Text size={15} weight={600}>
								{fromP.name}
							</Text>
							<Text size={12} color={t.c.ink3}>
								{yearsLabel(fromP, today)}
							</Text>
						</View>
						<Pressable onPress={() => setPickFrom(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel={T.addRel.changeFrom}>
							<Text size={13} weight={600} color={t.c.accent}>
								{T.common.change}
							</Text>
						</Pressable>
					</View>
				) : (
					<PersonPicker
						inSheet
						persons={graph.persons}
						value={from}
						onChange={(id) => {
							setFrom(id);
							setPickFrom(false);
						}}
						today={today}
						pictures={pictures}
						limit={4}
					/>
				)}
			</View>

			<RelationFields draft={draft} family={family} graph={graph} types={types} today={today} pictures={pictures} />
			{fromP && draft.choice ? <RelationSentence draft={draft} fromName={fromP.name} /> : null}
		</RouteSheet>
	);
}

const styles = StyleSheet.create({
	suggestion: { borderWidth: 1, borderRadius: 14, flexDirection: "row", overflow: "hidden" },
	accept: { flex: 1, padding: 12, flexDirection: "row", alignItems: "center", gap: 12 },
	dismiss: { width: 44, borderLeftWidth: 1, alignItems: "center", justifyContent: "center" },
	done: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, paddingHorizontal: 14, minHeight: 48 },
	pair: { flexDirection: "row" },
	plus: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
	selected: { height: 56, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 12 },
});

import { useLocalSearchParams, useRouter } from "expo-router";
import { Plus } from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Avatar } from "../src/components/Avatar";
import { Notice, OfflineWriteHint, SaveFailed, saveErrorMessage } from "../src/components/Feedback";
import { PersonPicker } from "../src/components/PersonPicker";
import { RelationFields, RelationSentence, useLinkRecords, useRelationDraft } from "../src/components/RelationFields";
import { RouteSheet, SheetHeader } from "../src/components/Sheet";
import { Text } from "../src/components/Text";
import { useCanWrite, useGraph, useIsOwner, usePictures, useToday } from "../src/hooks/useTreeData";
import { yearsLabel } from "../src/lib/format";
import { errorMessage } from "../src/lib/errors";
import { suggestionsFor, type Suggestion } from "../src/lib/relate";
import { familyOf, suggestionReason } from "../src/lib/relating";
import { typeSentence } from "../src/lib/relations";
import { haptics } from "../src/services/haptics";
import { toast } from "../src/store/toast";
import { useTree } from "../src/store/tree";
import { tokens } from "../src/theme/tokens";
import { useTheme } from "../src/theme/useTheme";
import { useT } from "../src/i18n";

/** Suggestions from the tree, then: who, what they are, and to whom (only what is possible). */
export default function AddRelationship() {
	const t = useTheme();
	const T = useT();
	const router = useRouter();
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
	const [saveError, setSaveError] = useState<string | null>(null);
	const pictures = usePictures();
	const today = useToday();
	const owner = useIsOwner();
	const [from, setFrom] = useState<string | null>(params.from ?? null);
	const [pickFrom, setPickFrom] = useState(!params.from);
	const [busy, setBusy] = useState(false);
	const [adding, setAdding] = useState<string | null>(null);
	const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

	const types = useMemo(() => full?.relationshipNames ?? [], [full]);
	const family = useMemo(() => (graph ? familyOf(graph, today) : null), [graph, today]);
	const fromP = from ? graph?.byId[from] : undefined;
	const draft = useRelationDraft(family, fromP, types, graph, params.to);
	const records = useLinkRecords(types);
	const suggestions = useMemo(() => (family ? suggestionsFor(family, from, types.map((x) => x.name)) : []), [family, from, types]);
	const treeId = () => boundTree.current ?? useTree.getState().full?.tree.id ?? null;

	const save = async () => {
		if (!draft.links.length || busy || adding) return;
		const tree = treeId();
		if (!tree) {
			haptics.error();
			setSaveError(T.save.noTree);
			return;
		}
		setSaveError(null);
		setBusy(true);
		try {
			for (const record of records(draft.links, tree)) await addRelationship(record);
			haptics.success();
			toast(T.addRel.added, "success");
			close();
		} catch (e) {
			// Save failed: the form stays open with the choices intact.
			haptics.error();
			setSaveError(saveErrorMessage(e, T.save.theRelationship));
		} finally {
			setBusy(false);
		}
	};

	/** One tap: saved at once, with Undo; the sheet stays open for the next one. */
	const accept = async (s: Suggestion) => {
		const tree = treeId();
		const [record] = tree ? records([s], tree) : [];
		if (!record || busy || adding) return;
		setSaveError(null);
		setAdding(record.id);
		try {
			await addRelationship(record);
			haptics.success();
			toast(T.addRel.added, "success", {
				label: T.common.undo,
				onPress: () => removeRelationship(record.id, record.tree).catch((e) => toast(errorMessage(e, T), "error")),
			});
		} catch (e) {
			haptics.error();
			toast(saveErrorMessage(e, T.save.theRelationship), "error");
		} finally {
			setAdding(null);
		}
	};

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
			notice={saveError ? <SaveFailed message={saveError} onRetry={save} busy={busy || !canWrite} /> : null}
		>
			<OfflineWriteHint />
			{suggestions.length ? (
				<View style={{ gap: 8 }}>
					<View style={{ gap: 2 }}>
						<Text variant="label">{T.relate.suggestions}</Text>
						<Text variant="small">{T.relate.suggestionsHint}</Text>
					</View>
					{suggestions.map((s) => {
						const a = graph.byId[s.source];
						const b = graph.byId[s.target];
						const key = `${s.source}|${s.target}|${s.name}`;
						return (
							<Pressable
								key={key}
								onPress={() => accept(s)}
								disabled={!canWrite || busy || !!adding}
								accessibilityRole="button"
								accessibilityLabel={`${T.common.add}: ${a.name} ${typeSentence(s.name, a.gender, T)}${T.addRel.sentenceJoin}${b.name}. ${suggestionReason(s, graph, T)}`}
								style={({ pressed }) => [styles.suggestion, { borderColor: t.c.border, backgroundColor: pressed ? t.c.accentSoft : t.c.bg, opacity: canWrite ? 1 : 0.5 }]}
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
									{adding ? <ActivityIndicator size="small" color={t.c.accent} /> : <Plus size={18} color={t.c.accent} strokeWidth={2.5} />}
								</View>
							</Pressable>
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
	suggestion: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: "row", alignItems: "center", gap: 12 },
	pair: { flexDirection: "row" },
	plus: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
	selected: { height: 56, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 12 },
});

import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { Card, Row } from "../../src/components/List";
import { RouteSheet, SheetHeader } from "../../src/components/Sheet";
import { Text } from "../../src/components/Text";
import { useGraph, useMe } from "../../src/hooks/useTreeData";
import { useC } from "../../src/i18n/celebrate";
import { giftPath, TONES, type Tone } from "../../src/lib/celebrate";
import { OCCASIONS } from "../../src/lib/celebrations/plan";
import { openCelebration } from "../../src/services/gifts";
import { useSettings } from "../../src/store/settings";
import { useTree } from "../../src/store/tree";
import { useTheme } from "../../src/theme/useTheme";

/** Pick a tone; each opens its own finished card on the website. */
export default function ChooseTone() {
	const t = useTheme();
	const C = useC();
	const router = useRouter();
	const params = useLocalSearchParams<{ personId: string; occasion: string; date: string; tree?: string }>();
	const graph = useGraph();
	const activeTree = useTree((s) => s.treeId);
	const treeId = params.tree ?? activeTree;
	const me = useMe()?.id ?? null;
	const picked = useSettings((s) => (treeId ? s.meByTree[treeId] : undefined));
	const [busy, setBusy] = useState<Tone | null>(null);
	const occasion = OCCASIONS.find((o) => o === params.occasion);
	const person = graph?.byId[params.personId];

	const open = async (tone: Tone) => {
		if (!treeId || !occasion || busy) return;
		setBusy(tone);
		const mine = treeId === activeTree ? me : (picked ?? null);
		const opened = await openCelebration(giftPath({ treeId, personId: params.personId, occasion, date: params.date, tone }, mine));
		setBusy(null);
		// Done here: coming back from the website lands on the screen before this one.
		if (opened && router.canGoBack()) router.back();
	};

	return (
		<RouteSheet snapPoints={["78%"]} header={<SheetHeader title={person?.name ?? C.title} onCancel={() => router.back()} />}>
			<Text serif size={24} weight={600} style={{ lineHeight: 30 }}>
				{C.chooseTone}
			</Text>
			<Text variant="body" color={t.c.ink2} style={{ lineHeight: 22 }}>
				{occasion ? `${C.occasions[occasion]}. ` : ""}
				{C.chooseHint}
			</Text>
			<Card>
				{TONES.map((tone) => (
					<Row
						key={tone}
						title={C.tones[tone]}
						subtitle={C.toneHints[tone]}
						onPress={() => open(tone)}
						chevron={busy !== tone}
						trailing={busy === tone ? <ActivityIndicator color={t.c.primary} accessibilityLabel={C.opening} /> : undefined}
					/>
				))}
			</Card>
		</RouteSheet>
	);
}

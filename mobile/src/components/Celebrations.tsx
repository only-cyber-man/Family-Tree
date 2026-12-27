import { ChevronRight, Gift } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import { useC } from "../i18n/celebrate";
import { useT } from "../i18n";
import { fill, keyOf } from "../lib/celebrate";
import { isoDay, type Celebration } from "../lib/celebrations/plan";
import { useCelebrations } from "../store/celebrations";
import { useTheme } from "../theme/useTheme";
import { Row } from "./List";
import { Text } from "./Text";
import { useRouter } from "expo-router";

const useWhen = () => {
	const C = useC();
	return (c: Celebration) => (c.daysUntil === 0 ? C.today : c.daysUntil === 1 ? C.tomorrow : fill(C.inDays, { n: c.daysUntil }));
};

export const useOpenCelebration = () => {
	const router = useRouter();
	return (c: Celebration) => router.navigate({ pathname: "/celebrate/[personId]", params: { personId: c.personId, occasion: c.occasion, date: isoDay(c.date) } });
};

/** One celebration in the full list. */
export function CelebrationRow({ celebration: c }: { celebration: Celebration }) {
	const t = useTheme();
	const T = useT();
	const C = useC();
	const when = useWhen();
	const open = useOpenCelebration();
	const sent = useCelebrations((s) => s.sent.includes(keyOf(c)));
	const near = c.daysUntil <= 1;
	const turns = c.turns !== null ? ` · ${fill(C.turns, { age: c.turns })}` : "";
	return (
		<Row
			onPress={() => open(c)}
			chevron={!sent}
			accessibilityLabel={`${c.name}, ${C.occasions[c.occasion]}${turns}, ${when(c)}${sent ? `, ${C.sent}` : ""}`}
			leading={
				<View style={styles.date}>
					<Text serif size={22} weight={600} color={near ? t.c.accent : t.c.ink} style={{ lineHeight: 30 }} allowFontScaling={false}>
						{c.date.day}
					</Text>
					<Text size={11} weight={600} color={t.c.ink2} allowFontScaling={false}>
						{T.dateNames.monthsShort[c.date.month - 1]}
					</Text>
				</View>
			}
			title={c.name}
			subtitle={`${C.occasions[c.occasion]}${turns} · ${when(c)}`}
			trailing={
				sent ? (
					<Text size={13} weight={600} color={t.c.primary}>
						{C.sent}
					</Text>
				) : undefined
			}
		/>
	);
}

/** The nearest unsent celebration, at the top of Home while it is close. */
export function NextCelebration({ celebration: c }: { celebration: Celebration }) {
	const t = useTheme();
	const C = useC();
	const when = useWhen();
	const open = useOpenCelebration();
	return (
		<Pressable
			onPress={() => open(c)}
			accessibilityRole="button"
			accessibilityLabel={`${c.name}, ${C.occasions[c.occasion]}, ${when(c)}. ${C.make}`}
			android_ripple={{ color: t.c.ripple }}
			style={({ pressed }) => [styles.next, { backgroundColor: t.c.accentSoft, opacity: pressed ? 0.9 : 1 }]}
		>
			<Gift size={28} color={t.c.accent} strokeWidth={1.75} />
			<View style={{ flex: 1, minWidth: 0, gap: 2 }}>
				<Text serif size={19} weight={600} numberOfLines={1}>
					{c.name}
				</Text>
				<Text size={14} color={t.c.ink} numberOfLines={2}>
					{C.occasions[c.occasion]} · {when(c)}
				</Text>
				<Text size={14} weight={700} color={t.c.accent} style={{ marginTop: 4 }}>
					{C.make}
				</Text>
			</View>
			<ChevronRight size={18} color={t.c.accent} strokeWidth={2} />
		</Pressable>
	);
}

const styles = StyleSheet.create({
	date: { width: 44, alignItems: "center" },
	next: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 16, overflow: "hidden" },
});

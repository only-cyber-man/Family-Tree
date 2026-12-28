import { useRouter } from "expo-router";
import { View } from "react-native";
import { BackHeader } from "../../src/components/BackHeader";
import { Button } from "../../src/components/Button";
import { CelebrationRow } from "../../src/components/Celebrations";
import { Card, ValueRow } from "../../src/components/List";
import { Screen } from "../../src/components/Screen";
import { Text } from "../../src/components/Text";
import { useUpcomingCelebrations } from "../../src/hooks/useCelebrations";
import { useMe } from "../../src/hooks/useTreeData";
import { useT } from "../../src/i18n";
import { useC } from "../../src/i18n/celebrate";
import { keyOf } from "../../src/lib/celebrate";
import { LIST_MAX } from "../../src/lib/responsive";
import { openCelebration } from "../../src/services/gifts";
import { useTheme } from "../../src/theme/useTheme";

/** Everyone who can be celebrated within a year, nearest first. */
export default function Celebrate() {
	const t = useTheme();
	const T = useT();
	const C = useC();
	const router = useRouter();
	const list = useUpcomingCelebrations();
	const me = useMe();
	return (
		<Screen maxWidth={LIST_MAX} contentStyle={{ gap: 18 }}>
			<BackHeader title={C.title} />
			{list.length ? (
				<Card>
					{list.map((c) => (
						<CelebrationRow key={keyOf(c)} celebration={c} />
					))}
				</Card>
			) : (
				<View style={{ gap: 14, paddingVertical: 12 }}>
					<Text variant="body" color={t.c.ink2} style={{ lineHeight: 22 }}>
						{C.upcomingEmpty}
					</Text>
					{me ? null : <Button kind="secondary" label={T.settings.thisIsMe} onPress={() => router.navigate("/pick-me")} />}
				</View>
			)}
			<Card>
				<ValueRow title={C.myGifts} onPress={() => openCelebration("/celebrate/gifts")} />
			</Card>
		</Screen>
	);
}

import { Check } from "lucide-react-native";
import { BackHeader } from "../../src/components/BackHeader";
import { Card, Row } from "../../src/components/List";
import { Screen } from "../../src/components/Screen";
import { useClose } from "../../src/hooks/useClose";
import { useCountry } from "../../src/hooks/useCelebrations";
import { useC, useCountryNames } from "../../src/i18n/celebrate";
import { LIST_MAX } from "../../src/lib/responsive";
import { useCelebrations } from "../../src/store/celebrations";
import { useTheme } from "../../src/theme/useTheme";

/** Whose Mother's Day it is: the country decides the holiday dates. */
export default function CelebrateCountry() {
	const t = useTheme();
	const C = useC();
	const close = useClose();
	const names = useCountryNames();
	const country = useCountry();
	const set = useCelebrations((s) => s.set);
	const list = Object.entries(names).sort((a, b) => a[1].localeCompare(b[1]));
	return (
		<Screen maxWidth={LIST_MAX} contentStyle={{ gap: 18 }}>
			<BackHeader title={C.settings.country} />
			<Card>
				{list.map(([code, name]) => (
					<Row
						key={code}
						minHeight={52}
						title={name}
						highlighted={code === country}
						trailing={code === country ? <Check size={20} color={t.c.primary} strokeWidth={2.25} /> : undefined}
						onPress={() => {
							set({ country: code });
							close();
						}}
					/>
				))}
			</Card>
		</Screen>
	);
}

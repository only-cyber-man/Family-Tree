import { useMemo } from "react";
import { BackHeader } from "../../src/components/BackHeader";
import { Card, SwitchRow } from "../../src/components/List";
import { Screen } from "../../src/components/Screen";
import { Text } from "../../src/components/Text";
import { useUpcomingCelebrations } from "../../src/hooks/useCelebrations";
import { useC } from "../../src/i18n/celebrate";
import { LIST_MAX } from "../../src/lib/responsive";
import { useCelebrations } from "../../src/store/celebrations";

/** Reminders on or off for each relative. */
export default function CelebratePeople() {
	const C = useC();
	const list = useUpcomingCelebrations(true);
	const muted = useCelebrations((s) => s.muted);
	const setMuted = useCelebrations((s) => s.setMuted);
	const people = useMemo(() => {
		const occasions = new Map<string, { id: string; name: string; on: string[] }>();
		for (const c of list) {
			const p = occasions.get(c.personId) ?? { id: c.personId, name: c.name, on: [] };
			p.on.push(C.occasions[c.occasion]);
			occasions.set(c.personId, p);
		}
		return [...occasions.values()].sort((a, b) => a.name.localeCompare(b.name));
	}, [list, C]);
	return (
		<Screen maxWidth={LIST_MAX} contentStyle={{ gap: 18 }}>
			<BackHeader title={C.settings.people} />
			<Text variant="caption">{people.length ? C.settings.peopleSub : C.upcomingEmpty}</Text>
			{people.length ? (
				<Card>
					{people.map((p) => (
						<SwitchRow key={p.id} title={p.name} subtitle={p.on.join(", ")} value={!muted.includes(p.id)} onChange={(on) => setMuted(p.id, !on)} />
					))}
				</Card>
			) : null}
		</Screen>
	);
}

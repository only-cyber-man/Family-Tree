import { Check, Search } from "lucide-react-native";
import { useContext, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { yearsLabel } from "../lib/format";
import { searchPersons } from "../lib/search";
import type { CalendarDate, Person } from "../lib/types";
import { useTheme } from "../theme/useTheme";
import { Avatar } from "./Avatar";
import { Row } from "./List";
import { Text } from "./Text";
import { SheetScrollContext } from "./Sheet";
import { TextField } from "./TextField";
import { useT } from "../i18n";

/** Search field with a short result list; selection is highlighted in copper. */
export function PersonPicker({
	persons,
	value,
	onChange,
	today,
	pictures,
	exclude,
	placeholder,
	inSheet,
	limit = 6,
	label,
	ranked,
	missing,
}: {
	persons: Person[];
	value: string | null;
	onChange: (id: string) => void;
	today: CalendarDate;
	pictures?: Record<string, string>;
	exclude?: string[];
	placeholder?: string;
	inSheet?: boolean;
	limit?: number;
	label?: string;
	/** Keep the given order (most likely first) instead of sorting by name. */
	ranked?: boolean;
	/** People left out of `persons`; a search that matches them says why. */
	missing?: { person: Person; text: string }[];
}) {
	const t = useTheme();
	const T = useT();
	const [q, setQ] = useState("");
	const box = useRef<View>(null);
	const scrollTo = useContext(SheetScrollContext);
	const reveal = () => scrollTo(box.current);
	const pool = useMemo(() => persons.filter((p) => !exclude?.includes(p.id)), [persons, exclude]);
	const results = useMemo(() => {
		if (q.trim()) return searchPersons(pool, q, limit).map((m) => m.person);
		const sel = pool.find((p) => p.id === value);
		const rest = (ranked ? pool : [...pool].sort((a, b) => a.name.localeCompare(b.name))).filter((p) => p.id !== value);
		return (sel ? [sel, ...rest] : rest).slice(0, limit);
	}, [pool, q, value, limit, ranked]);
	const left = useMemo(() => {
		if (!q.trim() || !missing?.length) return [];
		const texts = new Map(missing.map((m) => [m.person.id, m.text]));
		return searchPersons(missing.map((m) => m.person), q, 2).map((m) => texts.get(m.person.id)!);
	}, [q, missing]);
	return (
		<View ref={box} collapsable={false} style={{ gap: 8 }}>
			<TextField
				label={label}
				inSheet={inSheet}
				value={q}
				onChangeText={(text) => {
					setQ(text);
					reveal();
				}}
				// Once the keyboard is up: the results are below the field.
				onFocus={() => setTimeout(reveal, 350)}
				placeholder={placeholder ?? T.common.searchByName}
				autoCorrect={false}
				autoCapitalize="words"
				returnKeyType="search"
				leading={<Search size={18} color={t.c.ink3} strokeWidth={1.75} />}
			/>
			<View style={{ borderWidth: 1, borderColor: t.c.border, borderRadius: 12, overflow: "hidden" }}>
				{results.length === 0 && left.length ? null : results.length === 0 ? (
					<View style={{ padding: 14 }}>
						<Text variant="caption">{pool.length ? T.common.noOneCalled(q.trim()) : T.common.noOneToChoose}</Text>
					</View>
				) : (
					results.map((p, i) => {
						const on = p.id === value;
						return (
							<Row
								key={p.id}
								minHeight={48}
								onPress={() => onChange(p.id)}
								highlighted={on}
								accessibilityLabel={`${p.name}${on ? `, ${T.common.selected}` : ""}`}
								style={i > 0 ? { borderTopWidth: 1, borderTopColor: t.c.border } : undefined}
								leading={<Avatar name={p.name} gender={p.gender} size={32} uri={pictures?.[p.id]} deceased={!!p.death} />}
								title={p.name}
								subtitle={yearsLabel(p, today)}
								trailing={on ? <Check size={18} color={t.c.accent} strokeWidth={2.5} /> : null}
							/>
						);
					})
				)}
				{left.length ? (
					<View style={[{ padding: 12, gap: 4 }, results.length ? { borderTopWidth: 1, borderTopColor: t.c.border } : null]} accessibilityLiveRegion="polite">
						{left.map((text) => (
							<Text key={text} variant="caption">
								{text}
							</Text>
						))}
					</View>
				) : null}
			</View>
		</View>
	);
}

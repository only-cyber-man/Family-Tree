// What the admin tab shows, worked out from ft_admin_gifts. Pure.

export interface GiftRow {
	id: string;
	created: string;
	email: string;
	occasion: string;
	relation: string;
	tone: string;
	format: string;
	design: string;
	opening: string;
	language: string;
	text: string;
	edited: boolean;
	photos: number;
	sent: boolean;
	/** "", "0", "5", "10", "20" or "skipped". */
	price: string;
	/** When it was first opened, "" if it was not. */
	opened: string;
}

export const ANSWERS = ["0", "5", "10", "20", "skipped"] as const;

export interface Report {
	made: number;
	sent: number;
	opened: number;
	people: number;
	/** Every answer given. */
	answers: Record<string, number>;
	/** The same, counting only each person's latest answer. */
	answersByPerson: Record<string, number>;
	/** Mean of the dollar answers, skipped ones left out; null without any. */
	average: number | null;
	averageByPerson: number | null;
}

const count = (values: string[]) => {
	const out: Record<string, number> = Object.fromEntries(ANSWERS.map((a) => [a, 0]));
	values.forEach((v) => (out[v] = (out[v] ?? 0) + 1));
	return out;
};
const mean = (values: string[]) => {
	const dollars = values.filter((v) => v !== "skipped").map(Number);
	return dollars.length ? dollars.reduce((a, b) => a + b, 0) / dollars.length : null;
};

/** Only gifts whose link really left are counted beyond `made`. */
export const reportOf = (rows: GiftRow[]): Report => {
	const sent = rows.filter((r) => r.sent);
	const answered = sent.filter((r) => r.price).sort((a, b) => a.created.localeCompare(b.created));
	const latest = new Map<string, string>();
	for (const r of answered) {
		// Someone who skips later has still answered before.
		if (r.price !== "skipped" || !latest.has(r.email)) {
			latest.set(r.email, r.price);
		}
	}
	const all = answered.map((r) => r.price);
	const each = Array.from(latest.values());
	return {
		made: rows.length,
		sent: sent.length,
		opened: sent.filter((r) => r.opened).length,
		people: new Set(sent.map((r) => r.email)).size,
		answers: count(all),
		answersByPerson: count(each),
		average: mean(all),
		averageByPerson: mean(each),
	};
};

/** Values of one column with how often each was sent and opened, most used first. */
export const breakdown = (rows: GiftRow[], key: "occasion" | "relation" | "tone" | "format" | "design" | "opening" | "language" | "text") => {
	const out = new Map<string, { value: string; sent: number; opened: number; edited: number }>();
	for (const r of rows) {
		if (!r.sent || !r[key]) {
			continue;
		}
		const x = out.get(r[key]) ?? { value: r[key], sent: 0, opened: 0, edited: 0 };
		x.sent++;
		x.opened += r.opened ? 1 : 0;
		x.edited += r.edited ? 1 : 0;
		out.set(r[key], x);
	}
	return Array.from(out.values()).sort((a, b) => b.sent - a.sent || a.value.localeCompare(b.value));
};

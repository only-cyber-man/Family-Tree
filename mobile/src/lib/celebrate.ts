import type { CelebrateWords } from "../i18n/celebrate";
import { celebrationsFor, isoDay, type Celebration, type Occasion, type PlanOptions } from "./celebrations/plan";
import type { KinLink } from "./celebrations/kin";
import { addDays, toJsDate } from "./dates";
import { firstName } from "./format";
import type { CalendarDate, Graph } from "./types";
import type { PlannedReminder } from "./upcoming";

// Celebration reminders and the links they open. Pure.

export const EVE_HOUR = 10;
export const DAY_HOUR = 9;

/** The tones offered right on the notification: Android shows three buttons at most. */
export const NOTIFICATION_TONES = ["tender", "funny", "short"] as const;
export const TONES = ["tender", "funny", "proud", "nostalgic", "short"] as const;
export type Tone = (typeof TONES)[number];

export const TONE_ACTION = "tone-";
export const toneOfAction = (action: string | undefined): Tone | undefined => TONES.find((t) => action === TONE_ACTION + t);

export const kinLinks = (graph: Pick<Graph, "edges">): KinLink[] => graph.edges.map((e) => ({ source: e.source, target: e.target, name: e.name }));

/** The nearest day of each occasion for the living relatives of `me`. */
export function upcomingCelebrations(graph: Pick<Graph, "persons" | "edges">, me: string, today: CalendarDate, options: PlanOptions): Celebration[] {
	const people = graph.persons.map((p) => ({ id: p.id, name: p.name, gender: p.gender, birth: p.birth ?? null, dead: !!p.death }));
	return celebrationsFor(me, people, kinLinks(graph), today, options);
}

/** Same key as the server's ft_gifts rows give: person, occasion, day. */
export const giftKey = (personId: string, occasion: string, date: string) => `${personId} ${occasion} ${date}`;
export const keyOf = (c: Celebration) => giftKey(c.personId, c.occasion, isoDay(c.date));

export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, k) => (k in values ? String(values[k]) : all));

export interface CelebrationReminder extends PlannedReminder {
	/** Set when the notification is about one person: it can offer tones. */
	single: { personId: string; occasion: Occasion; date: string } | null;
	/** Keys of the matching rows in the date list, for its bell. */
	eventKeys: string[];
}

/**
 * 10:00 the day before, then 9:00 on the day. People whose gift was already
 * sent are left out of both. Everyone celebrated on one day shares a notification.
 */
export function planCelebrations(list: Celebration[], sent: Iterable<string>, now: Date, C: CelebrateWords): CelebrationReminder[] {
	const done = new Set(sent);
	const days = new Map<string, Celebration[]>();
	for (const c of list) {
		if (!done.has(keyOf(c))) {
			const key = isoDay(c.date);
			days.set(key, [...(days.get(key) ?? []), c]);
		}
	}
	const out: CelebrationReminder[] = [];
	for (const [date, group] of days) {
		const only = group.length === 1 ? group[0] : null;
		const eventKeys = group.filter((c) => c.occasion === "birthday").map((c) => `b:${c.personId}:${c.date.year}`);
		for (const when of ["eve", "day"] as const) {
			let title: string;
			if (only) {
				title = fill(C[when][only.occasion], { name: firstName(only.name) });
			} else {
				const names = group.slice(0, 2).map((c) => firstName(c.name)).join(", ");
				title = fill(when === "eve" ? C.eveMany : C.dayMany, { names: group.length > 2 ? fill(C.andMore, { names, n: group.length - 2 }) : names });
			}
			out.push({
				id: `c:${date}:${when}`,
				eventKey: eventKeys[0] ?? `c:${date}`,
				eventKeys,
				personId: group[0].personId,
				fireAt: when === "eve" ? toJsDate(addDays(group[0].date, -1), EVE_HOUR) : toJsDate(group[0].date, DAY_HOUR),
				title,
				body: only ? (when === "eve" ? C.eveBody : C.dayBody) : C.manyBody,
				single: only ? { personId: only.personId, occasion: only.occasion, date } : null,
			});
		}
	}
	return out.filter((r) => r.fireAt.getTime() > now.getTime()).sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}

export interface GiftTarget {
	treeId: string;
	personId: string;
	occasion: string;
	date: string;
	tone?: string;
}

/** The page of the website where this gift is made. `me` helps where nobody is linked to the account. */
export function giftPath(g: GiftTarget, me: string | null): string {
	const query = [
		["tree", g.treeId],
		["person", g.personId],
		["occasion", g.occasion],
		["date", g.date],
		["tone", g.tone],
		["me", me],
	]
		.filter((x): x is [string, string] => !!x[1])
		.map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
		.join("&");
	return `/celebrate/new?${query}`;
}

/** The website page that signs the browser in with a one-time code, then goes to `path`. */
export const enterUrl = (origin: string, path: string, code: string | null, lang: string) =>
	`${origin}/celebrate/enter?${code ? `code=${encodeURIComponent(code)}&` : ""}lang=${lang}&to=${encodeURIComponent(path)}`;

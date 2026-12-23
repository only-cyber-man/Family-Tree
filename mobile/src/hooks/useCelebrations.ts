import { getLocales } from "expo-localization";
import { useEffect, useMemo } from "react";
import { AppState } from "react-native";
import { giftsOpen, listSentGifts } from "../lib/api";
import { giftKey, upcomingCelebrations } from "../lib/celebrate";
import { countryOf, isoDay, type Celebration } from "../lib/celebrations/plan";
import { addDays, todayDate } from "../lib/dates";
import { hasPermission, requestPermission } from "../services/notifications";
import { useCelebrations } from "../store/celebrations";
import { epochGuard } from "../store/epoch";
import { useSession } from "../store/session";
import { useGraph, useMe, useToday } from "./useTreeData";

/** The phone's region, "PL". */
export function deviceCountry(): string {
	try {
		const first = getLocales()[0];
		return first?.regionCode?.toUpperCase() || countryOf(first?.languageTag);
	} catch {
		return "GB";
	}
}

export function useCountry(): string {
	const chosen = useCelebrations((s) => s.country);
	return useMemo(() => chosen ?? deviceCountry(), [chosen]);
}

/** Who can be celebrated within a year; `everyone` also lists people who were switched off. */
export function useUpcomingCelebrations(everyone = false): Celebration[] {
	const graph = useGraph();
	const me = useMe()?.id;
	const today = useToday();
	const country = useCountry();
	const extended = useCelebrations((s) => s.extended);
	const muted = useCelebrations((s) => s.muted);
	return useMemo(
		() => (graph && me ? upcomingCelebrations(graph, me, today, { country, extended, muted: everyone ? [] : muted }) : []),
		[graph, me, today, country, extended, muted, everyone],
	);
}

const FRESH_MS = 5_000;

/** Asks the server whether gifts are open and which were sent; the last answer stays while offline. */
async function refresh(user: { id: string; email?: string }) {
	const valid = epochGuard();
	const open = await giftsOpen({ id: user.id, email: user.email ?? "" });
	if (!valid()) return;
	useCelebrations.getState().set({ open });
	if (!open) return;
	const gifts = await listSentGifts(user.id, isoDay(addDays(todayDate(), -1)));
	if (!valid()) return;
	const sent = gifts.map((g) => giftKey(g.person, g.occasion, g.date.slice(0, 10))).sort();
	// The same list again must not re-plan every notification.
	if (sent.join() !== useCelebrations.getState().sent.join()) useCelebrations.getState().set({ sent });
}

/** Keeps the launch switch and the sent gifts current, and asks once for notifications. */
export function useCelebrationSync() {
	const user = useSession((s) => s.user);
	const hydrated = useCelebrations((s) => s.hydrated);
	const { open, enabled, asked, visits } = useCelebrations();
	const anyone = useUpcomingCelebrations().length > 0;

	useEffect(() => {
		if (!user || !hydrated) return;
		let last = 0;
		const run = () => {
			if (Date.now() - last < FRESH_MS) return;
			last = Date.now();
			refresh(user).catch(() => undefined);
		};
		run();
		// Coming back from the website is when a gift may just have been sent. On
		// iOS the page sits on top of the app, so closing it counts as a visit instead.
		const sub = AppState.addEventListener("change", (state) => state === "active" && run());
		return () => sub.remove();
	}, [user, hydrated, visits]);

	useEffect(() => {
		if (!hydrated || !user || !open || !enabled || asked || !anyone) return;
		// After the first screen has settled, and only when there is someone to remind about.
		const id = setTimeout(async () => {
			const had = await hasPermission().catch(() => true);
			if (!had) await requestPermission().catch(() => false);
			useCelebrations.getState().set({ asked: true });
		}, 1500);
		return () => clearTimeout(id);
	}, [hydrated, user, open, enabled, asked, anyone]);
}

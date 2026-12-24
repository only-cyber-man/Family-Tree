import { useCallback, useEffect, useMemo, useState } from "react";
import { AppState, Linking } from "react-native";
import { cancelReminders, hasPermission, planFor, requestPermission, scheduleReminders, type CelebrationPlan } from "../services/notifications";
import { useCelebrations } from "../store/celebrations";
import { getT } from "../i18n";
import { epochGuard } from "../store/epoch";
import { useSession } from "../store/session";
import { useSettings } from "../store/settings";
import { toast } from "../store/toast";
import { useTree } from "../store/tree";
import { useUpcomingCelebrations } from "./useCelebrations";
import { useMe } from "./useTreeData";

/** Opt in: asks for permission (only here, never at launch) and turns reminders on. */
export function useEnableReminders() {
	const setReminders = useSettings((s) => s.setReminders);
	return useCallback(async (): Promise<boolean> => {
		const ok = await requestPermission().catch(() => false);
		const T = getT().toastsReminders;
		if (ok) {
			setReminders({ enabled: true });
			toast(T.on, "success");
		} else {
			setReminders({ enabled: false });
			toast(T.off, "error", { label: T.settings, onPress: () => Linking.openSettings() });
		}
		return ok;
	}, [setReminders]);
}

/** Null while celebrations are switched off, closed on the server, or the user is not in the tree. */
export function useCelebrationPlan(): CelebrationPlan | null {
	const list = useUpcomingCelebrations();
	const me = useMe()?.id;
	const { open, enabled, sent, muted, hydrated } = useCelebrations();
	return useMemo(
		() => (hydrated && open && enabled && me ? { list, sent, covered: new Set([...muted, ...list.filter((c) => c.occasion === "birthday").map((c) => c.personId)]) } : null),
		[list, me, open, enabled, sent, muted, hydrated],
	);
}

/**
 * Whether notifications are allowed, kept current: the answer to the system
 * question, or a change in the phone's settings, arrives while the app is
 * inactive, and nothing can be scheduled before it. Null until it is known.
 */
export function useAllowed(): boolean | null {
	const [allowed, setAllowed] = useState<boolean | null>(null);
	useEffect(() => {
		const check = () => {
			hasPermission()
				.then(setAllowed)
				.catch(() => undefined);
		};
		check();
		const sub = AppState.addEventListener("change", (state) => state === "active" && check());
		return () => sub.remove();
	}, []);
	return allowed;
}

/** Re-schedules local reminders whenever the tree, the preferences or the permission change. */
export function useReminderSync() {
	const full = useTree((s) => s.full);
	const reminders = useSettings((s) => s.reminders);
	const userId = useSession((s) => s.user?.id);
	// Reminder texts are in the app language: re-schedule when it changes.
	const language = useSettings((s) => s.language);
	const celebrate = useCelebrationPlan();
	const allowed = useAllowed();
	useEffect(() => {
		const valid = epochGuard();
		const id = setTimeout(() => {
			if ((!reminders.enabled && !celebrate) || !full || !userId) {
				if (!reminders.enabled && !celebrate) cancelReminders().catch(() => undefined);
				return;
			}
			// Stops (and cancels again) if the account changes mid-loop. Reminder
			// ids are deterministic, so an overlapping newer run simply overwrites.
			scheduleReminders(full, reminders.enabled ? reminders : null, celebrate, userId, valid).catch(() => undefined);
		}, 800);
		return () => clearTimeout(id);
	}, [full, reminders, celebrate, userId, language, allowed]);
}

/** Event keys that have a reminder in the current (capped) plan. */
export function useScheduledEventKeys(): Set<string> {
	const full = useTree((s) => s.full);
	const reminders = useSettings((s) => s.reminders);
	const celebrate = useCelebrationPlan();
	return useMemo(() => {
		if (!full) return new Set<string>();
		return new Set(planFor(full, reminders.enabled ? reminders : null, celebrate).flatMap((r) => ("eventKeys" in r ? r.eventKeys : [r.eventKey])));
	}, [full, reminders, celebrate]);
}

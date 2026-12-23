import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { todayDate } from "../lib/dates";
import { getT } from "../i18n";
import { getC } from "../i18n/celebrate";
import { NOTIFICATION_TONES, planCelebrations, TONE_ACTION, type CelebrationReminder } from "../lib/celebrate";
import type { Celebration } from "../lib/celebrations/plan";
import { buildGraph } from "../lib/graph";
import { createLatestRunner } from "../lib/serial";
import type { FullTree } from "../lib/types";
import { MAX_SCHEDULED, planReminders, upcomingEvents, type PlannedReminder, type ReminderPrefs } from "../lib/upcoming";

// Local reminders only: there is no notification backend. Everything is
// scheduled on-device from the birth and death dates in the tree.

export const CHANNEL_ID = "reminders";
const KIND = "ft-reminder";
export const CELEBRATE_CHANNEL_ID = "celebrations";
const CELEBRATE_CATEGORY = "celebrate";

Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldShowBanner: true,
		shouldShowList: true,
		shouldPlaySound: false,
		shouldSetBadge: false,
	}),
});

export async function ensureChannel() {
	if (Platform.OS !== "android") return;
	await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
		name: getT().toastsReminders.channel,
		importance: Notifications.AndroidImportance.DEFAULT,
		lightColor: "#2F5D46",
	});
}

/** The channel and the tone buttons, in the app language. */
async function ensureCelebrations() {
	const C = getC();
	if (Platform.OS === "android") {
		await Notifications.setNotificationChannelAsync(CELEBRATE_CHANNEL_ID, { name: C.channel, importance: Notifications.AndroidImportance.DEFAULT, lightColor: "#2F5D46" });
	}
	await Notifications.setNotificationCategoryAsync(
		CELEBRATE_CATEGORY,
		NOTIFICATION_TONES.map((tone) => ({ identifier: TONE_ACTION + tone, buttonTitle: C.tones[tone], options: { opensAppToForeground: true } })),
	);
}

export async function hasPermission(): Promise<boolean> {
	const s = await Notifications.getPermissionsAsync();
	return s.granted || s.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

/** Asks only when the user opts in (onboarding 2 or the first "Remind me"). */
export async function requestPermission(): Promise<boolean> {
	await ensureChannel();
	if (await hasPermission()) return true;
	const s = await Notifications.requestPermissionsAsync();
	return s.granted;
}

/** What the celebration reminders are planned from; null while they are off. */
export interface CelebrationPlan {
	list: Celebration[];
	sent: string[];
	/** Everyone whose birthday they cover, or whom the user switched off. */
	covered: ReadonlySet<string>;
}

const isCelebration = (r: PlannedReminder | CelebrationReminder): r is CelebrationReminder => "single" in r;

export function planFor(full: FullTree, prefs: ReminderPrefs | null, celebrate: CelebrationPlan | null = null, now = new Date()): (PlannedReminder | CelebrationReminder)[] {
	const g = buildGraph(full);
	// Reminder texts are written in the app language at scheduling time; a
	// language change re-schedules (see useReminderSync).
	const dates = prefs ? planReminders(upcomingEvents(g.persons, todayDate(now)), prefs, now, undefined, getT(), celebrate?.covered) : [];
	if (!celebrate) return dates;
	return [...dates, ...planCelebrations(celebrate.list, celebrate.sent, now, getC())].sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime()).slice(0, MAX_SCHEDULED);
}

export function deepLink(treeId: string, personId: string) {
	return `familytree://tree/${treeId}/person/${personId}`;
}

export async function cancelReminders() {
	const scheduled = await Notifications.getAllScheduledNotificationsAsync();
	await Promise.all(
		scheduled.filter((n) => n.content.data?.kind === KIND).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
	);
}

const runLatest = createLatestRunner();

/**
 * Replaces all scheduled reminders with the plan for this tree. Runs are
 * serialized and a newer call supersedes an older one (e.g. switching from
 * tree A to tree B), so an older run never keeps scheduling after it.
 * `isCurrent` is the account epoch: when it flips, the run cancels everything.
 */
export function scheduleReminders(full: FullTree, prefs: ReminderPrefs | null, celebrate: CelebrationPlan | null, userId: string, isCurrent: () => boolean = () => true): Promise<number> {
	return runLatest((isLatest) => scheduleNow(full, prefs, celebrate, userId, isCurrent, isLatest), 0);
}

async function scheduleNow(full: FullTree, prefs: ReminderPrefs | null, celebrate: CelebrationPlan | null, userId: string, isCurrent: () => boolean, isLatest: () => boolean): Promise<number> {
	await cancelReminders();
	if (!isCurrent() || !isLatest() || !(await hasPermission())) return 0;
	await ensureChannel();
	if (celebrate) await ensureCelebrations().catch(() => undefined);
	const plan = planFor(full, prefs, celebrate);
	let n = 0;
	for (const r of plan) {
		// Stop as soon as the account changed (sign-out / switch) or a newer run was requested.
		if (!isCurrent() || !isLatest()) break;
		if (isCelebration(r)) {
			await Notifications.scheduleNotificationAsync({
				identifier: r.id,
				content: {
					title: r.title,
					body: r.body,
					...(r.single ? { categoryIdentifier: CELEBRATE_CATEGORY } : null),
					data: { kind: KIND, celebrate: r.single ?? "list", treeId: full.tree.id, userId },
				},
				trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.fireAt, channelId: CELEBRATE_CHANNEL_ID },
			});
			n++;
			continue;
		}
		await Notifications.scheduleNotificationAsync({
			identifier: r.id,
			content: {
				title: r.title,
				body: r.body,
				// userId: a tap is only honoured for the account that scheduled it.
				data: { kind: KIND, url: deepLink(full.tree.id, r.personId), treeId: full.tree.id, personId: r.personId, userId },
			},
			trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.fireAt, channelId: CHANNEL_ID },
		});
		n++;
	}
	// A wipe may have cancelled before our last schedule call landed: cancel again.
	if (!isCurrent()) {
		await cancelReminders();
		return 0;
	}
	return n;
}

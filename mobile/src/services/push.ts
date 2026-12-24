import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { getT } from "../i18n";
import { deletePushAddress, savePushAddress } from "../lib/api";
import { pb } from "../lib/pb";
import { pushId } from "../lib/push";
import { epochGuard } from "../store/epoch";
import { useSettings } from "../store/settings";

// Occasional messages from Family Tree, sent with ../../notify.sh. The server
// keeps this phone's push address only while the account is signed in here and
// the switch in Settings is on. Reminders do not use it: they stay local.

export const TIPS_CHANNEL_ID = "tips";

/** Needs the notification permission; never asks for it. */
export async function registerPush(userId: string, lang: string): Promise<void> {
	const valid = epochGuard();
	const platform = Platform.OS === "ios" ? "ios" : "android";
	if (platform === "android") {
		await Notifications.setNotificationChannelAsync(TIPS_CHANNEL_ID, {
			name: getT().settings.tips,
			importance: Notifications.AndroidImportance.DEFAULT,
			lightColor: "#2F5D46",
		});
	}
	const token = String((await Notifications.getDevicePushTokenAsync()).data);
	const id = pushId(userId, token);
	const old = useSettings.getState().pushId;
	if (!valid()) return;
	// Remembered before it is saved: a sign-out right now still knows what to delete.
	useSettings.getState().setPushId(id);
	await savePushAddress({ id, user: userId, token, platform, lang });
	// Signed out meanwhile, or the system gave this phone a new address.
	if (!valid()) await deletePushAddress(id, pb.authStore.token).catch(() => undefined);
	else if (old && old !== id) await deletePushAddress(old, pb.authStore.token).catch(() => undefined);
}

/** Switched off or signing out. Call before the session is cleared; does not wait for it. */
export async function unregisterPush(): Promise<void> {
	const { pushId: id, setPushId } = useSettings.getState();
	const token = pb.authStore.token;
	if (!id) return;
	try {
		await deletePushAddress(id, token);
	} finally {
		if (useSettings.getState().pushId === id) setPushId(null);
	}
}

import Constants from "expo-constants";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Share } from "lucide-react-native";
import { useState } from "react";
import { Alert, Linking, Pressable, View } from "react-native";
import { Avatar } from "../../src/components/Avatar";
import { Button } from "../../src/components/Button";
import { Notice } from "../../src/components/Feedback";
import { Card, Row, SectionHeader, SwitchRow, ValueRow } from "../../src/components/List";
import { Screen } from "../../src/components/Screen";
import { Text } from "../../src/components/Text";
import { useAllowed, useEnableReminders } from "../../src/hooks/useReminders";
import { useCountry } from "../../src/hooks/useCelebrations";
import { useCountryNames, useC } from "../../src/i18n/celebrate";
import { requestPermission } from "../../src/services/notifications";
import { useCelebrations } from "../../src/store/celebrations";
import { useIsOwner, useMe, useVisibility } from "../../src/hooks/useTreeData";
import { errorMessage } from "../../src/lib/errors";
import { WEB_ORIGIN } from "../../src/lib/ics";
import { openCelebration } from "../../src/services/gifts";
import { shareIcs } from "../../src/services/exportIcs";
import { useSession } from "../../src/store/session";
import { useSettings, type ReminderSettings } from "../../src/store/settings";
import { toast } from "../../src/store/toast";
import { useTree } from "../../src/store/tree";
import { useTheme } from "../../src/theme/useTheme";
import { useT } from "../../src/i18n";
import { PreferencesCard } from "../../src/components/Preferences";
import { AdBanner } from "../../src/components/AdBanner";
import { READING_MAX } from "../../src/lib/responsive";

export default function Settings() {
	const t = useTheme();
	const T = useT();
	const router = useRouter();
	const user = useSession((s) => s.user);
	const signOut = useSession((s) => s.signOut);
	const reminders = useSettings((s) => s.reminders);
	const setReminders = useSettings((s) => s.setReminders);
	const enableReminders = useEnableReminders();
	const tips = useSettings((s) => s.tips);
	const setTips = useSettings((s) => s.setTips);
	const allowed = useAllowed();
	const full = useTree((s) => s.full);
	const { visible } = useVisibility();
	const owner = useIsOwner();
	const me = useMe();
	const [exporting, setExporting] = useState(false);
	const C = useC();
	const celebrations = useCelebrations();
	const blocked = useAllowed() === false && celebrations.enabled && celebrations.asked;
	const country = useCountry();
	const countryNames = useCountryNames();

	const toggleCelebrations = async (on: boolean) => {
		celebrations.set({ enabled: on });
		if (!on) return;
		celebrations.set({ asked: true });
		if (!(await requestPermission().catch(() => false))) toast(C.settings.permission, "error", { label: T.toastsReminders.settings, onPress: () => Linking.openSettings() });
	};

	const toggleTips = async (on: boolean) => {
		setTips(on);
		if (on && !(await requestPermission().catch(() => false))) toast(T.toastsReminders.off, "error", { label: T.toastsReminders.settings, onPress: () => Linking.openSettings() });
	};

	const toggle = (key: keyof Omit<ReminderSettings, "enabled">) => async (on: boolean) => {
		if (on && !reminders.enabled) {
			const ok = await enableReminders();
			if (!ok) return;
		}
		setReminders({ [key]: on });
	};

	const exportIcs = async () => {
		if (!full || !visible) return;
		setExporting(true);
		try {
			await shareIcs(full.tree.id, full.tree.name, visible.persons);
		} catch (e) {
			toast(errorMessage(e, T), "error");
		} finally {
			setExporting(false);
		}
	};

	const confirmSignOut = () =>
		Alert.alert(
			T.settings.signOutTitle,
			T.settings.signOutBody,
			[
			{ text: T.common.cancel, style: "cancel" },
			{
				text: T.settings.signOut,
				style: "destructive",
				onPress: () => {
					signOut();
				},
			},
			],
		);

	const account = () =>
		Alert.alert(user?.name || user?.username || T.settings.account, T.settings.accountBody, [
			{ text: T.settings.openWebsite, onPress: () => WebBrowser.openBrowserAsync(WEB_ORIGIN) },
			{ text: T.common.close, style: "cancel" },
		]);

	return (
		<Screen tabs maxWidth={READING_MAX} contentStyle={{ gap: 18 }}>
			<Text variant="display" accessibilityRole="header">
				{T.settings.title}
			</Text>
			<Card>
				<Row
					onPress={account}
					chevron
					leading={<Avatar name={user?.name || user?.username || "?"} color={t.c.primary} size={48} />}
					title={
						<Text size={16} weight={600}>
							{user?.name || user?.username}
						</Text>
					}
					subtitle={`${user?.username ?? ""}${user?.email ? ` · ${user.email}` : ""}`}
				/>
			</Card>

			<View style={{ gap: 8 }}>
				<SectionHeader title={T.prefs.appearance} />
				<PreferencesCard />
			</View>

			{celebrations.open ? (
				<View style={{ gap: 8 }}>
					<SectionHeader title={C.settings.title} />
					{blocked ? (
						<Notice
							actions={
								<Pressable
									onPress={() => Linking.openSettings()}
									accessibilityRole="button"
									style={{ height: 34, paddingHorizontal: 12, borderRadius: 999, justifyContent: "center", backgroundColor: t.c.ink }}
								>
									<Text size={13} weight={600} color={t.c.bg}>
										{T.common.openSettings}
									</Text>
								</Pressable>
							}
						>
							{C.settings.permission}
						</Notice>
					) : null}
					<Card>
						<SwitchRow title={C.settings.on} subtitle={C.settings.onSub} value={celebrations.enabled} onChange={toggleCelebrations} />
						<SwitchRow title={C.settings.extended} subtitle={C.settings.extendedSub} value={celebrations.extended} onChange={(extended) => celebrations.set({ extended })} />
						<ValueRow title={C.settings.people} onPress={() => router.navigate("/celebrate/people")} />
						<ValueRow title={C.settings.country} value={countryNames[country] ?? country} onPress={() => router.navigate("/celebrate/country")} />
						<ValueRow title={C.myGifts} onPress={() => openCelebration("/celebrate/gifts")} />
					</Card>
					<Text variant="small">{C.settings.note}</Text>
				</View>
			) : null}

			<View style={{ gap: 8 }}>
				<SectionHeader title={T.settings.reminders} />
				<Card>
					<SwitchRow title={T.settings.birthdays} subtitle={T.settings.dayBefore} value={reminders.enabled && reminders.birthdays} onChange={toggle("birthdays")} />
					<SwitchRow title={T.settings.remembranceDays} subtitle={T.settings.onTheDay} value={reminders.enabled && reminders.remembrance} onChange={toggle("remembrance")} />
					<SwitchRow title={T.settings.roundEarly} subtitle={T.settings.roundAges} value={reminders.enabled && reminders.roundEarly} onChange={toggle("roundEarly")} />
				</Card>
				<Text variant="small">{T.settings.remindersNote}</Text>
			</View>

			<Card>
				<SwitchRow title={T.settings.tips} subtitle={T.settings.tipsSub} value={tips && allowed !== false} onChange={toggleTips} />
			</Card>

			{full ? (
				<View style={{ gap: 8 }}>
					<SectionHeader title={full.tree.name} />
					<Card>
						{owner ? (
							<ValueRow
								title={T.settings.whoCanSee}
								value={full.tree.invited.length ? T.settings.viewers(full.tree.invited.length) : T.settings.onlyYou}
								onPress={() => router.navigate("/invited")}
							/>
						) : null}
						<ValueRow
							title={exporting ? T.settings.preparing : T.settings.exportIcs}
							onPress={exportIcs}
							icon={<Share size={18} color={t.c.ink3} strokeWidth={1.75} />}
						/>
						<ValueRow title={T.settings.thisIsMe} value={me?.name ?? T.settings.notSet} onPress={() => router.navigate("/pick-me")} />
						<ValueRow title={T.settings.switchTree} onPress={() => router.navigate("/trees")} />
					</Card>
				</View>
			) : null}

			<View style={{ gap: 8 }}>
				<SectionHeader title={T.settings.about} />
				<Card>
					<ValueRow title={T.settings.privacy} onPress={() => WebBrowser.openBrowserAsync(`${WEB_ORIGIN}/privacy`)} />
				</Card>
			</View>

			<AdBanner placement="settings" />

			<Button kind="destructive" size="md" label={T.settings.signOut} onPress={confirmSignOut} style={{ height: 50 }} />
			<Button
				kind="destructive"
				size="md"
				label={T.settings.deleteAccount}
				style={{ height: 50, borderColor: "transparent" }}
				onPress={() =>
					Alert.alert(
						T.settings.deleteTitle,
						T.settings.deleteBody,
						[
							{ text: T.common.cancel, style: "cancel" },
							{ text: T.common.continue, style: "destructive", onPress: () => router.navigate("/delete-account") },
						],
					)
				}
			/>
			<Text variant="small" center>
				{T.settings.footer(Constants.expoConfig?.version ?? "1.0")}
			</Text>
		</Screen>
	);
}

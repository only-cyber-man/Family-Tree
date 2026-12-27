import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LanguagePreference } from "../i18n";
import type { ThemePreference } from "../theme/theme";

export interface ReminderSettings {
	/** Opt-in: nothing is scheduled until the user turns reminders on. */
	enabled: boolean;
	birthdays: boolean;
	remembrance: boolean;
	roundEarly: boolean;
}

interface SettingsState {
	hydrated: boolean;
	theme: ThemePreference;
	/** "system" follows the device language when the app has it. Device-wide, kept across accounts. */
	language: LanguagePreference;
	onboardingDone: boolean;
	activeTreeId: string | null;
	/**
	 * "This is me", per tree. The design proposes ft_trees.meNode; until that
	 * exists the choice is made once and kept on this device.
	 */
	meByTree: Record<string, string>;
	reminders: ReminderSettings;
	/** Relationship suggestions turned down, per tree (suggestionKey in lib/relate.ts). */
	skipped: Record<string, string[]>;
	/** Occasional messages from Family Tree (push). */
	tips: boolean;
	/** Record id of this phone's push address, while it is on the server. */
	pushId: string | null;
	/** Remembered for the "Please sign in again" screen. */
	lastLogin: string | null;
	/** The account whose data (caches, choices) is on this device. */
	accountId: string | null;
	setAccountId: (id: string | null) => void;
	/** Forget per-account choices: reminders opt-in, "This is me", last login. */
	clearAccount: () => void;
	setTheme: (t: ThemePreference) => void;
	setLanguage: (l: LanguagePreference) => void;
	finishOnboarding: () => void;
	setActiveTree: (id: string | null) => void;
	setMe: (treeId: string, nodeId: string | null) => void;
	setReminders: (patch: Partial<ReminderSettings>) => void;
	setSkipped: (treeId: string, key: string, on: boolean) => void;
	setTips: (on: boolean) => void;
	setPushId: (id: string | null) => void;
	setLastLogin: (login: string | null) => void;
}

export const useSettings = create<SettingsState>()(
	persist(
		(set) => ({
			hydrated: false,
			theme: "system",
			language: "system",
			onboardingDone: false,
			activeTreeId: null,
			meByTree: {},
			skipped: {},
			reminders: { enabled: false, birthdays: true, remembrance: true, roundEarly: false },
			tips: true,
			pushId: null,
			lastLogin: null,
			accountId: null,
			setAccountId: (accountId) => set({ accountId }),
			clearAccount: () =>
				set((s) => ({
					accountId: null,
					lastLogin: null,
					meByTree: {},
					skipped: {},
					tips: true,
					pushId: null,
					reminders: { ...s.reminders, enabled: false },
				})),
			setTheme: (theme) => set({ theme }),
			setLanguage: (language) => set({ language }),
			finishOnboarding: () => set({ onboardingDone: true }),
			setActiveTree: (activeTreeId) => set({ activeTreeId }),
			setMe: (treeId, nodeId) =>
				set((s) => {
					const meByTree = { ...s.meByTree };
					if (nodeId) meByTree[treeId] = nodeId;
					else delete meByTree[treeId];
					return { meByTree };
				}),
			setReminders: (patch) => set((s) => ({ reminders: { ...s.reminders, ...patch } })),
			setSkipped: (treeId, key, on) =>
				set((s) => {
					const rest = (s.skipped[treeId] ?? []).filter((k) => k !== key);
					return { skipped: { ...s.skipped, [treeId]: on ? [...rest, key] : rest } };
				}),
			setTips: (tips) => set({ tips }),
			setPushId: (pushId) => set({ pushId }),
			setLastLogin: (lastLogin) => set({ lastLogin }),
		}),
		{
			name: "ft.settings",
			storage: createJSONStorage(() => AsyncStorage),
			partialize: ({ hydrated: _h, ...rest }) => rest,
			onRehydrateStorage: () => () => useSettings.setState({ hydrated: true }),
		},
	),
);

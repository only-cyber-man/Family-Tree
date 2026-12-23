import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface CelebrationsState {
	hydrated: boolean;
	/** On by default. */
	enabled: boolean;
	/** Also aunts, uncles, cousins, nieces and nephews. */
	extended: boolean;
	/** ISO country of the holiday dates; null follows the phone's region. */
	country: string | null;
	/** The system permission was asked for; it is never asked twice. */
	asked: boolean;
	/** People the user switched off (person ids of any tree). */
	muted: string[];
	/** Whether the server has opened gifts for this account. */
	open: boolean;
	/** Gifts already sent, "person occasion date". */
	sent: string[];
	/** Counts closed gift pages: each may have sent a gift. */
	visits: number;
	set: (patch: Partial<Pick<CelebrationsState, "enabled" | "extended" | "country" | "asked" | "open" | "sent" | "visits">>) => void;
	setMuted: (personId: string, muted: boolean) => void;
	/** Everything that belongs to the account; device choices stay. */
	clearAccount: () => void;
}

export const useCelebrations = create<CelebrationsState>()(
	persist(
		(set) => ({
			hydrated: false,
			enabled: true,
			extended: false,
			country: null,
			asked: false,
			muted: [],
			open: false,
			sent: [],
			visits: 0,
			set: (patch) => set(patch),
			setMuted: (id, muted) => set((s) => ({ muted: muted ? [...s.muted.filter((x) => x !== id), id] : s.muted.filter((x) => x !== id) })),
			clearAccount: () => set({ enabled: true, extended: false, muted: [], open: false, sent: [] }),
		}),
		{
			name: "ft.celebrations",
			storage: createJSONStorage(() => AsyncStorage),
			partialize: ({ hydrated: _h, visits: _v, ...rest }) => rest,
			onRehydrateStorage: () => () => useCelebrations.setState({ hydrated: true }),
		},
	),
);

import { ReactNode, useMemo } from "react";
import { View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../theme/useTheme";

/**
 * Keeps the whole app clear of the side safe areas.
 *
 * An iPhone Duo shows the clock and status icons in a rail along one side of
 * the screen, reported as a left or right inset; other phones and tablets in
 * portrait report 0. The side insets are applied once here and zeroed for
 * everything below, so screens that add `insets.left` / `insets.right`
 * themselves do not pad twice.
 */
export function SideSafeArea({ children }: { children: ReactNode }) {
	const t = useTheme();
	const insets = useSafeAreaInsets();
	const inner = useMemo(() => ({ ...insets, left: 0, right: 0 }), [insets]);
	return (
		<View style={{ flex: 1, backgroundColor: t.c.bg, paddingLeft: insets.left, paddingRight: insets.right }}>
			<SafeAreaInsetsContext.Provider value={inner}>{children}</SafeAreaInsetsContext.Provider>
		</View>
	);
}

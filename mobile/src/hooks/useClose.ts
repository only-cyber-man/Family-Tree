import { useNavigation, useRouter } from "expo-router";
import { useCallback } from "react";
import { closeOnce } from "../lib/closeOnce";

const mayClose = closeOnce();

/**
 * Closes this screen: once, and only while it is the one in front. Use it
 * instead of router.back(): a save that ends after the form was left, or a
 * double tap, must never close the screen below.
 */
export function useClose(): () => void {
	const router = useRouter();
	const navigation = useNavigation();
	return useCallback(() => {
		const state = navigation.getState();
		if (!mayClose(state?.routes[state.index ?? 0]?.key, navigation.isFocused())) return;
		if (router.canGoBack()) router.back();
		else router.replace("/");
	}, [router, navigation]);
}

import BottomSheet, {
	BottomSheetBackdrop,
	BottomSheetFooter,
	BottomSheetScrollView,
	useScrollEventsHandlersDefault,
	type BottomSheetBackdropProps,
	type BottomSheetFooterProps,
	type ScrollEventsHandlersHookType,
} from "@gorhom/bottom-sheet";
import { useIsFocused } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, FadeIn, runOnJS, SlideInRight, useAnimatedReaction, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { motion } from "../theme/theme";
import { useTheme } from "../theme/useTheme";
import { Text } from "./Text";
import { useT } from "../i18n";
import { useClose } from "../hooks/useClose";
import { useLayout } from "../hooks/useLayout";
import { notWithinItself } from "../lib/ownScroll";
import { FORM_MAX, sheetPresentation } from "../lib/responsive";

/** "bottom" inside a @gorhom bottom sheet, "panel" inside a tablet card / drawer (plain inputs). */
export const SheetModeContext = createContext<"bottom" | "panel">("bottom");
export function useSheetMode() {
	return useContext(SheetModeContext);
}

/** Scrolls something inside the sheet to the top, e.g. a search whose results the keyboard would hide. */
export const SheetScrollContext = createContext<(target: View | null) => void>(() => undefined);

export const sheetEasing = Easing.bezier(0.2, 0.8, 0.2, 1);
export const sheetOpenConfig = { duration: motion.slow, easing: sheetEasing };

export function useSheetStyles() {
	const t = useTheme();
	return useMemo(
		() => ({
			backgroundStyle: { backgroundColor: t.c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
			handleIndicatorStyle: { backgroundColor: t.c.borderStrong, width: 36, height: 5, borderRadius: 3 },
			style: t.shadow("lg"),
		}),
		[t],
	);
}

/**
 * Reports the height a sheet rests at; the result goes into the sheet's `animatedIndex`. The library's own onChange
 * stays silent when the finger itself, not an animation, brings the sheet to its place: a person dragged all the way up
 * by the content kept the short version, without "Add relationship".
 */
export function useSheetIndex(report?: (index: number) => void) {
	const at = useSharedValue(-1);
	useAnimatedReaction(
		() => at.value,
		(now, before) => {
			if (report && now !== before && now >= 0 && now % 1 === 0) runOnJS(report)(now);
		},
		[report],
	);
	return at;
}

/** For the `scrollEventsHandlersHook` of everything that scrolls inside a sheet; without it the iPhone app can hang. */
export const useSheetScroll: ScrollEventsHandlersHookType = (ref, offset) => {
	const { handleOnScroll, handleOnBeginDrag, handleOnEndDrag, handleOnMomentumEnd } = useScrollEventsHandlersDefault(ref, offset);
	return useMemo(
		() => ({ handleOnScroll: notWithinItself(handleOnScroll), handleOnBeginDrag, handleOnEndDrag: notWithinItself(handleOnEndDrag), handleOnMomentumEnd: notWithinItself(handleOnMomentumEnd) }),
		[handleOnScroll, handleOnBeginDrag, handleOnEndDrag, handleOnMomentumEnd],
	);
};

/** The dimmed area above a sheet. A tap on it always does something, otherwise the screen looks frozen. */
export function Backdrop(props: BottomSheetBackdropProps & { appearsOnIndex?: number; disappearsOnIndex?: number; pressBehavior?: "close" | "collapse" }) {
	return (
		<BottomSheetBackdrop
			{...props}
			appearsOnIndex={props.appearsOnIndex ?? 0}
			disappearsOnIndex={props.disappearsOnIndex ?? -1}
			opacity={0.45}
			pressBehavior={props.pressBehavior ?? "close"}
		/>
	);
}

/**
 * A route presented as a bottom sheet (transparentModal): swipe down or tap
 * the scrim to dismiss, which pops the route.
 */
export function RouteSheet({
	snapPoints,
	children,
	scroll = true,
	header,
	notice,
	footer,
	dynamic,
	onChange,
	footerHeight = 90,
	tablet = "center",
}: {
	snapPoints?: (string | number)[];
	children: ReactNode;
	scroll?: boolean;
	header?: ReactNode;
	/** Pinned under the header, so it is seen however far the form is scrolled (e.g. a failed save). */
	notice?: ReactNode;
	/** Pinned to the bottom of the sheet (e.g. the Filters apply button). */
	footer?: ReactNode;
	dynamic?: boolean;
	onChange?: (index: number) => void;
	footerHeight?: number;
	/** Tablets: a centred card (forms) or a right-hand drawer (filters, person). */
	tablet?: "center" | "side";
}) {
	const layout = useLayout();
	const presentation = sheetPresentation(layout.bp, tablet);
	const top = notice ? (
		<>
			{header}
			<View style={styles.notice}>{notice}</View>
		</>
	) : (
		header
	);
	if (presentation !== "bottom") {
		return (
			<PanelSheet presentation={presentation} header={top} footer={footer} scroll={scroll} onChange={onChange}>
				{children}
			</PanelSheet>
		);
	}
	return (
		<BottomRouteSheet snapPoints={snapPoints} scroll={scroll} header={top} footer={footer} dynamic={dynamic} onChange={onChange} footerHeight={footerHeight}>
			{children}
		</BottomRouteSheet>
	);
}

/** Tablet presentation: scrim + centred card (max 560 dp) or right drawer; tap the scrim to close. */
function PanelSheet({
	presentation,
	header,
	footer,
	scroll,
	onChange,
	children,
}: {
	presentation: "center" | "side";
	header?: ReactNode;
	footer?: ReactNode;
	scroll: boolean;
	onChange?: (index: number) => void;
	children: ReactNode;
}) {
	const t = useTheme();
	const insets = useSafeAreaInsets();
	const layout = useLayout();
	const T = useT();
	const close = useClose();
	// Person sheets read the index to decide "collapsed"; a panel is always fully open.
	useEffect(() => {
		onChange?.(1);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
	const side = presentation === "side";
	const body = scroll ? (
		<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32, gap: 20 }}>
			{children}
		</ScrollView>
	) : (
		<View style={{ flex: 1 }}>{children}</View>
	);
	return (
		<SheetModeContext.Provider value="panel">
			<GestureHandlerRootView style={{ flex: 1 }}>
				<Animated.View entering={FadeIn.duration(motion.base)} style={[StyleSheet.absoluteFill, { backgroundColor: t.c.overlay }]}>
					<Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={T.common.close} />
				</Animated.View>
				<KeyboardAvoidingView
					behavior={Platform.OS === "ios" ? "padding" : undefined}
					pointerEvents="box-none"
					style={[StyleSheet.absoluteFill, side ? { alignItems: "flex-end" } : { alignItems: "center", justifyContent: "center", padding: 24 }]}
				>
					<Animated.View
						entering={(side ? SlideInRight : FadeIn).duration(motion.slow)}
						accessibilityViewIsModal
						style={[
							{ backgroundColor: t.c.surface, overflow: "hidden" },
							side
								? { width: layout.panel + 40, height: "100%", paddingTop: insets.top + 8, paddingBottom: insets.bottom, borderTopLeftRadius: 24, borderBottomLeftRadius: 24 }
								: { width: "100%", maxWidth: FORM_MAX, maxHeight: layout.height - insets.top - insets.bottom - 48, borderRadius: 24, paddingTop: 8 },
							t.shadow("lg"),
						]}
					>
						{header}
						<View style={side ? { flex: 1 } : { flexShrink: 1 }}>{body}</View>
						{footer}
					</Animated.View>
				</KeyboardAvoidingView>
			</GestureHandlerRootView>
		</SheetModeContext.Provider>
	);
}

function BottomRouteSheet({
	snapPoints,
	children,
	scroll = true,
	header,
	footer,
	dynamic,
	onChange,
	footerHeight = 90,
}: {
	snapPoints?: (string | number)[];
	children: ReactNode;
	scroll?: boolean;
	header?: ReactNode;
	footer?: ReactNode;
	dynamic?: boolean;
	onChange?: (index: number) => void;
	footerHeight?: number;
}) {
	const ref = useRef<BottomSheet>(null);
	const insets = useSafeAreaInsets();
	const s = useSheetStyles();
	const close = useClose();
	const at = useSheetIndex(onChange);
	// A page whose sheet has left still takes every touch, so the app looks frozen. It is left behind when another page
	// opens while the sheet slides away; it closes as soon as it is in front again.
	const [gone, setGone] = useState(false);
	const leave = useCallback(() => setGone(true), []);
	const inFront = useIsFocused();
	useEffect(() => {
		if (!gone || !inFront) return;
		close();
		const id = setInterval(close, 1500);
		return () => clearInterval(id);
	}, [gone, inFront, close]);
	const list = useRef<ComponentRef<typeof BottomSheetScrollView>>(null);
	const body = useRef<View>(null);
	const wanted = useRef<View | null>(null);
	const reveal = useCallback(() => {
		if (!wanted.current || !body.current) return;
		wanted.current.measureLayout(body.current, (_x, y) => list.current?.scrollTo({ y: Math.max(0, y - 8), animated: true }), () => undefined);
	}, []);
	const scrollTo = useCallback(
		(target: View | null) => {
			wanted.current = target;
			reveal();
		},
		[reveal],
	);
	// Room under the content while the keyboard covers the sheet: the last field can be scrolled to the top too.
	const [keyboard, setKeyboard] = useState(0);
	useEffect(() => {
		const show = Keyboard.addListener("keyboardDidShow", (e) => setKeyboard(e.endCoordinates.height));
		const hide = Keyboard.addListener("keyboardDidHide", () => {
			wanted.current = null;
			setKeyboard(0);
		});
		return () => {
			show.remove();
			hide.remove();
		};
	}, []);
	useEffect(() => {
		if (!keyboard) return;
		const id = setTimeout(reveal, 50);
		return () => clearTimeout(id);
	}, [keyboard, reveal]);
	const renderBackdrop = useCallback((p: BottomSheetBackdropProps) => <Backdrop {...p} />, []);
	const renderFooter = useCallback(
		(p: BottomSheetFooterProps) => (
			<BottomSheetFooter {...p}>
				<View style={{ backgroundColor: s.backgroundStyle.backgroundColor, paddingBottom: insets.bottom }}>{footer}</View>
			</BottomSheetFooter>
		),
		[footer, insets.bottom, s.backgroundStyle.backgroundColor],
	);
	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			<BottomSheet
				ref={ref}
				index={0}
				snapPoints={dynamic ? undefined : snapPoints}
				enableDynamicSizing={!!dynamic}
				enablePanDownToClose
				// The library default (true) makes iOS VoiceOver treat the sheet as one element and hide its contents.
				accessible={false}
				onClose={leave}
				animationConfigs={sheetOpenConfig}
				backdropComponent={renderBackdrop}
				keyboardBehavior="extend"
				keyboardBlurBehavior="restore"
				android_keyboardInputMode="adjustResize"
				topInset={insets.top}
				onChange={onChange}
				animatedIndex={at}
				footerComponent={footer ? renderFooter : undefined}
				{...s}
			>
				{header}
				{scroll ? (
					<BottomSheetScrollView ref={list} scrollEventsHandlersHook={useSheetScroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40 + (footer ? footerHeight : 0) + keyboard }}>
						<SheetScrollContext.Provider value={scrollTo}>
							<View ref={body} collapsable={false} style={{ gap: 20 }}>
								{children}
							</View>
						</SheetScrollContext.Provider>
					</BottomSheetScrollView>
				) : (
					children
				)}
			</BottomSheet>
		</GestureHandlerRootView>
	);
}

/** "Cancel · Title · Save" header used by the form sheets. */
export function SheetHeader({
	title,
	onCancel,
	action,
	onAction,
	actionDisabled,
	busy,
}: {
	title: string;
	onCancel: () => void;
	action?: string;
	onAction?: () => void;
	actionDisabled?: boolean;
	busy?: boolean;
}) {
	const t = useTheme();
	const T = useT();
	return (
		<View style={styles.header}>
			<Pressable onPress={onCancel} hitSlop={12} accessibilityRole="button" style={styles.side}>
				<Text size={16} weight={600} color={t.c.ink2}>
					{T.common.cancel}
				</Text>
			</Pressable>
			<Text variant="serif" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1 }}>
				{title}
			</Text>
			<Pressable
				onPress={actionDisabled || busy ? undefined : onAction}
				hitSlop={12}
				accessibilityRole="button"
				accessibilityState={{ disabled: !!actionDisabled, busy: !!busy }}
				style={[styles.side, { alignItems: "flex-end" }]}
			>
				{action ? (
					<Text size={16} weight={700} color={actionDisabled || busy ? t.c.ink3 : t.c.accent}>
						{busy ? T.common.saving : action}
					</Text>
				) : null}
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	notice: { paddingHorizontal: 20, paddingBottom: 12 },
	header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 8 },
	side: { minWidth: 64, minHeight: 44, justifyContent: "center" },
});

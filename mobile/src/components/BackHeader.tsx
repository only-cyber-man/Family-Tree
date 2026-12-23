import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useT } from "../i18n";
import { useTheme } from "../theme/useTheme";
import { Text } from "./Text";

export function BackHeader({ title }: { title: string }) {
	const t = useTheme();
	const T = useT();
	const router = useRouter();
	return (
		<View style={{ gap: 10 }}>
			<Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} accessibilityRole="button" accessibilityLabel={T.common.back} hitSlop={12} style={{ width: 44, height: 44, marginLeft: -10, alignItems: "center", justifyContent: "center" }}>
				<ChevronLeft size={26} color={t.c.ink} strokeWidth={2} />
			</Pressable>
			<Text variant="display" accessibilityRole="header">
				{title}
			</Text>
		</View>
	);
}

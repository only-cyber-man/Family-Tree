import { ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useT } from "../i18n";
import { useTheme } from "../theme/useTheme";
import { Text } from "./Text";
import { useClose } from "../hooks/useClose";

export function BackHeader({ title }: { title: string }) {
	const t = useTheme();
	const T = useT();
	const close = useClose();
	return (
		<View style={{ gap: 10 }}>
			<Pressable onPress={close} accessibilityRole="button" accessibilityLabel={T.common.back} hitSlop={12} style={{ width: 44, height: 44, marginLeft: -10, alignItems: "center", justifyContent: "center" }}>
				<ChevronLeft size={26} color={t.c.ink} strokeWidth={2} />
			</Pressable>
			<Text variant="display" accessibilityRole="header">
				{title}
			</Text>
		</View>
	);
}

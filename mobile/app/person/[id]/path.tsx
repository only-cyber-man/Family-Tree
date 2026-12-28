import { useLocalSearchParams, useRouter } from "expo-router";
import { PathView } from "../../../src/components/PathView";
import { Screen } from "../../../src/components/Screen";
import { READING_MAX } from "../../../src/lib/responsive";
import { useClose } from "../../../src/hooks/useClose";

/** How are we related (full screen). */
export default function PathScreen() {
	const router = useRouter();
	const close = useClose();
	const { id } = useLocalSearchParams<{ id: string }>();
	return (
		<Screen maxWidth={READING_MAX}>
			<PathView
				targetId={id}
				onBack={close}
				onOpen={(pid) => router.navigate({ pathname: "/person/[id]", params: { id: pid } })}
				// dismissTo pops back to the tabs; navigate would push a second tab navigator (presented modally on iOS).
				onShowOnTree={(pid) => router.dismissTo({ pathname: "/tree", params: { person: pid } })}
			/>
		</Screen>
	);
}

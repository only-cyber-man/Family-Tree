/**
 * Runs a scroll handler, but never from inside itself. On the iPhone a scroll ordered by a handler reports itself before
 * the order returns. The sheet library scrolls the content back while a sheet moves; once the content has become shorter
 * than that place, it can never get there, so it ordered and reported without an end and the whole app hung
 * (gorhom/react-native-bottom-sheet#2737).
 */
export function notWithinItself<E>(handle: ((event: E, context: never) => void) | undefined) {
	if (!handle) return undefined;
	return (event: E, context: never) => {
		"worklet";
		const state = context as { within?: boolean };
		if (state.within) return;
		state.within = true;
		try {
			handle(event, context);
		} finally {
			state.within = false;
		}
	};
}

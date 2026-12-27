/**
 * Decides whether the screen in front may be closed now. The router only
 * queues "back" and then pops whatever is on top, so two orders in a row (a
 * double tap, a swipe while a save ends) would take the screen below as well.
 */
export function closeOnce(now: () => number = Date.now, hold = 1000) {
	let last: string | undefined;
	let at = 0;
	return (front: string | undefined, focused: boolean): boolean => {
		if (!focused) return false;
		// A screen that is still there after a second did not get the order; let it be closed again.
		if (front !== undefined && front === last && now() - at < hold) return false;
		last = front;
		at = now();
		return true;
	};
}

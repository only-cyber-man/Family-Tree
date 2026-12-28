// How long the app waits for the server. Expo's fetch has no time limit of its
// own, so one lost answer would leave a form on "Saving…" until the app is killed.
// A request that takes too long fails like a lost connection, and the form
// offers "Try again", which cannot save anything twice (see idempotent.ts).

export const SAVE_WITHIN_MS = 15_000;
/** A big tree on a slow connection takes a while; what is on screen stays usable meanwhile. */
export const READ_WITHIN_MS = 60_000;
export const PHOTO_WITHIN_MS = 120_000;

type Fetch = (url: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** A fetch that has the complete answer, or fails, within `ms`. */
export function answerWithin(ms: number, send: Fetch = (url, init) => fetch(url as string, init)): Fetch {
	return (url, init) =>
		new Promise((resolve, reject) => {
			const stop = new AbortController();
			const id = setTimeout(() => {
				// The words React Native uses itself, so it counts as a network error.
				reject(new TypeError("Network request timed out"));
				stop.abort();
			}, ms);
			send(url, { ...init, signal: stop.signal })
				// The text can get lost as well, so it belongs to the wait.
				.then(async (res) => new Response((await res.text()) || null, { status: res.status, statusText: res.statusText, headers: res.headers }))
				.then(resolve, reject)
				.finally(() => clearTimeout(id));
		});
}

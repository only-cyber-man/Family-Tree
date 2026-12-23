import { randomBytes } from "crypto";

// One-time codes that carry a sign-in from the app to the browser it opens.
// Kept in memory on purpose: the token never touches a disk or a URL, and a
// restart only means the person signs in by hand once.

interface Entry {
	token: string;
	expires: number;
}

const store = globalThis as unknown as { ftHandoff?: Map<string, Entry> };
const codes = (store.ftHandoff ??= new Map());

const LIFE_MS = 60_000;
const MAX = 10_000;

export const issueCode = (token: string): string => {
	const now = Date.now();
	codes.forEach((entry, code) => {
		if (entry.expires < now) {
			codes.delete(code);
		}
	});
	if (codes.size >= MAX) {
		throw new Error("Too many sign-ins at once");
	}
	const code = randomBytes(32).toString("base64url");
	codes.set(code, { token, expires: now + LIFE_MS });
	return code;
};

/** The token, exactly once. */
export const redeemCode = (code: string): string | null => {
	const entry = codes.get(code);
	codes.delete(code);
	return entry && entry.expires >= Date.now() ? entry.token : null;
};

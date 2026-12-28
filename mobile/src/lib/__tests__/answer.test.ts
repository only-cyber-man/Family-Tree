import { answerWithin, PHOTO_WITHIN_MS, READ_WITHIN_MS, SAVE_WITHIN_MS } from "../answer";
import { createNode, createRelationship, deleteRelationship, listTrees } from "../api";
import { isNetworkError } from "../errors";

jest.mock("../secureStorage", () => ({ getSecure: async () => null, setSecure: async () => undefined, deleteSecure: async () => undefined }));
jest.mock("expo-file-system", () => ({ File: class {} }));
jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

const never = () => new Promise<never>(() => undefined);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const link = { id: "link00000000001", sourceNode: "a", targetNode: "b", relationshipName: "t", tree: "x" };

/** What has become of a request so far. */
function follow<T>(p: Promise<T>) {
	const now: { done?: T; error?: unknown } = {};
	p.then(
		(v) => (now.done = v),
		(e) => (now.error = e),
	);
	return now;
}

const send = jest.fn();
beforeEach(() => {
	jest.useFakeTimers();
	send.mockReset();
	globalThis.fetch = send;
});
afterEach(() => jest.useRealTimers());

describe("answerWithin", () => {
	it("hands over the answer and stops the clock", async () => {
		const res = await answerWithin(1000, async () => json({ a: 1 }, 201))("http://x");
		expect(res.status).toBe(201);
		expect(await res.json()).toEqual({ a: 1 });
		expect(jest.getTimerCount()).toBe(0);
	});

	it("passes on an answer without text", async () => {
		expect((await answerWithin(1000, async () => new Response(null, { status: 204 }))("http://x")).status).toBe(204);
	});

	it("gives up on an answer that never comes, and on one that stops halfway", async () => {
		const halfway = { status: 200, statusText: "", headers: {}, text: never } as unknown as Response;
		for (const lost of [never, async () => halfway]) {
			let signal: AbortSignal | null | undefined;
			const now = follow(
				answerWithin(1000, (_url, init) => {
					signal = init?.signal;
					return lost();
				})("http://x"),
			);
			await jest.advanceTimersByTimeAsync(999);
			expect(now.error).toBeUndefined();
			await jest.advanceTimersByTimeAsync(1);
			expect(now.error).toBeInstanceOf(TypeError);
			expect(signal?.aborted).toBe(true);
		}
	});
});

describe("a save whose answer gets lost", () => {
	it("fails like a lost connection, and trying again finds what was saved", async () => {
		const saved: Record<string, unknown>[] = [];
		send.mockImplementation(async (_url: string, init: RequestInit) => {
			if (init.method === "GET") return json(saved[0]);
			if (saved.length) return json({ status: 400, message: "Failed", data: { id: { code: "validation_not_unique" } } }, 400);
			saved.push(JSON.parse(init.body as string));
			return never();
		});
		const first = follow(createRelationship(link));
		await jest.advanceTimersByTimeAsync(SAVE_WITHIN_MS - 1);
		expect(first).toEqual({});
		await jest.advanceTimersByTimeAsync(1);
		expect(isNetworkError(first.error)).toBe(true);

		expect(await createRelationship(link)).toMatchObject(link);
		expect(saved).toHaveLength(1);
	});

	it("can be a delete: trying again finds it gone, which is what was asked for", async () => {
		let there = true;
		send.mockImplementation(async (_url: string, init: RequestInit) => {
			if (!there) return json({ status: 404, message: "Not found.", data: {} }, 404);
			if (init.method === "GET") return json(link);
			there = false;
			return never();
		});
		const first = follow(deleteRelationship(link.id));
		await jest.advanceTimersByTimeAsync(SAVE_WITHIN_MS);
		expect(isNetworkError(first.error)).toBe(true);
		await expect(deleteRelationship(link.id)).resolves.toBeUndefined();
	});

	it("does not take a delete that is not allowed for one that is done", async () => {
		send.mockImplementation(async (_url: string, init: RequestInit) => (init.method === "GET" ? json(link) : json({ status: 404, message: "Not found.", data: {} }, 404)));
		await expect(deleteRelationship(link.id)).rejects.toMatchObject({ status: 404 });
	});

	it("is given longer when it carries a photo", async () => {
		send.mockImplementation(never);
		const person = { name: "A", gender: "male", birthDate: { year: 1980, month: 1, day: 1 }, deathDate: null } as const;
		const plain = follow(createNode("x", person, "node00000000001"));
		const photo = follow(createNode("x", { ...person, photo: { uri: "file:///a.jpg" } }, "node00000000002"));
		await jest.advanceTimersByTimeAsync(SAVE_WITHIN_MS);
		expect(isNetworkError(plain.error)).toBe(true);
		expect(photo).toEqual({});
		await jest.advanceTimersByTimeAsync(PHOTO_WITHIN_MS - SAVE_WITHIN_MS);
		expect(isNetworkError(photo.error)).toBe(true);
	});
});

it("reading waits longer than saving", async () => {
	send.mockImplementation(never);
	const now = follow(listTrees());
	await jest.advanceTimersByTimeAsync(READ_WITHIN_MS - 1);
	expect(now).toEqual({});
	await jest.advanceTimersByTimeAsync(1);
	expect(isNetworkError(now.error)).toBe(true);
});

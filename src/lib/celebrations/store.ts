// Everything celebrations read from and write to PocketBase. The collections
// and their rules are described in pocketbase/README.md.
import type PocketBase from "pocketbase";
import { ADMIN_EMAIL } from "../adminStats";
import { isLocale } from "@/i18n/config";
import { COVERS, DESIGNS, OPENINGS, WRAPS, type Gift, type Occasion, type Tone } from "./types";
import { OCCASIONS, RELATIONS } from "./plan";

export const PRICES = [0, 5, 10, 20] as const;
export type PriceAnswer = `${(typeof PRICES)[number]}` | "skipped";

const YEAR = 365 * 86_400_000;
const random = (length: number, alphabet: string) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => alphabet[b % alphabet.length]).join("");
/** 32 letters and digits: 26 of them are 130 random bits. */
const newToken = () => random(26, "abcdefghijklmnopqrstuvwxyz234567");
export const newGiftId = () => random(15, "abcdefghijklmnopqrstuvwxyz012345");

export const giftPath = (token: string) => `/g/${token}`;

export interface GiftDraft {
	id: string;
	gift: Gift;
	photos: Blob[];
	tree: string;
	person: string;
	tone: Tone;
	/** Where the text is filed, and whether the sender changed it. */
	text: string;
	edited: boolean;
}

/** Saves the gift and its statistics. Safe to repeat with the same draft id. */
export const createGift = async (pb: PocketBase, draft: GiftDraft): Promise<{ id: string; token: string }> => {
	const user = pb.authStore.record?.id;
	if (!user) {
		throw new Error("Not signed in");
	}
	const { id, gift } = draft;
	const { photos: _photos, ...content } = gift;
	let token = newToken();
	try {
		await pb.collection("ft_gifts").create({
			id,
			creator: user,
			token,
			tree: draft.tree,
			person: draft.person,
			occasion: gift.occasion,
			date: gift.date,
			content,
			photos: draft.photos.map((p, i) => new File([p], `photo${i + 1}.jpg`, { type: "image/jpeg" })),
			sent: false,
			expires: new Date(Date.now() + YEAR).toISOString().replace("T", " "),
		});
	} catch (error) {
		// The first attempt may have been saved while its answer got lost.
		const saved = await pb.collection("ft_gifts").getOne(id, { fields: "token" }).catch(() => null);
		if (!saved) {
			throw error;
		}
		token = saved.token;
	}
	const stats = {
		id,
		user,
		occasion: gift.occasion,
		relation: gift.relation,
		tone: draft.tone,
		format: gift.format,
		design: gift.format === "card" ? gift.design : gift.cover,
		opening: gift.opening,
		wrap: gift.wrap,
		language: gift.locale,
		text: draft.text,
		edited: draft.edited,
		photos: draft.photos.length,
		sent: false,
	};
	// Statistics must never stand between someone and their gift.
	await pb.collection("ft_gift_stats").create(stats).catch(() => undefined);
	return { id, token };
};

/** The link really left: from now on this person counts as congratulated. */
export const markSent = async (pb: PocketBase, id: string) => {
	await Promise.all([
		pb.collection("ft_gifts").update(id, { sent: true }),
		pb.collection("ft_gift_stats").update(id, { sent: true }).catch(() => undefined),
	]);
};

export const answerPrice = (pb: PocketBase, id: string, price: PriceAnswer) => pb.collection("ft_gift_stats").update(id, { price });

export const deleteGift = (pb: PocketBase, id: string) => pb.collection("ft_gifts").delete(id);

export interface MyGift {
	id: string;
	token: string;
	name: string;
	person: string;
	occasion: Occasion;
	date: string;
	sent: boolean;
	created: string;
	expires: string;
	opened: boolean;
	format: Gift["format"];
}

/** Newest first. Gifts whose link was never shared are included, marked as not sent. */
export const listMyGifts = async (pb: PocketBase): Promise<MyGift[]> => {
	const me = pb.authStore.record?.id ?? "";
	const [gifts, opens] = await Promise.all([
		pb.collection("ft_gifts").getFullList({ sort: "-created", filter: pb.filter("creator = {:me}", { me }) }),
		pb.collection("ft_gift_opens").getFullList({ fields: "stat", filter: pb.filter("stat.user = {:me}", { me }) }).catch(() => []),
	]);
	const opened = new Set(opens.map((o) => o.stat));
	return gifts.map((g) => ({
		id: g.id,
		token: g.token,
		name: String(g.content?.to?.name ?? ""),
		person: g.person,
		occasion: g.occasion,
		date: g.date,
		sent: !!g.sent,
		created: g.created,
		expires: g.expires,
		opened: opened.has(g.id),
		format: g.content?.format === "card" ? "card" : "magazine",
	}));
};

const oneOf = <T extends string>(list: readonly T[], value: unknown): T => (list.includes(value as T) ? (value as T) : list[0]);
const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
const day = (value: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? String(value) : "");
const gender = (value: unknown) => (value === "female" ? ("female" as const) : ("male" as const));

/**
 * A stored gift, made safe to draw. Anyone with an account can write any JSON
 * into their own gift, so nothing in it is trusted.
 */
export const parseGift = (raw: unknown, photos: string[]): Gift | null => {
	const g = (typeof raw === "object" && raw ? raw : {}) as Record<string, any>;
	const name = text(g.to?.name, 120).trim();
	const date = day(g.date);
	if (!name || !date) {
		return null;
	}
	return {
		format: g.format === "card" ? "card" : "magazine",
		design: oneOf(DESIGNS, g.design),
		wrap: oneOf(WRAPS, g.wrap),
		opening: oneOf(OPENINGS, g.opening),
		cover: oneOf(COVERS, g.cover),
		locale: isLocale(g.locale) ? g.locale : "en",
		occasion: oneOf(OCCASIONS, g.occasion),
		relation: oneOf(RELATIONS, g.relation),
		date,
		to: { name, gender: gender(g.to?.gender), birth: day(g.to?.birth) },
		from: { name: text(g.from?.name, 120), gender: gender(g.from?.gender) },
		descendants: (Array.isArray(g.descendants) ? g.descendants : []).slice(0, 3).map((row: unknown) =>
			(Array.isArray(row) ? row : []).slice(0, 40).map((p: any) => ({ name: text(p?.name, 60), parent: Number.isInteger(p?.parent) ? p.parent : 0 }))
		),
		title: text(g.title, 120),
		body: text(g.body, 1000),
		traits: (Array.isArray(g.traits) ? g.traits : []).slice(0, 3).map((t: any) => ({ word: text(t?.word, 30), proof: text(t?.proof, 120) })),
		saying: text(g.saying, 120),
		memory: text(g.memory, 1000),
		photos,
	};
};

/** The gift behind a link, or null when it expired, was deleted or never existed. */
export const giftByToken = async (pb: PocketBase, token: string, publicUrl: string): Promise<{ id: string; creator: string; gift: Gift } | null> => {
	if (!/^[a-z2-7]{26}$/.test(token)) {
		return null;
	}
	const found = await pb.collection("ft_gifts").getList(1, 1, { filter: pb.filter("token = {:token}", { token }), query: { token }, skipTotal: true });
	const record = found.items[0];
	const files: string[] = Array.isArray(record?.photos) ? record.photos : [];
	const gift = record && parseGift(record.content, files.map((f) => `${publicUrl}/api/files/ft_gifts/${record.id}/${encodeURIComponent(f)}`));
	return gift ? { id: record.id, creator: record.creator, gift } : null;
};

/** Noted once; repeating it fails on the unique index, which is fine. */
export const markOpened = (pb: PocketBase, id: string, token: string) =>
	pb.collection("ft_gift_opens").create({ stat: id }, { query: { token } }).catch(() => undefined);

// ---- settings: the launch switch and the texts that are switched off ----

export interface GiftSettings {
	/** Open to everyone. */
	open: boolean;
	/** User ids that see it before that. */
	testers: string[];
	/** Keys of switched-off texts, "pl/mother.birthday/tender/2". */
	off: string[];
	/** Record ids by key, for the admin tab. */
	ids: Record<string, string>;
}

/** Without the collections (or the network) the feature is simply closed. */
export const readSettings = async (pb: PocketBase): Promise<GiftSettings> => {
	const rows = await pb.collection("ft_gift_settings").getFullList({ fields: "id,key,value" }).catch(() => []);
	const value = (key: string) => rows.find((r) => r.key === key)?.value ?? "";
	return {
		open: value("open") === "1",
		testers: value("testers").split(/[\s,]+/).filter(Boolean),
		off: rows.filter((r) => r.key.startsWith("off:")).map((r) => r.key.slice(4)),
		ids: Object.fromEntries(rows.map((r) => [r.key, r.id])),
	};
};

export const isOpenFor = (settings: GiftSettings, user: { id?: string; email?: string } | null | undefined) =>
	settings.open || (!!user && (user.email === ADMIN_EMAIL || settings.testers.includes(user.id ?? "")));

export const writeSetting = async (pb: PocketBase, settings: GiftSettings, key: string, value: string | null) => {
	const id = settings.ids[key];
	if (value === null) {
		if (id) {
			await pb.collection("ft_gift_settings").delete(id);
		}
	} else if (id) {
		await pb.collection("ft_gift_settings").update(id, { value });
	} else {
		await pb.collection("ft_gift_settings").create({ key, value });
	}
};

// Celebrations: cards and magazines one relative makes for another.
// Everything in this folder is pure (no React, no PocketBase).

import type { Gender, Locale } from "@/i18n/config";
import type { Occasion, Relation } from "./plan";

export type { Occasion, Relation };

export const TONES = ["tender", "funny", "proud", "nostalgic", "short"] as const;
export type Tone = (typeof TONES)[number];

/** One hand-written text. `title` goes on the front, `body` inside. */
export interface CardText {
	title: string;
	body: string;
}

/** Four texts for each of the five tones: 20 per relation and occasion. */
export type ToneSet = Record<Tone, CardText[]>;

export const textKey = (relation: Relation, occasion: Occasion) => `${relation}.${occasion}`;

export const DESIGNS = ["pressed", "sunrise", "bureau", "papercut", "record", "folk"] as const;
export type Design = (typeof DESIGNS)[number];

export const WRAPS = ["forest", "plum", "dusk", "kraft"] as const;
export type Wrap = (typeof WRAPS)[number];

export const OPENINGS = ["box", "letter", "cake", "bouquet", "doorstep"] as const;
export type Opening = (typeof OPENINGS)[number];

/** Front pages of the magazine. */
export const COVERS = ["fashion", "news", "sport", "science", "comic", "film", "travel", "storybook"] as const;
export type Cover = (typeof COVERS)[number];

export type Format = "card" | "magazine";

export interface GiftPerson {
	name: string;
	gender: Gender;
	/** "YYYY-MM-DD", or "" when unknown or kept private by the sender. */
	birth: string;
}

export interface Descendant {
	name: string;
	/** Index of their parent in the generation above; 0 (the recipient) for children. */
	parent: number;
}

export interface Trait {
	word: string;
	proof: string;
}

/** Everything the recipient's page needs; nothing else leaves the tree. */
export interface Gift {
	format: Format;
	design: Design;
	wrap: Wrap;
	opening: Opening;
	cover: Cover;
	locale: Locale;
	occasion: Occasion;
	relation: Relation;
	/** Day being celebrated, "YYYY-MM-DD". */
	date: string;
	to: GiftPerson;
	from: { name: string; gender: Gender };
	/** People below the recipient in the tree, one array per generation. */
	descendants: Descendant[][];
	title: string;
	body: string;
	traits: Trait[];
	saying: string;
	memory: string;
	/** URLs: data or blob while it is being made, files on the gift record afterwards. */
	photos: string[];
}

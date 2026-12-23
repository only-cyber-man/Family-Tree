import type { Gender, Locale } from "@/i18n/config";
import type commonEn from "./words/en/common.json";
import type uiEn from "./words/en/ui.json";
import type { Relation } from "./types";

/** What the recipient sees around the text; the same for every relative. */
export type CommonWords = Omit<typeof commonEn, "years"> & { years: Record<string, string> };
/** The sender's pages. */
export type UiWords = typeof uiEn;

/** The magazine's voice, written separately for each relation. */
export interface RelationWords {
	masthead: string;
	coverLead: string;
	coverSub: string;
	who: string[];
	profile: string;
	profile2: string;
	news: string;
	science: string;
	comic: string;
	saying: string;
	tree: string;
	memory: string;
	coupons: string[][];
	back: string;
}

export interface GiftWords {
	c: CommonWords;
	r: RelationWords;
}

/** Only the chosen language is loaded: each file is its own chunk. */
export const loadWords = async (locale: Locale, relation: Relation): Promise<GiftWords> => {
	const [common, relations] = await Promise.all([import(`./words/${locale}/common.json`), import(`./words/${locale}/relations.json`)]);
	return { c: common.default, r: relations.default[relation] };
};

export const loadUi = async (locale: Locale): Promise<UiWords> => (await import(`./words/${locale}/ui.json`)).default;

type Vars = Record<string, string | number>;

/** Fills `{name}` marks. One pass, so a name with braces in it stays as typed. */
export const fill = (text: string, vars: Vars = {}) => text.replace(/\{(\w+)\}/g, (mark, key: string) => (key in vars ? String(vars[key]) : mark));

/** `{he|she}` by the sender, `[he|she]` by the recipient, then the marks. */
export const phrase = (text: string, sender: Gender, recipient: Gender, vars: Vars = {}) =>
	fill(
		text
			.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m: string, f: string) => (sender === "male" ? m : f))
			.replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (_, m: string, f: string) => (recipient === "male" ? m : f)),
		vars
	);

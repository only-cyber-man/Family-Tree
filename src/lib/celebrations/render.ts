import type { Gender, Locale } from "@/i18n/config";
import { textKey, type CardText, type Cover, type Design, type Occasion, type Opening, type Relation, type Tone, type ToneSet, type Wrap } from "./types";
import { phrase } from "./words";

/** One text with where it is filed, so it can be counted and switched off. */
export interface FiledText extends CardText {
	/** "pl/mother.birthday/tender/2" */
	key: string;
}

/** The 20 texts for this relative and occasion, in the sender's grammatical gender. */
export const loadTexts = async (locale: Locale, relation: Relation, occasion: Occasion, sender: Gender): Promise<Record<Tone, FiledText[]>> => {
	const file = textKey(relation, occasion);
	const set: ToneSet = (await import(`./texts/${locale}/${file}.json`)).default;
	const out = {} as Record<Tone, FiledText[]>;
	for (const tone of Object.keys(set) as Tone[]) {
		out[tone] = set[tone].map((t, i) => ({
			key: `${locale}/${file}/${tone}/${i}`,
			title: phrase(t.title, sender, sender),
			body: phrase(t.body, sender, sender),
		}));
	}
	return out;
};

/** Each tone starts on its own front page, so no two links look alike. */
export const COVER_FOR: { [T in Tone]: Cover } = { tender: "fashion", funny: "comic", proud: "sport", nostalgic: "travel", short: "film" };

/** Children get the picture book and the comic first; dads and grandpas the newspaper. */
export const coverFor = (relation: Relation, tone: Tone): Cover => {
	if (tone === "tender" && /daughter|son|niece|nephew/.test(relation)) {
		return "storybook";
	}
	if (tone === "tender" && /father|uncle|brother|_m$/.test(relation)) {
		return "news";
	}
	if (tone === "proud" && /mother|father|aunt|uncle/.test(relation)) {
		return "science";
	}
	return COVER_FOR[tone];
};

const MEN = /^(father|grandfather|partner_m|brother|father_in_law|godfather|uncle|cousin_m)$/;

export const openingFor = (occasion: Occasion, relation: Relation, tone: Tone): Opening => {
	if (tone === "funny") {
		return "doorstep";
	}
	if (tone === "nostalgic") {
		return "letter";
	}
	if (occasion === "birthday") {
		return tone === "proud" ? "box" : "cake";
	}
	if (occasion === "childrens_day") {
		return "box";
	}
	return MEN.test(relation) ? (tone === "tender" ? "letter" : "doorstep") : "bouquet";
};

/** A different paper for each tone, so five links to one person look like five gifts. */
export const DESIGN_FOR: { [T in Tone]: Design } = { tender: "pressed", funny: "bureau", proud: "sunrise", nostalgic: "record", short: "papercut" };
export const WRAP_FOR: { [T in Tone]: Wrap } = { tender: "forest", funny: "kraft", proud: "dusk", nostalgic: "plum", short: "dusk" };

/** Smaller type for longer text, so any message fits its page. */
export const fit = (text: string, steps: [number, number][], smallest: number) => {
	for (const [max, size] of steps) {
		if (text.length <= max) {
			return size;
		}
	}
	return smallest;
};

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

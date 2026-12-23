#!/usr/bin/env node
// Checks the card texts: node scripts/check-celebration-texts.mjs [locale...]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../src/lib/celebrations/texts");
export const TONES = ["tender", "funny", "proud", "nostalgic", "short"];
const everyone = "mother father grandmother grandfather partner_f partner_m daughter son sister brother granddaughter grandson mother_in_law father_in_law godmother godfather goddaughter godson aunt uncle niece nephew cousin_f cousin_m".split(" ");
export const KEYS = [
	...everyone.map((r) => `${r}.birthday`),
	"mother.mothers_day", "mother_in_law.mothers_day", "father.fathers_day", "father_in_law.fathers_day",
	"grandmother.grandmothers_day", "grandfather.grandfathers_day",
	...["partner_f", "mother", "sister", "daughter", "grandmother"].map((r) => `${r}.womens_day`),
	...["partner_m", "father", "brother", "son", "grandfather"].map((r) => `${r}.mens_day`),
	...["daughter", "son", "granddaughter", "grandson", "goddaughter", "godson"].map((r) => `${r}.childrens_day`),
];

const locales = process.argv.slice(2).length ? process.argv.slice(2) : ["en", "pl", "es", "fr", "de", "pt", "af", "hi"];
let problems = 0;
const say = (...a) => {
	problems++;
	console.log(...a);
};
for (const locale of locales) {
	const dir = join(root, locale);
	const seen = new Map();
	let count = 0;
	let missing = 0;
	for (const f of existsSync(dir) ? readdirSync(dir) : []) {
		if (!KEYS.includes(f.replace(/\.json$/, ""))) say(`${locale}/${f}: unknown file`);
	}
	for (const key of KEYS) {
		const file = join(dir, `${key}.json`);
		if (!existsSync(file)) {
			missing++;
			continue;
		}
		let data;
		try {
			data = JSON.parse(readFileSync(file, "utf8"));
		} catch (e) {
			say(`${locale}/${key}: ${e.message}`);
			continue;
		}
		if (Object.keys(data).join() !== TONES.join()) say(`${locale}/${key}: tones must be ${TONES.join(", ")}, in that order`);
		for (const tone of TONES) {
			const list = data[tone] ?? [];
			if (list.length !== 4) say(`${locale}/${key}/${tone}: ${list.length} texts, need 4`);
			list.forEach((t, i) => {
				const at = `${locale}/${key}/${tone}/${i}`;
				count++;
				if (Object.keys(t).join() !== "title,body") say(`${at}: needs exactly title and body`);
				for (const part of ["title", "body"]) {
					const v = t[part] ?? "";
					const forms = [1, 2].map((n) => v.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, `$${n}`));
					if (!v.trim() || v !== v.trim()) say(`${at}: ${part} empty or padded`);
					if (/[{}|]/.test(forms[0])) say(`${at}: broken {male|female} form in ${part}`);
					if (/["']/.test(v)) say(`${at}: straight quote in ${part}, use typographic ones`);
					if (/\u2014| - |\u2013 |!!|\n|\p{Extended_Pictographic}/u.test(v)) say(`${at}: dash, !!, line break or emoji in ${part}`);
					if (seen.has(v)) say(`${at}: ${part} repeats ${seen.get(v)}`);
					seen.set(v, at);
				}
				if ((t.title ?? "").length > 64) say(`${at}: title over 64 characters`);
				const [min, max] = tone === "short" ? [8, 150] : [100, 380];
				if ((t.body ?? "").length < min || t.body.length > max) say(`${at}: body ${t.body.length} characters, want ${min}-${max}`);
			});
		}
	}
	console.log(`${locale}: ${count} texts, ${missing} of ${KEYS.length} files missing`);
	problems += missing;
}
console.log(problems ? `${problems} problems` : "all good");
process.exitCode = problems ? 1 : 0;

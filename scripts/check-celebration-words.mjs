#!/usr/bin/env node
// Checks the words around the texts (magazine, buttons, studio, app):
// node scripts/check-celebration-words.mjs [locale...]
// English is the model: same keys, same placeholders.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const RELATIONS = "mother father grandmother grandfather partner_f partner_m daughter son sister brother granddaughter grandson mother_in_law father_in_law godmother godfather goddaughter godson aunt uncle niece nephew cousin_f cousin_m".split(" ");
const files = {
	common: (l) => join(root, `src/lib/celebrations/words/${l}/common.json`),
	relations: (l) => join(root, `src/lib/celebrations/words/${l}/relations.json`),
	ui: (l) => join(root, `src/lib/celebrations/words/${l}/ui.json`),
	app: (l) => join(root, `mobile/src/i18n/celebrate/${l}.json`),
};
const LIMITS = { masthead: 11, coverLead: 60, coverSub: 90, profile: 210, profile2: 330, news: 210, science: 150, comic: 34, saying: 34, tree: 100, memory: 240, back: 90 };
let problems = 0;
const say = (...a) => {
	problems++;
	console.log(...a);
};
const read = (kind, l) => {
	const f = files[kind](l);
	if (!existsSync(f)) return say(`${l}/${kind}: missing`), null;
	try {
		return JSON.parse(readFileSync(f, "utf8"));
	} catch (e) {
		return say(`${l}/${kind}: ${e.message}`), null;
	}
};
// {years} is {age} with the word for years in the right form.
const slots = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => (m[1] === "years" ? "age" : m[1])))].sort().join();
const text = (at, s) => {
	if (!s.trim() || s !== s.trim()) say(`${at}: empty or padded`);
	if (/["']|\u2014|!!|\n|\p{Extended_Pictographic}/u.test(s)) say(`${at}: straight quote, long dash, !!, line break or emoji`);
	const rest = s.replace(/\{\w+\}/g, "").replace(/\{[^{}|]*\|[^{}|]*\}/g, "").replace(/\[[^[\]|]*\|[^[\]|]*\]/g, "");
	if (/[{}[\]|]/.test(rest)) say(`${at}: broken placeholder or form`);
};
const compare = (at, model, value) => {
	if (typeof model === "string") {
		if (typeof value !== "string") return say(`${at}: should be text`);
		text(at, value);
		if (slots(model) !== slots(value)) say(`${at}: placeholders {${slots(value)}}, want {${slots(model)}}`);
	} else {
		if (typeof value !== "object" || value === null || Array.isArray(model) !== Array.isArray(value)) return say(`${at}: wrong shape`);
		for (const k of Object.keys(model)) k in value ? compare(`${at}.${k}`, model[k], value[k]) : say(`${at}.${k}: missing`);
		for (const k of Object.keys(value)) if (!(k in model)) say(`${at}.${k}: unknown`);
	}
};
const locales = process.argv.slice(2).length ? process.argv.slice(2) : ["en", "pl", "es", "fr", "de", "pt", "af", "hi"];
const model = { common: read("common", "en"), ui: read("ui", "en"), app: read("app", "en"), relations: read("relations", "en")?.mother };
for (const l of locales) {
	for (const kind of ["common", "ui", "app"]) {
		const value = read(kind, l);
		if (!value) continue;
		const years = value.years;
		// Plural forms differ by language: every form Intl can ask for must exist.
		if (kind === "common") {
			for (const c of new Intl.PluralRules(l).resolvedOptions().pluralCategories) if (!years?.[c]) say(`${l}/common.years.${c}: missing`);
			for (const [c, v] of Object.entries(years ?? {})) if (slots(v) !== "n") say(`${l}/common.years.${c}: needs {n}`);
		}
		compare(`${l}/${kind}`, { ...model[kind], ...(kind === "common" ? { years: {} } : {}) }, { ...value, ...(kind === "common" ? { years: {} } : {}) });
	}
	const relations = read("relations", l);
	const seen = new Map();
	if (relations) {
		for (const r of RELATIONS) {
			const at = `${l}/relations.${r}`;
			if (!relations[r]) {
				say(`${at}: missing`);
				continue;
			}
			// {name}, {from} are welcome in news and coverSub, wherever they fit.
			const loose = JSON.parse(JSON.stringify(relations[r]).replace(/\{(name|from)\}/g, "x"));
			compare(at, JSON.parse(JSON.stringify(model.relations).replace(/\{(name|from)\}/g, "x")), loose);
			for (const [k, max] of Object.entries(LIMITS)) {
				const v = relations[r][k] ?? "";
				if (v.length > max) say(`${at}.${k}: ${v.length} characters, at most ${max}`);
				if (!["masthead", "comic", "saying"].includes(k)) {
					if (seen.has(v)) say(`${at}.${k}: repeats ${seen.get(v)}`);
					seen.set(v, `${r}.${k}`);
				}
			}
			for (const [a, b] of relations[r].coupons ?? []) if (a.length > 30 || b.length > 44) say(`${at}.coupons: “${a}” too long`);
		}
		for (const r of Object.keys(relations)) if (!RELATIONS.includes(r)) say(`${l}/relations.${r}: unknown`);
	}
}
console.log(problems ? `${problems} problems` : "all good");
process.exitCode = problems ? 1 : 0;

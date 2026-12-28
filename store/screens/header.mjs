// header.mjs <covers dir> <out dir> [languages]: the wide picture on top of the App Store page (3840 × 1646) and the
// one in its search results (3840 × 2560). Apple cuts them for every device: only the middle is always seen
// (1646 × 661 and 2168 × 1030), so Grandma and her magazine are there.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./browser.mjs";
import { nameOf, people } from "./families.mjs";
import { lay } from "./lay.mjs";

const here = import.meta.dirname, FONTS = resolve(here, "../../mobile/node_modules/@expo-google-fonts");
const [coversDir, outDir] = process.argv.slice(2).map((p) => resolve(p));
const langs = (process.argv[4] ?? "en pl de fr es pt hi").split(" ");
const SIZES = { header: { w: 3840, h: 1646, s: 1 }, search: { w: 3840, h: 2560, s: 1.32 } };

// Everything is measured from the middle of the picture. [who, x, y]
const CARDS = [["a1", -1500, -500], ["a2", -790, -500], ["b1", -1130, 0], ["b2", -420, 0], ["c1", -1130, 500], ["c2", -420, 500], ["b4", -1840, 0], ["c3", -1840, 500]];
const W = 610, H = 236;
const CHILD = [["a1", "b1"], ["a2", "b1"], ["b1", "c1"], ["b2", "c1"], ["b4", "c3"]], PAIR = [["a1", "a2"], ["b1", "b2"], ["c1", "c2"]];
// [cover, x, top, width, tilt]
const COVERS = [["m6", 1850, -330, 450, 7], ["m4", 1440, -250, 480, -5], ["m2", 960, -330, 480, 7], ["m0", 400, -335, 500, -3]];

const page = (lang, { w, h, s }) => {
	const place = Object.fromEntries(CARDS.map(([who, x, y]) => [who, [x, y]]));
	const now = new Date(), who = Object.fromEntries(people().map(([role, gender, born, died]) => [role, { gender, born, died }]));
	const age = (b) => now.getFullYear() - b.getFullYear() - (now < new Date(now.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0);
	const card = ([role, x, y]) => {
		const { gender, born, died } = who[role], f = gender === "female";
		return `<div class="card" style="left:${x - W / 2}px;top:${y - H / 2}px;background:${f ? "#F2DEDB" : "#DBE9EE"};border-color:${f ? "#A5584C" : "#3F6E7A"}"><img src="file://${here}/portraits/${lang === "hi" ? "dark" : "light"}-${role}.png"><div><b>${nameOf(lang, role).split(" ")[0]}</b><i>${born.slice(0, 4)}${died ? ` – †${died.slice(0, 4)}` : ` · ${age(new Date(born))}`}</i></div></div>`;
	};
	const child = CHILD.map(([p, c]) => { const [x, y] = place[p], [u, v] = place[c], a = y + H / 2, b = v - H / 2, m = (a + b) / 2; return `<path d="M${x} ${a} C${x} ${m + 40} ${u} ${m - 40} ${u} ${b}"/>`; }).join("");
	const pair = PAIR.map(([a, b]) => `<path d="M${place[a][0]} ${place[a][1]} H${place[b][0]}" stroke="#C9B3EA" stroke-width="15"/>`).join("");
	return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
@font-face { font-family: Manrope; font-weight: 600; src: url("file://${FONTS}/manrope/600SemiBold/Manrope_600SemiBold.ttf"); }
* { margin: 0; box-sizing: border-box; }
body { width: ${w}px; height: ${h}px; overflow: hidden; position: relative; background: radial-gradient(75% 110% at 46% 40%, #44805F, #28523D); }
main { position: absolute; left: 50%; top: 50%; width: 0; height: 0; transform: scale(${s}); }
svg { position: absolute; left: -2400px; top: -1400px; overflow: visible; }
.card { position: absolute; width: ${W}px; height: ${H}px; border: 7px solid; border-radius: 44px; display: flex; align-items: center; gap: 28px; padding: 0 30px; box-shadow: 0 20px 44px rgba(8,24,15,.34); }
.card img { width: 158px; height: 158px; border-radius: 50%; flex: none; }
b, i { display: block; font: 600 62px/1.2 Manrope, "Noto Sans Devanagari", sans-serif; color: #2B2119; letter-spacing: -.01em; white-space: nowrap; }
i { font-size: 41px; color: #6B5D50; margin-top: 8px; }
</style><body><main>
<svg width="4800" height="2800" viewBox="-2400 -1400 4800 2800"><g fill="none" stroke="#CFE3D3" stroke-width="11" stroke-linecap="round">${child}${pair}</g>
<path d="M${place.b2[0]} 0 C -60 0 60 330 400 330 S 900 -330 1300 -160 S 1900 420 2500 60" fill="none" stroke="#E8A06B" stroke-width="26" stroke-linecap="round"/></svg>
${CARDS.map(card).join("")}</main></body></html>`;
};

const browser = await launch();
const p = await browser.open();
mkdirSync(outDir, { recursive: true });
for (const [name, size] of Object.entries(SIZES)) {
	await p.size(size.w, size.h);
	for (const lang of langs) {
		const html = join(outDir, `.${name}.html`), background = join(outDir, `.${name}.png`);
		writeFileSync(html, page(lang, size));
		await p.goto(`file://${html}`, 200);
		await p.shot(background);
		lay(background, COVERS.map(([cover, x, y, w, tilt]) => [join(coversDir, `${lang}-grandmother-birthday`, `${cover}.png`), size.w / 2 + x * size.s, size.h / 2 + y * size.s, Math.round(w * size.s), tilt]), "#06180E", join(outDir, `${name}-${lang}.png`));
		rmSync(html); rmSync(background);
	}
}
await browser.close();
process.exit(0);

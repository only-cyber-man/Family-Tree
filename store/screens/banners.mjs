// banners.mjs <covers dir> <out dir> [languages]: Google Play's feature graphic (1024 × 500) in every language.
// Google may crop the edges and puts a play button in the middle once there is a video: the words stay on the left, away from the edges.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./browser.mjs";

const FONTS = resolve(import.meta.dirname, "../../mobile/node_modules/@expo-google-fonts");
const [coversDir, outDir, langs = "en pl de fr es pt hi af"] = process.argv.slice(2);
const WORDS = {
	en: ["Your family,", "drawn as a graph.", "And gifts they’ll keep."],
	pl: ["Twoja rodzina", "jako graf.", "I prezenty na pamiątkę."],
	de: ["Deine Familie", "als Graph.", "Und Geschenke, die bleiben."],
	fr: ["Votre famille,", "en un graphe.", "Et des cadeaux à garder."],
	es: ["Tu familia,", "en un grafo.", "Y regalos para guardar."],
	pt: ["Sua família,", "em um grafo.", "E presentes para guardar."],
	hi: ["आपका परिवार,", "एक ग्राफ़ में।", "और यादगार तोहफ़े।"],
	af: ["Jou familie", "as ’n grafiek.", "En geskenke om te hou."],
};

const page = (lang) => {
	const [a, b, c] = WORDS[lang], covers = join(resolve(coversDir), `${lang}-grandmother-birthday`);
	const cover = (file, w, x, y, tilt) => `<img style="width:${w}px;left:${x}px;top:${y}px;transform:rotate(${tilt}deg)" src="file://${covers}/${file}.png">`;
	return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
@font-face { font-family: Literata; font-weight: 600; src: url("file://${FONTS}/literata/600SemiBold/Literata_600SemiBold.ttf"); }
* { margin: 0; box-sizing: border-box; }
body { width: 1024px; height: 500px; overflow: hidden; position: relative; background: radial-gradient(90% 130% at 24% 20%, #3F7A5E, #2A5540); }
svg { position: absolute; inset: 0; }
h1 { position: absolute; left: 72px; top: 196px; font: 600 50px/1.14 Literata, "Noto Serif Devanagari", serif; letter-spacing: -.012em; color: #F5F0E6; white-space: nowrap; }
h1 span { display: block; color: #F0B184; font-size: 34px; margin-top: 18px; }
h1:lang(hi) { letter-spacing: 0; line-height: 1.3; top: 184px; }
img { position: absolute; box-shadow: 0 12px 30px rgba(10,25,16,.45), 0 2px 8px rgba(10,25,16,.3); }
</style><body>
<svg viewBox="0 0 1024 500"><path d="M-20 420 C 200 520 420 330 560 420 S 900 520 1060 300" fill="none" stroke="#E0955E" stroke-width="7" stroke-linecap="round" opacity=".9"/>
<g transform="translate(66 74) scale(1.35)"><g fill="none" stroke="#F5F0E6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M32 46V33M32 33L16 17M32 33L48 17"/></g><circle cx="16" cy="16" r="8" fill="#F5F0E6"/><circle cx="48" cy="16" r="8" fill="#F5F0E6"/><circle cx="32" cy="50" r="8" fill="#E0955E"/></g></svg>
<h1>${a}<br>${b}<span>${c}</span></h1>
${cover("m2", 186, 560, 128, -10)}${cover("m4", 186, 806, 118, 9)}${cover("m0", 226, 664, 74, -1.5)}
</body></html>`;
};

const browser = await launch();
const p = await browser.open();
await p.size(1024, 500);
mkdirSync(outDir, { recursive: true });
for (const lang of langs.split(" ")) {
	const html = join(resolve(outDir), `.${lang}.html`);
	writeFileSync(html, page(lang));
	await p.goto(`file://${html}`, 200);
	await p.shot(join(resolve(outDir), `feature-${lang}.png`));
	rmSync(html);
}
await browser.close();
process.exit(0);

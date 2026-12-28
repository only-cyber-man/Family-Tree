// render.mjs <raw dir> <covers dir> <out dir> <device> [languages] [order]: raw screens + covers + captions → store pictures.
// `order` ("gift home dates tree path link dark") is for pages that start with something else: the line through the pictures follows it.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./browser.mjs";
import { CAPTIONS } from "./captions.mjs";

const here = import.meta.dirname;
const FONTS = resolve(here, "../../mobile/node_modules/@expo-google-fonts");
/** Picture size, where the device starts (share of the height), its width (share of the width) and corner. */
const DEVICES = {
	"play-phone": { raw: "phone", w: 1440, h: 2560, top: 0.262, dw: 0.76, corner: 0.085, bezel: 0.022, font: 0.081 },
	"play-tablet": { raw: "tablet10", w: 2560, h: 1440, top: 0.225, dw: 0.8, corner: 0.022, bezel: 0.0095, font: 0.037, wide: true },
	iphone: { raw: "iphone", w: 1320, h: 2868, top: 0.262, dw: 0.83, corner: 0.125, bezel: 0.022, font: 0.086, island: true },
	ipad: { raw: "ipad", w: 2752, h: 2064, top: 0.2, dw: 0.84, corner: 0.03, bezel: 0.0105, font: 0.038, wide: true },
};
const SHOTS = [
	{ name: "tree", wide: "all", bg: ["#3C7257", "#2A5540"], ink: "#F5F0E6", thread: "#E0955E" },
	{ name: "gift", raw: "tone", bg: ["#F8F1E4", "#EFDCC6"], ink: "#33251B", thread: "#2F5D46" },
	{ name: "path", bg: ["#C27336", "#A85A22"], ink: "#FFF8EC", thread: "#F3D9BC" },
	{ name: "home", bg: ["#E2EDEB", "#CFE0DD"], ink: "#1F3A33", thread: "#B5652B" },
	{ name: "link", bg: ["#6A5191", "#533E78"], ink: "#FBF6EC", thread: "#E9B98F" },
	{ name: "dates", bg: ["#F6E4D3", "#EDCFB4"], ink: "#4A2A14", thread: "#2F5D46" },
	{ name: "dark", bg: ["#202B25", "#0F1412"], ink: "#EDE6D8", thread: "#5E9C78" },
];
const LANGUAGE_NAMES = ["English", "Polski", "Deutsch", "Français", "Español", "Português", "हिन्दी", "Afrikaans"];

export const css = (d) => `
@font-face { font-family: Literata; font-weight: 600; src: url("file://${FONTS}/literata/600SemiBold/Literata_600SemiBold.ttf"); }
@font-face { font-family: Manrope; font-weight: 600; src: url("file://${FONTS}/manrope/600SemiBold/Manrope_600SemiBold.ttf"); }
* { box-sizing: border-box; margin: 0; }
body { width: ${d.w}px; height: ${d.h}px; overflow: hidden; position: relative; }
h1 { position: absolute; left: 6%; right: 6%; font: 600 ${d.w * d.font}px/1.13 Literata, "Noto Serif Devanagari", serif; letter-spacing: -.012em; text-align: center; text-wrap: balance; }
h1:lang(hi) { font-size: ${d.w * d.font * 0.95}px; line-height: 1.32; letter-spacing: 0; }
.thread { position: absolute; inset: 0; }
.device { position: absolute; left: 50%; transform: translateX(-50%); background: #16110E; box-shadow: 0 ${d.w * 0.03}px ${d.w * 0.075}px rgba(25,15,5,.38), 0 ${d.w * 0.006}px ${d.w * 0.015}px rgba(25,15,5,.3), inset 0 0 0 ${d.w * 0.0025}px rgba(255,255,255,.22); }
.device img { display: block; width: 100%; }
.island { position: absolute; left: 50%; transform: translateX(-50%); background: #000; border-radius: 99px; }
.cover { position: absolute; box-shadow: 0 ${d.w * 0.02}px ${d.w * 0.05}px rgba(40,20,5,.36), 0 ${d.w * 0.004}px ${d.w * 0.01}px rgba(40,20,5,.28); }
.langs { position: absolute; left: 5%; right: 5%; display: flex; flex-wrap: wrap; justify-content: center; gap: ${d.w * 0.014}px; }
.langs span { font: 600 ${d.w * d.font * 0.37}px/1 Manrope, "Noto Sans Devanagari", sans-serif; padding: .45em .85em; border: ${d.w * 0.002}px solid rgba(237,230,216,.35); border-radius: 99px; color: #D8D2C4; }
`;

/** One line runs through all pictures, like a relationship through the tree; `i` is which piece of it to show. */
const thread = (d, i, n, color) => {
	const y = [0.2, 0.62, 0.3, 0.72, 0.34, 0.66, 0.28, 0.6];
	let path = `M${-d.w * 0.2} ${y[0] * d.h}`;
	for (let k = 0; k < n; k++) path += ` C${(k + 0.42) * d.w} ${y[k] * d.h} ${(k + 0.58) * d.w} ${y[k + 1] * d.h} ${(k + 1) * d.w} ${y[k + 1] * d.h}`;
	const dots = y.slice(1, n).map((v, k) => `<circle cx="${(k + 1) * d.w}" cy="${v * d.h}" r="${d.w * 0.034}" fill="${color}"/>`).join("");
	return `<svg class="thread" viewBox="${i * d.w} 0 ${d.w} ${d.h}"><path d="${path}" fill="none" stroke="${color}" stroke-width="${d.w * 0.016}" stroke-linecap="round"/>${dots}</svg>`;
};

const phone = (d, src, top = d.top) => {
	const w = d.w * d.dw, b = w * d.bezel, r = w * d.corner;
	return `<div class="device" style="top:${top * d.h}px;width:${w}px;padding:${b}px;border-radius:${r}px"><div style="overflow:hidden;border-radius:${r - b}px"><img src="file://${src}"></div>${d.island ? `<div class="island" style="top:${b + w * 0.026}px;width:${w * 0.27}px;height:${w * 0.078}px"></div>` : ""}</div>`;
};

function page(d, shot, i, lang, raw, covers) {
	const src = `${raw}/${(d.wide && shot.wide) || (shot.raw ?? shot.name)}.png`;
	const at = (file, width, x, y, tilt) => `<img class="cover" style="width:${d.w * width}px;left:${d.w * x}px;top:${d.h * y}px;transform:rotate(${tilt}deg)" src="file://${covers}/${file}.png">`;
	const extra = d.wide && shot.name === "gift" ? (d.w > d.h
			? at("m2", 0.2, -0.035, 0.4, -9) + at("m6", 0.18, 0.835, 0.6, -5) + at("m4", 0.205, 0.735, 0.25, 6) + at("m0", 0.24, 0.078, 0.24, 2)
			: at("m2", 0.27, -0.03, 0.27, -8) + at("m4", 0.27, 0.76, 0.27, 8) + at("m0", 0.31, 0.03, 0.5, -3) + at("m6", 0.27, 0.72, 0.56, 5))
		: shot.name === "gift"
		? `<img class="cover" style="width:${d.w * 0.42}px;left:${-d.w * 0.045}px;top:${d.h * 0.277}px;transform:rotate(-9deg)" src="file://${covers}/m2.png">
			<img class="cover" style="width:${d.w * 0.42}px;right:${-d.w * 0.045}px;top:${d.h * 0.268}px;transform:rotate(9deg)" src="file://${covers}/m4.png">
			<img class="cover" style="width:${d.w * 0.5}px;left:${d.w * 0.25}px;top:${d.h * 0.229}px;transform:rotate(-1.5deg)" src="file://${covers}/m0.png">`
		: shot.name === "dark" ? `<div class="langs" style="top:${d.h * (d.wide ? 0.142 : 0.163)}px">${LANGUAGE_NAMES.map((x) => `<span>${x}</span>`).join("")}</div>` : "";
	return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${css(d)}body{background:linear-gradient(170deg,${shot.bg[0]},${shot.bg[1]})}</style><body>${thread(d, i, SHOTS.length, shot.thread)}<h1 style="top:${d.h * 0.046}px;color:${shot.ink}">${CAPTIONS[lang][shot.name].replace("\n", d.wide ? " " : "<br>")}</h1>${phone(d, src, shot.name === "gift" && !d.wide ? d.top + 0.017 : d.top)}${extra}</body></html>`;
}

if (process.argv[1] === import.meta.filename) {
	const [rawDir, coversDir, outDir, device, langs = Object.keys(CAPTIONS).join(" "), order] = process.argv.slice(2);
	const shots = order ? order.split(" ").map((name) => SHOTS.find((s) => s.name === name)) : SHOTS;
	const d = DEVICES[device];
	const browser = await launch();
	await Promise.all([0, 1, 2].map(async (worker) => {
		const p = await browser.open();
		await p.size(d.w, d.h);
		const jobs = langs.split(" ").flatMap((lang) => shots.map((shot, i) => ({ lang, shot, i })));
		for (let k = worker; k < jobs.length; k += 3) {
			const { lang, shot, i } = jobs[k];
			const out = join(resolve(outDir), device, lang);
			mkdirSync(out, { recursive: true });
			const html = join(out, `.${i + 1}.html`);
			writeFileSync(html, page(d, shot, i, lang, join(resolve(rawDir), d.raw, lang), join(resolve(coversDir), `${lang}-grandmother-birthday`)));
			await p.goto(`file://${html}`, 150);
			await p.shot(join(out, `${i + 1}-${shot.name}.png`));
		}
	}));
	await browser.close();
	process.exit(0);
}

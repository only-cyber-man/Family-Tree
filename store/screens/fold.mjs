// fold.mjs <raw dir> <covers dir> <out dir> [languages]: the three shapes Google wants for foldables:
// unfolded 1:1 (tree), unfolded 4:3 (gift), folded 10:16 (home). Android's own task bar at the bottom is cut off.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./browser.mjs";
import { CAPTIONS } from "./captions.mjs";
import { css } from "./render.mjs";

const [rawDir, coversDir, outDir, langs = Object.keys(CAPTIONS).join(" ")] = process.argv.slice(2);
const PICTURES = {
	"1-tree": { w: 2160, h: 2160, font: 0.052, raw: "fold", shot: "tree", caption: "tree", dw: 0.8, top: 0.17, bg: ["#3C7257", "#2A5540"], ink: "#F5F0E6", thread: "#E0955E", hinge: true },
	"2-gift": { w: 2560, h: 1920, font: 0.044, raw: "fold", shot: "tone", caption: "gift", dw: 0.62, top: 0.17, bg: ["#F8F1E4", "#EFDCC6"], ink: "#33251B", thread: "#2F5D46", hinge: true },
	"3-home": { w: 1600, h: 2560, font: 0.078, raw: "phone", shot: "home", caption: "home", dw: 0.78, top: 0.2, bg: ["#E2EDEB", "#CFE0DD"], ink: "#1F3A33", thread: "#B5652B" },
};

const browser = await launch();
await Promise.all([0, 1, 2].map(async (worker) => {
	const p = await browser.open();
	const jobs = langs.split(" ").flatMap((lang) => Object.entries(PICTURES).map(([name, d]) => ({ lang, name, d })));
	for (let k = worker; k < jobs.length; k += 3) {
		const { lang, name, d } = jobs[k];
		const w = d.w * d.dw, b = w * (d.hinge ? 0.012 : 0.02), r = w * (d.hinge ? 0.035 : 0.07);
		const covers = join(resolve(coversDir), `${lang}-grandmother-birthday`);
		const cover = (file, width, x, y, tilt) => `<img class="cover" style="width:${d.w * width}px;left:${d.w * x}px;top:${d.h * y}px;transform:rotate(${tilt}deg)" src="file://${covers}/${file}.png">`;
		const html = join(resolve(outDir), `.${lang}-${name}.html`);
		mkdirSync(resolve(outDir), { recursive: true });
		writeFileSync(html, `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${css(d)}body{background:linear-gradient(170deg,${d.bg[0]},${d.bg[1]})}</style><body>
<svg class="thread" viewBox="0 0 ${d.w} ${d.h}"><path d="M-100 ${d.h * 0.3} C ${d.w * 0.4} ${d.h * 0.1} ${d.w * 0.6} ${d.h * 0.95} ${d.w + 100} ${d.h * 0.7}" fill="none" stroke="${d.thread}" stroke-width="${d.w * 0.011}"/></svg>
<h1 style="top:${d.h * 0.048}px;color:${d.ink}">${CAPTIONS[lang][d.caption].replace("\n", "<br>")}</h1>
<div class="device" style="top:${d.top * d.h}px;width:${w}px;padding:${b}px;border-radius:${r}px"><div style="overflow:hidden;border-radius:${r - b}px;position:relative${d.hinge ? ";aspect-ratio:2076/1996" : ""}"><img src="file://${join(resolve(rawDir), d.raw, lang, `${d.shot}.png`)}">${d.hinge ? `<div style="position:absolute;inset:0 calc(50% - ${w * 0.012}px);background:linear-gradient(90deg,transparent,rgba(0,0,0,.1) 48%,rgba(255,255,255,.12) 52%,transparent)"></div>` : ""}</div></div>
${name === "2-gift" ? cover("m2", 0.2, 0.005, 0.5, -8) + cover("m4", 0.2, 0.79, 0.3, 7) + cover("m0", 0.235, 0.025, 0.2, -3) + cover("m6", 0.19, 0.795, 0.64, -4) : ""}</body></html>`);
		await p.size(d.w, d.h);
		await p.goto(`file://${html}`, 200);
		await p.shot(join(resolve(outDir), `fold-${lang}-${name}.png`));
		rmSync(html);
	}
}));
await browser.close();
process.exit(0);

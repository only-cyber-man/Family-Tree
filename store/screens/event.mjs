// event.mjs <covers dir> <out dir>: the App Store event for Grandmother's and Grandfather's Day (Poland, 21 and 22 January).
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./browser.mjs";

const [coversDir, outDir] = process.argv.slice(2).map((p) => resolve(p));
const flower = (x, y, r, a, b) => `<g transform="translate(${x} ${y})">${Array.from({ length: 7 }, (_, i) => `<ellipse rx="${r * 0.42}" ry="${r * 0.62}" cy="${-r * 0.55}" transform="rotate(${(i * 360) / 7})" fill="${i % 2 ? a : b}" opacity=".92"/>`).join("")}<circle r="${r * 0.24}" fill="#4A3320"/></g>`;
const RED = ["#C5503F", "#D9806F"], YELLOW = ["#E3A82F", "#F0C25A"];
const only = process.argv[4];
const SETS = { pl: ["pl-grandmother-grandmothers_day", "pl-grandfather-grandfathers_day"], en: ["en-grandmother-grandmothers_day", "en-grandfather-grandfathers_day"] };

// Apple writes the name over the lower part of both pictures, so the covers sit high.
// Covers from back to front: [who, cover, middle x, top y, width, tilt].
const SIZES = {
	card: {
		w: 3840, h: 2160,
		line: "M-100 520 C 960 -40 2880 1080 3940 340",
		flowers: [[330, 330, 200, ...RED], [3500, 300, 230, ...YELLOW], [3180, 160, 110, ...RED], [640, 150, 100, ...YELLOW]],
		covers: [[0, "m4", 560, 420, 860, -11], [1, "m4", 3280, 420, 860, 11], [1, "m0", 2440, 236, 1060, 4], [0, "m0", 1400, 210, 1060, -4]],
	},
	details: {
		w: 2160, h: 3840,
		line: "M-100 620 C 540 190 1620 1150 2260 460",
		flowers: [[1960, 2300, 230, ...YELLOW], [180, 260, 150, ...RED], [1180, 230, 110, ...YELLOW]],
		covers: [[0, "m4", 440, 1690, 760, -9], [1, "m2", 1690, 270, 700, 9], [0, "m0", 690, 370, 1040, -5], [1, "m0", 1440, 1010, 1040, 4]],
	},
};

const browser = await launch();
const p = await browser.open();
mkdirSync(outDir, { recursive: true });
for (const [name, s] of Object.entries(SIZES)) {
	if (only && only !== name) continue;
	const html = join(outDir, `.${name}.html`), background = join(outDir, `.${name}.png`);
	writeFileSync(html, `<!doctype html><style>*{margin:0}body{width:${s.w}px;height:${s.h}px;overflow:hidden;background:radial-gradient(120% 100% at 50% 20%,#F7E3CC 0%,#EDBE93 52%,#C9793F 100%)}</style><svg viewBox="0 0 ${s.w} ${s.h}"><path d="${s.line}" fill="none" stroke="#2F5D46" stroke-width="44" stroke-linecap="round" opacity=".9"/>${s.flowers.map((f) => flower(...f)).join("")}</svg>`);
	await p.size(s.w, s.h);
	await p.goto(`file://${html}`, 200);
	await p.shot(background);
	for (const [lang, dirs] of Object.entries(SETS)) {
		// ImageMagick lays the covers on top: the headless browser never finishes several large tilted images.
		const args = [background];
		for (const [who, cover, x, y, w, tilt] of s.covers) {
			const h = (w * 4) / 3, t = (Math.abs(tilt) * Math.PI) / 180, blur = 46;
			const left = Math.round(x - (w * Math.cos(t) + h * Math.sin(t)) / 2), top = Math.round(y + h / 2 - (w * Math.sin(t) + h * Math.cos(t)) / 2);
			const at = (dx, dy) => ["-geometry", `${left + dx < 0 ? "" : "+"}${left + dx}${top + dy < 0 ? "" : "+"}${top + dy}`, "-composite"];
			args.push("(", join(coversDir, dirs[who], `${cover}.png`), "-resize", `${w}x${Math.round(h)}!`, "-background", "none", "-rotate", String(tilt), "+repage", "-write", "mpr:cover", "-background", "#461C04", "-shadow", `48x${blur}+0+0`, "+repage", ")", ...at(-2 * blur, -2 * blur + 54), "mpr:cover", ...at(0, 0));
		}
		execFileSync("magick", [...args, "-alpha", "off", join(outDir, `event-${lang}-${name}.png`)]);
	}
	rmSync(html); rmSync(background);
}
await browser.close();
process.exit(0);

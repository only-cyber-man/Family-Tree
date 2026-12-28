import { execFileSync } from "node:child_process";

/**
 * Magazine covers on a background, from back to front: [file, middle x, top y (before tilting), width, tilt].
 * ImageMagick does it: the headless browser never finishes several large tilted images.
 */
export const lay = (background, covers, shadow, out) => {
	const args = [background];
	for (const [file, x, y, w, tilt] of covers) {
		const h = (w * 4) / 3, t = (Math.abs(tilt) * Math.PI) / 180, blur = 46;
		const left = Math.round(x - (w * Math.cos(t) + h * Math.sin(t)) / 2), top = Math.round(y + h / 2 - (w * Math.sin(t) + h * Math.cos(t)) / 2);
		const at = (dx, dy) => ["-geometry", `${left + dx < 0 ? "" : "+"}${left + dx}${top + dy < 0 ? "" : "+"}${top + dy}`, "-composite"];
		args.push("(", file, "-resize", `${w}x${Math.round(h)}!`, "-background", "none", "-rotate", String(tilt), "+repage", "-write", "mpr:cover", "-background", shadow, "-shadow", `48x${blur}+0+0`, "+repage", ")", ...at(-2 * blur, -2 * blur + 54), "mpr:cover", ...at(0, 0));
	}
	execFileSync("magick", [...args, "-alpha", "off", out]);
};

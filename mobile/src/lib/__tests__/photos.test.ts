import { readdirSync, readFileSync } from "fs";
import { join } from "path";

const root = join(__dirname, "../../..");
const code = () => [...files("app"), ...files("src")].filter((f) => !f.includes("__tests__"));
const read = (f: string) => readFileSync(join(root, f), "utf8");
const files = (dir: string): string[] =>
	readdirSync(join(root, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : []));

it("people's photos are only shown by Photo, which reads them at the size they are shown in", () => {
	const direct = code().filter((f) => /from "expo-image"/.test(read(f)));
	expect(direct.sort()).toEqual(["src/components/AdBanner.tsx", "src/components/Photo.tsx"]);
});

it("nothing puts a picture inside an SVG drawing: iOS paints it in full size on the main thread at every redraw", () => {
	const inside = code().filter((f) => /import [^;]*\bImage\b[^;]* from "react-native-svg"/.test(read(f)));
	expect(inside).toEqual([]);
});

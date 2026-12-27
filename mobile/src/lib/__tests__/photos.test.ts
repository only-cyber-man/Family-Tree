import { readdirSync, readFileSync } from "fs";
import { join } from "path";

const root = join(__dirname, "../../..");
const files = (dir: string): string[] =>
	readdirSync(join(root, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : []));

it("people's photos are only shown by Photo, which reads them at the size they are shown in", () => {
	const direct = [...files("app"), ...files("src")].filter((f) => !f.includes("__tests__") && /from "expo-image"/.test(readFileSync(join(root, f), "utf8")));
	expect(direct.sort()).toEqual(["src/components/AdBanner.tsx", "src/components/Photo.tsx"]);
});

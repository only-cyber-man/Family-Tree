import { readdirSync, readFileSync } from "fs";
import { join } from "path";

const root = join(__dirname, "../../..");
const files = ["app", "src"].flatMap((dir) =>
	(readdirSync(join(root, dir), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.includes("__tests__")).map((f) => join(dir, f)),
);
/** Notifications open pages by themselves; the hook is where "back" belongs. */
const allowed: Record<string, string[]> = { "router.push": ["app/_layout.tsx"], "router.back": ["src/hooks/useClose.ts", "app/(auth)/sign-up.tsx"] };

// A quick double tap would open a page twice (push) or close the one below too (back),
// which looks like a frozen app: use router.navigate() and useClose().
describe("opening and closing pages", () => {
	it.each(Object.keys(allowed))("%s stays out of the screens", (call) => {
		expect(files.length).toBeGreaterThan(50);
		expect(files.filter((f) => readFileSync(join(root, f), "utf8").includes(`${call}(`)).sort()).toEqual([...allowed[call]].sort());
	});
});

#!/usr/bin/env node
// Copies the logic shared by the web and the app. The web copy is the source;
// celebrations.test.ts and relate.test.ts in mobile/src/lib/__tests__ fail on drift.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const to = join(root, "mobile/src/lib/celebrations");
mkdirSync(to, { recursive: true });
for (const file of ["holidays.ts", "kin.ts", "plan.ts"]) {
	copyFileSync(join(root, "src/lib/celebrations", file), join(to, file));
}
for (const file of ["relate.ts", "relateWords.ts"]) {
	copyFileSync(join(root, "src/lib", file), join(root, "mobile/src/lib", file));
}

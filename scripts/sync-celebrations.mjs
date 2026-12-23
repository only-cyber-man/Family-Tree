#!/usr/bin/env node
// Copies the celebration logic shared by the web and the app. The web copy is
// the source; mobile/src/lib/__tests__/celebrations.test.ts fails on drift.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const to = join(root, "mobile/src/lib/celebrations");
mkdirSync(to, { recursive: true });
for (const file of ["holidays.ts", "kin.ts", "plan.ts"]) {
	copyFileSync(join(root, "src/lib/celebrations", file), join(to, file));
}

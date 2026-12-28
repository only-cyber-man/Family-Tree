import { readFileSync } from "fs";
import { resolve } from "path";

const { correctFetch, fetchFiles } = require("../../../plugins/with-fetch-fix") as {
	correctFetch: (file: string, source: string) => string;
	fetchFiles: (root: string) => { file: string; at: string }[];
};

// Expo's own iPhone code, as installed. If an upgrade changes it, this fails
// before a build does: see plugins/with-fetch-fix.js.
describe("the correction of Expo's fetch on iOS", () => {
	const [state, read] = fetchFiles(resolve(__dirname, "../../..")).map(({ file, at }) => {
		const source = readFileSync(at, "utf8");
		return { file, source, fixed: correctFetch(file, source) };
	});

	it("tells the waiting side about the state that was reached, not the one that followed", () => {
		expect(state.fixed).toContain("let newState = state");
		expect(state.fixed).toContain("$0(newState) == true");
		expect(state.fixed).not.toContain("$0(self.state) == true");
	});

	it("lets reading an answer fail when the connection breaks", () => {
		expect(read.fixed).not.toContain("waitFor(states: [.bodyCompleted])");
		expect(read.fixed.split("waitFor(states: [.bodyCompleted, .errorReceived])")).toHaveLength(3);
	});

	it("changes nothing the second time", () => {
		for (const { file, fixed } of [state, read]) expect(correctFetch(file, fixed)).toBe(fixed);
	});

	it("refuses a source it does not know", () => {
		expect(() => correctFetch(state.file, state.source.replace(/stateChangeOnceListeners/g, "waiting"))).toThrow("has changed");
	});
});

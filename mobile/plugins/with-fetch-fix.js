const fs = require("fs");
const path = require("path");
const { withDangerousMod } = require("expo/config-plugins");

/**
 * Stops the iPhone app from waiting forever for an answer it already has.
 *
 * Expo's fetch, the app's global one, reports "the answer is here" a moment
 * after it came, and by then looks at the state again. When a short answer
 * arrives in one go, that state is already "all received", which the waiting
 * side does not listen for, so it waits for good (expo/expo#52740, still there
 * in 59.0.7). A saved link is such an answer: the server had it, the form said
 * "Saving…" until the app was killed. Mostly on real phones, now and then.
 *
 * The second correction is Expo's own, from 57.0.34 (expo/expo#48230): reading
 * an answer fails when the connection breaks halfway, instead of never ending.
 *
 * The expo package is compiled from source, so its source is corrected at every
 * prebuild. An unknown source throws, so an Expo upgrade fails the prebuild
 * (and fetchFix.test.ts) instead of silently bringing the hang back.
 */
const STATE = "NativeResponse.swift";
const READ = "ExpoFetchModule.swift";

const LATE_LOOK = `    didSet {
      dispatchQueue.async { [weak self] in
        guard let self else {
          return
        }
        self.stateChangeOnceListeners.removeAll { $0(self.state) == true }`;
const RIGHT_STATE = `    didSet {
      let newState = state
      dispatchQueue.async { [weak self] in
        guard let self else {
          return
        }
        self.stateChangeOnceListeners.removeAll { $0(newState) == true }`;

const WAITS_FOR_ALL = "response.waitFor(states: [.bodyCompleted]) { _ in\n";
const OR_FAILS = `response.waitFor(states: [.bodyCompleted, .errorReceived]) { state in
          if state == .errorReceived {
            promise.reject(response.error ?? FetchUnknownException())
            return
          }
`;

function correct(source, file, wrong, right, times) {
	if (source.split(right).length === times + 1) return source;
	if (source.split(wrong).length !== times + 1) {
		throw new Error(`with-fetch-fix: expo's ${file} has changed; check whether expo/expo#52740 is fixed there and update or drop the plugin.`);
	}
	return source.split(wrong).join(right);
}

/** The corrected source of one of the two files. */
function correctFetch(file, source) {
	return file === STATE ? correct(source, file, LATE_LOOK, RIGHT_STATE, 1) : correct(source, file, WAITS_FOR_ALL, OR_FAILS, 2);
}

/** Where the installed expo keeps them. */
function fetchFiles(projectRoot) {
	const expo = path.dirname(require.resolve("expo/package.json", { paths: [projectRoot] }));
	return [STATE, READ].map((file) => ({ file, at: path.join(expo, "ios/Fetch", file) }));
}

module.exports = function withFetchFix(config) {
	return withDangerousMod(config, [
		"ios",
		(cfg) => {
			for (const { file, at } of fetchFiles(cfg.modRequest.projectRoot)) {
				const source = fs.readFileSync(at, "utf8");
				const fixed = correctFetch(file, source);
				if (fixed !== source) fs.writeFileSync(at, fixed);
			}
			return cfg;
		},
	]);
};
module.exports.correctFetch = correctFetch;
module.exports.fetchFiles = fetchFiles;

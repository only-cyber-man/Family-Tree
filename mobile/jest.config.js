const { transformIgnorePatterns } = require("jest-expo/jest-preset");

module.exports = {
	preset: "jest-expo",
	testMatch: ["**/?(*.)+(spec|test).[jt]s?(x)"],
	testPathIgnorePatterns: ["/node_modules/", "/android/", "/ios/", "/.expo/"],
	moduleNameMapper: {
		"^@/(.*)$": "<rootDir>/src/$1",
		// The code the app gets (pocketbase.es.mjs), under the name that jest translates.
		"^pocketbase$": "<rootDir>/node_modules/pocketbase/dist/pocketbase.es.js",
	},
	transformIgnorePatterns: transformIgnorePatterns.map((p) => p.replace("(?!", "(?!pocketbase|")),
};

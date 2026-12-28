const { transformIgnorePatterns } = require("jest-expo/jest-preset");

module.exports = {
	preset: "jest-expo",
	testMatch: ["**/?(*.)+(spec|test).[jt]s?(x)"],
	testPathIgnorePatterns: ["/node_modules/", "/android/", "/ios/", "/.expo/"],
	moduleNameMapper: {
		"^@/(.*)$": "<rootDir>/src/$1",
		// The build the app uses; it is an ES module, so jest has to translate it.
		"^pocketbase$": "<rootDir>/node_modules/pocketbase/dist/pocketbase.es.js",
	},
	transformIgnorePatterns: transformIgnorePatterns.map((p) => p.replace("(?!", "(?!pocketbase|")),
};

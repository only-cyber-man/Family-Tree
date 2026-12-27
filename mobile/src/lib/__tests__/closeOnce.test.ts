import { closeOnce } from "../closeOnce";

describe("closeOnce", () => {
	it("closes a screen once, however fast the taps are", () => {
		const may = closeOnce(() => 0);
		expect(may("form-1", true)).toBe(true);
		expect(may("form-1", true)).toBe(false);
		expect(may("form-1", true)).toBe(false);
	});

	it("leaves the screen below alone when the form is already gone", () => {
		const may = closeOnce(() => 0);
		expect(may("person-1", false)).toBe(false);
		// The screen below can still be closed by itself.
		expect(may("person-1", true)).toBe(true);
	});

	it("closes the next screen right after", () => {
		const may = closeOnce(() => 0);
		expect(may("form-1", true)).toBe(true);
		expect(may("person-1", true)).toBe(true);
	});

	it("tries again when the screen is still there after a while", () => {
		let time = 0;
		const may = closeOnce(() => time);
		expect(may("form-1", true)).toBe(true);
		time = 999;
		expect(may("form-1", true)).toBe(false);
		time = 1000;
		expect(may("form-1", true)).toBe(true);
	});
});

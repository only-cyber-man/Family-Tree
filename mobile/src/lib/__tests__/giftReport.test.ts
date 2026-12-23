// The web project has no test runner; its pure code is tested from here.
import { breakdown, reportOf, type GiftRow } from "../../../../src/lib/celebrations/report";
import { safePath } from "../../../../src/lib/celebrations/links";

const row = (over: Partial<GiftRow>): GiftRow => ({ id: "x", created: "2027-01-01", email: "a@example.test", occasion: "birthday", relation: "mother", tone: "funny", format: "card", design: "comic", opening: "box", language: "pl", text: "pl/mother.birthday/funny/0", edited: false, photos: 0, sent: true, price: "", opened: "", ...over });

describe("gift statistics", () => {
	const rows = [
		row({ created: "2027-01-01", price: "20", opened: "2027-01-02" }),
		row({ created: "2027-01-02", price: "5", edited: true }),
		row({ created: "2027-01-03", price: "skipped" }),
		row({ created: "2027-01-01", email: "b@example.test", price: "0" }),
		row({ created: "2027-01-01", email: "c@example.test", price: "skipped" }),
		row({ created: "2027-01-01", email: "d@example.test", sent: false, price: "" }),
	];
	it("counts every answer, and each person once", () => {
		const r = reportOf(rows);
		expect([r.made, r.sent, r.opened, r.people]).toEqual([6, 5, 1, 3]);
		expect(r.answers).toEqual({ 0: 1, 5: 1, 10: 0, 20: 1, skipped: 2 });
		expect(r.answersByPerson).toEqual({ 0: 1, 5: 1, 10: 0, 20: 0, skipped: 1 });
		expect(r.average).toBeCloseTo(25 / 3);
		expect(r.averageByPerson).toBe(2.5);
	});
	it("ranks texts by gifts that left", () => {
		expect(breakdown(rows, "text")).toEqual([{ value: "pl/mother.birthday/funny/0", sent: 5, opened: 1, edited: 1 }]);
	});
	it("has no average without dollars", () => {
		expect(reportOf([row({ price: "skipped" })]).average).toBeNull();
	});
});

describe("safePath", () => {
	it("keeps our own pages and refuses the rest", () => {
		expect(safePath("/celebrate/new?tree=t1&person=p1&date=2027-02-01")).toBe("/celebrate/new?tree=t1&person=p1&date=2027-02-01");
		for (const bad of ["https://evil.test", "//evil.test", "/celebrate//evil.test", "/celebrate/../admin", "/celebrate/enter?to=x", "/celebrated", "javascript:alert(1)", "/celebrate\r\nSet-Cookie: x", null]) {
			expect(safePath(bad)).toBe("/celebrate");
		}
	});
});

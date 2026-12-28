import { cardName } from "../format";

describe("the name on a card", () => {
	it("is the full name when there is room for it", () => {
		for (const name of ["Jan Kowalski", "Lucía García", "Jonas Krüger", "Klaus Becker", "सुनीता वर्मा", "Anna"]) expect(cardName(name)).toBe(name);
	});

	it("is the first name when the full one is too long or too wide", () => {
		expect(cardName("Margaret Harper")).toBe("Margaret");
		// Twelve letters, but wide ones: it used to run over the edge of the card.
		expect(cardName("Emma Bennett")).toBe("Emma");
		expect(cardName("Hugo Laurent")).toBe("Hugo");
	});

	it("cuts a first name that is too wide on its own", () => {
		expect(cardName("Wilhelmina-Magdalena Kowalska")).toBe("Wilhelmina…");
		expect(cardName("MMMMMMMMMMMM")).toMatch(/^M{6}…$/);
	});
});

import { layoutLives, YEAR_PX } from "../../../../src/lib/treeLayout";
it("never overlaps, 200 random families", () => {
	let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	for (let k = 0; k < 200; k++) {
		const n = 1 + Math.floor(rnd() * 60);
		const nodes: any[] = Array.from({ length: n }, (_, i) => { const y = 1700 + Math.floor(rnd() * 327); return { id: "n" + i, name: "Person " + "x".repeat(rnd() * 20), birthDate: new Date(y, 3, 1), age: Math.min(2026 - y, Math.floor(rnd() * 95)) }; });
		const rels: any[] = Array.from({ length: n }, (_, i) => ({ id: "r" + i, sourceNodeId: "n" + Math.floor(rnd() * n), targetNodeId: "n" + Math.floor(rnd() * n), relationshipName: { name: ["IS_FATHER_OF", "IS_MARRIED_TO", "ROOMATE_WITH"][Math.floor(rnd() * 3)] } }));
		const l = layoutLives(nodes, rels); const b = [...l.positions.values()].map((p) => ({ ...p, h: Math.max(p.h, YEAR_PX) }));
		expect(b).toHaveLength(n);
		b.forEach((x, i) => b.slice(i + 1).forEach((y) => expect(x.x + x.w <= y.x || y.x + y.w <= x.x || x.y + x.h <= y.y || y.y + y.h <= x.y).toBe(true)));
		b.forEach((x) => expect(x.x + x.w <= l.width && x.y + x.h <= l.height).toBe(true));
	}
});

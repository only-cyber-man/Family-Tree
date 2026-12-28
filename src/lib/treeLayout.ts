import { Node, Relationship } from "./interfaces";

/** tokens.json → canvas / node */
export const NODE_W = 180;
export const NODE_H = 64;
export const LEVEL_PX = 8;
export const COLUMN_PX = 200;
export const BAND_YEARS = 20;
const TOP = 40;
const LEFT = 80;
const V_GAP = 12;

export interface Point {
	x: number;
	y: number;
}

/** A card or bar on the canvas. */
export interface Box extends Point {
	w: number;
	h: number;
}

export interface Band {
	label: string;
	/** First year of the band; the UI formats its label per language. */
	year: number;
	span: number;
	y: number;
	h: number;
	shaded: boolean;
}

export interface Layout {
	positions: Map<string, Box>;
	bands: Band[];
	width: number;
	height: number;
}

/**
 * People sit on a vertical axis by birth year (8px per year). Horizontally each
 * person takes a column whose previous occupant ends above them, so no two
 * cards overlap however close their birth years are; among the free columns it
 * picks the one nearest the relatives already placed, which keeps parents over
 * children and partners side by side.
 */
export const layoutTree = (nodes: Node[], relationships: Relationship[] = []): Layout => {
	const positions = new Map<string, Box>();
	if (nodes.length === 0) {
		return { positions, bands: [], width: 0, height: 0 };
	}
	const years = nodes.map((n) => n.birthDate.getFullYear());
	const baseYear = Math.min(...years);
	const lastYear = Math.max(...years);
	const sorted = [...nodes].sort(
		(a, b) =>
			a.birthDate.getTime() - b.birthDate.getTime() ||
			a.name.localeCompare(b.name)
	);
	const neighbours = new Map<string, string[]>();
	relationships.forEach((r) => {
		neighbours.set(r.sourceNodeId, [...(neighbours.get(r.sourceNodeId) ?? []), r.targetNodeId]);
		neighbours.set(r.targetNodeId, [...(neighbours.get(r.targetNodeId) ?? []), r.sourceNodeId]);
	});
	const columnOf = new Map<string, number>();
	const columnBottoms: number[] = [];
	sorted.forEach((node) => {
		const y = (node.birthDate.getFullYear() - baseYear) * LEVEL_PX + TOP;
		const free = columnBottoms
			.map((bottom, index) => (bottom + V_GAP <= y ? index : -1))
			.filter((index) => index >= 0);
		free.push(columnBottoms.length);
		const placed = (neighbours.get(node.id) ?? [])
			.map((id) => columnOf.get(id))
			.filter((c): c is number => c !== undefined);
		let column = free[0];
		if (placed.length > 0) {
			const target = placed.reduce((a, b) => a + b, 0) / placed.length;
			column = free.reduce((best, c) =>
				Math.abs(c - target) < Math.abs(best - target) ? c : best
			);
		}
		if (column === columnBottoms.length) {
			columnBottoms.push(0);
		}
		columnBottoms[column] = y + NODE_H;
		columnOf.set(node.id, column);
		positions.set(node.id, { x: LEFT + column * COLUMN_PX, y, w: NODE_W, h: NODE_H });
	});

	const bands: Band[] = [];
	const firstBand = Math.floor(baseYear / BAND_YEARS) * BAND_YEARS;
	for (let year = firstBand, i = 0; year <= lastYear; year += BAND_YEARS, i++) {
		bands.push({
			label: `${year}s`,
			year,
			span: BAND_YEARS,
			y: (year - baseYear) * LEVEL_PX + TOP - 12,
			h: BAND_YEARS * LEVEL_PX,
			shaded: i % 2 === 0,
		});
	}

	const width = LEFT + columnBottoms.length * COLUMN_PX + 40;
	const height = Math.max(...columnBottoms) + TOP;
	return { positions, bands, width, height };
};

/** One year in the ages view: the height of one line of text, so a one-year-old's bar holds a name. */
export const YEAR_PX = 16;
/** Bars are as wide as the longest text in their column: a name, or "1932 – †2001 · 68" under it. */
const barWidth = (node: Node) => Math.ceil(Math.max(node.name.length * 7.4, (node.deathDate ? 17 : 9) * 6.2)) + 8;
const BAR_MIN = 72;
const BAR_GAP = 28;
const LIVES_BAND = 10;

/** Whole years lived so far, or until death. */
const yearsLived = (node: Node) => Math.max(0, node.age || 0);

/** Everyone, relatives together: parents, then the person, their partners and their children, oldest first. */
const byFamily = (nodes: Node[], relationships: Relationship[]): Node[] => {
	const byId = new Map(nodes.map((n) => [n.id, n]));
	const parents = new Map<string, string[]>();
	const children = new Map<string, string[]>();
	const others = new Map<string, string[]>();
	const add = (map: Map<string, string[]>, key: string, value: string) => map.set(key, [...(map.get(key) ?? []), value]);
	relationships.forEach(({ sourceNodeId: a, targetNodeId: b, relationshipName }) => {
		const name = relationshipName?.name ?? "";
		if (/^IS_(FATHER|MOTHER)_OF$/.test(name)) {
			add(parents, b, a);
			add(children, a, b);
		} else if (/MARRIED|DIVORCED|ENGAGED|PARTNER/.test(name)) {
			add(others, a, b);
			add(others, b, a);
		}
	});
	const oldestFirst = (list: Node[]) => [...list].sort((a, b) => a.birthDate.getTime() - b.birthDate.getTime() || a.name.localeCompare(b.name));
	const of = (map: Map<string, string[]>, id: string) => oldestFirst((map.get(id) ?? []).flatMap((x) => byId.get(x) ?? []));
	const seen = new Set<string>();
	const out: Node[] = [];
	const visit = (node: Node) => {
		if (seen.has(node.id)) {
			return;
		}
		seen.add(node.id);
		of(parents, node.id).forEach(visit);
		out.push(node);
		of(others, node.id).forEach(visit);
		of(children, node.id).forEach(visit);
	};
	oldestFirst(nodes).forEach(visit);
	return out;
};

/** How far from their relatives somebody may stand to fill a gap in an existing column. */
const NEAR_COLUMNS = 3;

/**
 * The ages view: the same vertical axis, but everybody is a bar from the year
 * they were born, one line of text per year lived. Somebody not yet one is a
 * line with the name under it. Bars never overlap; families stand together,
 * and a column is shared by lives that do not touch.
 */
export const layoutLives = (nodes: Node[], relationships: Relationship[] = []): Layout => {
	const positions = new Map<string, Box>();
	if (nodes.length === 0) {
		return { positions, bands: [], width: 0, height: 0 };
	}
	const baseYear = Math.min(...nodes.map((n) => n.birthDate.getFullYear()));
	const neighbours = new Map<string, string[]>();
	relationships.forEach((r) => {
		neighbours.set(r.sourceNodeId, [...(neighbours.get(r.sourceNodeId) ?? []), r.targetNodeId]);
		neighbours.set(r.targetNodeId, [...(neighbours.get(r.targetNodeId) ?? []), r.sourceNodeId]);
	});
	const columnOf = new Map<string, number>();
	const columns: { width: number; taken: { from: number; to: number }[] }[] = [];
	const topOf = (node: Node) => (node.birthDate.getFullYear() - baseYear) * YEAR_PX + TOP;
	// The name of a baby stands under their line, so it takes a line as well.
	const bottomOf = (node: Node) => topOf(node) + Math.max(1, yearsLived(node)) * YEAR_PX;
	byFamily(nodes, relationships).forEach((node) => {
		const from = topOf(node);
		const to = bottomOf(node);
		const near = (neighbours.get(node.id) ?? []).map((id) => columnOf.get(id)).filter((c): c is number => c !== undefined);
		const target = near.length ? near.reduce((a, b) => a + b, 0) / near.length : columns.length - 1;
		let column = columns.length;
		columns.forEach(({ taken }, i) => {
			const fits = taken.every((t) => t.to + YEAR_PX <= from || to + YEAR_PX <= t.from);
			if (fits && Math.abs(i - target) <= NEAR_COLUMNS && (column === columns.length || Math.abs(i - target) < Math.abs(column - target))) {
				column = i;
			}
		});
		columns[column] = columns[column] ?? { width: BAR_MIN, taken: [] };
		columns[column].taken.push({ from, to });
		columns[column].width = Math.max(columns[column].width, barWidth(node));
		columnOf.set(node.id, column);
	});
	const lefts: number[] = [];
	const right = columns.reduce((x, c, i) => {
		lefts[i] = x;
		return x + c.width + BAR_GAP;
	}, LEFT);
	nodes.forEach((node) => {
		const column = columnOf.get(node.id)!;
		positions.set(node.id, { x: lefts[column], y: topOf(node), w: columns[column].width, h: yearsLived(node) * YEAR_PX });
	});

	const end = Math.max(...nodes.map(bottomOf));
	const bands: Band[] = [];
	const lastYear = baseYear + Math.ceil((end - TOP) / YEAR_PX);
	for (let year = Math.floor(baseYear / LIVES_BAND) * LIVES_BAND, i = 0; year <= lastYear; year += LIVES_BAND, i++) {
		bands.push({ label: `${year}`, year, span: LIVES_BAND, y: (year - baseYear) * YEAR_PX + TOP, h: LIVES_BAND * YEAR_PX, shaded: i % 2 === 0 });
	}
	return { positions, bands, width: right - BAR_GAP + 40, height: end + TOP };
};

export interface EdgeGeometry {
	d: string;
	mid: Point;
}

/**
 * In the ages view: level with the child's birth, from the parent's bar to the
 * top of the child's; for anyone else, across the middle of the years both lived.
 */
export const lifeEdgePath = (relationship: Relationship, positions: Map<string, Box>): EdgeGeometry | null => {
	const a = positions.get(relationship.sourceNodeId);
	const b = positions.get(relationship.targetNodeId);
	if (!a || !b) {
		return null;
	}
	const isParent = /^IS_(FATHER|MOTHER)_OF$/.test(relationship.relationshipName?.name ?? "");
	const from = Math.max(a.y, b.y);
	const to = Math.min(a.y + a.h, b.y + b.h);
	const together = to >= from;
	const aLeft = a.x <= b.x;
	const side = (box: Box, right: boolean) => (right ? box.x + box.w : box.x);
	const x1 = side(a, aLeft);
	const x2 = side(b, !aLeft);
	const level = isParent ? from + Math.min(YEAR_PX / 2, (to - from) / 2) : (from + to) / 2;
	const y1 = together ? level : a.y < b.y ? a.y + a.h : a.y;
	const y2 = together ? level : a.y < b.y ? b.y : b.y + b.h;
	if (a.x === b.x) {
		// One column, one after the other.
		const x = a.x + a.w / 2;
		return { d: `M${x} ${y1} L${x} ${y2}`, mid: { x, y: (y1 + y2) / 2 } };
	}
	const c = (x1 + x2) / 2;
	return { d: y1 === y2 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C${c} ${y1} ${c} ${y2} ${x2} ${y2}`, mid: { x: c, y: (y1 + y2) / 2 } };
};

/** Straight side-to-side for people on one row, an S-curve between generations. */
export const edgePath = (
	relationship: Relationship,
	positions: Map<string, Point>
): EdgeGeometry | null => {
	const a = positions.get(relationship.sourceNodeId);
	const b = positions.get(relationship.targetNodeId);
	if (!a || !b) {
		return null;
	}
	if (Math.abs(a.y - b.y) < NODE_H * 1.5) {
		const aLeft = a.x <= b.x;
		const x1 = aLeft ? a.x + NODE_W : a.x;
		const x2 = aLeft ? b.x : b.x + NODE_W;
		const y1 = a.y + NODE_H / 2;
		const y2 = b.y + NODE_H / 2;
		return {
			d: `M${x1} ${y1} L${x2} ${y2}`,
			mid: { x: (x1 + x2) / 2, y: (y1 + y2) / 2 },
		};
	}
	const aAbove = a.y < b.y;
	const x1 = a.x + NODE_W / 2;
	const y1 = aAbove ? a.y + NODE_H : a.y;
	const x2 = b.x + NODE_W / 2;
	const y2 = aAbove ? b.y : b.y + NODE_H;
	const c = (y1 + y2) / 2;
	return {
		d: `M${x1} ${y1} C${x1} ${c} ${x2} ${c} ${x2} ${y2}`,
		mid: { x: (x1 + x2) / 2, y: c },
	};
};

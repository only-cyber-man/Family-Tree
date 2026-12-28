// A stand-in for PocketBase with a made-up family, just enough for the app:
// everything lives in memory, any password signs in, and every start of the
// app (which refreshes its session) begins with the original family again.
import http from "node:http";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const PORT = Number(process.env.PORT ?? 3218);
const DELAY = Number(process.env.DELAY_MS ?? 150);
// Saving a relationship can be made as slow as on a bad mobile connection.
const SAVE = Number(process.env.SAVE_DELAY_MS ?? DELAY);
// A phone photo in full size, for two people in three (made by run.sh).
const photo = process.env.PHOTO && existsSync(process.env.PHOTO) ? readFileSync(process.env.PHOTO) : null;
// The self-driving test: the app says twice a second that it lives; whoever taps leaves the time of the last tap in a file.
const DIR = process.env.FT_DIR ?? "/tmp/ft";
const note = (f) => {
	try {
		return readFileSync(`${DIR}/${f}`, "utf8").trim();
	} catch {
		return "";
	}
};
const JITTER = Number(process.env.JITTER_MS ?? 0);
const now = () => new Date().toISOString().replace("T", " ");
const day = 864e5;
const soon = new Date(Date.now() + day);
const soonDay = `${String(soon.getMonth() + 1).padStart(2, "0")}-${String(soon.getDate()).padStart(2, "0")}`;
const user = { id: "user00000000001", collectionId: "users0000000001", collectionName: "ft_users", email: "demo@example.test", username: "demo", name: "Demo", verified: true, created: now(), updated: now() };
const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const token = () => `${b64({ alg: "none" })}.${b64({ id: user.id, type: "auth", collectionId: user.collectionId, exp: Math.floor(Date.now() / 1000) + 30 * 86400 })}.x`;

const tree = "tree00000000001";
const pid = (n) => "person" + String(n).padStart(9, "0");
const F = "IS_FATHER_OF", M = "IS_MOTHER_OF", W = "IS_MARRIED_TO", X = "IS_DIVORCED_TO";
const types = [[M, "BIOLOGICAL", 0], [F, "BIOLOGICAL", 0], ["ROOMATE_WITH", "IRRELEVANT", 1], ["IS_CLOSE_FRIEND_TO", "IRRELEVANT", 0], ["IS_MOTHER_IN_LAW_TO", "IN-LAW", 0], ["IS_FATHER_IN_LAW_TO", "IN-LAW", 0], [W, "CHURCH", 1], [X, "IRRELEVANT", 1]]
	.map(([name, group, both], i) => ({ id: "type0000000000" + i, name, group, isBidirectional: !!both, created: now(), updated: now() }));
const people = [
	[1, "Zofia Nowak", "female", "1990-04-04", "", user.id], [2, "Maria Nowak", "female", `1960-${soonDay}`], [3, "Jan Nowak", "male", "1958-06-01"], [4, "Helena Lis", "female", "1935-03-02"],
	[5, "Adam Lis", "male", "1932-03-02", "2001-01-01"], [6, "Kuba Nowak", "male", "2018-07-07"], [7, "Piotr Nowak", "male", "1988-01-09"], [8, "Ola Lis", "female", "1965-02-02"],
	[9, "Marek Wrona", "male", "1963-05-05"], [10, "Iga Wrona", "female", "1994-05-05"], [11, "Tomek Wilk", "male", "1989-09-09"], [12, "Barbara Wilk", "female", "1962-01-01"], [13, "Ignacy Wilk", "male", "2026-03-03"], [14, "Lena Wilk", "female", "2025-06-06"],
];
const links = [[2, M, 1], [3, F, 1], [4, M, 2], [5, F, 2], [1, M, 6], [2, W, 3], [3, F, 7], [4, W, 5], [4, M, 8], [8, X, 9], [8, M, 10], [9, F, 10], [1, W, 11], [12, M, 11], [11, F, 13], [1, M, 14], [11, F, 14]];
let n = 100;
for (let c = 0; c < 6; c++) {
	const ids = [];
	for (let g = 0; g < 3; g++) for (let i = 0; i < 4; i++) {
		ids.push(n);
		people.push([n++, `${i % 2 ? "Anna" : "Karol"} Klan${c}${g}${i}`, i % 2 ? "female" : "male", `${1900 + g * 28 + c * 3 + i}-0${i + 1}-11`]);
	}
	for (let g = 1; g < 3; g++) for (let i = 0; i < 4; i++) {
		links.push([ids[(g - 1) * 4], F, ids[g * 4 + i]]);
		if (i < 3) links.push([ids[(g - 1) * 4 + 1], M, ids[g * 4 + i]]);
	}
}
// A tidy tree: every child has both parents, so the only sure suggestions are the ones for new people.
if (process.env.TIDY) {
	links.push([11, F, 6], [2, M, 7], [5, F, 8], [1, M, 13]);
	for (let c = 0; c < 6; c++) for (let g = 1; g < 3; g++) links.push([100 + c * 12 + (g - 1) * 4 + 1, M, 100 + c * 12 + g * 4 + 3]);
}
const newId = () => randomBytes(8).toString("hex").slice(0, 15);
const type = (name) => types.find((t) => t.name === name).id;
const fresh = () => ({
	ft_users: [user],
	ft_trees: [{ id: tree, name: "Nowak family", creator: user.id, invited: [], created: now(), updated: now() }],
	ft_nodes: people.map(([i, name, gender, b, d = "", u = ""], k) => ({ id: pid(i), collectionId: "nodes0000000001", collectionName: "ft_nodes", name, gender, birthDate: `${b} 00:00:00.000Z`, deathDate: d && `${d} 00:00:00.000Z`, user: u, tree, picture: photo && k % 3 ? "photo.jpg" : "", note: "", created: now(), updated: now() })),
	ft_relationships_names: types,
	ft_relationships: links.map(([s, name, t], i) => ({ id: "link" + String(i).padStart(11, "0"), sourceNode: pid(s), targetNode: pid(t), relationshipName: type(name), tree, created: now(), updated: now() })),
	ft_gift_settings: [{ id: "setting00000001", key: "open", value: process.env.GIFTS ?? "1" }],
	ft_gifts: [],
	ft_push: [],
});
let db = fresh();
let half = false;
const expand = (name, r) => (name === "ft_relationships" ? { ...r, expand: { relationshipName: types.find((t) => t.id === r.relationshipName) } } : r);

http.createServer((req, res) => {
	const url = new URL(req.url, "http://x");
	const chunks = [];
	req.on("data", (c) => chunks.push(c)).on("end", () => {
		const send = (status, body) => setTimeout(() => {
			res.writeHead(status, { "content-type": "application/json" });
			res.end(body === undefined ? "" : JSON.stringify(body));
			console.log(new Date().toISOString().slice(11, 23), req.method, url.pathname, status);
		}, req.method === "POST" && url.pathname.includes("/ft_relationships/") ? SAVE + Math.random() * JITTER : DELAY);
		if (url.pathname.startsWith("/beat/")) {
			const [cycle, saves, lost, missed, touches, hold] = url.pathname.split("/").slice(2, 8).map(Number);
			writeFileSync(`${DIR}/pulse.new`, JSON.stringify({ at: Date.now(), cycle, saves, lost, missed, touches, hold, step: url.pathname.split("/")[8] }));
			renameSync(`${DIR}/pulse.new`, `${DIR}/pulse`);
			res.writeHead(200, { "content-type": "application/json" });
			return res.end(JSON.stringify({ mode: note("mode") || "idle", tapAgo: Date.now() - Number(note("tap") || 0) }));
		}
		if (url.pathname.startsWith("/api/files/")) {
			console.log(new Date().toISOString().slice(11, 23), "photo", url.pathname.split("/")[4], url.search);
			res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "max-age=2592000" });
			return res.end(photo ?? "");
		}
		if (url.pathname === "/count") return send(200, { people: db.ft_nodes.length, links: db.ft_relationships.length, twice: db.ft_relationships.filter((r, i) => db.ft_relationships.some((q, k) => k < i && q.sourceNode === r.sourceNode && q.targetNode === r.targetNode && q.relationshipName === r.relationshipName)).length });
		const [, , , name, what, id] = url.pathname.split("/");
		if (what?.startsWith("auth-")) db = fresh();
		if (what?.startsWith("auth-")) return send(200, { token: token(), record: user });
		const list = db[name];
		if (!list || what !== "records") return send(404, { status: 404, message: "Not found.", data: {} });
		const raw = Buffer.concat(chunks).toString();
		const at = list.findIndex((r) => r.id === id);
		if (id && at < 0 && req.method !== "POST") return send(404, { status: 404, message: "Not found.", data: {} });
		if (req.method === "GET" && id) return send(200, expand(name, list[at]));
		if (req.method === "GET") return send(200, { page: 1, perPage: 1000, totalItems: list.length, totalPages: 1, items: list.map((r) => expand(name, r)) });
		if (req.method === "DELETE") return list.splice(at, 1), send(204);
		let body = {};
		try {
			body = JSON.parse(raw || "{}");
		} catch {
			// A person is sent as a form; only plain text fields matter here.
			for (const m of raw.matchAll(/name="(\w+)"\r?\n(?:[^\r\n]+\r?\n)*\r?\n([^\r\n]*)/g)) body[m[1]] = m[2];
		}
		if (req.method === "PATCH") return Object.assign(list[at], body, { updated: now() }), send(200, expand(name, list[at]));
		if (body.id && list.some((r) => r.id === body.id)) return send(400, { status: 400, message: "Failed.", data: { id: { code: "validation_not_unique", message: "Taken." } } });
		const record = { ...body, id: body.id || newId(), created: now(), updated: now() };
		list.push(record);
		if (process.env.LOSE && (name === "ft_relationships" || name === "ft_nodes")) {
			// Stored, but the phone never hears of it: no answer at all, or headers without the text.
			half = !half;
			if (!half) res.writeHead(200, { "content-type": "application/json", "content-length": 500 }), res.write("{");
			return console.log(new Date().toISOString().slice(11, 23), "SAVED, ANSWER LOST", name, record.id, half ? "completely" : "after the headers");
		}
		send(200, expand(name, record));
	});
}).listen(PORT, () => console.log(`demo server on ${PORT}`));

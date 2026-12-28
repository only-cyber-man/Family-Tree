// A stand-in for PocketBase for store pictures: everything lives in memory and any password signs in.
//   node store/screens/server.mjs            then  curl localhost:3218/family/pl  picks the family of the next app start
//   curl "localhost:3218/family/pl?gaps=1"   leaves out a few links, so the app has something to suggest
import http from "node:http";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { GAPS, LANGS, links, ME, nameOf, people } from "./families.mjs";

const PORT = Number(process.env.PORT ?? 3218);
const now = () => new Date().toISOString().replace("T", " ");
const stamp = () => ({ created: now(), updated: now() });
const id = (kind, n) => kind + String(n).padStart(15 - kind.length, "0");
const TYPES = [["IS_MOTHER_OF", "BIOLOGICAL"], ["IS_FATHER_OF", "BIOLOGICAL"], ["ROOMATE_WITH", "IRRELEVANT", 1], ["IS_CLOSE_FRIEND_TO", "IRRELEVANT"], ["IS_MOTHER_IN_LAW_TO", "IN-LAW"], ["IS_FATHER_IN_LAW_TO", "IN-LAW"], ["IS_MARRIED_TO", "CHURCH", 1], ["IS_DIVORCED_TO", "IRRELEVANT", 1]]
	.map(([name, group, both], i) => ({ id: id("type", i), name, group, isBidirectional: !!both, ...stamp() }));
const same = (a, b) => a.join() === b.join();

function family(lang, gaps) {
	const k = LANGS.indexOf(lang) + 1;
	const user = { id: id("user", k), collectionId: "users0000000001", collectionName: "ft_users", email: "demo@example.test", username: "demo", name: nameOf(lang, ME), verified: true, ...stamp() };
	const all = people();
	const person = (role) => id(`p${k}x`, all.findIndex((x) => x[0] === role) + 1);
	const tree = id("tree", k);
	return {
		user,
		ft_users: [user],
		ft_trees: [{ id: tree, name: nameOf(lang, "tree"), creator: user.id, invited: [], ...stamp() }],
		ft_nodes: all.map(([role, gender, born, died]) => ({ id: person(role), collectionId: "nodes0000000001", collectionName: "ft_nodes", name: nameOf(lang, role), gender, birthDate: `${born} 00:00:00.000Z`, deathDate: died && `${died} 00:00:00.000Z`, user: role === ME ? user.id : "", tree, picture: `${lang === "hi" ? "dark" : "light"}-${role}.png`, note: "", ...stamp() })),
		ft_relationships_names: TYPES,
		ft_relationships: links.filter((l) => !gaps || !GAPS.some((g) => same(g, l))).map(([a, name, b], i) => ({ id: id("link", i), sourceNode: person(a), targetNode: person(b), relationshipName: TYPES.find((t) => t.name === name).id, tree, ...stamp() })),
		ft_gift_settings: [{ id: id("setting", 1), key: "open", value: "1" }],
		ft_gifts: [],
		ft_push: [],
	};
}
let db = family("en");
const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const token = () => `${b64({ alg: "none" })}.${b64({ id: db.user.id, type: "auth", collectionId: db.user.collectionId, exp: Math.floor(Date.now() / 1000) + 30 * 86400 })}.x`;
const expand = (name, r) => (name === "ft_relationships" ? { ...r, expand: { relationshipName: TYPES.find((t) => t.id === r.relationshipName) } } : r);

http.createServer((req, res) => {
	const url = new URL(req.url, "http://x");
	const chunks = [];
	req.on("data", (c) => chunks.push(c)).on("end", () => {
		const send = (status, body) => {
			res.writeHead(status, { "content-type": "application/json" });
			res.end(body === undefined ? "" : JSON.stringify(body));
		};
		const path = url.pathname.split("/").slice(1);
		if (path[0] === "family") {
			if (!LANGS.includes(path[1])) return send(404, LANGS);
			db = family(path[1], url.searchParams.has("gaps"));
			return send(200, { user: db.user.id, tree: db.ft_trees[0].id, people: Object.fromEntries(people().map(([role], i) => [role, db.ft_nodes[i].id])), names: Object.fromEntries(people().map(([role]) => [role, nameOf(path[1], role)])) });
		}
		if (path[1] === "files") {
			const file = /^(light|dark)-[a-d]\d\.png$/.exec(path[4])?.[0];
			if (!file) return send(404, {});
			res.writeHead(200, { "content-type": "image/png" });
			return res.end(readFileSync(new URL(`./portraits/${file}`, import.meta.url)));
		}
		const [, , name, what, rid] = path;
		if (what?.startsWith("auth-")) return send(200, { token: token(), record: db.user });
		const list = db[name];
		if (!list || what !== "records") return send(404, { status: 404, message: "Not found.", data: {} });
		const at = list.findIndex((r) => r.id === rid);
		if (rid && at < 0) return send(404, { status: 404, message: "Not found.", data: {} });
		if (req.method === "GET") return send(200, rid ? expand(name, list[at]) : { page: 1, perPage: 1000, totalItems: list.length, totalPages: 1, items: list.map((r) => expand(name, r)) });
		if (req.method === "DELETE") return list.splice(at, 1), send(204);
		const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
		if (req.method === "PATCH") return Object.assign(list[at], body), send(200, expand(name, list[at]));
		const record = { ...body, id: body.id || randomBytes(8).toString("hex").slice(0, 15), ...stamp() };
		list.push(record);
		send(200, expand(name, record));
	});
}).listen(PORT, () => console.log(`demo server on ${PORT}`));

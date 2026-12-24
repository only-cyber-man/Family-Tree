// The work behind ../notify.sh. Reads the push addresses from PocketBase as the
// admin and sends straight to Google (FCM) and Apple (APNs).
//
// .notify/ (git-ignored, on this computer only):
//   firebase.json       service account key of the Firebase project
//   AuthKey_XXXXX.p8    Apple push key; the key id is in the file name
import { createPrivateKey, sign } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { connect } from "node:http2";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KEYS = process.env.FT_NOTIFY_KEYS ?? join(ROOT, ".notify");
const POCKETBASE = process.env.FT_POCKETBASE_URL ?? "https://pocketbase.cyber-man.pl";
const APNS = process.env.FT_APNS_URL ?? "https://api.push.apple.com";
const FCM = process.env.FT_FCM_URL ?? "https://fcm.googleapis.com";
const ADMIN = process.env.FT_ADMIN ?? "ja@cyber-man.pl";
const app = JSON.parse(readFileSync(join(ROOT, "mobile/app.json"), "utf8")).expo;
const LANGS = ["en", "pl", "es", "fr", "de", "pt", "af", "hi"];
const MAX_TITLE = 65;
const MAX_BODY = 240;

const fail = (text) => {
	console.error(text);
	process.exit(1);
};

const b64 = (value) => Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");
const jwt = (header, claims, key, options = {}) => {
	const body = `${b64(header)}.${b64(claims)}`;
	return `${body}.${sign("sha256", Buffer.from(body), { key, ...options }).toString("base64url")}`;
};
const now = () => Math.floor(Date.now() / 1000);

const ask = (question, hidden = false) =>
	new Promise((resolve) => {
		const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
		rl.question(question, (answer) => {
			rl.close();
			if (hidden) {
				process.stdout.write("\n");
			}
			resolve(answer);
		});
		if (hidden) {
			// Only the question is echoed, not what is typed after it.
			rl._writeToOutput = () => undefined;
		}
	});

/** Runs `work` over the list, `size` at a time. */
const pool = async (list, size, work) => {
	const queue = [...list];
	await Promise.all(
		Array.from({ length: Math.min(size, queue.length) }, async () => {
			while (queue.length) {
				await work(queue.shift());
			}
		})
	);
};

const request = async (path, { token, ...init } = {}) => {
	const response = await fetch(`${POCKETBASE}/api/collections/${path}`, {
		...init,
		headers: { "content-type": "application/json", ...(token ? { authorization: token } : {}) },
	});
	return { ok: response.ok, status: response.status, body: await response.json().catch(() => ({})) };
};

const signIn = async () => {
	const password = process.env.FT_ADMIN_PASSWORD ?? (await ask(`Family Tree password for ${ADMIN}: `, true));
	const { ok, status, body } = await request("ft_users/auth-with-password", { method: "POST", body: JSON.stringify({ identity: ADMIN, password }) });
	if (!ok) {
		fail(status === 400 ? "Wrong password." : `Could not sign in (HTTP ${status}).`);
	}
	return { token: body.token, id: body.record.id };
};

const loadPhones = async (token) => {
	const phones = new Map();
	for (let page = 1; ; page++) {
		const { ok, status, body } = await request(`ft_push/records?perPage=500&page=${page}&sort=created&fields=id,user,token,platform,lang`, { token });
		if (!ok) {
			fail(`Could not read the phones (HTTP ${status}). Is the ft_push collection there?`);
		}
		// Two accounts on one phone are one phone: the newest record wins.
		body.items.forEach((x) => phones.set(x.token, x));
		if (page >= body.totalPages) {
			return [...phones.values()];
		}
	}
};

/** Sends to Android phones. `send` resolves to "sent", "gone" (uninstalled) or an error text. */
const google = async () => {
	const file = join(KEYS, "firebase.json");
	if (!existsSync(file)) {
		fail(`Missing ${file}: the Firebase service account key.`);
	}
	const account = JSON.parse(readFileSync(file, "utf8"));
	const claims = { iss: account.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: account.token_uri, iat: now(), exp: now() + 3600 };
	const response = await fetch(account.token_uri, {
		method: "POST",
		body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt({ alg: "RS256", typ: "JWT" }, claims, account.private_key) }),
	});
	if (!response.ok) {
		fail(`Google refused the Firebase key (HTTP ${response.status}).`);
	}
	const { access_token } = await response.json();
	return {
		send: async (token, title, body) => {
			const message = { token, notification: { title, body }, android: { priority: "normal", ttl: "172800s", notification: { channel_id: "tips" } } };
			const r = await fetch(`${FCM}/v1/projects/${account.project_id}/messages:send`, {
				method: "POST",
				headers: { authorization: `Bearer ${access_token}`, "content-type": "application/json" },
				body: JSON.stringify({ message }),
			});
			if (r.ok) {
				return "sent";
			}
			const { error } = await r.json().catch(() => ({}));
			const code = error?.details?.find((d) => d.errorCode)?.errorCode ?? error?.status ?? `HTTP ${r.status}`;
			return code === "UNREGISTERED" ? "gone" : code;
		},
		close: () => undefined,
	};
};

/** Sends to iPhones and iPads, over one HTTP/2 connection. */
const apple = async () => {
	const name = existsSync(KEYS) && readdirSync(KEYS).find((f) => /^AuthKey_[A-Z0-9]+\.p8$/.test(f));
	if (!name) {
		fail(`Missing ${join(KEYS, "AuthKey_….p8")}: the Apple push key.`);
	}
	const key = createPrivateKey(readFileSync(join(KEYS, name)));
	const bearer = jwt({ alg: "ES256", kid: name.slice(8, -3) }, { iss: app.ios.appleTeamId, iat: now() }, key, { dsaEncoding: "ieee-p1363" });
	const session = connect(APNS);
	let broken = null;
	session.on("error", (e) => {
		broken = e.message;
	});
	return {
		send: (token, title, body) =>
			new Promise((resolve) => {
				if (broken || session.destroyed) {
					return resolve(broken ?? "connection closed");
				}
				const stream = session.request({
					":method": "POST",
					":path": `/3/device/${token}`,
					authorization: `bearer ${bearer}`,
					"apns-topic": app.ios.bundleIdentifier,
					"apns-push-type": "alert",
					"apns-priority": "5",
					"apns-expiration": String(now() + 172800),
				});
				let status = 0;
				let text = "";
				stream.setTimeout(20000, () => stream.close());
				stream.setEncoding("utf8");
				stream.on("response", (h) => (status = h[":status"]));
				stream.on("data", (chunk) => (text += chunk));
				stream.on("error", (e) => resolve(e.message));
				stream.on("close", () => {
					const reason = /"reason":"(\w+)"/.exec(text)?.[1];
					// BadDeviceToken is not "gone": a development build, or a wrong key, answers the same.
					resolve(status === 200 ? "sent" : reason === "Unregistered" ? "gone" : reason ?? `HTTP ${status || "no answer"}`);
				});
				stream.end(JSON.stringify({ aps: { alert: { title, body } } }));
			}),
		close: () => session.close(),
	};
};

const { values, positionals } = (() => {
	try {
		return parseArgs({ allowPositionals: true, options: { lang: { type: "string" }, me: { type: "boolean" }, "dry-run": { type: "boolean" }, help: { type: "boolean", short: "h" } } });
	} catch (e) {
		return fail(e.message);
	}
})();
const [title, body] = positionals.map((x) => x.trim());
if (values.help || positionals.length !== 2 || !title || !body) {
	fail('Usage: ./notify.sh "Title" "Description" [--lang pl] [--me] [--dry-run]');
}
if (values.lang && !LANGS.includes(values.lang)) {
	fail(`Unknown language "${values.lang}". Use one of: ${LANGS.join(", ")}.`);
}
if ([...title].length > MAX_TITLE || [...body].length > MAX_BODY) {
	fail(`Too long for a phone: the title can have ${MAX_TITLE} characters (yours ${[...title].length}), the description ${MAX_BODY} (yours ${[...body].length}).`);
}

const admin = await signIn();
const phones = (await loadPhones(admin.token)).filter((x) => (!values.lang || x.lang === values.lang) && (!values.me || x.user === admin.id));
const count = (platform) => phones.filter((x) => x.platform === platform).length;
const byLang = LANGS.map((l) => [l, phones.filter((x) => x.lang === l).length]).filter(([, n]) => n);

console.log(`\n  ${title}\n  ${body}\n`);
console.log(`${phones.length} phone${phones.length === 1 ? "" : "s"}: ${count("android")} Android, ${count("ios")} iPhone/iPad${byLang.length ? ` (${byLang.map(([l, n]) => `${l} ${n}`).join(", ")})` : ""}`);
if (phones.length === 0 || values["dry-run"]) {
	process.exit(0);
}
if ((await ask(`Send it now? This cannot be undone. Type "send": `)).trim().toLowerCase() !== "send") {
	fail("Nothing was sent.");
}

const services = { android: count("android") ? await google() : null, ios: count("ios") ? await apple() : null };
const result = { sent: 0, gone: 0 };
const errors = new Map();
await pool(phones, 20, async (phone) => {
	const answer = await services[phone.platform].send(phone.token, title, body).catch((e) => e.message);
	if (answer === "sent") {
		result.sent++;
	} else if (answer === "gone") {
		result.gone++;
		await request(`ft_push/records/${phone.id}`, { method: "DELETE", token: admin.token });
	} else {
		errors.set(answer, (errors.get(answer) ?? 0) + 1);
	}
});
Object.values(services).forEach((s) => s?.close());
console.log(`Sent to ${result.sent}.${result.gone ? ` ${result.gone} no longer have the app; removed.` : ""}`);
errors.forEach((n, text) => console.error(`Failed for ${n}: ${text}`));
process.exitCode = errors.size ? 1 : 0;

// Drives a headless Chromium (Brave here) over its debugging port: enough to lay out a page and take exact pictures of it.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BROWSER = process.env.BROWSER_BIN ?? "/usr/bin/brave-browser";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch() {
	const dir = mkdtempSync(join(tmpdir(), "ft-shots-"));
	const child = spawn(BROWSER, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--hide-scrollbars", "--mute-audio", "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });
	const portFile = join(dir, "DevToolsActivePort");
	for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
	const port = readFileSync(portFile, "utf8").split("\n")[0];
	const open = async () => {
		const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
		const ws = new WebSocket(target.webSocketDebuggerUrl);
		await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
		let id = 0;
		const waiting = new Map();
		const listeners = new Set();
		ws.onmessage = (m) => {
			const d = JSON.parse(m.data);
			if (d.id) {
				const w = waiting.get(d.id);
				waiting.delete(d.id);
				d.error ? w.reject(new Error(d.error.message)) : w.resolve(d.result);
			} else for (const l of listeners) l(d);
		};
		const send = (method, params = {}) => new Promise((resolve, reject) => (waiting.set(++id, { resolve, reject }), ws.send(JSON.stringify({ id, method, params }))));
		await send("Page.enable");
		await send("Runtime.enable");
		await send("Network.enable");
		const page = {
			send,
			on: (l) => listeners.add(l),
			size: (width, height, deviceScaleFactor = 1, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile }),
			goto: async (url, wait = 300) => {
				const loaded = new Promise((r) => {
					const l = (d) => d.method === "Page.loadEventFired" && (listeners.delete(l), r());
					listeners.add(l);
				});
				await send("Page.navigate", { url });
				await Promise.race([loaded, sleep(20000)]);
				await page.eval("document.fonts.ready.then(() => 1)");
				await sleep(wait);
			},
			eval: async (expression) => {
				const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
				if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
				return r.result.value;
			},
			click: async (x, y) => {
				for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
			},
			shot: async (file, { clip, transparent = false } = {}) => {
				if (transparent) await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
				const { data } = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { scale: 1, ...clip } } : {}) });
				if (transparent) await send("Emulation.setDefaultBackgroundColorOverride", {});
				writeFileSync(file, Buffer.from(data, "base64"));
			},
			close: () => send("Page.close").catch(() => {}),
		};
		return page;
	};
	const close = async () => {
		const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
		const ws = new WebSocket(webSocketDebuggerUrl);
		await new Promise((r) => (ws.onopen = r));
		ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
		await Promise.race([new Promise((r) => child.once("exit", r)), sleep(3000)]);
		rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
	};
	return { open, close };
}

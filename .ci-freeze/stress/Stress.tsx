import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef, type ReactNode } from "react";
import { View } from "react-native";
import { useTree } from "./store/tree";

// Test only. The app drives itself through "Link two people" while a finger taps from outside,
// and reports every half second that its JavaScript lives and how many touches reached it.
const S = "http://localhost:3218";
const g = globalThis as unknown as { __ft: Form | null };
type Form = { id: number; n: number; key: string; accept: () => unknown; close: () => void; adding: () => boolean };
const st = { mode: "idle", cycle: 0, saves: 0, lost: 0, missed: 0, touches: 0, lastTouch: Date.now(), tapAgo: 1e9, hold: false, step: "start" };
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function beat() {
	const x = new XMLHttpRequest();
	x.timeout = 4000;
	x.onload = () => {
		try {
			const a = JSON.parse(x.responseText);
			if (st.mode !== a.mode) st.lastTouch = Date.now();
			st.mode = a.mode;
			st.tapAgo = a.tapAgo;
		} catch {
			// next time
		}
	};
	x.open("GET", `${S}/beat/${st.cycle}/${st.saves}/${st.lost}/${st.missed}/${st.touches}/${st.hold ? 1 : 0}/${st.step}`);
	x.send();
}

export function Counted({ children }: { children: ReactNode }) {
	return (
		<View
			style={{ flex: 1 }}
			onTouchStart={() => {
				st.touches++;
				st.lastTouch = Date.now();
			}}
		>
			<Driver />
			{children}
		</View>
	);
}

/** Taps are being made, but none arrives: leave everything as it is, to be looked at. */
const deaf = () => (st.hold = st.mode !== "idle" && st.tapAgo < 2500 && Date.now() - st.lastTouch > 5000);

function Driver() {
	const router = useRouter();
	const path = useRef("");
	path.current = usePathname();
	useEffect(() => {
		let on = true;
		const timer = setInterval(beat, 500);
		const until = async (ok: () => boolean, ms: number) => {
			for (const end = Date.now() + ms; Date.now() < end; await sleep(30)) if (ok()) return true;
			return false;
		};
		const added: { id: string; tree: string }[] = [];
		const forms = async () => {
			const before = g.__ft?.id;
			st.step = "open";
			router.push("/add-relationship");
			if (!(await until(() => !!g.__ft && g.__ft.id !== before, 4000))) return void st.missed++;
			await sleep(rand(0, 700));
			for (let k = Math.random() < 0.3 ? 2 : 1; k > 0; k--) {
				if (!g.__ft?.n) break;
				st.step = "accept";
				const known = new Set(useTree.getState().full?.relationships.map((r) => r.id));
				const pressed = g.__ft.key;
				g.__ft.accept();
				// The link is there and the form has stopped saying "adding".
				const news = () => useTree.getState().full?.relationships.find((r) => !known.has(r.id));
				if (await until(() => !!news(), 25000)) {
					st.saves++;
					const r = news()!;
					added.push({ id: r.id, tree: r.tree });
				} else st.lost++;
				// The next one only when the list has moved on, as a person would.
				if (k > 1) await until(() => !!g.__ft && !g.__ft.adding() && g.__ft.key !== pressed, 1500);
				await sleep(rand(0, 250));
			}
			st.step = "close";
			await sleep(rand(0, 300));
			if (path.current.endsWith("/add-relationship")) (g.__ft?.close ?? router.back)();
			if (Math.random() < 0.3) {
				await sleep(rand(0, 120));
				router.navigate(Math.random() < 0.5 ? "/tree" : "/");
			}
			st.step = "after";
			await sleep(rand(100, 600));
			st.step = "undo";
			if (added.length > 3) for (const r of added.splice(0)) await Promise.race([useTree.getState().removeRelationship(r.id, r.tree).catch(() => undefined), sleep(20000)]);
		};
		// The known trouble of the page library, to show that this test would notice it.
		const pages = async () => {
			const people = useTree.getState().full?.nodes ?? [];
			st.step = "page";
			const one = people[Math.floor(Math.random() * people.length)];
			if (Math.random() < 0.3 || !one) router.push("/search");
			else router.push({ pathname: "/person/[id]/path", params: { id: one.id } });
			await sleep(rand(550, 900));
			st.step = "back";
			if (router.canGoBack()) router.back();
			await sleep(rand(700, 1100));
		};
		(async () => {
			while (on) {
				if (st.mode === "idle" || deaf()) {
					await sleep(200);
					continue;
				}
				st.cycle++;
				await (st.mode === "forms" ? forms() : pages()).catch(() => void st.missed++);
				// Whatever is still open goes, so that every round starts from the tabs.
				if (!deaf() && router.canDismiss()) router.dismissAll();
				await sleep(120);
			}
		})();
		return () => {
			on = false;
			clearInterval(timer);
		};
	}, [router]);
	return null;
}

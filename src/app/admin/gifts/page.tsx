import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { isAdmin } from "@/lib/adminStats";
import type { GiftRow } from "@/lib/celebrations/report";
import { readSettings } from "@/lib/celebrations/store";
import { initPocketBase } from "@/lib/ssr";
import { AdminTabs } from "../AdminTabs";
import { GiftsAdmin } from "./GiftsAdmin";

export const metadata: Metadata = { title: "Admin: gifts", robots: { index: false, follow: false } };

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

export default async function AdminGiftsPage() {
	const pb = await initPocketBase();
	if (!pb.authStore.isValid) {
		return redirect("/sign-in");
	}
	const me = pb.authStore.record;
	if (!isAdmin(me)) {
		notFound();
	}
	const settings = await readSettings(pb);
	let rows: GiftRow[] = [];
	let error: string | null = null;
	try {
		rows = (await pb.collection("ft_admin_gifts").getFullList({ batch: 1000, sort: "-created" })).map((r) => ({
			id: r.id,
			created: str(r.created),
			email: str(r.email),
			occasion: str(r.occasion),
			relation: str(r.relation),
			tone: str(r.tone),
			format: str(r.format),
			design: str(r.design),
			opening: str(r.opening),
			language: str(r.language),
			text: str(r.text),
			edited: !!r.edited,
			photos: Number(r.photos) || 0,
			sent: !!r.sent,
			price: str(r.price),
			opened: str(r.opened),
		}));
	} catch (e: any) {
		error = e?.response?.message || e?.message || String(e);
	}
	return (
		<>
			<AppNav userName={me?.username || me?.name || me?.email || "Admin"} isAdmin current="admin" celebrate="Celebrate" />
			<AdminTabs current="gifts" />
			<GiftsAdmin rows={rows} settings={settings} error={error} />
		</>
	);
}

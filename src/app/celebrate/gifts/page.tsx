import type { Metadata } from "next";
import { AppNav } from "@/components/AppNav";
import { getLocale } from "@/i18n/server";
import { isAdmin } from "@/lib/adminStats";
import { listMyGifts } from "@/lib/celebrations/store";
import { loadUi } from "@/lib/celebrations/words";
import { celebrateRequest } from "@/lib/ssr/celebrate";
import { MyGifts } from "./MyGifts";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await loadUi(getLocale())).gifts.title });

/** Stays reachable when the feature is closed: people must be able to delete what they sent. */
export default async function GiftsPage() {
	const { pb, open, ui, userName } = await celebrateRequest("/celebrate/gifts");
	const gifts = await listMyGifts(pb).catch(() => null);
	return (
		<>
			<AppNav userName={userName} isAdmin={isAdmin(pb.authStore.record)} current="celebrate" celebrate={open ? ui.nav : undefined} />
			<MyGifts ui={ui} gifts={gifts} />
		</>
	);
}

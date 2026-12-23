import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { getLocale } from "@/i18n/server";
import { isAdmin } from "@/lib/adminStats";
import { loadFamily } from "@/lib/celebrations/family";
import { OCCASIONS } from "@/lib/celebrations/plan";
import { TONES } from "@/lib/celebrations/types";
import { loadUi } from "@/lib/celebrations/words";
import { celebrateRequest } from "@/lib/ssr/celebrate";
import { Closed } from "../Closed";
import { NewGift } from "./NewGift";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await loadUi(getLocale())).home.make });

const ID = /^[a-z0-9]{15}$/;

/** /celebrate/new?tree=…&person=…&occasion=birthday&date=2027-10-03&tone=funny */
export default async function NewGiftPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
	const { tree = "", person = "", me, date = "" } = searchParams;
	const occasion = OCCASIONS.find((x) => x === searchParams.occasion);
	const tone = TONES.find((x) => x === searchParams.tone);
	const query = new URLSearchParams(Object.entries(searchParams).filter((x): x is [string, string] => typeof x[1] === "string"));
	const { pb, settings, open, ui, userId, userName } = await celebrateRequest(`/celebrate/new?${query}`);
	const nav = <AppNav userName={userName} isAdmin={isAdmin(pb.authStore.record)} current="celebrate" celebrate={open ? ui.nav : undefined} />;
	if (!open) {
		return (
			<>
				{nav}
				<Closed ui={ui} />
			</>
		);
	}
	const family = ID.test(tree) ? await loadFamily(pb, tree).catch(() => null) : null;
	if (!occasion || !family?.people.some((p) => p.id === person && !p.dead)) {
		return redirect("/celebrate");
	}
	return (
		<>
			{nav}
			<NewGift ui={ui} off={settings.off} family={family} person={person} occasion={occasion} date={/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null} tone={tone} userId={userId} meFromApp={me} />
		</>
	);
}

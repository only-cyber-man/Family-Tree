import type { Metadata } from "next";
import { AppNav } from "@/components/AppNav";
import { getLocale } from "@/i18n/server";
import { isAdmin } from "@/lib/adminStats";
import { loadFamily } from "@/lib/celebrations/family";
import { listMyGifts } from "@/lib/celebrations/store";
import { loadUi } from "@/lib/celebrations/words";
import { celebrateRequest } from "@/lib/ssr/celebrate";
import { CelebrateHome } from "./CelebrateHome";
import { Closed } from "./Closed";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await loadUi(getLocale())).nav });

export default async function CelebratePage({ searchParams }: { searchParams: { tree?: string; me?: string } }) {
	const { pb, open, ui, userId, userName } = await celebrateRequest(`/celebrate${searchParams.tree ? `?tree=${encodeURIComponent(searchParams.tree)}` : ""}`);
	const nav = <AppNav userName={userName} isAdmin={isAdmin(pb.authStore.record)} current="celebrate" celebrate={open ? ui.nav : undefined} />;
	if (!open) {
		return (
			<>
				{nav}
				<Closed ui={ui} />
			</>
		);
	}
	const trees = (await pb.collection("ft_trees").getFullList({ sort: "-updated", fields: "id,name" })).map(({ id, name }) => ({ id, name: String(name) }));
	const chosen = trees.find((x) => x.id === searchParams.tree) ?? trees[0];
	const [family, gifts] = await Promise.all([chosen ? loadFamily(pb, chosen.id) : null, listMyGifts(pb).catch(() => [])]);
	return (
		<>
			{nav}
			<CelebrateHome
				ui={ui}
				userId={userId}
				trees={trees}
				family={family}
				sent={gifts.filter((g) => g.sent).map((g) => `${g.person} ${g.occasion} ${g.date}`)}
				meFromApp={searchParams.me}
			/>
		</>
	);
}

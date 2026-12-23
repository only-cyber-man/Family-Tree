import type { Metadata } from "next";
import { getLocale } from "@/i18n/server";
import { giftByToken } from "@/lib/celebrations/store";
import { loadUi, loadWords } from "@/lib/celebrations/words";
import { initPocketBase } from "@/lib/ssr";
import { purgeExpiredGifts } from "@/lib/ssr/purge";
import { Gone } from "./Gone";
import { Received } from "./Received";

/**
 * Says nothing about who or what: this is what chat apps show under the link.
 * The address itself is the key, so it is not indexed and not passed on.
 */
export const generateMetadata = async (): Promise<Metadata> => ({
	title: { absolute: (await loadUi(getLocale())).recipient.title },
	description: "Family Tree",
	robots: { index: false, follow: false, noarchive: true, nosnippet: true },
	referrer: "no-referrer",
	openGraph: { title: (await loadUi(getLocale())).recipient.title, siteName: "Family Tree" },
});

export const dynamic = "force-dynamic";

export default async function GiftLinkPage({ params }: { params: { token: string } }) {
	const pb = await initPocketBase();
	purgeExpiredGifts();
	const ui = await loadUi(getLocale());
	let found: Awaited<ReturnType<typeof giftByToken>>;
	try {
		found = await giftByToken(pb, params.token, process.env.NEXT_PUBLIC_POCKETBASE_URL ?? "https://pocketbase.cyber-man.pl");
	} catch {
		return <Gone title={ui.recipient.errorTitle} body={ui.recipient.errorBody} retry={ui.recipient.retry} />;
	}
	if (!found) {
		return <Gone title={ui.recipient.goneTitle} body={ui.recipient.goneBody} />;
	}
	const mine = found.creator === pb.authStore.record?.id;
	return <Received gift={found.gift} words={await loadWords(found.gift.locale, found.gift.relation)} id={mine ? null : found.id} token={params.token} />;
}

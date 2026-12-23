import { redirect } from "next/navigation";
import type PocketBase from "pocketbase";
import { getLocale } from "@/i18n/server";
import { isOpenFor, readSettings, type GiftSettings } from "@/lib/celebrations/store";
import { loadUi, type UiWords } from "@/lib/celebrations/words";
import { initPocketBase } from "./index";

export interface CelebrateRequest {
	pb: PocketBase;
	settings: GiftSettings;
	open: boolean;
	ui: UiWords;
	userId: string;
	userName: string;
}

/** Sign-in, the launch switch and the words: every page of the sender starts here. */
export const celebrateRequest = async (path: string): Promise<CelebrateRequest> => {
	const pb = await initPocketBase();
	if (!pb.authStore.isValid) {
		return redirect(`/sign-in?next=${encodeURIComponent(path)}`);
	}
	const me = pb.authStore.record;
	const [settings, ui] = await Promise.all([readSettings(pb), loadUi(getLocale())]);
	return { pb, settings, open: isOpenFor(settings, me), ui, userId: me?.id ?? "", userName: me?.username || me?.name || me?.email || "" };
};

/** For pages that only need to know whether to show the link. */
export const celebrateLabel = async (pb: PocketBase): Promise<string | undefined> => {
	const settings = await readSettings(pb);
	return isOpenFor(settings, pb.authStore.record) ? (await loadUi(getLocale())).nav : undefined;
};

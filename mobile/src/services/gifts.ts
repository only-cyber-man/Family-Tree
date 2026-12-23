import * as WebBrowser from "expo-web-browser";
import { getC } from "../i18n/celebrate";
import { deviceLang, resolveLang } from "../i18n";
import { sessionToken } from "../lib/api";
import { enterUrl } from "../lib/celebrate";
import { WEB_ORIGIN } from "../lib/ics";
import { useCelebrations } from "../store/celebrations";
import { useSettings } from "../store/settings";
import { toast } from "../store/toast";

/**
 * Opens a celebration page inside the app, already signed in: the session is
 * traded for a code that works once, for a minute, so no password or token is
 * ever part of a link. Without a code the website asks to sign in.
 * Resolves once the page is open (Android) or closed again (iOS); false if it never opened.
 */
export async function openCelebration(path: string): Promise<boolean> {
	let code: string | null = null;
	try {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 10_000);
		try {
			const res = await fetch(`${WEB_ORIGIN}/api/handoff`, { method: "POST", headers: { Authorization: `Bearer ${sessionToken()}` }, signal: controller.signal });
			if (res.ok) code = ((await res.json()) as { code?: string }).code ?? null;
		} finally {
			clearTimeout(timer);
		}
		// iOS shows one page at a time, so an open one makes way.
		await Promise.resolve(WebBrowser.dismissBrowser()).catch(() => undefined);
		// Android: a task per link. The default brings an older gift page back
		// instead of this one, and a page in the app's own task is lost when the
		// app is reopened from its icon.
		await WebBrowser.openBrowserAsync(enterUrl(WEB_ORIGIN, path, code, resolveLang(useSettings.getState().language, deviceLang())), { createTask: true, useProxyActivity: false, showInRecents: true });
		useCelebrations.getState().set({ visits: useCelebrations.getState().visits + 1 });
		return true;
	} catch {
		toast(getC().openError, "error");
		return false;
	}
}

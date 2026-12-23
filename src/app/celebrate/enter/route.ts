import PocketBase from "pocketbase";
import { redeemCode } from "@/lib/ssr/handoff";
import { safePath } from "@/lib/celebrations/links";

export const dynamic = "force-dynamic";

/** Opened by the app: signs the browser in with a one-time code and moves on. */
export async function GET(request: Request) {
	const params = new URL(request.url).searchParams;
	const to = safePath(params.get("to"));
	const token = redeemCode(params.get("code") ?? "");
	const headers = new Headers({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", Location: to });
	if (token) {
		const pb = new PocketBase(process.env.SSR_POCKETBASE_URL ?? "https://pocketbase.cyber-man.pl");
		pb.authStore.save(token, null);
		try {
			await pb.collection("ft_users").authRefresh();
			// Lax: a browser keeps a Strict cookie from the next page when an app opened this one.
			headers.append("Set-Cookie", pb.authStore.exportToCookie({ httpOnly: false, sameSite: "Lax" }));
		} catch {
			// The page asks them to sign in instead.
		}
	}
	const lang = params.get("lang");
	if (lang && /^[a-z]{2}$/.test(lang)) {
		headers.append("Set-Cookie", `ft_lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax`);
	}
	return new Response(null, { status: 303, headers });
}

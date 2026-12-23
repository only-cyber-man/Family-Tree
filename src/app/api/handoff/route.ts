import PocketBase from "pocketbase";
import { issueCode } from "@/lib/ssr/handoff";
import { purgeExpiredGifts } from "@/lib/ssr/purge";

export const dynamic = "force-dynamic";

/** The app trades its session for a code that works once, for a minute. */
export async function POST(request: Request) {
	const token = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
	if (!token) {
		return Response.json({ error: "unauthorized" }, { status: 401 });
	}
	const pb = new PocketBase(process.env.SSR_POCKETBASE_URL ?? "https://pocketbase.cyber-man.pl");
	pb.authStore.save(token, null);
	try {
		// Also proves the token is real: the browser gets a fresh one of its own.
		await pb.collection("ft_users").authRefresh();
	} catch (error: any) {
		const status = error?.status >= 400 && error.status < 500 ? 401 : 502;
		return Response.json({ error: status === 401 ? "unauthorized" : "unreachable" }, { status });
	}
	purgeExpiredGifts();
	return Response.json({ code: issueCode(pb.authStore.token) }, { headers: { "Cache-Control": "no-store" } });
}

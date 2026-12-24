import { useEffect } from "react";
import { useLang } from "../i18n";
import { registerPush, unregisterPush } from "../services/push";
import { useSession } from "../store/session";
import { useSettings } from "../store/settings";
import { useAllowed } from "./useReminders";

/** Keeps this phone's push address on the server in step with the account, the switch, the permission and the language. */
export function usePushSync() {
	const userId = useSession((s) => s.user?.id);
	const tips = useSettings((s) => s.tips);
	const allowed = useAllowed();
	const lang = useLang();
	useEffect(() => {
		if (!userId || allowed === null) return;
		(tips && allowed ? registerPush(userId, lang) : unregisterPush()).catch(() => undefined);
	}, [userId, tips, allowed, lang]);
}

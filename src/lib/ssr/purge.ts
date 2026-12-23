import PocketBase from "pocketbase";

const HOUR = 3_600_000;
const state = globalThis as unknown as { ftPurgedAt?: number };

/**
 * Deletes gifts past their year, photos included. Runs at most once an hour,
 * in the background of a request; expired links are refused either way.
 */
export const purgeExpiredGifts = () => {
	if (Date.now() - (state.ftPurgedAt ?? 0) < HOUR) {
		return;
	}
	state.ftPurgedAt = Date.now();
	const pb = new PocketBase(process.env.SSR_POCKETBASE_URL ?? "https://pocketbase.cyber-man.pl");
	pb.autoCancellation(false);
	(async () => {
		const { items } = await pb.collection("ft_gift_expired").getList(1, 200);
		for (const { id } of items) {
			await pb.collection("ft_gifts").delete(id).catch(() => undefined);
		}
	})().catch(() => undefined);
};

"use client";

import { useEffect, useState } from "react";
import { GiftPage } from "@/components/gift/GiftPage";
import { loadGift } from "@/lib/celebrations/sample";
import type { Gift } from "@/lib/celebrations/types";
import { loadWords, type GiftWords } from "@/lib/celebrations/words";

export const OpenGift = ({ id }: { id: string }) => {
	const [found, setFound] = useState<{ gift: Gift; words: GiftWords } | null>(null);
	useEffect(() => {
		const gift = loadGift(id);
		if (gift) {
			loadWords(gift.locale, gift.relation).then((words) => setFound({ gift, words }));
		}
	}, [id]);
	return found ? <GiftPage gift={found.gift} words={found.words} /> : null;
};

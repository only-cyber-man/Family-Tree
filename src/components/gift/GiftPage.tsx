"use client";

import type { Gift } from "@/lib/celebrations/types";
import type { GiftWords } from "@/lib/celebrations/words";
import { GiftView } from "./GiftView";
import { WordsProvider } from "./Words";

export const GiftPage = ({ gift, words }: { gift: Gift; words: GiftWords }) => (
	<WordsProvider words={words} gift={gift}>
		<GiftView gift={gift} />
	</WordsProvider>
);

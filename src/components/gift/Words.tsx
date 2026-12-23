"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { firstName } from "@/lib/celebrations/render";
import type { Gift } from "@/lib/celebrations/types";
import { phrase, type GiftWords } from "@/lib/celebrations/words";

const Context = createContext<GiftWords | null>(null);

/** Gives a gift its language: the words around it, and `lang` for fonts and screen readers. */
export const WordsProvider = ({ words, gift, children }: { words: GiftWords; gift: Gift; children: ReactNode }) => (
	<Context.Provider value={words}>
		<div lang={gift.locale} style={{ display: "contents" }}>
			{children}
		</div>
	</Context.Provider>
);

/** The words, and `say` to fill in names and grammatical gender. */
export const useWords = (gift: Gift) => {
	const words = useContext(Context);
	if (!words) {
		throw new Error("useWords must be used within a WordsProvider");
	}
	return useMemo(() => {
		const name = firstName(gift.to.name);
		const from = firstName(gift.from.name);
		return {
			...words,
			name,
			from,
			say: (text: string, vars: Record<string, string | number> = {}) => phrase(text, gift.from.gender, gift.to.gender, { name, from, ...vars }),
		};
	}, [words, gift.to.name, gift.to.gender, gift.from.name, gift.from.gender]);
};

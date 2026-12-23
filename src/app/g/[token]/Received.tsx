"use client";

import { useRef } from "react";
import { pb } from "@/lib";
import { GiftPage } from "@/components/gift/GiftPage";
import { markOpened } from "@/lib/celebrations/store";
import type { Gift } from "@/lib/celebrations/types";
import type { GiftWords } from "@/lib/celebrations/words";

/** `id` is null for the sender: looking at your own gift does not open it. */
export const Received = ({ gift, words, id, token }: { gift: Gift; words: GiftWords; id: string | null; token: string }) => {
	const noted = useRef(false);
	// The first touch or key, not the page load: chat previews load pages too.
	const open = () => {
		if (id && !noted.current) {
			noted.current = true;
			markOpened(pb, id, token);
		}
	};
	return (
		<div onPointerDownCapture={open} onKeyDownCapture={open}>
			<GiftPage gift={gift} words={words} />
		</div>
	);
};

"use client";

import { useCallback, useEffect, useState } from "react";
import { findMe, type Family } from "@/lib/celebrations/family";

const KEY = "ft_me:";
const read = (tree: string) => {
	try {
		return localStorage.getItem(KEY + tree);
	} catch {
		return null;
	}
};

/**
 * Who the user is in this tree: the linked person, else the one the app sent,
 * else the one chosen earlier in this browser. `undefined` until known.
 */
export const useMe = (family: Family, userId: string, fromApp?: string) => {
	const [me, setMe] = useState<string | null | undefined>(undefined);
	useEffect(() => setMe(findMe(family, userId, [fromApp, read(family.id)])), [family, userId, fromApp]);
	const choose = useCallback(
		(id: string) => {
			try {
				localStorage.setItem(KEY + family.id, id);
			} catch {
				// Private mode: remembered for this visit only.
			}
			setMe(id);
		},
		[family.id]
	);
	return [me, choose] as const;
};

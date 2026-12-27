"use client";

import { useCallback, useEffect, useState } from "react";

/** State kept in this browser only. The first render always uses `initial`, like the server's. */
export const useStored = <T,>(key: string, initial: T) => {
	const [state, setState] = useState<{ key: string; value: T }>({ key, value: initial });
	const [fallback] = useState(initial);
	const read = useCallback((): T => {
		try {
			const raw = localStorage.getItem(key);
			return raw === null ? fallback : (JSON.parse(raw) as T);
		} catch {
			return fallback;
		}
	}, [key, fallback]);
	useEffect(() => setState({ key, value: read() }), [key, read]);
	const set = useCallback(
		(next: T | ((previous: T) => T)) => {
			// Read again: a toast's Undo can run long after this render.
			const value = typeof next === "function" ? (next as (previous: T) => T)(read()) : next;
			try {
				localStorage.setItem(key, JSON.stringify(value));
			} catch {
				// Private mode or full storage: it lasts until the page closes.
			}
			setState({ key, value });
		},
		[key, read]
	);
	return [state.key === key ? state.value : fallback, set] as const;
};

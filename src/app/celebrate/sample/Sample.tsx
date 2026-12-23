"use client";

import { useMemo } from "react";
import type { UiWords } from "@/lib/celebrations/words";
import type { Occasion, Relation, Tone } from "@/lib/celebrations/types";
import { saveGift, sampleBasis } from "@/lib/celebrations/sample";
import { Studio } from "../Studio";

export const Sample = ({ ui, relation, occasion, tone }: { ui: UiWords; relation: Relation; occasion: Occasion; tone: Tone }) => {
	const basis = useMemo(() => sampleBasis(relation, occasion), [relation, occasion]);
	return (
		<Studio
			basis={basis}
			ui={ui}
			off={[]}
			tone={tone}
			save={async (draft) => {
				const nothing = async () => undefined;
				return { url: `${window.location.origin}/celebrate/sample/open?g=${saveGift(draft.gift)}`, onSent: nothing, onPrice: nothing, onAbandon: nothing };
			}}
		/>
	);
};

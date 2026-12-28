"use client";

import { useMemo } from "react";
import type { UiWords } from "@/lib/celebrations/words";
import type { Occasion, Relation, Tone } from "@/lib/celebrations/types";
import { saveGift, sampleBasis, type SampleNames } from "@/lib/celebrations/sample";
import { Studio } from "../Studio";

export const Sample = ({ ui, relation, occasion, tone, names }: { ui: UiWords; relation: Relation; occasion: Occasion; tone: Tone; names?: SampleNames }) => {
	const basis = useMemo(() => sampleBasis(relation, occasion, names), [relation, occasion, names]);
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

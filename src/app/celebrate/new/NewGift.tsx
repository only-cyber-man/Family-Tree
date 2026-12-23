"use client";

import Link from "next/link";
import { useMemo } from "react";
import { pb } from "@/lib";
import { descendantsOf, type Family } from "@/lib/celebrations/family";
import { kinOf } from "@/lib/celebrations/kin";
import { isoDay, relationFor } from "@/lib/celebrations/plan";
import { answerPrice, createGift, deleteGift, giftPath, markSent } from "@/lib/celebrations/store";
import type { Occasion, Tone } from "@/lib/celebrations/types";
import type { UiWords } from "@/lib/celebrations/words";
import { MePicker } from "../MePicker";
import { Studio, type Basis } from "../Studio";
import { useMe } from "../useMe";
import s from "../celebrate.module.css";

interface Props {
	ui: UiWords;
	off: string[];
	family: Family;
	person: string;
	occasion: Occasion;
	date: string | null;
	tone?: Tone;
	userId: string;
	meFromApp?: string;
}

const today = () => {
	const d = new Date();
	return isoDay({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() });
};

export const NewGift = ({ ui, off, family, person, occasion, date, tone, userId, meFromApp }: Props) => {
	const [me, chooseMe] = useMe(family, userId, meFromApp);
	const basis = useMemo((): Basis | null => {
		const to = family.people.find((p) => p.id === person);
		const from = family.people.find((p) => p.id === me);
		const kin = me ? kinOf(me, family.links).get(person) : undefined;
		if (!to || !from || !kin) {
			return null;
		}
		return {
			tree: family.id,
			person,
			occasion,
			relation: relationFor(kin, to.gender),
			date: date ?? today(),
			to: { name: to.name, gender: to.gender, birth: to.birth ? isoDay(to.birth) : "" },
			from: { name: from.name, gender: from.gender },
			descendants: descendantsOf(person, family),
		};
	}, [family, person, me, occasion, date]);

	if (me === undefined) {
		return null;
	}
	if (!basis) {
		return (
			<main className={s.main}>
				{me ? <p className={s.lead}>{ui.home.emptyPeople}</p> : null}
				<MePicker family={family} me={me} ui={ui} onChoose={chooseMe} />
				<Link className="btn btn-outline" href="/celebrate">
					{ui.nav}
				</Link>
			</main>
		);
	}
	return (
		<Studio
			basis={basis}
			ui={ui}
			off={off}
			tone={tone}
			save={async (draft) => {
				const { id, token } = await createGift(pb, draft);
				return {
					url: `${window.location.origin}${giftPath(token)}`,
					onSent: () => markSent(pb, id),
					onPrice: (answer) => answerPrice(pb, id, answer),
					onAbandon: () => deleteGift(pb, id),
				};
			}}
		/>
	);
};

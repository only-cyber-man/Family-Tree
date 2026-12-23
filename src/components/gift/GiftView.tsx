"use client";

import type { Gift } from "@/lib/celebrations/types";
import { Card } from "./Card";
import { CardFront } from "./CardFronts";
import { GiftBox } from "./GiftBox";
import { Magazine, MagazineCover } from "./Magazine";
import { OpeningScene } from "./Openings";
import { useWords } from "./Words";

/** The whole experience the recipient gets behind the link. */
export const GiftView = ({ gift }: { gift: Gift }) => {
	const { c, say, name, from } = useWords(gift);
	const magazine = gift.format === "magazine";
	const item = magazine ? <MagazineCover gift={gift} /> : <CardFront gift={gift} />;
	const content = magazine ? (
		<Magazine gift={gift} prevLabel={c.prev} nextLabel={c.next} pageLabel={(n, total) => say(c.page, { n, total })} />
	) : (
		<div style={{ width: "min(86vw, 58vh, 460px)" }}>
			<Card gift={gift} openLabel={c.openCard} closeLabel={c.closeCard} />
		</div>
	);
	const shared = { wrap: gift.wrap, heading: c.heading[gift.occasion], to: name, item };
	if (gift.opening === "box") {
		return (
			<GiftBox {...shared} from={say(c.from)} itemRatio={magazine ? 3 / 4 : 5 / 7} labels={{ open: c.open, pull: c.pull }}>
				{content}
			</GiftBox>
		);
	}
	return (
		<OpeningScene {...shared} opening={gift.opening} from={from} sender={say(c.from)} labels={c.openings[gift.opening]} date={gift.date} locale={gift.locale}>
			{content}
		</OpeningScene>
	);
};

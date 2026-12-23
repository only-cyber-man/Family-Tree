"use client";

import { useState } from "react";
import type { Gift } from "@/lib/celebrations/types";
import { firstName, fit } from "@/lib/celebrations/render";
import { Picture, Stem } from "./Art";
import { CardFront } from "./CardFronts";
import s from "./card.module.css";

export const CardInside = ({ gift }: { gift: Gift }) => {
	const length = gift.body.length + gift.memory.length;
	const text = "x".repeat(length);
	return (
		<div className={`${s.inside} ${s[`in_${gift.design}`]}`}>
			{gift.photos[0] ? (
				<div className={s.insidePhoto}>
					<Picture src={gift.photos[0]} kind={0} />
				</div>
			) : null}
			<div className={s.insideText} style={{ fontSize: `${fit(text, [[90, 6.6], [220, 5.3], [380, 4.5], [560, 3.9]], 3.3)}cqw` }}>
				<p>{gift.body}</p>
				{gift.memory ? <p className={s.insideMemory}>{gift.memory}</p> : null}
			</div>
			<p className={s.signature}>{firstName(gift.from.name)}</p>
			{gift.photos[0] ? null : <Stem className={s.insideStem} kind={gift.design.length % 3} />}
		</div>
	);
};

/** A folded card. Tapping it opens or closes the cover. */
export const Card = ({ gift, openLabel, closeLabel, startOpen = false }: { gift: Gift; openLabel: string; closeLabel: string; startOpen?: boolean }) => {
	const [open, setOpen] = useState(startOpen);
	return (
		<div className={`${s.card} ${open ? s.isOpen : ""}`}>
			<div className={s.sheet} aria-hidden={!open}>
				<CardInside gift={gift} />
			</div>
			<div className={s.cover} aria-hidden={open}>
				<div className={s.coverFace}>
					<CardFront gift={gift} />
				</div>
				<div className={`${s.coverFace} ${s.coverBack} ${s[`in_${gift.design}`]}`}>
					<Stem className={s.backStem} kind={(gift.design.length + 1) % 3} />
				</div>
			</div>
			<button type="button" className={s.toggle} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? closeLabel : openLabel} />
		</div>
	);
};

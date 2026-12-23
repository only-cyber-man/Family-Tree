"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Wrap } from "@/lib/celebrations/types";
import s from "./giftbox.module.css";

export interface GiftBoxLabels {
	open: string;
	pull: string;
}

interface Props {
	wrap: Wrap;
	heading: string;
	from: string;
	to: string;
	/** What comes out of the box: the card or magazine front. */
	item: ReactNode;
	itemRatio: number;
	labels: GiftBoxLabels;
	/** Shown once the item has been pulled out. */
	children: ReactNode;
}

type Phase = "closed" | "open" | "leaving" | "out";

const CONFETTI = Array.from({ length: 44 }, (_, i) => {
	const a = i * 2.399963;
	const far = 0.35 + ((i * 37) % 100) / 100;
	return {
		"--x": `${Math.round(Math.cos(a) * far * 420)}px`,
		"--up": `${-Math.round(180 + ((i * 53) % 100) * 2.6)}px`,
		"--down": `${Math.round(60 + Math.abs(Math.sin(a)) * 190)}px`,
		"--spin": `${((i * 97) % 720) - 360}deg`,
		"--delay": `${(i % 9) * 22}ms`,
		"--hue": `var(--c${i % 4})`,
	} as CSSProperties;
});

const Bow = () => (
	<svg viewBox="0 0 240 130" className={s.bow} aria-hidden="true">
		<defs>
			<linearGradient id="bow-l" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="var(--ribbon-hi)" />
				<stop offset="1" stopColor="var(--ribbon-lo)" />
			</linearGradient>
		</defs>
		<path d="M112 98 58 128l-6-20-22 2 66-32ZM128 98l54 30 6-20 22 2-66-32Z" fill="var(--ribbon-lo)" />
		<path d="M118 92C70 30 22 6 10 34 0 62 52 96 118 92Z" fill="url(#bow-l)" />
		<path d="M122 92c48-62 96-86 108-58 10 28-42 62-108 58Z" fill="url(#bow-l)" />
		<path d="M112 88C82 58 44 38 34 48c-6 12 30 34 78 40ZM128 88c30-30 68-50 78-40 6 12-30 34-78 40Z" fill="var(--ribbon-in)" />
		<path d="M104 74q16-9 32 0 7 16 0 31-16 7-32 0-7-15 0-31Z" fill="var(--ribbon-hi)" />
		<path d="M112 77q-3 13 0 26M128 77q3 13 0 26" stroke="var(--ribbon-lo)" strokeWidth="2" fill="none" />
	</svg>
);

/**
 * A wrapped box: tap to lift the lid, then pull the gift out. Both steps also
 * work with a click or Enter. Reduced motion skips the flight, not the steps.
 */
export const GiftBox = ({ wrap, heading, from, to, item, itemRatio, labels, children }: Props) => {
	const [phase, setPhase] = useState<Phase>("closed");
	const [pull, setPull] = useState(0);
	const start = useRef<number | null>(null);
	const moved = useRef(false);
	const result = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (phase !== "leaving") {
			return;
		}
		const id = setTimeout(() => setPhase("out"), 620);
		return () => clearTimeout(id);
	}, [phase]);

	useEffect(() => {
		if (phase === "out") {
			result.current?.focus({ preventScroll: true });
		}
	}, [phase]);

	const act = () => {
		if (moved.current) {
			moved.current = false;
			return;
		}
		setPhase((p) => (p === "closed" ? "open" : p === "open" ? "leaving" : p));
	};

	if (phase === "out") {
		return (
			<div className={`${s.stage} ${s[wrap]}`}>
				<div className={s.result} ref={result} tabIndex={-1}>
					{children}
				</div>
			</div>
		);
	}

	return (
		<div className={`${s.stage} ${s[wrap]} ${s[phase]}`}>
			<div className={s.heading}>
				<p>{heading}</p>
				<span>{from}</span>
			</div>
			<div className={s.scene}>
				<div className={s.floor} />
				<div className={s.box}>
					<div className={`${s.face} ${s.bottom}`} />
					<div className={`${s.face} ${s.back}`} />
					<div className={`${s.face} ${s.left}`} />
					<div className={s.glow} />
					<div className={`${s.item} ${start.current === null ? s.settling : ""}`} style={{ aspectRatio: `${itemRatio}`, "--pull": pull } as CSSProperties}>
						{item}
					</div>
					<div className={`${s.face} ${s.right}`} />
					<div className={`${s.face} ${s.frontFace}`}>
						<div className={s.tag}>
							<span>{to}</span>
						</div>
					</div>
					<div className={s.lid}>
						<div className={`${s.face} ${s.lidBack}`} />
						<div className={`${s.face} ${s.lidLeft}`} />
						<div className={`${s.face} ${s.lidTop}`} />
						<div className={`${s.face} ${s.lidRight}`} />
						<div className={`${s.face} ${s.lidFront}`} />
						<Bow />
					</div>
				</div>
				{phase === "closed" ? null : (
					<div className={s.confetti} aria-hidden="true">
						{CONFETTI.map((style, i) => (
							<i key={i} style={style} />
						))}
					</div>
				)}
			</div>
			<button
				type="button"
				className={s.hit}
				onClick={act}
				onPointerDown={(e) => {
					if (phase === "open") {
						start.current = e.clientY;
						moved.current = false;
						e.currentTarget.setPointerCapture(e.pointerId);
					}
				}}
				onPointerMove={(e) => {
					if (start.current !== null) {
						const next = Math.max(0, Math.min(1, (start.current - e.clientY) / 240));
						moved.current = moved.current || Math.abs(start.current - e.clientY) > 8;
						setPull(next);
					}
				}}
				onPointerUp={() => {
					if (start.current !== null) {
						start.current = null;
						if (pull > 0.4) {
							setPhase("leaving");
						} else {
							setPull(0);
						}
					}
				}}
				onPointerCancel={() => {
					start.current = null;
					setPull(0);
				}}
			>
				<span>{phase === "closed" ? labels.open : labels.pull}</span>
			</button>
		</div>
	);
};

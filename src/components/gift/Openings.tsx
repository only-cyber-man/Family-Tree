"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Opening, Wrap } from "@/lib/celebrations/types";
import { formatDate } from "@/lib/celebrations/facts";
import { Sprig } from "./Art";
import box from "./giftbox.module.css";
import s from "./openings.module.css";

interface SceneProps {
	/** 0 is untouched; the last step shows the gift coming out. */
	step: number;
	to: string;
	from: string;
	date: string;
	locale: Locale;
	item: ReactNode;
}

const cssVars = (vars: Record<string, string | number>) => vars as CSSProperties;

/** Address side, then the sealed side, then open. */
const Letter = ({ step, to, date, locale, item }: SceneProps) => (
	<div className={s.letter}>
		<div className={s.envelope}>
			<div className={s.envFront}>
				<span className={s.address}>{to}</span>
				<svg viewBox="0 0 90 108" className={s.stamp} aria-hidden="true">
					<rect width="90" height="108" fill="#fbf1da" stroke="#fbf1da" strokeWidth="6" strokeDasharray="6 5" />
					<rect x="9" y="9" width="72" height="90" fill="var(--paper)" />
					<Sprig x={45} y={88} height={66} pairs={5} leafSize={24} color="var(--ribbon-hi)" />
				</svg>
				<svg viewBox="0 0 170 90" className={s.postmark} aria-hidden="true">
					<g fill="none" stroke="currentColor" strokeWidth="2.4">
						<circle cx="44" cy="45" r="39" /><circle cx="44" cy="45" r="27" />
						<path d="M88 24q14-9 28 0t28 0 24 0M90 38q14-9 28 0t28 0 22 0M90 52q14-9 28 0t28 0 22 0M88 66q14-9 28 0t28 0 24 0" />
					</g>
					<text x="44" y="42" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">{formatDate(date, locale, { day: "numeric", month: "short" })}</text>
					<text x="44" y="57" textAnchor="middle" fontSize="11" fill="currentColor">{date.slice(0, 4)}</text>
				</svg>
			</div>
			<div className={s.envBack}>
				<div className={s.envInside} />
				<div className={s.envItem}>{item}</div>
				<div className={s.envPocket} />
				<div className={s.envFlap} />
				<svg viewBox="0 0 100 100" className={s.wax} aria-hidden="true">
					{["M0 0H52L46 26 56 48 45 72 51 100H0Z", "M52 0H100V100H51L45 72 56 48 46 26Z"].map((d, i) => (
						<g key={i} className={i ? s.waxRight : s.waxLeft}>
							<clipPath id={`wax-${i}`}><path d={d} /></clipPath>
							<g clipPath={`url(#wax-${i})`}>
								<path d="M50 4c14-4 22 6 33 12s12 20 12 34-6 24-14 33-20 13-33 12-26-2-34-13S3 62 5 48 12 26 20 16 38 8 50 4Z" fill="#a3271f" />
								<circle cx="50" cy="50" r="31" fill="#8a1c16" />
								<path d="M50 70C22 52 34 32 50 44c16-12 28 8 0 26Z" fill="#c9483c" />
							</g>
						</g>
					))}
				</svg>
			</div>
		</div>
	</div>
);

const CANDLES = [-2, -1, 0, 1, 2];

/** Candles go out one by one, the room goes dark, then the gift rises. */
const Cake = ({ item }: SceneProps) => (
	<div className={s.cake}>
		<div className={s.halo} />
		<div className={s.cakeItem}>{item}</div>
		<svg viewBox="0 0 400 330" aria-hidden="true">
			<ellipse cx="200" cy="304" rx="190" ry="20" fill="#000" opacity=".3" />
			<path d="M20 288q180 34 360 0l-14 14q-166 30-332 0Z" fill="#e9e2d3" /><ellipse cx="200" cy="288" rx="180" ry="20" fill="#fbf6ea" />
			<path d="M54 206v78q146 34 292 0v-78Z" fill="var(--paper)" />
			<path d="M54 240q146 34 292 0v14q-146 34-292 0Z" fill="var(--ribbon)" />
			<ellipse cx="200" cy="206" rx="146" ry="23" fill="#fff6e6" />
			<path d="M54 206c4 34 26 34 30 14 6 26 30 34 36 8 8 32 34 30 40 4 8 30 34 30 42 0 6 28 34 28 40-2 6 26 32 26 36-4 6 24 26 18 30-6 6 20 30 14 38-14q-146 34-292 0Z" fill="#fff6e6" />
			<path d="M98 134v66q102 24 204 0v-66Z" fill="var(--paper-top)" /><ellipse cx="200" cy="134" rx="102" ry="16" fill="#fff6e6" />
			<path d="M98 134c4 26 20 24 24 8 6 22 24 24 30 4 6 26 28 24 34 2 8 22 28 22 34-2 6 22 26 20 32-4 6 18 22 14 26-4 6 12 20 8 24-4q-102 24-204 0Z" fill="#fff6e6" />
			{[76, 126, 200, 274, 324].map((x, i) => <circle key={x} cx={x} cy={[270, 281, 285, 281, 270][i]} r="8" fill="#d3303a" stroke="#fff6e6" strokeWidth="2" />)}
			{CANDLES.map((c) => (
				<g key={c} transform={`translate(${200 + c * 36} ${134 - Math.abs(c) * 2 + 4})`} style={cssVars({ "--n": c + 2 })}>
					<rect x="-5" y="-54" width="10" height="54" rx="2" fill={c % 2 ? "var(--ribbon-hi)" : "#fdf3dc"} />
					<path d="M-5-40 5-48M-5-26 5-34M-5-12 5-20" stroke={c % 2 ? "#fff" : "var(--ribbon-lo)"} strokeWidth="3.4" />
					<path d="M0-54v-7" stroke="#33241a" strokeWidth="2" />
					<g className={s.flame}><path d="M0-60c-11-10-5-22 0-33 5 11 11 23 0 33Z" fill="#ffb52e" /><path d="M0-61c-5-6-3-12 0-18 3 6 5 12 0 18Z" fill="#fff4c4" /></g>
					<path className={s.smoke} d="M0-64c-10-14 10-20 0-36s8-20 2-34" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
				</g>
			))}
		</svg>
		<div className={s.dark} />
	</div>
);

const RINGS = [{ n: 9, size: 1, delay: 0 }, { n: 8, size: 0.8, delay: 1 }, { n: 6, size: 0.6, delay: 2 }];

/** A closed bud that opens ring by ring around the gift. */
const Bloom = ({ item }: SceneProps) => (
	<div className={s.bloom}>
		<svg viewBox="0 0 200 300" preserveAspectRatio="none" className={s.stalk} aria-hidden="true">
			<path d="M100 300Q92 150 100 0" stroke="#4f7a4a" strokeWidth="9" fill="none" />
			<path d="M97 210C40 200 20 160 14 120c50 0 80 40 83 90ZM99 160c56-8 78-46 84-88-52 4-82 40-84 88Z" fill="#5d8f55" />
		</svg>
		<div className={s.flower}>
			{RINGS.map((ring, r) =>
				Array.from({ length: ring.n }, (_, i) => (
					<i
						key={`${r}-${i}`}
						className={s.petal}
						style={cssVars({ "--a": `${(360 / ring.n) * i + r * 21}deg`, "--closed": `${((i % 3) - 1) * 13}deg`, "--size": ring.size, "--delay": `${ring.delay * 160 + i * 18}ms`, zIndex: r + 1, "--tone": r === 0 ? "var(--p0)" : r === 1 ? "var(--p1)" : "var(--p2)" })}
					/>
				))
			)}
			<div className={s.bloomItem}>{item}</div>
		</div>
	</div>
);

/** Ring the bell, the door opens, tear the tape off the parcel. */
const Doorstep = ({ to, from, item }: SceneProps) => (
	<div className={s.doorstep}>
		<div className={s.doorway}>
			<div className={s.hall}>
				<svg viewBox="0 0 200 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
					<rect width="200" height="340" fill="#f6cf8e" /><path d="M0 268h200v72H0Z" fill="#a8683c" />
					<rect x="28" y="70" width="52" height="66" fill="#fdf3dc" stroke="#8a4b2f" strokeWidth="6" /><path d="M54 116c-22-14-12-30 0-20 12-10 22 6 0 20Z" fill="#c9483c" />
					<path d="M150 0v44" stroke="#5a3421" strokeWidth="3" /><path d="M122 74q6-32 28-32t28 32Z" fill="#c9483c" /><circle cx="150" cy="77" r="9" fill="#fff6d8" />
					<path d="M118 206h70v8h-6v56h-8v-56h-42v56h-8v-56h-6Z" fill="#6d3d24" />
					<Sprig x={152} y={208} height={64} pairs={5} leafSize={24} color="#4f7a4a" />
				</svg>
			</div>
			<div className={s.door}>
				<i /><i /><i /><i />
				<svg viewBox="0 0 100 100" className={s.wreath} aria-hidden="true">
					<circle cx="50" cy="50" r="33" fill="none" stroke="#4f7a4a" strokeWidth="15" strokeDasharray="7 2" />
					<path d="M50 88 34 76v22ZM50 88l16-12v22Z" fill="var(--ribbon)" /><circle cx="50" cy="87" r="5" fill="var(--ribbon-hi)" />
				</svg>
				<b />
			</div>
		</div>
		<div className={s.bell}><i /></div>
		<div className={s.parcel}>
			<div className={s.parcelBack} />
			<div className={s.parcelItem}>{item}</div>
			<div className={s.parcelFront}>
				<div className={s.label}><b>{to}</b><small>{from}</small></div>
				<div className={s.tape} />
			</div>
			<div className={`${s.flap} ${s.flapL}`} /><div className={`${s.flap} ${s.flapR}`} />
		</div>
	</div>
);

type SceneName = Exclude<Opening, "box">;
const SCENES: { [K in SceneName]: { view: (p: SceneProps) => JSX.Element; steps: number } } = {
	letter: { view: Letter, steps: 2 },
	cake: { view: Cake, steps: 1 },
	bouquet: { view: Bloom, steps: 1 },
	doorstep: { view: Doorstep, steps: 2 },
};

interface Props extends Omit<SceneProps, "step"> {
	opening: SceneName;
	wrap: Wrap;
	heading: string;
	sender: string;
	/** One button label per step. */
	labels: string[];
	children: ReactNode;
}

/** Steps through a scene with taps, clicks or Enter, then hands over to the gift. */
export const OpeningScene = ({ opening, wrap, heading, sender, labels, children, ...scene }: Props) => {
	const { view: View, steps } = SCENES[opening];
	const [step, setStep] = useState(0);
	const [settled, setSettled] = useState(true);
	const result = useRef<HTMLDivElement>(null);
	const leaving = step === steps + 1;
	const out = step > steps + 1;

	useEffect(() => {
		if (leaving) {
			const id = setTimeout(() => setStep((n) => n + 1), 560);
			return () => clearTimeout(id);
		}
		// A double tap must not skip the best part.
		const id = setTimeout(() => setSettled(true), 700);
		return () => clearTimeout(id);
	}, [step, leaving]);

	useEffect(() => {
		if (out) {
			result.current?.focus({ preventScroll: true });
		}
	}, [out]);

	if (out) {
		return (
			<div className={`${box.stage} ${box[wrap]}`}>
				<div className={box.result} ref={result} tabIndex={-1}>{children}</div>
			</div>
		);
	}
	return (
		<div className={`${box.stage} ${box[wrap]} ${s.stage} ${s[opening + "Stage"] ?? ""}`} data-step={Math.min(step, steps)} data-leaving={leaving || undefined}>
			<div className={box.heading}>
				<p>{heading}</p>
				<span>{sender}</span>
			</div>
			<View step={step} {...scene} />
			<button
				type="button"
				className={box.hit}
				style={{ cursor: "pointer" }}
				onClick={() => {
					if (settled) {
						setSettled(false);
						setStep((n) => Math.min(n + 1, steps + 1));
					}
				}}
			>
				<span>{labels[Math.min(step, steps)]}</span>
			</button>
		</div>
	);
};

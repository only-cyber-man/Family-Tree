import type { Design, Gift } from "@/lib/celebrations/types";
import { ageOf, yearOf } from "@/lib/celebrations/facts";
import { fit } from "@/lib/celebrations/render";
import { Bouquet, Flower, Sprig } from "./Art";
import { useWords } from "./Words";
import s from "./card.module.css";

const size = (text: string, factor = 1) =>
	`${fit(text, [[8, 17], [16, 13.4], [26, 10.8], [38, 9]], 7.6) * factor}cqw`;

const Pressed = ({ gift }: { gift: Gift }) => (
	<div className={`${s.front} ${s.pressed}`}>
		<Bouquet className={s.pressedArt} />
		<h2 style={{ fontSize: size(gift.title, 0.86) }}>{gift.title}</h2>
	</div>
);

const Sunrise = ({ gift }: { gift: Gift }) => (
	<div className={`${s.front} ${s.sunrise}`}>
		<svg viewBox="0 0 500 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
			<defs>
				<pattern id="gift-dots" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
					<circle cx="5.5" cy="5.5" r="3" fill="#1f4f8f" />
				</pattern>
				<clipPath id="gift-sun">
					<circle cx="250" cy="430" r="188" />
				</clipPath>
			</defs>
			<circle cx="250" cy="430" r="188" fill="#ff5a3c" />
			<g clipPath="url(#gift-sun)">
				<rect y="430" width="500" height="200" fill="url(#gift-dots)" style={{ mixBlendMode: "multiply" }} />
			</g>
			<g fill="#1f4f8f" style={{ mixBlendMode: "multiply" }}>
				<path d="M0 556q84-50 168 0t168 0 168 0v144H0Z" />
				<path d="M0 508q42-24 84 0t84 0 84 0 84 0 84 0 84 0" fill="none" stroke="#1f4f8f" strokeWidth="11" />
			</g>
			<g stroke="#ff5a3c" strokeWidth="12" strokeLinecap="round">
				{[-70, -46, -22, 0, 22, 46, 70].map((a) => (
					<path key={a} d="M250 214v-34" transform={`rotate(${a} 250 430)`} />
				))}
			</g>
		</svg>
		<h2 style={{ fontSize: size(gift.title, 0.98) }}>{gift.title}</h2>
	</div>
);

const Bureau = ({ gift }: { gift: Gift }) => {
	const { c, from } = useWords(gift);
	const number = ageOf(gift) ?? Number(gift.date.slice(8));
	return (
		<div className={`${s.front} ${s.bureau}`}>
			<div className={s.bureauFrame}>
				<p className={s.bureauOffice}>{c.card.office}</p>
				<p className={s.bureauNo}>
					{c.card.certificate} {String(number).padStart(3, "0")}/{gift.date.slice(0, 4)}
				</p>
				<h2 style={{ fontSize: size(gift.title, 0.96) }}>{gift.title}</h2>
				<p className={s.bureauFor}>{c.card.issuedTo}</p>
				<p className={s.bureauName}>{gift.to.name}</p>
				<div className={s.bureauFoot}>
					<div>
						<span className={s.bureauSign}>{from}</span>
						<small>{c.card.signed}</small>
					</div>
					<svg viewBox="0 0 120 120" className={s.seal} aria-hidden="true">
						<path
							fill="#a3271f"
							d={`${Array.from({ length: 48 }, (_, i) => {
								const a = (i / 48) * Math.PI * 2;
								const rad = i % 2 ? 52 : 58;
								return `${i ? "L" : "M"}${(60 + Math.cos(a) * rad).toFixed(1)} ${(60 + Math.sin(a) * rad).toFixed(1)}`;
							}).join("")}Z`}
						/>
						<circle cx="60" cy="60" r="43" fill="none" stroke="#f0c9b8" strokeWidth="1.6" />
						<path d="M60 84C22 58 40 36 60 52c20-16 38 6 0 32Z" fill="#f0c9b8" />
					</svg>
				</div>
			</div>
		</div>
	);
};

const Papercut = ({ gift }: { gift: Gift }) => (
	<div className={`${s.front} ${s.papercut}`}>
		<svg viewBox="0 0 500 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
			<defs>
				<filter id="gift-paper" x="-10%" y="-10%" width="120%" height="130%">
					<feDropShadow dx="0" dy="-5" stdDeviation="7" floodColor="#081522" floodOpacity=".5" />
				</filter>
			</defs>
			<rect width="500" height="700" fill="#24405c" />
			<circle cx="354" cy="316" r="96" fill="#f7e3b4" opacity=".1" />
			<circle cx="354" cy="316" r="60" fill="#f7e3b4" filter="url(#gift-paper)" />
			{[[60, 330], [130, 372], [214, 318], [436, 250], [456, 392], [270, 392], [30, 420]].map(([x, y], i) => (
				<circle key={i} cx={x} cy={y} r={i % 2 ? 2.6 : 4} fill="#f7e3b4" />
			))}
			<g filter="url(#gift-paper)"><path d="M0 470q90-70 190-24t170-28 140 20v262H0Z" fill="#3b6579" /></g>
			<g filter="url(#gift-paper)"><path d="M0 534q130-60 250-8t250-34v208H0Z" fill="#4f8579" /></g>
			<g filter="url(#gift-paper)">
				<path d="M150 560v-62l46-38 46 38v62Z" fill="#f3e6cf" />
				<path d="M140 502l56-48 56 48-10 9-46-39-46 39Z" fill="#b5512f" />
				<path d="M214 448h14v30h-14Z" fill="#b5512f" />
				<rect x="180" y="512" width="32" height="30" fill="#ffc94f" />
				<path d="M196 512v30M180 527h32" stroke="#b5512f" strokeWidth="3" />
			</g>
			<path d="M221 440c-12-16 12-24 0-42s14-24 4-44" fill="none" stroke="#f3e6cf" strokeWidth="6" strokeLinecap="round" opacity=".65" />
			<g filter="url(#gift-paper)"><path d="M0 604q150-86 300-24t200-14v134H0Z" fill="#244f45" /></g>
			<g filter="url(#gift-paper)">
				<path d="M404 596l30-106 30 106Z" fill="#163a33" />
				<path d="M368 602l22-76 22 76Z" fill="#1c463d" />
				<path d="M0 662q180-60 500 0v38H0Z" fill="#12302b" />
			</g>
		</svg>
		<h2 style={{ fontSize: size(gift.title, 0.84) }}>{gift.title}</h2>
	</div>
);

const Vinyl = ({ gift }: { gift: Gift }) => {
	const { c, say } = useWords(gift);
	const year = yearOf(gift);
	return (
		<div className={`${s.front} ${s.record}`}>
			<div className={s.recordTop}>
				<span>STEREO</span>
				<span>{year === null ? c.card.pressedNoYear : say(c.card.pressed, { year })}</span>
			</div>
			<h2 style={{ fontSize: size(gift.title, 0.92) }}>{gift.title}</h2>
			<p className={s.recordBy}>{gift.to.name}</p>
			<svg viewBox="0 0 400 400" className={s.vinyl} aria-hidden="true">
				<circle cx="200" cy="200" r="198" fill="#17120f" />
				{Array.from({ length: 15 }, (_, i) => (
					<circle key={i} cx="200" cy="200" r={78 + i * 8} fill="none" stroke="#3c322b" strokeWidth={i % 5 === 4 ? 2.6 : 0.9} />
				))}
				<path d="M200 200L74 47A198 198 0 0 1 142 11ZM200 200l126 153a198 198 0 0 1-68 36Z" fill="#fff" opacity=".07" />
				<circle cx="200" cy="200" r="66" fill="#e8a13a" />
				<circle cx="200" cy="200" r="55" fill="none" stroke="#7a2d1c" strokeWidth="1.6" />
				<text x="200" y="180" textAnchor="middle" fontSize="13" fontWeight="700" fill="#7a2d1c">{c.card.sideA}</text>
				<text x="200" y="232" textAnchor="middle" fontSize="12" fill="#7a2d1c">33⅓</text>
				<circle cx="200" cy="200" r="7" fill="#f6e7cd" />
			</svg>
		</div>
	);
};

/** Mirrored cut paper in the manner of Łowicz wycinanki. */
const Folk = ({ gift }: { gift: Gift }) => {
	const half = (
		<g>
			<path d="M250 640V250" stroke="#1f6b45" strokeWidth="10" />
			<Sprig x={250} y={610} height={190} bend={86} pairs={7} leafSize={56} color="#1f6b45" rotate={26} />
			<Sprig x={250} y={470} height={150} bend={60} pairs={6} leafSize={44} color="#3b8f4c" rotate={38} />
			<g transform="translate(372 390)">
				<path d="M-78 34C-60-30 4-44 34-12c14-34 44-34 50-16 6 14-8 22-22 20 4 46-34 74-84 66-26-4-48-10-56-24Z" fill="#d3202e" />
				<path d="M-78 34c-30-50-30-94 0-120 0 34 12 50 34 62-14-34-4-62 20-80-4 40 8 60 28 76Z" fill="#23479a" />
				<path d="M-40 28c8-32 44-40 64-20-8 30-36 42-64 20Z" fill="#f6b21b" />
				<path d="M40-26c-4-20 8-26 14-16 4-14 18-12 18 0 10-6 18 4 8 16Z" fill="#f6b21b" />
				<circle cx="62" cy="-14" r="5" fill="#fff" />
				<path d="M82-16l20 6-20 8Z" fill="#f6b21b" />
				<path d="M-14 58v26M10 56v28" stroke="#f6b21b" strokeWidth="7" />
			</g>
			<Flower x={398} y={558} size={52} seed={41} petals={8} color="#d3202e" deep="#7d0f18" heart="#f6b21b" fullness={0.5} />
			<Flower x={346} y={244} size={36} seed={42} petals={6} color="#e4578c" deep="#8e1f4c" heart="#f6b21b" fullness={0.6} />
		</g>
	);
	return (
		<div className={`${s.front} ${s.folk}`}>
			<svg viewBox="0 0 500 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
				{half}
				<g transform="matrix(-1 0 0 1 500 0)">{half}</g>
				<Flower x={250} y={512} size={74} seed={43} petals={10} color="#e4578c" deep="#8e1f4c" heart="#f6b21b" fullness={0.5} />
				<Flower x={250} y={276} size={80} seed={44} petals={12} color="#d3202e" deep="#7d0f18" heart="#f6b21b" fullness={0.46} />
				<Flower x={250} y={276} size={42} seed={45} petals={8} color="#f6b21b" deep="#b8730c" heart="#23479a" fullness={0.5} />
			</svg>
			<h2 style={{ fontSize: size(gift.title, 0.82) }}>{gift.title}</h2>
		</div>
	);
};

const FRONTS: { [K in Design]: (props: { gift: Gift }) => JSX.Element } = {
	pressed: Pressed,
	sunrise: Sunrise,
	bureau: Bureau,
	papercut: Papercut,
	record: Vinyl,
	folk: Folk,
};

export const CardFront = ({ gift }: { gift: Gift }) => {
	const Front = FRONTS[gift.design];
	return <Front gift={gift} />;
};

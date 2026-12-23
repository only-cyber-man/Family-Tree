import type { CSSProperties, ReactNode } from "react";

// Original vector artwork shared by the cards and the magazine. Everything is
// deterministic and rounded, so server and browser render identical markup.

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Small repeatable pseudo-random sequence in [0, 1). */
const seeded = (seed: number) => {
	let x = seed * 7919 + 17;
	return () => {
		x = (x * 48271) % 2147483647;
		return x / 2147483647;
	};
};

const petal = (length: number, width: number, notch = 0) =>
	`M0 0C${r1(width * 0.7)} ${r1(-length * 0.2)} ${r1(width)} ${r1(-length * 0.9)} ${r1(width * 0.28)} ${r1(-length)}` +
	`Q0 ${r1(-length + notch)} ${r1(-width * 0.28)} ${r1(-length)}` +
	`C${r1(-width)} ${r1(-length * 0.9)} ${r1(-width * 0.7)} ${r1(-length * 0.2)} 0 0Z`;

const leaf = (length: number, width: number) =>
	`M0 0Q${r1(width)} ${r1(-length * 0.45)} 0 ${r1(-length)}Q${r1(-width)} ${r1(-length * 0.45)} 0 0Z`;

interface FlowerProps {
	x: number;
	y: number;
	size: number;
	seed?: number;
	petals?: number;
	color: string;
	deep: string;
	heart?: string;
	notch?: number;
	fullness?: number;
}

/** A pressed flower head seen from the front, petals slightly uneven. */
export const Flower = ({ x, y, size, seed = 1, petals = 6, color, deep, heart = "#4a3320", notch = 6, fullness = 0.62 }: FlowerProps) => {
	const rnd = seeded(seed);
	return (
		<g transform={`translate(${r1(x)} ${r1(y)})`}>
			{Array.from({ length: petals }, (_, i) => {
				const angle = r1((360 / petals) * i + rnd() * 12 - 6);
				const length = size * (0.86 + rnd() * 0.24);
				const width = size * fullness * (0.85 + rnd() * 0.3);
				return (
					<g key={i} transform={`rotate(${angle})`}>
						<path d={petal(length, width, notch * rnd())} fill={color} opacity={r1(0.72 + rnd() * 0.2)} />
						<path d={petal(length * 0.52, width * 0.42)} fill={deep} opacity="0.38" />
						{[-0.16, 0, 0.16].map((o) => (
							<path
								key={o}
								d={`M0 ${r1(-size * 0.14)}Q${r1(width * o)} ${r1(-length * 0.5)} ${r1(width * o * 1.6)} ${r1(-length * 0.88)}`}
								fill="none"
								stroke={deep}
								strokeWidth={r1(size * 0.012 + 0.1)}
								opacity="0.45"
							/>
						))}
					</g>
				);
			})}
			<circle r={r1(size * 0.17)} fill={heart} />
			{Array.from({ length: 13 }, (_, i) => {
				const a = (i / 13) * Math.PI * 2;
				const d = size * (0.17 + rnd() * 0.12);
				return <circle key={i} cx={r1(Math.cos(a) * d)} cy={r1(Math.sin(a) * d)} r={r1(size * 0.026 + 0.1)} fill={heart} opacity="0.8" />;
			})}
		</g>
	);
};

interface SprigProps {
	x: number;
	y: number;
	height: number;
	bend?: number;
	pairs?: number;
	leafSize?: number;
	color: string;
	vein?: string;
	rotate?: number;
}

/** A stem with paired leaves that shrink towards the tip. */
export const Sprig = ({ x, y, height, bend = 0, pairs = 8, leafSize = 26, color, vein, rotate = 0 }: SprigProps) => (
	<g transform={`translate(${r1(x)} ${r1(y)}) rotate(${rotate})`}>
		<path d={`M0 0Q${r1(bend * 0.2)} ${r1(-height * 0.5)} ${r1(bend)} ${r1(-height)}`} fill="none" stroke={vein ?? color} strokeWidth="2" strokeLinecap="round" />
		{Array.from({ length: pairs }, (_, i) => {
			const t = 0.16 + (i / pairs) * 0.84;
			const px = 2 * (1 - t) * t * bend * 0.2 + t * t * bend;
			const py = -height * t;
			const size = leafSize * (1.05 - t * 0.6);
			return [-1, 1].map((side) => (
				<g key={`${i}${side}`} transform={`translate(${r1(px)} ${r1(py)}) rotate(${side * (62 - t * 22)})`}>
					<path d={leaf(size, size * 0.42)} fill={color} opacity={side > 0 ? 0.82 : 0.95} />
				</g>
			));
		})}
	</g>
);

/** Lavender-like spike. */
export const Spike = ({ x, y, height, bend = 0, color, stem, rotate = 0 }: SprigProps & { stem: string }) => (
	<g transform={`translate(${r1(x)} ${r1(y)}) rotate(${rotate})`}>
		<path d={`M0 0Q0 ${r1(-height * 0.5)} ${r1(bend)} ${r1(-height)}`} fill="none" stroke={stem} strokeWidth="1.8" />
		{Array.from({ length: 11 }, (_, i) => {
			const t = 0.5 + (i / 11) * 0.5;
			const w = 9 * (1.15 - (t - 0.5) * 1.5);
			return [-1, 0, 1].map((side) => (
				<ellipse key={`${i}${side}`} cx={r1(t * t * bend + side * w * 0.72)} cy={r1(-height * t - (side === 0 ? 4 : 0))} rx={r1(w * 0.5)} ry={r1(w * 0.72)} fill={color} opacity={side === 0 ? 0.95 : 0.68} />
			));
		})}
	</g>
);

const RED = { color: "#b8402f", deep: "#6d1a18", heart: "#2c1a17" };
const PINK = { color: "#d99a92", deep: "#9c4a4e", heart: "#8a5a1f" };
const OCHRE = { color: "#d9a441", deep: "#94601c", heart: "#4a2c12" };
const SAGE = "#7d8b68";
const MOSS = "#4f6144";

/** Loose pressed bouquet, stems meeting near the bottom centre. */
export const Bouquet = ({ className, style }: { className?: string; style?: CSSProperties }) => (
	<svg viewBox="0 0 500 600" className={className} style={style} aria-hidden="true">
		<g fill="none" stroke={MOSS} strokeWidth="2.4" strokeLinecap="round">
			<path d="M250 590Q236 420 168 228" />
			<path d="M252 590Q262 400 262 150" />
			<path d="M255 590Q290 430 356 246" />
			<path d="M248 590Q200 470 92 352" />
			<path d="M257 590Q330 480 420 378" />
		</g>
		<Sprig x={246} y={560} height={400} bend={-150} pairs={12} leafSize={40} color={SAGE} rotate={-6} />
		<Sprig x={256} y={560} height={430} bend={150} pairs={12} leafSize={40} color={MOSS} rotate={4} />
		<Sprig x={250} y={540} height={300} bend={-70} pairs={8} leafSize={34} color={MOSS} rotate={-34} />
		<Sprig x={254} y={540} height={310} bend={60} pairs={8} leafSize={34} color={SAGE} rotate={36} />
		<Spike x={248} y={560} height={500} bend={-60} color="#77689a" stem={MOSS} rotate={-7} />
		<Spike x={254} y={560} height={480} bend={70} color="#77689a" stem={MOSS} rotate={6} />
		<Spike x={250} y={560} height={420} bend={-90} color="#8d7fae" stem={MOSS} rotate={-22} />
		<Spike x={252} y={560} height={410} bend={80} color="#8d7fae" stem={MOSS} rotate={24} />
		<Flower x={92} y={350} size={50} seed={4} petals={8} {...OCHRE} fullness={0.42} />
		<Flower x={422} y={374} size={52} seed={9} petals={8} {...OCHRE} fullness={0.42} />
		<Flower x={164} y={226} size={76} seed={2} petals={6} {...PINK} />
		<Flower x={360} y={240} size={82} seed={7} petals={5} {...RED} fullness={0.8} />
		<Flower x={262} y={142} size={72} seed={5} petals={5} {...RED} fullness={0.8} />
		<Flower x={256} y={318} size={88} seed={3} petals={7} {...PINK} />
		<Flower x={190} y={404} size={56} seed={11} petals={5} {...RED} fullness={0.8} />
		<Flower x={338} y={404} size={50} seed={12} petals={8} {...OCHRE} fullness={0.42} />
	</svg>
);

/** A single stem for page corners. */
export const Stem = ({ className, kind = 0 }: { className?: string; kind?: number }) => (
	<svg viewBox="0 0 160 320" className={className} aria-hidden="true">
		{kind === 0 ? (
			<>
				<Sprig x={80} y={312} height={210} bend={14} pairs={6} leafSize={36} color={MOSS} />
				<Flower x={92} y={84} size={56} seed={21} petals={5} {...RED} fullness={0.8} />
			</>
		) : kind === 1 ? (
			<>
				<Spike x={74} y={312} height={280} bend={-20} color="#77689a" stem={MOSS} />
				<Spike x={82} y={312} height={250} bend={34} color="#8d7fae" stem={MOSS} />
				<Sprig x={78} y={312} height={150} bend={-26} pairs={5} leafSize={28} color={SAGE} />
			</>
		) : (
			<>
				<Sprig x={80} y={312} height={250} bend={-16} pairs={10} leafSize={34} color={SAGE} />
				<Flower x={66} y={64} size={42} seed={23} petals={8} {...OCHRE} fullness={0.42} />
			</>
		)}
	</svg>
);

/** Illustrated scenes that stand in for photos the sender has not added. */
export const Still = ({ kind }: { kind: number }) => {
	const scenes: ReactNode[] = [
		<g key="tea">
			<rect width="400" height="400" fill="#e2b48c" />
			<rect y="262" width="400" height="138" fill="#8a4b2f" />
			<circle cx="298" cy="112" r="66" fill="#f3dcae" />
			<ellipse cx="196" cy="318" rx="132" ry="20" fill="#5f2f1e" opacity=".5" />
			<ellipse cx="190" cy="302" rx="118" ry="17" fill="#f6ead6" />
			<path d="M108 186h164c0 66-26 112-82 112s-82-46-82-112Z" fill="#fdf6e8" />
			<path d="M268 204c44-10 50 58-10 60" fill="none" stroke="#fdf6e8" strokeWidth="13" />
			<ellipse cx="190" cy="187" rx="82" ry="14" fill="#7a3d1f" />
			<path d="M124 226q66 26 132 0" fill="none" stroke="#b8402f" strokeWidth="5" />
			<path d="M166 160c-18-30 18-44 0-76M206 156c-18-30 18-44 0-76" fill="none" stroke="#fdf6e8" strokeWidth="7" strokeLinecap="round" opacity=".7" />
		</g>,
		<g key="window">
			<rect width="400" height="400" fill="#31485a" />
			<rect x="66" y="44" width="268" height="272" rx="6" fill="#f1c878" />
			<circle cx="256" cy="126" r="38" fill="#fdf1cf" />
			<path d="M66 250q70-56 136-14t132-22v102H66Z" fill="#7d8b68" />
			<path d="M66 284q90-40 268-6v38H66Z" fill="#4f6144" />
			<path d="M200 44v272M66 176h268" stroke="#f6ead6" strokeWidth="11" />
			<rect x="66" y="44" width="268" height="272" rx="6" fill="none" stroke="#f6ead6" strokeWidth="15" />
			<rect x="42" y="314" width="316" height="22" fill="#f6ead6" />
			<path d="M40 30h74q4 150-54 246H40ZM360 30h-74q-4 150 54 246h20Z" fill="#a5584c" opacity=".92" />
			<path d="M242 316l8-52h46l8 52Z" fill="#b5652b" />
			<Sprig x={272} y={264} height={74} pairs={4} leafSize={26} color="#2f5d46" />
		</g>,
		<g key="flowers">
			<rect width="400" height="400" fill="#c9d2bf" />
			<rect y="300" width="400" height="100" fill="#e9dcc3" />
			<path d="M154 236h92l-12 116q-34 12-68 0Z" fill="#3f6e7a" />
			<path d="M160 262q40 12 80 0" stroke="#dce9ec" strokeWidth="5" fill="none" />
			<Sprig x={196} y={246} height={150} bend={-70} pairs={6} leafSize={34} color={MOSS} />
			<Sprig x={204} y={246} height={150} bend={74} pairs={6} leafSize={34} color={MOSS} />
			<Flower x={134} y={142} size={56} seed={31} {...PINK} />
			<Flower x={266} y={140} size={60} seed={32} petals={5} {...RED} fullness={0.8} />
			<Flower x={202} y={92} size={52} seed={33} petals={8} {...OCHRE} fullness={0.42} />
			<Flower x={200} y={186} size={54} seed={34} petals={5} {...RED} fullness={0.8} />
		</g>,
		<g key="road">
			<rect width="400" height="400" fill="#f0c79a" />
			<circle cx="200" cy="168" r="70" fill="#d9683f" />
			<path d="M0 206q100-70 214-22t186-28v244H0Z" fill="#8f9a78" />
			<path d="M0 262q150-70 400-10v148H0Z" fill="#5d7050" />
			<path d="M206 222q-40 40-6 78t-60 100h138q32-66-14-106t-40-72Z" fill="#f3e4c4" />
			<g fill="#2f4a38">
				<path d="M74 262l24-88 24 88Z" />
				<path d="M108 270l18-66 18 66Z" />
				<path d="M316 252l22-82 22 82Z" />
			</g>
		</g>,
	];
	return (
		<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
			{scenes[((kind % scenes.length) + scenes.length) % scenes.length]}
		</svg>
	);
};

/** A photo, or an illustration in its place. */
export const Picture = ({ src, kind, alt = "" }: { src?: string; kind: number; alt?: string }) =>
	src ? (
		// eslint-disable-next-line @next/next/no-img-element
		<img src={src} alt={alt} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
	) : (
		<Still kind={kind} />
	);

import type { Cover, Gift } from "@/lib/celebrations/types";
import { fit } from "@/lib/celebrations/render";
import { Flower, Picture, Sprig } from "./Art";
import { ageOf, formatDate, formatYears, yearOf } from "@/lib/celebrations/facts";
import { useWords } from "./Words";
import s from "./covers.module.css";

const wide = (text: string, room: number, max: number) => `${Math.min(max, room / Math.max(text.length, 1))}cqw`;

const useCover = (gift: Gift) => {
	const words = useWords(gift);
	return { ...words, age: ageOf(gift), year: yearOf(gift), cast: gift.descendants.flat().map((p) => p.name).slice(0, 6), saying: gift.saying || words.say(words.r.saying) };
};

const News = ({ gift }: { gift: Gift }) => {
	const { c, r, say, age, saying } = useCover(gift);
	const t = c.covers.news;
	const day = formatDate(gift.date, gift.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
	const head =
		gift.occasion !== "birthday" ? say(t.other) : age === null ? say(t.birthdayNoAge) : say(t.birthday, { age, years: formatYears(age, gift.locale, c) });
	return (
		<div className={s.news}>
			<p className={s.newsTop}><span>{day}</span><span>{t.price}</span></p>
			<p className={s.newsPaper} style={{ fontSize: wide(t.paper, 160, 13) }}>{t.paper}</p>
			<h1 style={{ fontSize: wide(head, 215, 15) }}>{head}</h1>
			<p className={s.newsSub}>{say(t.sub)}</p>
			<div className={s.newsGrid}>
				<div>
					<div className={s.newsPhoto}><Picture src={gift.photos[0]} kind={1} /></div>
					<p className={s.newsCaption}>{say(t.caption)}</p>
				</div>
				<div className={s.newsColumn} data-long={say(r.news).length + saying.length + t.weatherText.length > 120 || undefined}>
					<h3>{t.column}</h3>
					<p>{say(r.news)}</p>
					<h3>{t.quote}</h3>
					<p><i>{saying}</i></p>
					<h3>{t.weather}</h3>
					<p>{t.weatherText}</p>
				</div>
			</div>
		</div>
	);
};

const Sport = ({ gift }: { gift: Gift }) => {
	const { c, say, name, age } = useCover(gift);
	const t = c.covers.sport;
	const head = say(t.head);
	return (
		<div className={s.sport}>
			<div className={s.sportSlash} />
			<p className={s.sportKicker}>{t.kicker}</p>
			<h1 style={{ fontSize: wide(head, 138, 21) }}>{head}</h1>
			{gift.photos[0] ? (
				<div className={s.sportPhoto}><Picture src={gift.photos[0]} kind={0} /></div>
			) : (
				<svg viewBox="0 0 300 320" className={s.jersey} aria-hidden="true">
					<path d="M96 16 30 48 4 128l52 22 14-26v182h160V124l14 26 52-22-26-80-66-32q-54 44-108 0Z" fill="#fff7e8" />
					<path d="M96 16q54 44 108 0l14 7q-68 58-136 0Z" fill="#e3381f" />
					<path d="M4 128l52 22 5-10-53-24ZM296 128l-52 22-5-10 53-24Z" fill="#e3381f" />
					<text x="150" y="112" textAnchor="middle" fontSize={Math.min(30, 190 / name.length)} fontWeight="800" fill="#12305e">{name.toUpperCase()}</text>
					<text x="150" y="240" textAnchor="middle" fontSize="128" fontWeight="800" letterSpacing="-6" fill="#12305e">{age ?? 1}</text>
				</svg>
			)}
			<div className={s.sportFoot}>
				<div>
					<b>{age === null ? t.seasonNoAge : say(t.season, { age })}</b>
					<span>{say(t.line)}</span>
				</div>
				<ul>
					{gift.traits.filter((x) => x.word).slice(0, 3).map((x, i) => (
						<li key={i}><span>{x.word}</span><i style={{ width: `${[96, 100, 91][i]}%` }} /></li>
					))}
				</ul>
			</div>
		</div>
	);
};

const Science = ({ gift }: { gift: Gift }) => {
	const { c, r, say, name, from, age, year, cast } = useCover(gift);
	const t = c.covers.science;
	const orbit = cast.length ? cast : [from];
	const title = say(t.title);
	return (
		<div className={s.science}>
			<header><b>{t.journal}</b><span>{t.field}</span><em>{age === null ? c.issueNoAge : say(c.issue, { age })}</em></header>
			<svg viewBox="42 34 316 232" aria-hidden="true">
				{orbit.map((other, i) => {
					const rx = 84 + i * (66 / Math.max(orbit.length - 1, 1));
					const a = i * 2.2 + 0.5;
					const x = 200 + Math.cos(a) * rx;
					const y = 150 + Math.sin(a) * rx * 0.62;
					return (
						<g key={i}>
							<ellipse cx="200" cy="150" rx={rx} ry={(rx * 0.62).toFixed(1)} fill="none" stroke="#1c4d5c" strokeWidth="1" strokeDasharray={i % 2 ? "4 4" : undefined} />
							<circle cx={x.toFixed(1)} cy={y.toFixed(1)} r="8" fill={["#e2703a", "#f2b632", "#1c4d5c"][i % 3]} />
							<text x={(x + 12).toFixed(1)} y={(y + 4).toFixed(1)} fontSize="12" fill="#14333d">{other}</text>
						</g>
					);
				})}
				<circle cx="200" cy="150" r="46" fill="#e2703a" />
				<text x="200" y="156" textAnchor="middle" fontSize={Math.min(20, 118 / name.length)} fontWeight="700" fill="#fff8ec">{name}</text>
			</svg>
			<p className={s.figure}>{say(t.figure)}</p>
			<h1 style={{ fontSize: `${fit(title, [[38, 8.6], [56, 7.4]], 6.4)}cqw` }}>{title}</h1>
			<p className={s.abstract}>{year === null ? null : say(t.since, { year }) + " "}
				{say(r.science)}</p>
			<footer>{say(t.reviewed)}</footer>
		</div>
	);
};

const burst = (points: number, outer: number, inner: number) =>
	`${Array.from({ length: points * 2 }, (_, i) => {
		const a = (i / (points * 2)) * Math.PI * 2;
		const r = i % 2 ? inner : outer * (i % 4 ? 0.86 : 1);
		return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
	}).join("")}Z`;

const Comic = ({ gift }: { gift: Gift }) => {
	const { c, r, say, age, saying } = useCover(gift);
	const t = c.covers.comic;
	const hero = say(t.hero);
	const man = gift.to.gender === "male";
	return (
		<div className={s.comic}>
			<svg viewBox="0 0 300 400" className={s.comicArt} aria-hidden="true">
				<defs>
					<pattern id="comic-dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2.3" fill="#f58a1f" /></pattern>
				</defs>
				<rect width="300" height="400" fill="#ffd21f" />
				{Array.from({ length: 14 }, (_, i) => (
					<path key={i} d="M150 235 112-190h76Z" fill="#ffb300" opacity=".75" transform={`rotate(${(i * 360) / 14} 150 235)`} />
				))}
				<rect y="250" width="300" height="150" fill="url(#comic-dots)" />
				{gift.photos[0] ? null : (
					<g transform="translate(150 246)" stroke="#16120f" strokeWidth="4.5" strokeLinejoin="round">
						<path d="M-26-8C-86 20-110 92-96 134q46-20 80-8l30-2q44-14 84 10C108 88 82 18 26-8Z" fill="#e3262b" />
						<path d="M-34 0Q0-16 34 0l12 62q-46 16-92 0Z" fill="#2277c9" />
						{man ? <path d="M-46 58h92l6 90H8L0 92-8 148h-44Z" fill="#1b3f7a" /> : <path d="M-44 60h88l14 84h-116Z" fill="#fff7e8" />}
						<path d="M-32 6-74-28-62-44-24-14ZM32 6l34 38-14 14-28-24Z" fill="#2277c9" />
						<circle cx="-72" cy="-40" r="11" fill="#f3c7a2" />
						<g>
							<path d="M-94-104h36v44q-18 12-36 0Z" fill="#c9d3da" transform="rotate(-14 -76 -60)" />
							<path d="M-62-94q22 6 6 26" fill="none" transform="rotate(-14 -76 -60)" />
						</g>
						{man ? <path d="M-13-24h26v20h-26Z" fill="#f3c7a2" /> : <path d="M-36-54C-46-112 46-112 36-54 44-22 26-10 0-10S-44-22-36-54Z" fill="#6b3a22" />}
						<ellipse cy="-46" rx="25" ry="30" fill="#f3c7a2" />
						<path d={man ? "M-27-52Q-34-94 4-92 34-92 27-52 24-66 8-68-12-66-27-52Z" : "M-27-58q27-26 54 0-10-34-27-34t-27 34Z"} fill="#6b3a22" />
						<path d="M-26-52q26-8 52 0l-4 13q-10 6-18-3h-8q-8 9-18 3Z" fill="#e3262b" strokeWidth="3" />
						<path d="M-9-29q9 9 18 0" fill="none" strokeWidth="3.5" />
						<path d="M0 44C-20 30-12 14 0 24c12-10 20 6 0 20Z" fill="#ffd21f" strokeWidth="3.5" />
					</g>
				)}
				<g transform="translate(244 322) rotate(-10)">
					<path d={burst(11, 54, 33)} fill="#fff" stroke="#16120f" strokeWidth="4" />
					<text textAnchor="middle" y="8" fontSize="23" fontWeight="800" fill="#e3262b">{t.burst}</text>
				</g>
			</svg>
			{gift.photos[0] ? <div className={s.comicPhoto}><Picture src={gift.photos[0]} kind={0} /></div> : null}
			<div className={s.comicTag}><b>{age === null ? c.issueNoAge : `${t.issue} ${age}`}</b><span>{t.price}</span></div>
			<h1 style={{ fontSize: wide(hero, 158, 18) }}>{hero}</h1>
			<p className={s.comicBox}>{say(r.comic)}</p>
			<p className={s.bubble}>{saying}</p>
			<p className={s.comicFoot}>{say(t.foot)}</p>
		</div>
	);
};

const Film = ({ gift }: { gift: Gift }) => {
	const { c, say, year, cast } = useCover(gift);
	const t = c.covers.film;
	return (
		<div className={s.film}>
			{gift.photos[0] ? (
				<div className={s.filmPhoto}><Picture src={gift.photos[0]} kind={0} /></div>
			) : (
				<svg viewBox="0 0 300 400" aria-hidden="true">
					<defs>
						<linearGradient id="film-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1a2b" /><stop offset=".5" stopColor="#2c4460" /><stop offset=".68" stopColor="#d8794a" /></linearGradient>
						<linearGradient id="film-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd890" stopOpacity=".9" /><stop offset="1" stopColor="#ffd890" stopOpacity="0" /></linearGradient>
					</defs>
					<rect width="300" height="400" fill="url(#film-sky)" />
					{[[40, 60], [88, 104], [236, 52], [264, 128], [190, 84], [128, 44], [24, 148]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 0.9 : 1.5} fill="#fff1d0" />)}
					<g transform="translate(0 -46)">
					<path d="M0 268q90-26 160-8t140-10v200H0Z" fill="#132031" />
					<path d="M112 262v-70l44-32 44 32v70Z" fill="#0a121d" />
					<path d="M102 196l54-42 54 42-7 8-47-36-47 36Z" fill="#050b13" />
					<rect x="142" y="206" width="28" height="56" fill="#ffd890" />
					<path d="M142 262h28l96 184H46Z" fill="url(#film-beam)" />
					<path d="M149 262v-28q-2-13 7-13t7 13v28Z" fill="#050b13" />
					</g>
				</svg>
			)}
			<p className={s.filmIntro}>{say(t.intro)}</p>
			<div className={s.filmText}>
				<p className={s.filmStar}>{gift.to.name}</p>
				<h1 style={{ fontSize: `${fit(gift.title, [[12, 15], [22, 11.5], [36, 9]], 7)}cqw` }}>{gift.title}</h1>
				<p className={s.filmTag}>{say(t.tag)}</p>
				<p className={s.filmCredits}>{[cast.length ? say(t.credits, { names: cast.join(" · ") }) : null, year === null ? null : say(t.season, { year })].filter(Boolean).join(". ")}</p>
			</div>
		</div>
	);
};

const Travel = ({ gift }: { gift: Gift }) => {
	const { c, say, name, year } = useCover(gift);
	const t = c.covers.travel;
	return (
		<div className={s.travel}>
			<p>{year === null ? t.topNoYear : t.top}</p>
			<h1 style={{ fontSize: year === null ? wide(name, 118, 34) : undefined }}>{year ?? name}</h1>
			<div className={s.travelArt}>
				{gift.photos[0] ? <Picture src={gift.photos[0]} kind={0} /> : (
					<svg viewBox="0 0 300 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
						<rect width="300" height="250" fill="#f8d9a0" />
						<circle cx="214" cy="74" r="38" fill="#f0683c" />
						<path d="M0 118 58 52l38 40 46-62 74 88 40-30 44 36v126H0Z" fill="#3f8f8d" />
						<path d="M142 30l-22 30 14-4 10 10 9-9 14 8Z" fill="#fdf3dc" />
						<path d="M0 150q80-34 160-10t140-14v124H0Z" fill="#1f6a68" />
						<path d="M0 188q120-40 300-10v72H0Z" fill="#e9b44c" />
						<path d="M176 250c-52-24 26-34-10-58h14c44 22-22 34 44 58Z" fill="#fdf3dc" />
						<g transform="translate(66 176)">
							<path d="M4 26V10q2-10 14-10h42q8 0 14 12l18 4q8 2 8 10v4H4Z" fill="#d43d2a" />
							<path d="M22 4h16v11H14q2-9 8-11ZM43 4h14q7 2 10 11H43Z" fill="#cfe8e4" />
							<circle cx="24" cy="31" r="9" fill="#1c1a18" /><circle cx="80" cy="31" r="9" fill="#1c1a18" /><circle cx="24" cy="31" r="3.5" fill="#fdf3dc" /><circle cx="80" cy="31" r="3.5" fill="#fdf3dc" />
							<path d="M20-3h44" stroke="#1c1a18" strokeWidth="2" />
							<rect x="24" y="-15" width="24" height="12" rx="2" fill="#8a5a34" /><rect x="50" y="-11" width="13" height="8" rx="1.5" fill="#2a4d7a" />
						</g>
					</svg>
				)}
			</div>
			<h2>{say(year === null ? t.bottomNoYear : t.bottom)}</h2>
			<small>{say(t.small)}</small>
		</div>
	);
};

const Storybook = ({ gift }: { gift: Gift }) => {
	const { c, say, name } = useCover(gift);
	const t = c.covers.storybook;
	return (
		<div className={s.book}>
			<svg viewBox="0 0 300 400" aria-hidden="true">
				<rect width="300" height="400" fill="#bfe0dc" />
				<path d="M0 292q76-40 150-14t150-16v138H0Z" fill="#7fb069" />
				<path d="M0 340q120-34 300-6v66H0Z" fill="#5b8f4d" />
				<Sprig x={36} y={352} height={96} pairs={6} leafSize={24} color="#3f6e3a" />
				<Flower x={256} y={330} size={24} seed={51} petals={7} color="#f0683c" deep="#a83a18" heart="#f8d35a" />
				<Flower x={226} y={356} size={17} seed={52} petals={6} color="#fdf3dc" deep="#d9b98a" heart="#f0a83c" />
				<Flower x={62} y={366} size={18} seed={53} petals={6} color="#e58aa8" deep="#a8456a" heart="#f8d35a" />
				{gift.photos[0] ? null : (
					<g>
						<path d="M196 226C214 180 218 164 222 138" stroke="#6b4a34" strokeWidth="1.6" fill="none" />
						<path d="M222 138c-30-4-40-34-30-54s46-22 56 4-4 48-26 50Z" fill="#e5484d" /><path d="M204 88q6-10 15-11" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".7" />
						<ellipse cx="146" cy="286" rx="52" ry="62" fill="#a4683c" /><ellipse cx="146" cy="294" rx="32" ry="42" fill="#d9a876" />
						<circle cx="110" cy="176" r="16" fill="#a4683c" /><circle cx="182" cy="176" r="16" fill="#a4683c" /><circle cx="110" cy="176" r="8" fill="#d9a876" /><circle cx="182" cy="176" r="8" fill="#d9a876" />
						<circle cx="146" cy="206" r="47" fill="#a4683c" /><ellipse cx="146" cy="222" rx="22" ry="17" fill="#ecc79c" />
						<circle cx="129" cy="200" r="4.5" fill="#2a1a10" /><circle cx="163" cy="200" r="4.5" fill="#2a1a10" /><ellipse cx="146" cy="215" rx="7" ry="5" fill="#2a1a10" />
						<path d="M137 225q9 8 18 0" stroke="#2a1a10" strokeWidth="2.6" fill="none" strokeLinecap="round" />
						<path d="M182 262q26-10 18-40" stroke="#a4683c" strokeWidth="21" strokeLinecap="round" fill="none" /><path d="M106 262q-26 14-26 36" stroke="#a4683c" strokeWidth="21" strokeLinecap="round" fill="none" />
						<ellipse cx="118" cy="344" rx="24" ry="14" fill="#8c5530" /><ellipse cx="176" cy="344" rx="24" ry="14" fill="#8c5530" />
						<path d="M112 246q34 20 68 0l3 13q-36 20-74 0Z" fill="#e9b44c" />
					</g>
				)}
			</svg>
			{gift.photos[0] ? <div className={s.bookPhoto}><Picture src={gift.photos[0]} kind={0} /></div> : null}
			<div className={s.bookTitle}>
				<p>{say(t.top)}</p>
				<h1 style={{ fontSize: wide(name, 130, 24) }}>{name}</h1>
			</div>
			<p className={s.bookBy}>{say(t.by)}</p>
		</div>
	);
};

const COVERS: { [C in Exclude<Cover, "fashion">]: (props: { gift: Gift }) => JSX.Element } = { news: News, sport: Sport, science: Science, comic: Comic, film: Film, travel: Travel, storybook: Storybook };

export const AltCover = ({ gift }: { gift: Gift }) => {
	const View = COVERS[gift.cover as Exclude<Cover, "fashion">] ?? News;
	return <View gift={gift} />;
};

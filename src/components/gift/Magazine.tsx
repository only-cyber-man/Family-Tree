"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Descendant, Gift } from "@/lib/celebrations/types";
import { ageOf, factsFor, formatDate, weekdayOf, yearOf } from "@/lib/celebrations/facts";
import { firstName, fit } from "@/lib/celebrations/render";
import { Bouquet, Picture, Stem } from "./Art";
import { AltCover } from "./Covers";
import { useWords } from "./Words";
import s from "./magazine.module.css";

const Barcode = ({ value }: { value: string }) => {
	let x = 0;
	return (
		<svg viewBox="0 0 120 54" className={s.barcode} aria-hidden="true">
			<rect width="120" height="54" fill="#fffdf6" />
			{Array.from(value.repeat(4)).slice(0, 30).map((digit, i) => {
				const w = 1 + (Number(digit) % 3) * 0.8;
				const at = 7 + x;
				x += w + 1 + (Number(digit) % 2) * 0.9;
				return at < 112 ? <rect key={i} x={at.toFixed(1)} y="6" width={w} height="33" fill="#17130f" /> : null;
			})}
			<text x="60" y="50" textAnchor="middle" fontSize="8.5" letterSpacing="2.4" fill="#17130f">
				{value}
			</text>
		</svg>
	);
};

const Fashion = ({ gift }: { gift: Gift }) => {
	const { c, r, say } = useWords(gift);
	const family = gift.descendants.flat().length;
	const age = ageOf(gift);
	const year = yearOf(gift);
	const photo = gift.photos[0];
	return (
		<div className={`${s.coverPage} ${photo ? s.hasPhoto : ""}`}>
			{photo ? (
				<div className={s.coverPhoto}>
					<Picture src={photo} kind={0} />
				</div>
			) : null}
			<p className={s.coverStrip}>
				<span>{age === null ? c.issueNoAge : say(c.issue, { age })}</span>
				<span>{year === null ? c.sinceNoYear : say(c.since, { year })}</span>
			</p>
			<h1 style={{ fontSize: `${Math.min(38, 113 / r.masthead.length)}cqw` }}>{r.masthead}</h1>
			{photo ? null : <Bouquet className={s.coverArt} />}
			<div className={s.coverLead}>
				<h2>{say(r.coverLead)}</h2>
				<p>{say(r.coverSub)}</p>
			</div>
			<div className={s.coverSide}>
				{family > 1 ? (
					<>
						<h3>{say(c.coverTree, { n: family })}</h3>
						<p>{say(c.coverTreeSub)}</p>
					</>
				) : null}
				<h3>{c.coverSaying}</h3>
				<p>{gift.saying || r.saying}</p>
			</div>
			<p className={s.coverName} style={{ fontSize: `${Math.max(2.9, Math.min(6, 128 / gift.to.name.length))}cqw` }}>
				{gift.to.name}
			</p>
			<Barcode value={(gift.to.birth || gift.date).replace(/-/g, "")} />
		</div>
	);
};

const Profile = ({ gift }: { gift: Gift }) => {
	const { c, r, say } = useWords(gift);
	const born = gift.to.birth
		? say(c.born, { date: formatDate(gift.to.birth, gift.locale, { day: "numeric", month: "long", year: "numeric" }), weekday: c.onWeekday[weekdayOf(gift.to.birth)] })
		: say(c.bornUnknown);
	const [lead, link, end] = r.who;
	const heading = Math.min(13, 156 / (lead.length + 0.62 * link.length), 122 / end.length);
	const first = `${born} ${say(r.profile)}`;
	const second = say(r.profile2);
	// Languages differ in length by half: the picture gives way first, then the type.
	const length = first.length + second.length;
	return (
		<div className={s.profile}>
			<div className={s.profilePhoto} style={{ height: `${38 - Math.min(13, Math.max(0, (length - 400) / 14))}%` }}>
				<Picture src={gift.photos[1]} kind={3} />
			</div>
			<h2 style={{ fontSize: `${heading}cqw` }}>
				<b>{lead}</b> <span>{link}</span>
				<i>{end}</i>
			</h2>
			<div className={s.profileText} style={{ fontSize: `${Math.min(2.95, 2.95 * Math.sqrt(560 / length))}cqw` }}>
				<p>{first}</p>
				<p>{second}</p>
			</div>
		</div>
	);
};

const ARROWS = ["M12 8C2 44 34 66 84 56M70 46l15 10-13 12", "M88 6c14 34-10 62-70 54M32 48L17 60l16 11", "M10 70C22 30 50 16 86 20M72 9l15 11-13 13"];

const Traits = ({ gift }: { gift: Gift }) => {
	const { c } = useWords(gift);
	const traits = gift.traits.filter((t) => t.word).slice(0, 3);
	return (
		<div className={s.traits} data-bare={traits.length === 0 || undefined}>
			<p className={s.kicker}>{c.traits}</p>
			<h2 style={{ fontSize: `${Math.min(21, 112 / firstName(gift.to.name).length)}cqw` }}>{firstName(gift.to.name)}</h2>
			<div className={s.oval}>
				<Picture src={gift.photos[0]} kind={2} />
			</div>
			{traits.map((trait, i) => (
				<div key={i} className={`${s.trait} ${s[`trait${i}`]}`}>
					<h3>{trait.word}</h3>
					<p>{trait.proof}</p>
					<svg viewBox="0 0 100 80" aria-hidden="true">
						<path d={ARROWS[i]} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
					</svg>
				</div>
			))}
			<Stem className={s.traitStem} kind={0} />
		</div>
	);
};

const Gallery = ({ gift }: { gift: Gift }) => {
	const { c, r, say } = useWords(gift);
	const extra = gift.photos.slice(2);
	return (
		<div className={s.gallery}>
			<h2>
				{c.gallery[0]} <i>{c.gallery[1]}</i>
			</h2>
			<div className={s.galleryGrid}>
				{c.captions.map((caption, i) => (
					<figure key={i}>
						<div>
							<Picture src={extra[i]} kind={i} />
						</div>
						{extra[i] ? null : <figcaption>{caption}</figcaption>}
					</figure>
				))}
			</div>
		</div>
	);
};

const Saying = ({ gift }: { gift: Gift }) => {
	const { c, r, say } = useWords(gift);
	const saying = gift.saying || r.saying;
	return (
		<div className={s.saying}>
			<p>{say(c.sayingIntro)}</p>
			<blockquote style={{ fontSize: `${fit(saying, [[14, 23], [26, 18], [46, 13.5], [80, 10]], 7.6)}cqw` }}>{saying}</blockquote>
			<span>{firstName(gift.to.name)}</span>
		</div>
	);
};

const Facts = ({ gift }: { gift: Gift }) => {
	const { c, r, say } = useWords(gift);
	const facts = useMemo(() => factsFor(gift, c), [gift, c]);
	const [open, setOpen] = useState(1);
	const shown = facts[Math.min(open, facts.length - 1)];
	return (
		<div className={s.facts}>
			<h2>
				<b>{facts.length}</b>
				<span>
					{c.facts[0]}
					<i>{c.facts[1]}</i>
				</span>
			</h2>
			<div className={s.factCard} aria-live="polite">
				<strong key={open} style={{ fontSize: `${Math.min(24, 96 / shown.figure.length)}cqw` }}>
					{shown.figure}
				</strong>
				<p>{shown.text}</p>
			</div>
			<div className={s.factButtons}>
				{facts.map((_, i) => (
					<button key={i} type="button" data-inner aria-pressed={i === open} aria-label={`${i + 1}`} onClick={() => setOpen(i)}>
						{i + 1}
					</button>
				))}
			</div>
			<p className={s.factHint}>{c.factsHint}</p>
		</div>
	);
};

/** Rows with x positions: each person sits under their own parent, no overlaps. */
const layoutFamily = (descendants: Descendant[][]) => {
	const rows: { name: string; x: number; from: number }[][] = [];
	let above = [{ x: 200, index: 0 }];
	for (const generation of descendants.slice(0, 3)) {
		if (generation.length === 0) {
			break;
		}
		const people = generation
			.map((p, index) => ({ ...p, index, px: above.find((q) => q.index === p.parent)?.x }))
			.filter((p): p is typeof p & { px: number } => p.px !== undefined)
			.sort((p, q) => p.px - q.px || p.index - q.index)
			.slice(0, 8);
		const slot = Math.min(400 / Math.max(people.length, 1), 128);
		// Centre siblings under their parent, then push right and left to separate.
		const xs = people.map((p) => {
			const siblings = people.filter((q) => q.parent === p.parent);
			return p.px + (siblings.indexOf(p) - (siblings.length - 1) / 2) * slot;
		});
		for (let i = 1; i < xs.length; i++) {
			xs[i] = Math.max(xs[i], xs[i - 1] + slot);
		}
		const over = xs.length ? Math.max(0, xs[xs.length - 1] - (400 - slot / 2)) : 0;
		for (let i = xs.length - 1; i >= 0; i--) {
			xs[i] = Math.min(xs[i] - (i === xs.length - 1 ? over : 0), i === xs.length - 1 ? Infinity : xs[i + 1] - slot);
		}
		const under = xs.length ? Math.max(0, slot / 2 - xs[0]) : 0;
		rows.push(people.map((p, i) => ({ name: p.name, x: xs[i] + under, from: p.px })));
		above = people.map((p, i) => ({ x: xs[i] + under, index: p.index }));
	}
	return rows;
};

const FamilyPage = ({ gift }: { gift: Gift }) => {
	const { c, r, say } = useWords(gift);
	const rows = layoutFamily(gift.descendants);
	const gap = 330 / Math.max(rows.length, 1);
	const yOf = (row: number) => (row < 0 ? 88 : 104 + gap * (row + 0.72));
	return (
		<div className={s.family}>
			<h2 style={{ fontSize: `${fit(c.tree.join(" "), [[20, 10]], 8.4)}cqw` }}>
				{c.tree[0]} <i>{c.tree[1]}</i>
			</h2>
			<svg viewBox="0 0 400 440" role="img" aria-label={[gift.to, ...gift.descendants.flat()].map((p) => p.name).join(", ")}>
				{rows.map((row, r) =>
					row.map((p, i) => {
						const mid = (yOf(r - 1) + yOf(r)) / 2;
						return <path key={`${r}-${i}`} d={`M${p.from} ${yOf(r - 1)}C${p.from} ${mid} ${p.x} ${mid} ${p.x} ${yOf(r)}`} fill="none" stroke="#b5652b" strokeWidth={5 - r * 1.4} strokeLinecap="round" />;
					})
				)}
				<circle cx="200" cy="52" r="46" fill="#2f5d46" />
				<text x="200" y="59" textAnchor="middle" fontSize={Math.min(21, 130 / firstName(gift.to.name).length)} fill="#f5f0e6">
					{firstName(gift.to.name)}
				</text>
				{rows.map((row, r) =>
					row.map((p, i) => {
						const w = Math.min(400 / row.length - 6, 116);
						return (
							<g key={`${r}-${i}`}>
								<rect x={p.x - w / 2} y={yOf(r) - 19} width={w} height="38" rx="19" fill={r % 2 ? "#dce8e0" : "#f3d9c3"} />
								<text x={p.x} y={yOf(r) + 5.5} textAnchor="middle" fontSize={Math.min(16, (w - 12) / Math.max(firstName(p.name).length * 0.58, 1))} fill="#1e2420">
									{firstName(p.name)}
								</text>
							</g>
						);
					})
				)}
			</svg>
			<p>{say(r.tree)}</p>
		</div>
	);
};

const Memory = ({ gift }: { gift: Gift }) => {
	const { c, r, say } = useWords(gift);
	const text = gift.memory || say(r.memory);
	return (
		<div className={s.memory}>
			<div className={s.memoryPhoto}>
				<Picture src={gift.photos[6]} kind={1} />
			</div>
			<h2>{c.memory}</h2>
			<p style={{ fontSize: `${fit(text, [[160, 4.9], [320, 4.1], [500, 3.5]], 3)}cqw` }}>{text}</p>
		</div>
	);
};

const Letter = ({ gift }: { gift: Gift }) => (
	<div className={s.letter}>
		<p className={s.kicker}>{useWords(gift).c.letter}</p>
		<h2 style={{ fontSize: `${fit(gift.title, [[14, 15], [28, 11.6]], 9)}cqw` }}>{gift.title}</h2>
		<p className={s.letterText} style={{ fontSize: `${fit(gift.body, [[120, 6], [220, 4.8], [330, 4.3], [450, 3.9]], 3.3)}cqw` }}>
			{gift.body}
		</p>
		<p className={s.letterSign}>{firstName(gift.from.name)}</p>
		<Stem className={s.letterStem} kind={1} />
	</div>
);

const Coupons = ({ gift }: { gift: Gift }) => {
	const { c, r, say } = useWords(gift);
	return (
		<div className={s.coupons}>
			<p className={s.cut}>{c.coupons}</p>
			{r.coupons.map(([title, small], i) => (
				<div key={i} className={s.coupon}>
					<span>{c.couponTitle}</span>
					<h3>{say(title)}</h3>
					<p>{say(small)}</p>
				</div>
			))}
			<p className={s.couponSmall}>{c.couponSmall}</p>
		</div>
	);
};

const Back = ({ gift }: { gift: Gift }) => {
	const { r, say } = useWords(gift);
	return (
		<div className={s.back}>
			<Bouquet className={s.backArt} />
			<p>{say(r.back)}</p>
			<small>Family Tree</small>
		</div>
	);
};

/** Always an even number of pages, so the back cover closes the last sheet. */
export const magazinePages = (gift: Gift): ReactNode[] => {
	const hasFamily = gift.descendants.flat().length > 0;
	return [
		<Cover key="cover" gift={gift} />,
		<Profile key="profile" gift={gift} />,
		<Traits key="traits" gift={gift} />,
		<Gallery key="gallery" gift={gift} />,
		<Saying key="saying" gift={gift} />,
		<Facts key="facts" gift={gift} />,
		// Nobody below them in the tree: the date page takes the family page's place.
		hasFamily ? <FamilyPage key="family" gift={gift} /> : <DatePage key="family" gift={gift} />,
		<Memory key="memory" gift={gift} />,
		<Letter key="letter" gift={gift} />,
		<Coupons key="coupons" gift={gift} />,
		...(hasFamily ? [<DatePage key="date" gift={gift} />] : [<Stems key="stems" />]),
		<Back key="back" gift={gift} />,
	];
};

const Stems = () => (
	<div className={s.stems}>
		<Stem kind={1} />
		<Stem kind={0} />
		<Stem kind={2} />
	</div>
);

/** The day being celebrated, set large. */
const DatePage = ({ gift }: { gift: Gift }) => (
	<div className={s.dateline}>
		<b>{formatDate(gift.date, gift.locale, { day: "numeric" })}</b>
		<i>{formatDate(gift.date, gift.locale, { month: "long" }).replace(/^./, (x) => x.toUpperCase())}</i>
		<span>{gift.date.slice(0, 4)}</span>
	</div>
);

const Cover = ({ gift }: { gift: Gift }) => (gift.cover === "fashion" ? <Fashion gift={gift} /> : <AltCover gift={gift} />);

export const MagazineCover = ({ gift }: { gift: Gift }) => (
	<div className={s.single}>
		<Cover gift={gift} />
	</div>
);

interface MagazineProps {
	gift: Gift;
	prevLabel: string;
	nextLabel: string;
	pageLabel: (n: number, total: number) => string;
}

/**
 * Wide screens: a bound magazine whose sheets turn around the spine.
 * Phones: one page at a time in a native swipe strip.
 */
export const Magazine = ({ gift, prevLabel, nextLabel, pageLabel }: MagazineProps) => {
	const pages = useMemo(() => magazinePages(gift), [gift]);
	const sheets = Math.ceil(pages.length / 2);
	const [turned, setTurned] = useState(0);
	const [wide, setWide] = useState(true);
	const [page, setPage] = useState(0);
	const strip = useRef<HTMLDivElement>(null);
	/** Page the arrows are heading to; null while the reader swipes on their own. */
	const target = useRef<number | null>(null);
	const touching = useRef(false);
	const settleTimer = useRef<number>();

	useEffect(() => () => window.clearTimeout(settleTimer.current), []);

	/** Once the strip rests, make sure it rests on a page: Safari can stop between two. */
	const settleSoon = useCallback(() => {
		window.clearTimeout(settleTimer.current);
		settleTimer.current = window.setTimeout(() => {
			const el = strip.current;
			if (!el || touching.current) {
				return;
			}
			const left = (target.current ?? Math.round(el.scrollLeft / el.clientWidth)) * el.clientWidth;
			if (Math.abs(el.scrollLeft - left) > 1) {
				el.scrollTo({ left, behavior: "smooth" });
			} else {
				target.current = null;
			}
		}, 140);
	}, []);

	const takeOver = (isTouch: boolean) => {
		target.current = null;
		touching.current = isTouch;
	};
	const release = () => {
		touching.current = false;
		settleSoon();
	};

	useEffect(() => {
		const query = window.matchMedia("(min-width: 820px) and (min-aspect-ratio: 1/1)");
		const update = () => setWide(query.matches);
		update();
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, []);

	const go = useCallback(
		(step: number) => {
			if (wide) {
				setTurned((t) => Math.max(0, Math.min(sheets, t + step)));
			} else {
				const el = strip.current;
				if (!el) {
					return;
				}
				// Count from the page we are heading to, not from a half-finished scroll.
				const from = target.current ?? Math.round(el.scrollLeft / el.clientWidth);
				const next = Math.max(0, Math.min(pages.length - 1, from + step));
				target.current = next;
				setPage(next);
				el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
				settleSoon();
			}
		},
		[wide, sheets, pages.length, settleSoon]
	);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "ArrowRight") {
				go(1);
			} else if (e.key === "ArrowLeft") {
				go(-1);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [go]);

	const atStart = wide ? turned === 0 : page === 0;
	const atEnd = wide ? turned === sheets : page === pages.length - 1;
	const current = wide ? Math.min(pages.length, Math.max(1, turned * 2)) : page + 1;

	return (
		<div className={s.reader}>
			{wide ? (
				<div className={s.book} style={{ transform: `translateX(${turned === 0 ? -25 : turned === sheets ? 25 : 0}%)` }}>
					{Array.from({ length: sheets }, (_, i) => {
						const isTurned = i < turned;
						const near = Math.abs(i - turned) < 3;
						return (
							<div
								key={i}
								className={`${s.leaf} ${isTurned ? s.leafTurned : ""}`}
								style={{ zIndex: isTurned ? i + 1 : sheets * 2 - i }}
								onClick={(e) => {
									if (!(e.target as HTMLElement).closest("[data-inner]")) {
										go(isTurned ? -1 : 1);
									}
								}}
							>
								<div className={s.leafFace} aria-hidden={i !== turned}>
									{near ? pages[i * 2] : null}
								</div>
								<div className={`${s.leafFace} ${s.leafBack}`} aria-hidden={i !== turned - 1}>
									{near ? pages[i * 2 + 1] : null}
								</div>
							</div>
						);
					})}
				</div>
			) : (
				<div
					className={s.strip}
					ref={strip}
					onScroll={(e) => {
						if (target.current === null) {
							setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth));
						}
						settleSoon();
					}}
					onTouchStart={() => takeOver(true)}
					onTouchEnd={release}
					onTouchCancel={release}
					onWheel={() => takeOver(false)}
				>
					{pages.map((p, i) => (
						<div key={i} className={s.stripPage}>
							<div className={s.single}>{p}</div>
						</div>
					))}
				</div>
			)}
			<div className={s.controls}>
				<button type="button" onClick={() => go(-1)} disabled={atStart} aria-label={prevLabel}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
				</button>
				<span>{pageLabel(current, pages.length)}</span>
				<button type="button" onClick={() => go(1)} disabled={atEnd} aria-label={nextLabel}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
				</button>
			</div>
		</div>
	);
};

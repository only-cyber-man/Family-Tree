"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { usePreferences } from "@/i18n/client";
import { formatDate } from "@/lib/celebrations/facts";
import type { Family } from "@/lib/celebrations/family";
import type { Day } from "@/lib/celebrations/holidays";
import { celebrationsFor, COUNTRIES, countryOf, isoDay } from "@/lib/celebrations/plan";
import { fill, type UiWords } from "@/lib/celebrations/words";
import { MePicker } from "./MePicker";
import { useMe } from "./useMe";
import s from "./celebrate.module.css";

interface Props {
	ui: UiWords;
	userId: string;
	trees: { id: string; name: string }[];
	family: Family | null;
	/** "person occasion date" of gifts whose link went out. */
	sent: string[];
	meFromApp?: string;
}

const PREFS = "ft_celebrate";
const today = (): Day => {
	const d = new Date();
	return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
};

export const CelebrateHome = (props: Props) => {
	const { ui, trees, family } = props;
	const router = useRouter();
	const t = ui.home;
	return (
		<main className={s.main}>
			<header className={s.head}>
				<div>
					<h1>{t.title}</h1>
					<p className={s.lead}>{t.lead}</p>
				</div>
				<Link className="btn btn-outline" href="/celebrate/gifts">
					{ui.gifts.title}
				</Link>
			</header>
			{trees.length > 1 && family ? (
				<label className={s.tree}>
					<span>{t.tree}</span>
					<select className="input" value={family.id} onChange={(e) => router.push(`/celebrate?tree=${e.target.value}`)}>
						{trees.map((x) => (
							<option key={x.id} value={x.id}>
								{x.name}
							</option>
						))}
					</select>
				</label>
			) : null}
			{family ? (
				<Upcoming key={family.id} {...props} family={family} />
			) : (
				<div className={s.empty}>
					<p>{t.emptyTree}</p>
					<Link className="btn btn-primary" href="/trees">
						{t.emptyTreeAction}
					</Link>
				</div>
			)}
		</main>
	);
};

const Upcoming = ({ ui, userId, family, sent, meFromApp }: Props & { family: Family }) => {
	const t = ui.home;
	const { locale } = usePreferences();
	const [me, chooseMe] = useMe(family, userId, meFromApp);
	const [prefs, setPrefs] = useState<{ country: string; extended: boolean } | null>(null);
	const [all, setAll] = useState(false);

	// The region comes from the browser, so it is read after the first render.
	useEffect(() => {
		let saved: { country?: string; extended?: boolean } = {};
		try {
			saved = JSON.parse(localStorage.getItem(PREFS) ?? "{}");
		} catch {
			// Defaults below.
		}
		const regional = navigator.languages.find((l) => l.startsWith(locale) && l.includes("-")) ?? navigator.languages.find((l) => l.includes("-"));
		setPrefs({ country: saved.country ?? countryOf(regional ?? locale), extended: saved.extended ?? false });
	}, [locale]);
	const change = (patch: Partial<{ country: string; extended: boolean }>) => {
		if (!prefs) {
			return;
		}
		const next = { ...prefs, ...patch };
		setPrefs(next);
		try {
			localStorage.setItem(PREFS, JSON.stringify(next));
		} catch {
			// Private mode: kept for this visit only.
		}
	};

	const list = useMemo(() => (me && prefs ? celebrationsFor(me, family.people, family.links, today(), prefs) : []), [me, prefs, family]);
	const countries = useMemo(() => {
		const names = new Intl.DisplayNames([locale, "en"], { type: "region" });
		const codes = prefs && !COUNTRIES.includes(prefs.country) ? [...COUNTRIES, prefs.country] : COUNTRIES;
		return codes.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, locale));
	}, [locale, prefs]);

	if (me === undefined || !prefs) {
		return null;
	}
	if (me === null) {
		return <MePicker family={family} me={me} ui={ui} onChoose={chooseMe} />;
	}
	const isSent = new Set(sent);
	const linked = family.people.some((p) => p.id === me && p.user === userId);
	const shown = all ? list : list.slice(0, 8);
	return (
		<>
			{list.length === 0 ? (
				<div className={s.empty}>
					<p>{t.emptyPeople}</p>
					<Link className="btn btn-outline" href={`/trees/${family.id}`}>
						{family.name}
					</Link>
				</div>
			) : (
				<ol className={s.list}>
					{shown.map((c) => {
						const date = isoDay(c.date);
						const done = isSent.has(`${c.personId} ${c.occasion} ${date}`);
						const query = new URLSearchParams({ tree: family.id, person: c.personId, occasion: c.occasion, date, me });
						return (
							<li key={`${c.personId}-${c.occasion}`} className={c.daysUntil <= 1 ? s.soon : undefined}>
								<div className={s.when}>
									<b>{formatDate(date, locale, { day: "numeric" })}</b>
									<span>{formatDate(date, locale, { month: "short" })}</span>
								</div>
								<div className={s.who}>
									<h2>{c.name}</h2>
									<p>
										{ui.occasions[c.occasion]}
										{c.turns !== null ? ` · ${fill(ui.turns, { age: c.turns })}` : ""}
									</p>
									<p>
										{ui.relations[c.relation]} · {c.daysUntil === 0 ? ui.today : c.daysUntil === 1 ? ui.tomorrow : fill(ui.inDays, { n: c.daysUntil })}
									</p>
								</div>
								<div className={s.act}>
									{done ? <span className="badge badge-owner">{t.sent}</span> : null}
									<Link className={`btn ${done ? "btn-outline" : "btn-primary"}`} href={`/celebrate/new?${query}`}>
										{t.make}
									</Link>
								</div>
							</li>
						);
					})}
				</ol>
			)}
			{!all && list.length > shown.length ? (
				<button type="button" className="btn btn-outline" onClick={() => setAll(true)}>
					{t.more}
				</button>
			) : null}
			<div className={s.settings}>
				<label>
					<span>{t.country}</span>
					<select className="input" value={prefs.country} onChange={(e) => change({ country: e.target.value })}>
						{countries.map((x) => (
							<option key={x.code} value={x.code}>
								{x.name}
							</option>
						))}
					</select>
				</label>
				<label className={s.switch}>
					<input type="checkbox" checked={prefs.extended} onChange={(e) => change({ extended: e.target.checked })} />
					<span>{t.extended}</span>
				</label>
				{linked ? null : <MePicker family={family} me={me} ui={ui} onChoose={chooseMe} />}
			</div>
		</>
	);
};

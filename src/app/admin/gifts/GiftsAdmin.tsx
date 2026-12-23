"use client";

import { useEffect, useMemo, useState } from "react";
import { pb } from "@/lib";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/config";
import { Dialog } from "@/components/Dialog";
import { ANSWERS, breakdown, reportOf, type GiftRow } from "@/lib/celebrations/report";
import { loadTexts, type FiledText } from "@/lib/celebrations/render";
import { readSettings, writeSetting, type GiftSettings } from "@/lib/celebrations/store";
import { OCCASIONS, RELATIONS, type Occasion, type Relation } from "@/lib/celebrations/plan";
import { TONES, type Tone } from "@/lib/celebrations/types";
import s from "./gifts.module.css";

const label = (v: string) => v.replace(/_f$/, " (she)").replace(/_m$/, " (he)").replace(/_/g, " ").replace(/^./, (x) => x.toUpperCase());
const percent = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");
const money = (n: number | null) => (n === null ? "–" : `$${n.toFixed(2)}`);
const answer = (v: string) => (v === "" ? "–" : v === "skipped" ? "Skipped" : `$${v}`);
const PAGE = 50;

const Bars = ({ title, rows }: { title: string; rows: { value: string; sent: number; opened: number }[] }) => {
	const max = Math.max(1, ...rows.map((r) => r.sent));
	return (
		<section>
			<h3>{title}</h3>
			{rows.length === 0 ? (
				<p className={s.none}>Nothing sent yet</p>
			) : (
				<table className={s.bars}>
					<tbody>
						{rows.slice(0, 12).map((r) => (
							<tr key={r.value}>
								<th scope="row">{label(r.value)}</th>
								<td>
									<i style={{ width: `${(r.sent / max) * 100}%` }} />
								</td>
								<td title={`${r.opened} opened`}>{r.sent}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
		</section>
	);
};

export const GiftsAdmin = ({ rows, settings: first, error }: { rows: GiftRow[]; settings: GiftSettings; error: string | null }) => {
	const [settings, setSettings] = useState(first);
	const [failed, setFailed] = useState<string | null>(null);
	const [confirming, setConfirming] = useState(false);
	const [testers, setTesters] = useState(first.testers.join(", "));
	const [shown, setShown] = useState(PAGE);
	const report = useMemo(() => reportOf(rows), [rows]);

	const write = async (key: string, value: string | null) => {
		setFailed(null);
		try {
			await writeSetting(pb, settings, key, value);
			setSettings(await readSettings(pb));
		} catch (e: any) {
			setFailed(e?.message ?? "The change was not saved.");
		}
	};

	return (
		<main className={s.main}>
			{error ? (
				<div className="alert" role="alert">
					<span>Could not load the statistics: {error}. The collections are described in pocketbase/README.md.</span>
				</div>
			) : null}
			{failed ? (
				<div className="alert" role="alert">
					<span>{failed}</span>
				</div>
			) : null}

			<section className={s.launch}>
				<div>
					<h2>{settings.open ? "Gifts are open to everyone" : "Gifts are open only to you and the testers"}</h2>
					<p>
						{settings.open
							? "The web shows the Celebrate link, and the apps send the reminders."
							: "Everyone else sees no link and gets the old birthday reminders."}
					</p>
				</div>
				<button type="button" className={`btn ${settings.open ? "btn-danger-outline" : "btn-primary"}`} onClick={() => setConfirming(true)}>
					{settings.open ? "Close" : "Open to everyone"}
				</button>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						write("testers", testers.trim() || null);
					}}
				>
					<label>
						Testers, as account ids
						<input className="input" value={testers} onChange={(e) => setTesters(e.target.value)} />
					</label>
					<button type="submit" className="btn btn-outline">
						Save testers
					</button>
				</form>
			</section>

			<dl className={s.figures}>
				{[
					["Sent", report.sent, `${report.made} made`],
					["Opened", report.opened, percent(report.opened, report.sent)],
					["Senders", report.people, report.people ? `${(report.sent / report.people).toFixed(1)} gifts each` : "–"],
					["Would pay, per person", money(report.averageByPerson), `${money(report.average)} per gift`],
				].map(([name, value, note]) => (
					<div key={name}>
						<dt>{name}</dt>
						<dd>{value}</dd>
						<span>{note}</span>
					</div>
				))}
			</dl>

			<section>
				<h2>How much would you pay?</h2>
				<table className={s.table}>
					<thead>
						<tr>
							<th scope="col" />
							{ANSWERS.map((a) => (
								<th key={a} scope="col">
									{answer(a)}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						<tr>
							<th scope="row">All answers</th>
							{ANSWERS.map((a) => (
								<td key={a}>{report.answers[a]}</td>
							))}
						</tr>
						<tr>
							<th scope="row">Each person once</th>
							{ANSWERS.map((a) => (
								<td key={a}>{report.answersByPerson[a]}</td>
							))}
						</tr>
					</tbody>
				</table>
				<p className={s.note}>Each person counts once with their latest dollar answer. Skipped only counts if they never gave one.</p>
			</section>

			<section>
				<h2>What people choose</h2>
				<div className={s.grid}>
					<Bars title="Occasion" rows={breakdown(rows, "occasion")} />
					<Bars title="Relation" rows={breakdown(rows, "relation")} />
					<Bars title="Tone" rows={breakdown(rows, "tone")} />
					<Bars title="Card or magazine" rows={breakdown(rows, "format")} />
					<Bars title="Design" rows={breakdown(rows, "design")} />
					<Bars title="Opening" rows={breakdown(rows, "opening")} />
					<Bars title="Language" rows={breakdown(rows, "language")} />
				</div>
			</section>

			<section>
				<h2>Records</h2>
				<div className={s.scroll}>
					<table className={s.table}>
						<thead>
							<tr>
								{["Date", "Account", "Occasion", "Relation", "Tone", "Design", "Language", "Text", "Photos", "Sent", "Opened", "Answer"].map((h) => (
									<th key={h} scope="col">
										{h}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{rows.slice(0, shown).map((r) => (
								<tr key={r.id}>
									<td>{r.created.slice(0, 16)}</td>
									<td>{r.email}</td>
									<td>{label(r.occasion)}</td>
									<td>{label(r.relation)}</td>
									<td>{label(r.tone)}</td>
									<td>
										{label(r.format)}, {r.design}
									</td>
									<td>{r.language}</td>
									<td>{r.edited ? "Edited" : "As written"}</td>
									<td>{r.photos}</td>
									<td>{r.sent ? "Yes" : "No"}</td>
									<td>{r.opened ? r.opened.slice(0, 16) : "No"}</td>
									<td>{answer(r.price)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				{rows.length === 0 ? <p className={s.none}>No gifts yet.</p> : null}
				{rows.length > shown ? (
					<button type="button" className="btn btn-outline" onClick={() => setShown((n) => n + PAGE)}>
						Show more ({rows.length - shown} left)
					</button>
				) : null}
			</section>

			<Texts rows={rows} settings={settings} onToggle={write} />

			{confirming ? (
				<Dialog
					title={settings.open ? "Close gifts?" : "Open gifts to everyone?"}
					subtitle={
						settings.open
							? "Only you and the testers can make new gifts. Links that were already sent keep working."
							: "Every account can make gifts from now on, on the web and in the apps that have them."
					}
					role="alertdialog"
					onClose={() => setConfirming(false)}
				>
					<div className="dialog-actions">
						<button type="button" className="btn btn-outline" onClick={() => setConfirming(false)}>
							Cancel
						</button>
						<button
							type="button"
							className="btn btn-primary"
							onClick={() => {
								write("open", settings.open ? "0" : "1");
								setConfirming(false);
							}}
						>
							{settings.open ? "Close" : "Open to everyone"}
						</button>
					</div>
				</Dialog>
			) : null}
		</main>
	);
};

const Texts = ({ rows, settings, onToggle }: { rows: GiftRow[]; settings: GiftSettings; onToggle: (key: string, value: string | null) => Promise<void> }) => {
	const [locale, setLocale] = useState<Locale>("en");
	const [relation, setRelation] = useState<Relation>("mother");
	const [occasion, setOccasion] = useState<Occasion>("birthday");
	const [set, setSet] = useState<Record<Tone, FiledText[]> | null>(null);
	const [busy, setBusy] = useState<string | null>(null);
	const usage = useMemo(() => new Map(breakdown(rows, "text").map((x) => [x.value, x])), [rows]);
	const best = useMemo(() => Array.from(usage.values()).slice(0, 10), [usage]);
	const off = new Set(settings.off);

	useEffect(() => {
		let current = true;
		loadTexts(locale, relation, occasion, "female")
			.then((x) => current && setSet(x))
			.catch(() => current && setSet(null));
		return () => {
			current = false;
		};
	}, [locale, relation, occasion]);

	const show = (key: string) => {
		const [l, file] = key.split("/");
		const [r, o] = file.split(".");
		setLocale(l as Locale);
		setRelation(r as Relation);
		setOccasion(o as Occasion);
	};

	return (
		<section>
			<h2>Texts</h2>
			{best.length ? (
				<>
					<h3>Most used</h3>
					<ol className={s.best}>
						{best.map((b) => (
							<li key={b.value}>
								<button type="button" onClick={() => show(b.value)}>
									{b.value}
								</button>
								<span>
									{b.sent} sent, {percent(b.opened, b.sent)} opened, {percent(b.edited, b.sent)} edited
								</span>
							</li>
						))}
					</ol>
				</>
			) : null}
			<div className={s.pickers}>
				<select className="input" aria-label="Language" value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
					{LOCALES.map((l) => (
						<option key={l} value={l}>
							{LOCALE_NAMES[l]}
						</option>
					))}
				</select>
				<select className="input" aria-label="Relation" value={relation} onChange={(e) => setRelation(e.target.value as Relation)}>
					{RELATIONS.map((r) => (
						<option key={r} value={r}>
							{label(r)}
						</option>
					))}
				</select>
				<select className="input" aria-label="Occasion" value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion)}>
					{OCCASIONS.map((o) => (
						<option key={o} value={o}>
							{label(o)}
						</option>
					))}
				</select>
			</div>
			{set ? (
				TONES.map((tone) => (
					<div key={tone}>
						<h3>{label(tone)}</h3>
						<ul className={s.texts} lang={locale}>
							{set[tone].map((t) => {
								const isOff = off.has(t.key);
								const used = usage.get(t.key);
								return (
									<li key={t.key} data-off={isOff || undefined}>
										<div>
											<b>{t.title}</b>
											<p>{t.body}</p>
											<small lang="en">{used ? `${used.sent} sent, ${used.opened} opened, ${used.edited} edited` : "Not sent yet"}</small>
										</div>
										<button
											type="button"
											lang="en"
											role="switch"
											aria-checked={!isOff}
											aria-label={`Offer “${t.title}”`}
											className={s.toggle}
											disabled={busy !== null}
											onClick={async () => {
												setBusy(t.key);
												await onToggle(`off:${t.key}`, isOff ? null : "1");
												setBusy(null);
											}}
										>
											<i />
										</button>
									</li>
								);
							})}
						</ul>
					</div>
				))
			) : (
				<p className={s.none}>There are no texts for this relation on this occasion.</p>
			)}
		</section>
	);
};

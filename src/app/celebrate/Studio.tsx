"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/config";
import { usePreferences } from "@/i18n/client";
import { Dialog } from "@/components/Dialog";
import { Card } from "@/components/gift/Card";
import { CardFront } from "@/components/gift/CardFronts";
import { GiftView } from "@/components/gift/GiftView";
import { MagazineCover } from "@/components/gift/Magazine";
import { WordsProvider } from "@/components/gift/Words";
import { coverFor, DESIGN_FOR, firstName, loadTexts, openingFor, WRAP_FOR, type FiledText } from "@/lib/celebrations/render";
import { newGiftId, type GiftDraft } from "@/lib/celebrations/store";
import { COVERS, DESIGNS, OPENINGS, TONES, WRAPS, type Cover, type Design, type Format, type Gift, type Opening, type Tone, type Trait, type Wrap } from "@/lib/celebrations/types";
import { fill, loadWords, type GiftWords, type UiWords } from "@/lib/celebrations/words";
import { MAX_PHOTOS, readPhoto, type Photo } from "./photo";
import { ShareDialog, type Saved } from "./ShareDialog";
import s from "./studio.module.css";

/** What the tree already knows about the gift. */
export type Basis = Pick<Gift, "occasion" | "relation" | "date" | "to" | "from" | "descendants"> & { tree: string; person: string };

export interface StudioProps {
	basis: Basis;
	ui: UiWords;
	/** Keys of texts the admin switched off. */
	off: string[];
	tone?: Tone;
	save: (draft: GiftDraft) => Promise<Saved>;
}

type Library = { words: GiftWords; texts: Record<Tone, FiledText[]> };
const NO_TRAITS: Trait[] = [0, 1, 2].map(() => ({ word: "", proof: "" }));

export const Studio = ({ basis, ui, off, tone: firstTone = "tender", save }: StudioProps) => {
	const t = ui.studio;
	const { locale: uiLocale } = usePreferences();
	const [locale, setLocale] = useState<Locale>(uiLocale);
	const [library, setLibrary] = useState<Library | null>(null);
	const [loadFailed, setLoadFailed] = useState(false);

	const [format, setFormat] = useState<Format>("magazine");
	const [tone, setTone] = useState<Tone>(firstTone);
	const [variant, setVariant] = useState(0);
	const [edited, setEdited] = useState<{ title?: string; body?: string }>({});
	// Empty until picked by hand: then the look follows the tone and the person.
	const [picked, setPicked] = useState<{ design?: Design; cover?: Cover; opening?: Opening; wrap?: Wrap }>({});
	const [traits, setTraits] = useState(NO_TRAITS);
	const [saying, setSaying] = useState("");
	const [memory, setMemory] = useState("");
	const [photos, setPhotos] = useState<Photo[]>([]);
	const [photoError, setPhotoError] = useState(false);
	const [hidden, setHidden] = useState(false);
	const [preview, setPreview] = useState(false);
	/** A change that would overwrite the sender's own words, waiting for a yes. */
	const [pending, setPending] = useState<(() => void) | null>(null);
	const [sending, setSending] = useState(false);
	const [sendFailed, setSendFailed] = useState(false);
	const [saved, setSaved] = useState<Saved | null>(null);
	const draftId = useRef<string | null>(null);

	useEffect(() => {
		let current = true;
		setLoadFailed(false);
		Promise.all([loadWords(locale, basis.relation), loadTexts(locale, basis.relation, basis.occasion, basis.from.gender)])
			.then(([words, texts]) => current && setLibrary({ words, texts }))
			.catch(() => current && setLoadFailed(true));
		return () => {
			current = false;
		};
	}, [locale, basis]);

	const texts = useMemo(() => {
		if (!library) {
			return null;
		}
		const isOff = new Set(off);
		const kept = Object.fromEntries(TONES.map((x) => [x, library.texts[x].filter((y) => !isOff.has(y.key))])) as Library["texts"];
		// Everything switched off by mistake is worse than an unwanted text.
		return TONES.some((x) => kept[x].length > 0) ? kept : library.texts;
	}, [library, off]);

	const gift: Gift | null = useMemo(() => {
		if (!texts) {
			return null;
		}
		const list = texts[tone].length ? texts[tone] : texts[TONES.find((x) => texts[x].length > 0) ?? "tender"];
		const text = list[variant % list.length];
		return {
			format,
			design: picked.design ?? DESIGN_FOR[tone],
			wrap: picked.wrap ?? WRAP_FOR[tone],
			cover: picked.cover ?? coverFor(basis.relation, tone),
			opening: picked.opening ?? openingFor(basis.occasion, basis.relation, tone),
			locale,
			occasion: basis.occasion,
			relation: basis.relation,
			date: basis.date,
			to: hidden ? { ...basis.to, birth: "" } : basis.to,
			from: { ...basis.from, name: firstName(basis.from.name) },
			descendants: hidden ? [] : basis.descendants,
			title: edited.title ?? text.title,
			body: edited.body ?? text.body,
			traits: traits.map((x) => ({ word: x.word.trim(), proof: x.proof.trim() })).filter((x) => x.word),
			saying: saying.trim(),
			memory: memory.trim(),
			photos: photos.map((p) => p.url),
		};
	}, [texts, tone, variant, format, picked, basis, locale, hidden, edited, traits, saying, memory, photos]);

	if (!gift || !texts || !library) {
		return (
			<div className={s.loading} role="status">
				{loadFailed ? (
					<>
						<p>{ui.recipient.errorBody}</p>
						<button type="button" className="btn btn-outline" onClick={() => window.location.reload()}>
							{ui.recipient.retry}
						</button>
					</>
				) : (
					<span className="spinner" />
				)}
			</div>
		);
	}

	const list = texts[tone].length ? texts[tone] : texts[TONES.find((x) => texts[x].length > 0) ?? "tender"];
	const isEdited = edited.title !== undefined || edited.body !== undefined;
	/** Runs now, or asks first when it would throw away what they wrote. */
	const replaceText = (change: () => void) => {
		const run = () => {
			setEdited({});
			change();
		};
		if (isEdited) {
			setPending(() => run);
		} else {
			run();
		}
	};
	const pick = (patch: typeof picked) => setPicked((p) => ({ ...p, ...patch }));
	const setTrait = (i: number, patch: Partial<Trait>) => setTraits((list) => list.map((x, j) => (j === i ? { ...x, ...patch } : x)));

	const addPhotos = async (files: FileList | null) => {
		setPhotoError(false);
		const results = await Promise.allSettled(Array.from(files ?? []).slice(0, MAX_PHOTOS - photos.length).map(readPhoto));
		const good = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
		setPhotoError(good.length < results.length);
		setPhotos((p) => [...p, ...good].slice(0, MAX_PHOTOS));
	};

	const send = async () => {
		setSending(true);
		setSendFailed(false);
		// The same id until it works: a retry never makes a second gift.
		draftId.current ??= newGiftId();
		try {
			const { photos: _urls, ...content } = gift;
			setSaved(
				await save({
					id: draftId.current,
					gift: { ...content, photos: [] },
					photos: photos.map((p) => p.blob),
					tree: basis.tree,
					person: basis.person,
					tone,
					text: list[variant % list.length].key,
					edited: isEdited,
				})
			);
			draftId.current = null;
		} catch {
			setSendFailed(true);
		} finally {
			setSending(false);
		}
	};

	if (preview) {
		return (
			<WordsProvider words={library.words} gift={gift}>
				<div className={s.preview}>
					<GiftView gift={gift} />
					<button type="button" className={s.exit} lang={uiLocale} onClick={() => setPreview(false)}>
						{t.back}
					</button>
				</div>
			</WordsProvider>
		);
	}

	const name = firstName(gift.to.name);
	const { c } = library.words;
	return (
		<div className={s.page}>
			<div className={s.layout}>
				<div className={s.stage}>
					<WordsProvider words={library.words} gift={gift}>
						<div className={format === "card" ? s.stageCard : s.stageMagazine}>
							{format === "card" ? <Card key={gift.design} gift={gift} openLabel={c.openCard} closeLabel={c.closeCard} /> : <MagazineCover gift={gift} />}
						</div>
					</WordsProvider>
					<p>{format === "card" ? t.tapCard : t.inside}</p>
				</div>

				<form className={s.form} onSubmit={(e) => e.preventDefault()}>
					<header>
						<h1>{fill(t.heading, { name })}</h1>
						<p>
							{ui.occasions[gift.occasion]} · {t.intro}
						</p>
					</header>

					<fieldset>
						<legend>{t.format}</legend>
						<div className={s.formats}>
							<button type="button" aria-pressed={format === "magazine"} onClick={() => setFormat("magazine")}>
								<b>{t.magazine}</b>
								<span>{t.magazineSub}</span>
							</button>
							<button type="button" aria-pressed={format === "card"} onClick={() => setFormat("card")}>
								<b>{t.card}</b>
								<span>{t.cardSub}</span>
							</button>
						</div>
					</fieldset>

					<fieldset>
						<legend>{t.words}</legend>
						<div className={s.tones}>
							{TONES.filter((x) => texts[x].length > 0).map((x) => (
								<button
									key={x}
									type="button"
									aria-pressed={tone === x}
									onClick={() =>
										x !== tone &&
										replaceText(() => {
											setTone(x);
											setVariant(0);
										})
									}
								>
									{t.tones[x]}
								</button>
							))}
						</div>
						<label className="field">
							<span className="field-label">{t.title}</span>
							<input className="input" maxLength={70} value={gift.title} onChange={(e) => setEdited((x) => ({ ...x, title: e.target.value }))} />
						</label>
						<label className="field">
							<span className="field-label">{t.body}</span>
							<textarea className={`input ${s.area}`} rows={6} maxLength={600} value={gift.body} onChange={(e) => setEdited((x) => ({ ...x, body: e.target.value }))} />
						</label>
						<div className={s.wordTools}>
							{list.length > 1 ? (
								<button type="button" className="btn btn-outline btn-sm" onClick={() => replaceText(() => setVariant((v) => (v + 1) % list.length))}>
									{fill(t.another, { n: (variant % list.length) + 1, total: list.length })}
								</button>
							) : null}
							<label>
								<span>{t.language}</span>
								<select
									className="input"
									value={locale}
									onChange={(e) => {
										const next = e.target.value as Locale;
										replaceText(() => setLocale(next));
									}}
								>
									{LOCALES.map((l) => (
										<option key={l} value={l} lang={l}>
											{LOCALE_NAMES[l]}
										</option>
									))}
								</select>
							</label>
						</div>
					</fieldset>

					<fieldset>
						<legend>{t.personal}</legend>
						<label className="field">
							<span className="field-label">
								{t.memory} <span className="field-optional">{t.optional}</span>
							</span>
							<textarea className={`input ${s.area}`} rows={4} maxLength={500} value={memory} onChange={(e) => setMemory(e.target.value)} />
							<span className="field-hint">{t.memoryHint}</span>
						</label>
						{format === "magazine" ? (
							<>
								<label className="field">
									<span className="field-label">
										{t.saying} <span className="field-optional">{t.optional}</span>
									</span>
									<input className="input" maxLength={90} placeholder={library.words.r.saying} value={saying} onChange={(e) => setSaying(e.target.value)} />
								</label>
								<div className={s.traits} role="group" aria-label={t.traits}>
									<span className="field-label">
										{t.traits} <span className="field-optional">{t.optional}</span>
									</span>
									{traits.map((trait, i) => (
										<div key={i}>
											<input className="input" maxLength={18} aria-label={fill(t.traitWord, { n: i + 1 })} placeholder={t.wordExample[i]} value={trait.word} onChange={(e) => setTrait(i, { word: e.target.value })} />
											<input className="input" maxLength={70} aria-label={fill(t.traitProof, { n: i + 1 })} placeholder={t.proofExample[i]} value={trait.proof} onChange={(e) => setTrait(i, { proof: e.target.value })} />
										</div>
									))}
								</div>
								<div className="field">
									<span className="field-label">
										{t.photos} <span className="field-optional">{fill(t.photoCount, { n: photos.length, total: MAX_PHOTOS })}</span>
									</span>
									<div className={s.photos}>
										{photos.map((p, i) => (
											<button
												key={p.url}
												type="button"
												aria-label={fill(t.removePhoto, { n: i + 1 })}
												style={{ backgroundImage: `url(${p.url})` }}
												onClick={() => setPhotos((x) => x.filter((y) => y !== p))}
											>
												<span aria-hidden="true">×</span>
											</button>
										))}
										{photos.length < MAX_PHOTOS ? (
											<label>
												<input
													type="file"
													accept="image/*"
													multiple
													className="sr-only"
													onChange={(e) => {
														addPhotos(e.target.files);
														e.target.value = "";
													}}
												/>
												{t.addPhotos}
											</label>
										) : null}
									</div>
									<span className="field-hint">{t.photoHint}</span>
									{photoError ? (
										<span className="field-error" role="alert">
											{t.photoError}
										</span>
									) : null}
								</div>
							</>
						) : null}
						{basis.to.birth || basis.descendants.length > 0 ? (
							<label className={s.check}>
								<input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
								<span>
									{t.private}
									<small>{t.privateHint}</small>
								</span>
							</label>
						) : null}
					</fieldset>

					<fieldset>
						<legend>{format === "card" ? t.design : t.cover}</legend>
						<WordsProvider words={library.words} gift={gift}>
							{format === "card" ? (
								<div className={s.designs}>
									{DESIGNS.map((d) => (
										<button key={d} type="button" aria-pressed={gift.design === d} aria-label={t.designs[d]} onClick={() => pick({ design: d })}>
											<div className={s.thumb} aria-hidden="true">
												<CardFront gift={{ ...gift, design: d }} />
											</div>
											<span lang={uiLocale}>{t.designs[d]}</span>
										</button>
									))}
								</div>
							) : (
								<div className={s.covers}>
									{COVERS.map((x) => (
										<button key={x} type="button" aria-pressed={gift.cover === x} aria-label={t.covers[x]} onClick={() => pick({ cover: x })}>
											<div className={s.coverThumb} aria-hidden="true">
												<MagazineCover gift={{ ...gift, cover: x }} />
											</div>
											<span lang={uiLocale}>{t.covers[x]}</span>
										</button>
									))}
								</div>
							)}
						</WordsProvider>
					</fieldset>

					<fieldset>
						<legend>{t.opening}</legend>
						<div className={s.tones}>
							{OPENINGS.map((o) => (
								<button key={o} type="button" aria-pressed={gift.opening === o} onClick={() => pick({ opening: o })}>
									{t.openings[o]}
								</button>
							))}
						</div>
					</fieldset>

					<fieldset>
						<legend>{t.colours}</legend>
						<div className={s.wraps}>
							{WRAPS.map((w) => (
								<button key={w} type="button" aria-pressed={gift.wrap === w} onClick={() => pick({ wrap: w })}>
									<i className={s[w]} aria-hidden="true" />
									{t.wraps[w]}
								</button>
							))}
						</div>
					</fieldset>

					<div className={s.actions}>
						{sendFailed ? (
							<p className="field-error" role="alert">
								{t.sendError}
							</p>
						) : null}
						<button type="button" className="btn btn-outline btn-lg" onClick={() => setPreview(true)}>
							{t.preview}
						</button>
						<button type="button" className="btn btn-primary btn-lg" onClick={send} disabled={sending}>
							{sending ? <span className="spinner" /> : null}
							{sending ? t.sending : t.send}
						</button>
					</div>
				</form>
			</div>

			{pending ? (
				<Dialog title={t.replaceTitle} subtitle={t.replaceBody} role="alertdialog" onClose={() => setPending(null)}>
					<div className="dialog-actions">
						<button type="button" className="btn btn-outline" onClick={() => setPending(null)}>
							{t.keep}
						</button>
						<button
							type="button"
							className="btn btn-primary"
							onClick={() => {
								pending();
								setPending(null);
							}}
						>
							{t.replace}
						</button>
					</div>
				</Dialog>
			) : null}
			{saved ? <ShareDialog saved={saved} name={name} ui={ui} onClose={() => setSaved(null)} /> : null}
		</div>
	);
};

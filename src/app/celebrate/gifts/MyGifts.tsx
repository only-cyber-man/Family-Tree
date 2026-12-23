"use client";

import Link from "next/link";
import { useState } from "react";
import { pb } from "@/lib";
import { usePreferences } from "@/i18n/client";
import { Dialog } from "@/components/Dialog";
import { useToast } from "@/components/Toast";
import { formatDate } from "@/lib/celebrations/facts";
import { deleteGift, giftPath, markSent, type MyGift } from "@/lib/celebrations/store";
import { fill, type UiWords } from "@/lib/celebrations/words";
import { useT } from "@/i18n/client";
import s from "../celebrate.module.css";

export const MyGifts = ({ ui, gifts: first }: { ui: UiWords; gifts: MyGift[] | null }) => {
	const t = ui.gifts;
	const { locale } = usePreferences();
	const cancel = useT().common.cancel;
	const toast = useToast();
	const [gifts, setGifts] = useState(first ?? []);
	const [asking, setAsking] = useState<MyGift | null>(null);
	const [busy, setBusy] = useState(false);

	const copy = async (gift: MyGift) => {
		try {
			await navigator.clipboard.writeText(`${window.location.origin}${giftPath(gift.token)}`);
			toast(ui.share.copied);
			if (!gift.sent) {
				markSent(pb, gift.id).catch(() => undefined);
			}
		} catch {
			toast(ui.recipient.errorBody);
		}
	};
	const remove = async () => {
		if (!asking) {
			return;
		}
		setBusy(true);
		try {
			await deleteGift(pb, asking.id);
			setGifts((list) => list.filter((g) => g.id !== asking.id));
			setAsking(null);
			toast(t.deleted);
		} catch {
			toast(ui.recipient.errorBody);
		} finally {
			setBusy(false);
		}
	};

	return (
		<main className={s.main}>
			<header className={s.head}>
				<div>
					<h1>{t.title}</h1>
					<p className={s.lead}>{t.lead}</p>
				</div>
				<Link className="btn btn-outline" href="/celebrate">
					{ui.home.title}
				</Link>
			</header>
			{first === null ? (
				<div className="alert" role="alert">
					<span>{ui.recipient.errorBody}</span>
				</div>
			) : gifts.length === 0 ? (
				<div className={s.empty}>
					<p>{t.empty}</p>
					<Link className="btn btn-primary" href="/celebrate">
						{ui.home.make}
					</Link>
				</div>
			) : (
				<ol className={s.list}>
					{gifts.map((g) => (
						<li key={g.id}>
							<div className={s.when}>
								<b>{formatDate(g.date, locale, { day: "numeric" })}</b>
								<span>{formatDate(g.date, locale, { month: "short" })}</span>
							</div>
							<div className={s.who}>
								<h2>{g.name}</h2>
								<p>
									{ui.occasions[g.occasion]} · {g.format === "card" ? ui.studio.card : ui.studio.magazine}
								</p>
								<p>
									{g.opened ? t.opened : t.notOpened} · {fill(t.until, { date: formatDate(g.expires.slice(0, 10), locale, { day: "numeric", month: "long", year: "numeric" }) })}
								</p>
							</div>
							<div className={s.act}>
								<a className="btn btn-outline btn-sm" href={giftPath(g.token)}>
									{t.open}
								</a>
								<button type="button" className="btn btn-outline btn-sm" onClick={() => copy(g)}>
									{t.copy}
								</button>
								<button type="button" className="btn btn-danger-outline btn-sm" onClick={() => setAsking(g)}>
									{t.delete}
								</button>
							</div>
						</li>
					))}
				</ol>
			)}
			{asking ? (
				<Dialog title={t.deleteTitle} subtitle={t.deleteBody} role="alertdialog" onClose={() => setAsking(null)}>
					<div className="dialog-actions">
						<button type="button" className="btn btn-outline" onClick={() => setAsking(null)}>
							{cancel}
						</button>
						<button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>
							{busy ? <span className="spinner" /> : null}
							{t.delete}
						</button>
					</div>
				</Dialog>
			) : null}
		</main>
	);
};

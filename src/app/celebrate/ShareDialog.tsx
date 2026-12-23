"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { PRICES, type PriceAnswer } from "@/lib/celebrations/store";
import { fill, type UiWords } from "@/lib/celebrations/words";
import s from "./studio.module.css";

export interface Saved {
	url: string;
	onSent: () => Promise<unknown>;
	onPrice: (answer: PriceAnswer) => Promise<unknown>;
	/** Closed without sharing: nobody has the link, so the gift can go. */
	onAbandon: () => Promise<unknown>;
}

/** Hands over the link; once it really left, asks what the gift was worth. */
export const ShareDialog = ({ saved, name, ui, onClose }: { saved: Saved; name: string; ui: UiWords; onClose: () => void }) => {
	const [stage, setStage] = useState<"share" | "price" | "thanks">("share");
	const [copyFailed, setCopyFailed] = useState(false);
	const [canShare, setCanShare] = useState(false);
	const [opened, setOpened] = useState(false);
	useEffect(() => setCanShare(typeof navigator.share === "function"), []);

	const sent = () => {
		// The link is out already; a failed note must not interrupt them.
		saved.onSent().catch(() => undefined);
		setStage("price");
	};
	const share = async () => {
		try {
			await navigator.share({ title: fill(ui.share.title, { name }), url: saved.url });
			sent();
		} catch {
			// Closed the share sheet: stay here.
		}
	};
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(saved.url);
			sent();
		} catch {
			setCopyFailed(true);
		}
	};
	const answer = (price: PriceAnswer) => {
		saved.onPrice(price).catch(() => undefined);
		if (price === "skipped") {
			onClose();
		} else {
			setStage("thanks");
		}
	};
	const close = () => {
		if (stage === "price") {
			answer("skipped");
			return;
		}
		// Copied by hand after a failed copy, or opened: the link may be in use.
		if (stage === "share" && !copyFailed && !opened) {
			saved.onAbandon().catch(() => undefined);
		}
		onClose();
	};

	return (
		<Dialog
			title={stage === "share" ? ui.share.heading : stage === "price" ? ui.price.heading : ui.price.thanks}
			subtitle={stage === "share" ? ui.share.body : stage === "price" ? ui.price.body : ui.price.thanksBody}
			onClose={close}
		>
			{stage === "share" ? (
				<div className={s.share}>
					<input className="input input-sunken" readOnly value={saved.url} aria-label={ui.share.link} onFocus={(e) => e.currentTarget.select()} />
					{copyFailed ? (
						<p className="field-error" role="alert">
							{ui.share.copyFailed}
						</p>
					) : null}
					<div>
						<a className="btn btn-outline" href={saved.url} target="_blank" rel="noreferrer" onClick={() => setOpened(true)}>
							{ui.share.open}
						</a>
						<button type="button" className={`btn ${canShare ? "btn-outline" : "btn-primary"}`} onClick={copy}>
							{ui.share.copy}
						</button>
						{canShare ? (
							<button type="button" className="btn btn-primary" onClick={share}>
								{ui.share.share}
							</button>
						) : null}
					</div>
				</div>
			) : stage === "price" ? (
				<div className={s.prices}>
					{PRICES.map((p) => (
						<button key={p} type="button" onClick={() => answer(`${p}`)}>
							${p}
							{p === 0 ? <small>{ui.price.free}</small> : null}
						</button>
					))}
					<button type="button" className="btn btn-ghost" onClick={() => answer("skipped")}>
						{ui.price.skip}
					</button>
				</div>
			) : (
				<button type="button" className="btn btn-primary" onClick={onClose}>
					{ui.price.done}
				</button>
			)}
		</Dialog>
	);
};

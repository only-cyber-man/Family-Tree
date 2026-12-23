import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";
import { getLocale, getT } from "@/i18n/server";
import styles from "@/components/legal.module.css";
import { loadUi } from "@/lib/celebrations/words";
import { PRIVACY_CONTENT } from "./content";

export const generateMetadata = (): Metadata => {
	const t = getT();
	return { title: t.meta.privacy, description: t.meta.privacyDescription };
};

export default async function PrivacyPage() {
	const t = getT();
	// In the language of the policy itself (see PRIVACY_CONTENT).
	const gifts = (await loadUi(getLocale() === "pl" ? "pl" : "en")).privacy;
	const Content = PRIVACY_CONTENT[getLocale()];
	return (
		<LegalShell>
			<header>
				<div className={styles.eyebrow}>{t.common.appName}</div>
				<h1 className={styles.title}>{t.legal.privacyTitle}</h1>
				<p className={styles.meta}>{t.legal.privacyEffective}</p>
			</header>
			<Content />
			<section className={styles.section}>
				<h2>{gifts.heading}</h2>
				<p>{gifts.stored}</p>
				<p>{gifts.link}</p>
				<p>{gifts.kept}</p>
				<p>{gifts.stats}</p>
			</section>
		</LegalShell>
	);
}

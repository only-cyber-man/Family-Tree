import type { UiWords } from "@/lib/celebrations/words";
import s from "./celebrate.module.css";

export const Closed = ({ ui }: { ui: UiWords }) => (
	<main className={s.main}>
		<h1>{ui.closedTitle}</h1>
		<p className={s.lead}>{ui.closedBody}</p>
	</main>
);

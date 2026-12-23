"use client";

import type { Family } from "@/lib/celebrations/family";
import type { UiWords } from "@/lib/celebrations/words";
import s from "./celebrate.module.css";

export const MePicker = ({ family, me, ui, onChoose }: { family: Family; me: string | null; ui: UiWords; onChoose: (id: string) => void }) => (
	<label className={s.me}>
		<b>{ui.home.me}</b>
		<span>{ui.home.meHint}</span>
		<select className="input" value={me ?? ""} onChange={(e) => e.target.value && onChoose(e.target.value)}>
			<option value="">{ui.home.meChoose}</option>
			{family.people
				.filter((p) => !p.dead)
				.sort((a, b) => a.name.localeCompare(b.name))
				.map((p) => (
					<option key={p.id} value={p.id}>
						{p.name}
					</option>
				))}
		</select>
	</label>
);

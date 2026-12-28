import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { OCCASIONS, RELATIONS } from "@/lib/celebrations/plan";
import { TONES } from "@/lib/celebrations/types";
import { loadUi } from "@/lib/celebrations/words";
import { Sample } from "./Sample";

export const metadata: Metadata = { title: "Gift sample", robots: { index: false, follow: false } };

const oneOf = <T extends string>(list: readonly T[], value?: string) => list.find((x) => x === value) ?? list[0];

/** The studio on made-up people: ?relation=father&occasion=fathers_day&tone=funny. Development only. */
export default async function SamplePage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
	if (process.env.NODE_ENV === "production") {
		notFound();
	}
	return (
		<Sample
			ui={await loadUi(getLocale())}
			relation={oneOf(RELATIONS, searchParams.relation)}
			occasion={oneOf(OCCASIONS, searchParams.occasion)}
			tone={oneOf(TONES, searchParams.tone)}
			names={searchParams}
		/>
	);
}

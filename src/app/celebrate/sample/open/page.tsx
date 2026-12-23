import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OpenGift } from "./OpenGift";

export const metadata: Metadata = { title: "A gift for you", robots: { index: false, follow: false } };

export default function OpenPage({ searchParams }: { searchParams: { g?: string } }) {
	if (process.env.NODE_ENV === "production") {
		notFound();
	}
	return <OpenGift id={searchParams.g ?? ""} />;
}

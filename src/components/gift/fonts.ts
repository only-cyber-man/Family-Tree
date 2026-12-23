import { Bodoni_Moda, Bricolage_Grotesque, Caveat, Courier_Prime, Kalam, Mukta, Tiro_Devanagari_Hindi } from "next/font/google";

// Only the celebration pages pay for the display fonts.
const didone = Bodoni_Moda({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], display: "swap", adjustFontFallback: false });
const grotesk = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], display: "swap", adjustFontFallback: false });
const hand = Caveat({ subsets: ["latin", "latin-ext"], weight: ["500"], display: "swap", adjustFontFallback: false });
const type = Courier_Prime({ subsets: ["latin", "latin-ext"], weight: ["400", "700"], display: "swap", adjustFontFallback: false });

// Hindi: the browser fetches these only when a page has Devanagari on it.
const devaSerif = Tiro_Devanagari_Hindi({ subsets: ["devanagari"], weight: "400", style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false });
const devaSans = Mukta({ subsets: ["devanagari"], weight: ["400", "700", "800"], display: "swap", preload: false, adjustFontFallback: false });
const devaHand = Kalam({ subsets: ["devanagari"], weight: "400", display: "swap", preload: false, adjustFontFallback: false });

const stack = (...fonts: { style: { fontFamily: string } }[]) => fonts.map((f) => f.style.fontFamily).join(", ");

export const giftFonts = {
	"--gift-didone": `${stack(didone, devaSerif)}, serif`,
	"--gift-grotesk": `${stack(grotesk, devaSans)}, sans-serif`,
	"--gift-hand": `${stack(hand, devaHand)}, cursive`,
	"--gift-type": `${stack(type, devaSans)}, monospace`,
	"--font-heading": `var(--font-literata), ${stack(devaSerif)}, Georgia, serif`,
	"--font-body": `var(--font-manrope), ${stack(devaSans)}, system-ui, sans-serif`,
	fontFamily: "var(--font-body)",
} as React.CSSProperties;

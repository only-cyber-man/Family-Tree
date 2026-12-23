import { giftFonts } from "@/components/gift/fonts";

export default function GiftLayout({ children }: { children: React.ReactNode }) {
	return <div style={giftFonts}>{children}</div>;
}

/** Only our own celebration pages: a crafted link cannot send anyone elsewhere. */
export const safePath = (value: string | null | undefined, fallback = "/celebrate") =>
	value && /^\/celebrate(?:[/?][\w\-./?=&%]*)?$/.test(value) && !value.includes("//") && !value.includes("..") && !value.startsWith("/celebrate/enter") ? value : fallback;

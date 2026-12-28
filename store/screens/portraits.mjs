// Small drawn portraits for the made-up families, so no picture shows a real person.
const LIGHT = ["#F2CDAF", "#EDC09C", "#F6D7BE", "#E8B58C"];
const DARK = ["#C98F5E", "#B97C4B", "#D49E6D", "#A96E40"];
const GREY = "#C9C6C0", WHITE = "#E9E6E0";
/** role: [hair, hair style, shirt, background, glasses, beard] */
const LOOKS = {
	a1: [WHITE, "bald", "#4B5D52", "#D9D2C1", 1, "moustache"],
	a2: [WHITE, "bun", "#7A5566", "#E3D3C6", 0, ""],
	b1: [GREY, "short", "#3F6B7F", "#CFE0E3", 1, "beard"],
	b2: [GREY, "curls", "#A6534A", "#F0D2B8", 1, ""],
	b3: [GREY, "bob", "#5C6E91", "#DAD9E8", 0, ""],
	b4: [WHITE, "short", "#6B5A45", "#E2DAC8", 0, "moustache"],
	c1: ["#6A4330", "long", "#2F6B52", "#D5E5D9", 0, ""],
	c2: ["#3E2C23", "short", "#8A5A3B", "#EAD9C0", 0, "beard"],
	c3: ["#4B3324", "side", "#37598A", "#D3DEEB", 1, ""],
	c4: ["#B5793F", "bob", "#B0563F", "#F3DACB", 0, ""],
	c5: ["#7D3F2C", "curls", "#4E6F5C", "#DDE4CF", 0, ""],
	d1: ["#5A3524", "long", "#D98E4A", "#F6E3C5", 0, ""],
	d2: ["#6A4330", "side", "#4C7F6A", "#CFE3DC", 0, ""],
	d3: ["#8C5A32", "tousled", "#C75B45", "#F4D7CC", 0, ""],
	d4: ["#C08A4B", "pigtails", "#7C6AA6", "#E4DDF0", 0, ""],
	d5: ["#2E221C", "side", "#53606B", "#D9DEE0", 0, "beard"],
};
const BACK = {
	long: (h) => `<path d="M150 236c0-74 44-116 106-116s106 42 106 116v140c0 22-30 30-52 22H202c-22 8-52 0-52-22z" fill="${h}"/>`,
	bob: (h) => `<path d="M154 232c0-72 42-112 102-112s102 40 102 112v64c0 26-26 34-44 26H198c-18 8-44 0-44-26z" fill="${h}"/>`,
	bun: (h) => `<circle cx="256" cy="108" r="40" fill="${h}"/><path d="M160 232c0-68 40-106 96-106s96 38 96 106z" fill="${h}"/>`,
	curls: (h) => [[172, 214, 40], [178, 166, 40], [216, 134, 42], [260, 122, 42], [304, 136, 42], [336, 168, 40], [342, 216, 40], [168, 258, 34], [346, 258, 34]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${h}"/>`).join(""),
	pigtails: (h) => `<ellipse cx="138" cy="262" rx="34" ry="58" fill="${h}"/><ellipse cx="374" cy="262" rx="34" ry="58" fill="${h}"/><path d="M160 232c0-68 40-108 96-108s96 40 96 108z" fill="${h}"/>`,
};
const FRONT = {
	long: (h) => `<path d="M168 226c4-60 40-92 88-92s84 32 88 92c-30-8-58-26-76-54-20 30-58 48-100 54z" fill="${h}" stroke="${h}" stroke-width="7" stroke-linejoin="round"/>`,
	bob: (h) => `<path d="M168 222c2-58 40-90 88-90s86 32 88 90c-46-2-92-18-118-48-10 24-32 42-58 48z" fill="${h}" stroke="${h}" stroke-width="7" stroke-linejoin="round"/>`,
	bun: (h) => `<path d="M168 220c4-56 40-86 88-86s84 30 88 86c-24-30-52-44-88-44s-64 14-88 44z" fill="${h}" stroke="${h}" stroke-width="7" stroke-linejoin="round"/>`,
	curls: (h) => [[196, 176, 30], [232, 158, 30], [272, 156, 30], [312, 174, 30]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${h}"/>`).join(""),
	pigtails: (h) => `<path d="M168 224c2-58 40-90 88-90s86 32 88 90c-38-6-70-22-88-50-18 28-50 44-88 50z" fill="${h}" stroke="${h}" stroke-width="7" stroke-linejoin="round"/>`,
	short: (h) => `<path d="M166 226c-6-66 34-104 90-104s96 38 90 104c-8-22-16-36-26-46-36 10-92 10-128 0-10 10-18 24-26 46z" fill="${h}"/>`,
	side: (h) => `<path d="M166 224c-8-64 30-106 92-106 58 0 96 40 88 106-6-20-14-34-24-44-40 6-84-2-112-20-10 22-28 40-44 64z" fill="${h}"/>`,
	tousled: (h) => `<path d="M164 222c-10-50 14-84 40-92 4-12 30-20 44-12 22-14 52-8 62 8 28 8 46 44 38 96-8-20-16-32-26-40-14 8-26 4-34-4-14 12-34 12-46 2-14 12-30 10-40 4-16 8-30 20-38 38z" fill="${h}"/>`,
	bald: (h) => `<path d="M166 238c-8-14-8-34 0-50 6 8 8 30 6 50zM346 238c8-14 8-34 0-50-6 8-8 30-6 50z" fill="${h}"/>`,
};
export function portrait(role, dark = false) {
	const [hairBase, style, shirt, bg, glasses, beard] = LOOKS[role];
	const n = Object.keys(LOOKS).indexOf(role);
	const skin = (dark ? DARK : LIGHT)[n % 4];
	const hair = dark && ![GREY, WHITE].includes(hairBase) ? ["#2A1D17", "#33231B", "#1F1613"][n % 3] : hairBase;
	const shade = "rgba(60,30,10,.13)";
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="${bg}"/>
${BACK[style]?.(hair) ?? ""}
<path d="M70 512c6-92 82-132 186-132s180 40 186 132z" fill="${shirt}"/>
<path d="M218 330h76v62c0 24-76 24-76 0z" fill="${skin}"/><path d="M218 344c18 18 58 18 76 0v18c-18 20-58 20-76 0z" fill="${shade}"/>
<ellipse cx="166" cy="248" rx="15" ry="22" fill="${skin}"/><ellipse cx="346" cy="248" rx="15" ry="22" fill="${skin}"/>
<path d="M168 220c0-58 36-88 88-88s88 30 88 88v34c0 62-42 104-88 104s-88-42-88-104z" fill="${skin}"/>
${beard === "beard" ? `<path d="M168 256c10 10 18 32 34 36 34-16 74-16 108 0 16-4 24-26 34-36 0 64-42 106-88 106s-88-42-88-106z" fill="${hair}"/>` : ""}
${beard === "moustache" ? `<path d="M212 298c14-16 32-16 44-6 12-10 30-10 44 6-14 10-32 10-44 2-12 8-30 8-44-2z" fill="${hair}"/>` : ""}
<circle cx="222" cy="244" r="8.5" fill="#33241C"/><circle cx="290" cy="244" r="8.5" fill="#33241C"/>
<path d="M206 222c8-8 22-10 32-4M274 218c10-6 24-4 32 4" stroke="${[GREY, WHITE].includes(hair) ? "#A8A39A" : hair}" stroke-width="7" stroke-linecap="round" fill="none"/>
<path d="M256 250c-4 12-8 20-6 26 4 5 12 4 14 1" stroke="rgba(90,45,20,.45)" stroke-width="5" stroke-linecap="round" fill="none"/>
<path d="M230 ${beard === "moustache" ? 312 : 302}c14 16 38 16 52 0" stroke="${beard === "beard" ? "#F7E9DC" : "#9A4A3C"}" stroke-width="7" stroke-linecap="round" fill="none"/>
<circle cx="200" cy="282" r="14" fill="#E07A5F" opacity=".22"/><circle cx="312" cy="282" r="14" fill="#E07A5F" opacity=".22"/>
${FRONT[style]?.(hair) ?? ""}
${glasses ? `<g fill="rgba(255,255,255,.25)" stroke="#3B3A36" stroke-width="6"><circle cx="220" cy="246" r="27"/><circle cx="292" cy="246" r="27"/><path d="M247 244c6-5 12-5 18 0M193 242l-22-6M319 242l22-6" fill="none"/></g>` : ""}
</svg>`;
}
export const PORTRAITS = Object.keys(LOOKS);

// Texts of the "add relationship" helper in every language: shared with the
// mobile app (scripts/sync-celebrations.mjs). Names stay in their basic form,
// so no sentence needs to decline them.

import { CHILD_OF, SIBLING_OF, type Choice, type Reason, type Sex } from "./relate";

export interface RelateWords {
	/** Heading over the ready-made suggestions, and what they are. */
	suggestions: string;
	suggestionsHint: string;
	/** Chips: "Son of" / "Daughter of", "Brother of" / "Sister of". */
	child: (g: Sex) => string;
	sibling: (g: Sex) => string;
	/** Middle of "<A> <verb> <B>." in the app. */
	childVerb: (g: Sex) => string;
	siblingVerb: (g: Sex) => string;
	/** The whole sentence on the web, without the full stop. */
	childSentence: (from: string, to: string, g: Sex) => string;
	siblingSentence: (from: string, to: string, g: Sex) => string;
	/** Why something is suggested. */
	whyCouple: (a: string, b: string) => string;
	whySiblings: (a: string, b: string) => string;
	whyChild: (child: string) => string;
	/** Which parents two siblings will share, and what to do when there are none. */
	sharedParents: string;
	noParents: (a: string, b: string) => string;
	/** First step of the form, before anyone is chosen. */
	chooseFirst: string;
	/** Second person picker for "son of" / "daughter of". */
	secondParent: string;
	/** The x on a suggestion, and the message after it. */
	dismiss: string;
	dismissed: string;
	/** Shown when a search only finds people who are left out: "<name>: <reason>." */
	hidden: {
		duplicate: string;
		dates: string;
		family: string;
		hasFather: string;
		hasMother: string;
		otherParents: string;
		spouse: string;
	};
}

const g = (sex: Sex, male: string, female: string) => (sex === "male" ? male : female);

export const relateWords: Record<"en" | "pl" | "es" | "fr" | "de" | "pt" | "af" | "hi", RelateWords> = {
	en: {
		suggestions: "Suggestions",
		suggestionsHint: "Worked out from your tree. One tap adds it.",
		child: (s) => g(s, "Son of", "Daughter of"),
		sibling: (s) => g(s, "Brother of", "Sister of"),
		childVerb: (s) => g(s, "is son of", "is daughter of"),
		siblingVerb: (s) => g(s, "is brother of", "is sister of"),
		childSentence: (a, b, s) => `${a} is ${g(s, "son", "daughter")} of ${b}`,
		siblingSentence: (a, b, s) => `${a} is ${g(s, "brother", "sister")} of ${b}`,
		whyCouple: (a, b) => `${a} and ${b} are a couple`,
		whySiblings: (a, b) => `${a} and ${b} are siblings`,
		whyChild: (c) => `They have a child together: ${c}`,
		sharedParents: "Parents they will share",
		noParents: (a, b) => `Neither ${a} nor ${b} has a parent in the tree yet. Add a parent to one of them first.`,
		chooseFirst: "Choose a person first, and you will see only what is possible.",
		secondParent: "Other parent (optional)",
		dismiss: "Don’t suggest this again",
		dismissed: "It won’t be suggested again",
		hidden: {
			duplicate: "already connected this way",
			dates: "the birth and death dates rule it out",
			family: "already related in another way",
			hasFather: "there is already a father",
			hasMother: "there is already a mother",
			otherParents: "they have different parents",
			spouse: "not a parent of their husband or wife",
		},
	},
	pl: {
		suggestions: "Podpowiedzi",
		suggestionsHint: "Wynikają z Twojego drzewa. Dodasz je jednym dotknięciem.",
		child: (s) => g(s, "Syn", "Córka"),
		sibling: (s) => g(s, "Brat", "Siostra"),
		childVerb: (s) => g(s, "jest synem osoby", "jest córką osoby"),
		siblingVerb: (s) => g(s, "jest bratem osoby", "jest siostrą osoby"),
		childSentence: (a, b, s) => `${a} jest ${g(s, "synem", "córką")} osoby ${b}`,
		siblingSentence: (a, b, s) => `${a} jest ${g(s, "bratem", "siostrą")} osoby ${b}`,
		whyCouple: (a, b) => `${a} i ${b} są parą`,
		whySiblings: (a, b) => `${a} i ${b} to rodzeństwo`,
		whyChild: (c) => `Mają wspólne dziecko: ${c}`,
		sharedParents: "Wspólni rodzice",
		noParents: (a, b) => `${a} i ${b} nie mają jeszcze w drzewie żadnego rodzica. Najpierw dodaj rodzica jednej z tych osób.`,
		chooseFirst: "Najpierw wybierz osobę, a zobaczysz tylko to, co możliwe.",
		secondParent: "Drugi rodzic (opcjonalnie)",
		dismiss: "Nie podpowiadaj więcej",
		dismissed: "Ta podpowiedź już się nie pojawi",
		hidden: {
			duplicate: "ta relacja już istnieje",
			dates: "wykluczają to daty urodzenia i śmierci",
			family: "łączy ich już inne pokrewieństwo",
			hasFather: "ojciec jest już w drzewie",
			hasMother: "matka jest już w drzewie",
			otherParents: "mają różnych rodziców",
			spouse: "to nie rodzic męża ani żony",
		},
	},
	es: {
		suggestions: "Sugerencias",
		suggestionsHint: "Salen de tu árbol. Se añaden con un toque.",
		child: (s) => g(s, "Hijo de", "Hija de"),
		sibling: (s) => g(s, "Hermano de", "Hermana de"),
		childVerb: (s) => g(s, "es hijo de", "es hija de"),
		siblingVerb: (s) => g(s, "es hermano de", "es hermana de"),
		childSentence: (a, b, s) => `${a} es ${g(s, "hijo", "hija")} de ${b}`,
		siblingSentence: (a, b, s) => `${a} es ${g(s, "hermano", "hermana")} de ${b}`,
		whyCouple: (a, b) => `${a} y ${b} son pareja`,
		whySiblings: (a, b) => `${a} y ${b} son hermanos`,
		whyChild: (c) => `Tienen descendencia en común: ${c}`,
		sharedParents: "Progenitores que compartirán",
		noParents: (a, b) => `Ni ${a} ni ${b} tienen todavía padre o madre en el árbol. Añade primero uno a cualquiera de los dos.`,
		chooseFirst: "Elige primero a una persona y verás solo lo que es posible.",
		secondParent: "El otro progenitor (opcional)",
		dismiss: "No volver a sugerir",
		dismissed: "No se volverá a sugerir",
		hidden: {
			duplicate: "esta relación ya existe",
			dates: "las fechas de nacimiento y muerte lo descartan",
			family: "ya les une otro parentesco",
			hasFather: "ya hay un padre",
			hasMother: "ya hay una madre",
			otherParents: "sus progenitores son distintos",
			spouse: "no es padre ni madre de su cónyuge",
		},
	},
	fr: {
		suggestions: "Suggestions",
		suggestionsHint: "Déduites de votre arbre. Un geste suffit pour les ajouter.",
		child: (s) => g(s, "Fils de", "Fille de"),
		sibling: (s) => g(s, "Frère de", "Sœur de"),
		childVerb: (s) => g(s, "est le fils de", "est la fille de"),
		siblingVerb: (s) => g(s, "est le frère de", "est la sœur de"),
		childSentence: (a, b, s) => `${a} est ${g(s, "le fils", "la fille")} de ${b}`,
		siblingSentence: (a, b, s) => `${a} est ${g(s, "le frère", "la sœur")} de ${b}`,
		whyCouple: (a, b) => `${a} et ${b} sont en couple`,
		whySiblings: (a, b) => `${a} et ${b} sont frères et sœurs`,
		whyChild: (c) => `Ils ont un enfant ensemble : ${c}`,
		sharedParents: "Parents qu’ils partageront",
		noParents: (a, b) => `Ni ${a} ni ${b} n’ont encore de parent dans l’arbre. Ajoutez d’abord un parent à l’un des deux.`,
		chooseFirst: "Choisissez d’abord une personne : vous ne verrez que ce qui est possible.",
		secondParent: "L’autre parent (facultatif)",
		dismiss: "Ne plus suggérer",
		dismissed: "Cette suggestion ne reviendra pas",
		hidden: {
			duplicate: "ce lien existe déjà",
			dates: "les dates de naissance et de décès l’excluent",
			family: "un autre lien de parenté existe déjà",
			hasFather: "il y a déjà un père",
			hasMother: "il y a déjà une mère",
			otherParents: "leurs parents sont différents",
			spouse: "ce n’est pas un parent de son conjoint",
		},
	},
	de: {
		suggestions: "Vorschläge",
		suggestionsHint: "Aus deinem Stammbaum abgeleitet. Einmal tippen genügt.",
		child: (s) => g(s, "Sohn von", "Tochter von"),
		sibling: (s) => g(s, "Bruder von", "Schwester von"),
		childVerb: (s) => g(s, "ist der Sohn von", "ist die Tochter von"),
		siblingVerb: (s) => g(s, "ist der Bruder von", "ist die Schwester von"),
		childSentence: (a, b, s) => `${a} ist ${g(s, "der Sohn", "die Tochter")} von ${b}`,
		siblingSentence: (a, b, s) => `${a} ist ${g(s, "der Bruder", "die Schwester")} von ${b}`,
		whyCouple: (a, b) => `${a} und ${b} sind ein Paar`,
		whySiblings: (a, b) => `${a} und ${b} sind Geschwister`,
		whyChild: (c) => `Sie haben ein gemeinsames Kind: ${c}`,
		sharedParents: "Gemeinsame Eltern",
		noParents: (a, b) => `Weder ${a} noch ${b} hat bisher einen Elternteil im Stammbaum. Füge zuerst einen hinzu.`,
		chooseFirst: "Wähle zuerst eine Person, dann siehst du nur, was möglich ist.",
		secondParent: "Anderer Elternteil (optional)",
		dismiss: "Nicht mehr vorschlagen",
		dismissed: "Wird nicht mehr vorgeschlagen",
		hidden: {
			duplicate: "diese Beziehung gibt es schon",
			dates: "Geburts- und Sterbedaten schließen es aus",
			family: "schon auf andere Weise verwandt",
			hasFather: "es gibt schon einen Vater",
			hasMother: "es gibt schon eine Mutter",
			otherParents: "sie haben verschiedene Eltern",
			spouse: "kein Elternteil des Ehepartners",
		},
	},
	pt: {
		suggestions: "Sugestões",
		suggestionsHint: "Deduzidas da sua árvore. Um toque adiciona.",
		child: (s) => g(s, "Filho de", "Filha de"),
		sibling: (s) => g(s, "Irmão de", "Irmã de"),
		childVerb: (s) => g(s, "é filho de", "é filha de"),
		siblingVerb: (s) => g(s, "é irmão de", "é irmã de"),
		childSentence: (a, b, s) => `${a} é ${g(s, "filho", "filha")} de ${b}`,
		siblingSentence: (a, b, s) => `${a} é ${g(s, "irmão", "irmã")} de ${b}`,
		whyCouple: (a, b) => `${a} e ${b} são um casal`,
		whySiblings: (a, b) => `${a} e ${b} são irmãos`,
		whyChild: (c) => `Têm descendência em comum: ${c}`,
		sharedParents: "Pais em comum",
		noParents: (a, b) => `Nem ${a} nem ${b} têm pai ou mãe na árvore ainda. Adicione primeiro a uma dessas pessoas.`,
		chooseFirst: "Escolha primeiro uma pessoa e verá só o que é possível.",
		secondParent: "O outro genitor (opcional)",
		dismiss: "Não sugerir de novo",
		dismissed: "Não será sugerido de novo",
		hidden: {
			duplicate: "esta relação já existe",
			dates: "as datas de nascimento e morte excluem isso",
			family: "já existe outro parentesco",
			hasFather: "já existe um pai",
			hasMother: "já existe uma mãe",
			otherParents: "têm pais diferentes",
			spouse: "não é pai nem mãe do cônjuge",
		},
	},
	af: {
		suggestions: "Voorstelle",
		suggestionsHint: "Afgelei uit jou stamboom. Een tik voeg dit by.",
		child: (s) => g(s, "Seun van", "Dogter van"),
		sibling: (s) => g(s, "Broer van", "Suster van"),
		childVerb: (s) => g(s, "is die seun van", "is die dogter van"),
		siblingVerb: (s) => g(s, "is die broer van", "is die suster van"),
		childSentence: (a, b, s) => `${a} is die ${g(s, "seun", "dogter")} van ${b}`,
		siblingSentence: (a, b, s) => `${a} is die ${g(s, "broer", "suster")} van ${b}`,
		whyCouple: (a, b) => `${a} en ${b} is ’n paartjie`,
		whySiblings: (a, b) => `${a} en ${b} is broers of susters`,
		whyChild: (c) => `Hulle het ’n kind saam: ${c}`,
		sharedParents: "Ouers wat hulle sal deel",
		noParents: (a, b) => `Nie ${a} of ${b} het al ’n ouer in die stamboom nie. Voeg eers ’n ouer by een van hulle.`,
		chooseFirst: "Kies eers ’n persoon, dan sien jy net wat moontlik is.",
		secondParent: "Ander ouer (opsioneel)",
		dismiss: "Moenie weer voorstel nie",
		dismissed: "Dit sal nie weer voorgestel word nie",
		hidden: {
			duplicate: "hierdie verhouding bestaan reeds",
			dates: "die geboorte- en sterfdatums sluit dit uit",
			family: "reeds op ’n ander manier verwant",
			hasFather: "daar is reeds ’n pa",
			hasMother: "daar is reeds ’n ma",
			otherParents: "hulle het verskillende ouers",
			spouse: "nie ’n ouer van hul man of vrou nie",
		},
	},
	hi: {
		suggestions: "सुझाव",
		suggestionsHint: "आपके वंश वृक्ष से निकाले गए। एक टैप में जोड़ें।",
		child: (s) => g(s, "बेटा", "बेटी"),
		sibling: (s) => g(s, "भाई", "बहन"),
		childVerb: (s) => g(s, "इनके बेटे हैं", "इनकी बेटी हैं"),
		siblingVerb: (s) => g(s, "इनके भाई हैं", "इनकी बहन हैं"),
		childSentence: (a, b, s) => `${a}, ${b} ${g(s, "के बेटे", "की बेटी")} हैं`,
		siblingSentence: (a, b, s) => `${a}, ${b} ${g(s, "के भाई", "की बहन")} हैं`,
		whyCouple: (a, b) => `${a} और ${b} जोड़ीदार हैं`,
		whySiblings: (a, b) => `${a} और ${b} भाई-बहन हैं`,
		whyChild: (c) => `इनकी साझा संतान: ${c}`,
		sharedParents: "दोनों के साझा माता-पिता",
		noParents: (a, b) => `${a} और ${b} में से किसी के माता या पिता अभी वंश वृक्ष में नहीं हैं। पहले किसी एक के माता या पिता जोड़ें।`,
		chooseFirst: "पहले किसी व्यक्ति को चुनें, फिर केवल संभव विकल्प दिखेंगे।",
		secondParent: "दूसरे अभिभावक (वैकल्पिक)",
		dismiss: "यह सुझाव दोबारा न दिखाएँ",
		dismissed: "यह सुझाव अब नहीं दिखेगा",
		hidden: {
			duplicate: "यह संबंध पहले से मौजूद है",
			dates: "जन्म और मृत्यु की तारीखों के कारण संभव नहीं",
			family: "पहले से दूसरा रिश्ता है",
			hasFather: "पिता पहले से मौजूद हैं",
			hasMother: "माँ पहले से मौजूद हैं",
			otherParents: "दोनों के माता-पिता अलग हैं",
			spouse: "पति या पत्नी के माता-पिता नहीं हैं",
		},
	},
};

/** One relationship type in one language. Nouns are "nominative/genitive" where the two differ. */
interface TypeWords {
	label: string;
	/** Middle of "<A> <verb> <B>": for a man, and for a woman when it differs. */
	verb: [string, string?];
	/** The whole sentence, where the verb does not stand in the middle. */
	sentence?: (a: string, b: string) => string;
	/** What the first person is to the second: a man, a woman. */
	source: [string, string];
	/** What the second is to the first; left out when it is the same word. */
	target?: [string, string];
}

/** Types of the live database beyond the basic family ones. */
const types: Record<keyof typeof relateWords, Record<string, TypeWords>> = {
	en: {
		IS_DIVORCED_TO: { label: "Divorced from", verb: ["is divorced from"], source: ["ex-husband", "ex-wife"] },
		IS_FATHER_IN_LAW_TO: { label: "Father-in-law of", verb: ["is father-in-law of"], source: ["father-in-law", "father-in-law"], target: ["son-in-law", "daughter-in-law"] },
		IS_MOTHER_IN_LAW_TO: { label: "Mother-in-law of", verb: ["is mother-in-law of"], source: ["mother-in-law", "mother-in-law"], target: ["son-in-law", "daughter-in-law"] },
		IS_CLOSE_FRIEND_TO: { label: "Close friend of", verb: ["is a close friend of"], source: ["close friend", "close friend"] },
		ROOMATE_WITH: { label: "Roommate of", verb: ["is a roommate of"], source: ["roommate", "roommate"] },
	},
	pl: {
		IS_DIVORCED_TO: { label: "Po rozwodzie", verb: ["jest po rozwodzie z osobą"], source: ["były mąż/byłego męża", "była żona/byłej żony"] },
		IS_FATHER_IN_LAW_TO: { label: "Teść", verb: ["jest teściem osoby"], source: ["teść/teścia", "teść/teścia"], target: ["zięć/zięcia", "synowa/synowej"] },
		IS_MOTHER_IN_LAW_TO: { label: "Teściowa", verb: ["jest teściową osoby"], source: ["teściowa/teściowej", "teściowa/teściowej"], target: ["zięć/zięcia", "synowa/synowej"] },
		IS_CLOSE_FRIEND_TO: { label: "Bliska przyjaźń", verb: ["przyjaźni się z osobą"], source: ["przyjaciel/przyjaciela", "przyjaciółka/przyjaciółki"] },
		ROOMATE_WITH: { label: "Wspólne mieszkanie", verb: ["dzieli mieszkanie z osobą"], source: ["współlokator/współlokatora", "współlokatorka/współlokatorki"] },
	},
	es: {
		IS_DIVORCED_TO: { label: "Divorcio", verb: ["tiene un divorcio con"], source: ["exmarido", "exmujer"] },
		IS_FATHER_IN_LAW_TO: { label: "Suegro de", verb: ["es suegro de"], source: ["suegro", "suegro"], target: ["yerno", "nuera"] },
		IS_MOTHER_IN_LAW_TO: { label: "Suegra de", verb: ["es suegra de"], source: ["suegra", "suegra"], target: ["yerno", "nuera"] },
		IS_CLOSE_FRIEND_TO: { label: "Gran amistad", verb: ["tiene una gran amistad con"], source: ["gran amigo", "gran amiga"] },
		ROOMATE_WITH: { label: "Comparten piso", verb: ["comparte piso con"], source: ["compañero de piso", "compañera de piso"] },
	},
	fr: {
		IS_DIVORCED_TO: { label: "Divorce", verb: ["a divorcé de"], source: ["ex-mari", "ex-femme"] },
		IS_FATHER_IN_LAW_TO: { label: "Beau-père de", verb: ["est le beau-père de"], source: ["beau-père", "beau-père"], target: ["gendre", "belle-fille"] },
		IS_MOTHER_IN_LAW_TO: { label: "Belle-mère de", verb: ["est la belle-mère de"], source: ["belle-mère", "belle-mère"], target: ["gendre", "belle-fille"] },
		IS_CLOSE_FRIEND_TO: { label: "Proche ami(e) de", verb: ["est un ami proche de", "est une amie proche de"], source: ["ami proche", "amie proche"] },
		ROOMATE_WITH: { label: "Colocation", verb: ["est en colocation avec"], source: ["colocataire", "colocataire"] },
	},
	de: {
		IS_DIVORCED_TO: { label: "Geschieden von", verb: ["ist geschieden von"], source: ["Ex-Mann/Ex-Manns", "Ex-Frau"] },
		IS_FATHER_IN_LAW_TO: { label: "Schwiegervater von", verb: ["ist der Schwiegervater von"], source: ["Schwiegervater/Schwiegervaters", "Schwiegervater/Schwiegervaters"], target: ["Schwiegersohn/Schwiegersohns", "Schwiegertochter"] },
		IS_MOTHER_IN_LAW_TO: { label: "Schwiegermutter von", verb: ["ist die Schwiegermutter von"], source: ["Schwiegermutter", "Schwiegermutter"], target: ["Schwiegersohn/Schwiegersohns", "Schwiegertochter"] },
		IS_CLOSE_FRIEND_TO: { label: "Enge Freundschaft", verb: ["ist eng befreundet mit"], source: ["enger Freund/engen Freundes", "enge Freundin/engen Freundin"] },
		ROOMATE_WITH: { label: "Mitbewohner", verb: ["wohnt in einer WG mit"], source: ["Mitbewohner/Mitbewohners", "Mitbewohnerin"] },
	},
	pt: {
		IS_DIVORCED_TO: { label: "Divórcio", verb: ["é divorciado de", "é divorciada de"], source: ["ex-marido", "ex-mulher"] },
		IS_FATHER_IN_LAW_TO: { label: "Sogro de", verb: ["é sogro de"], source: ["sogro", "sogro"], target: ["genro", "nora"] },
		IS_MOTHER_IN_LAW_TO: { label: "Sogra de", verb: ["é sogra de"], source: ["sogra", "sogra"], target: ["genro", "nora"] },
		IS_CLOSE_FRIEND_TO: { label: "Grande amizade", verb: ["é grande amigo de", "é grande amiga de"], source: ["grande amigo", "grande amiga"] },
		ROOMATE_WITH: { label: "Dividem a casa", verb: ["divide a casa com"], source: ["colega de casa", "colega de casa"] },
	},
	af: {
		IS_DIVORCED_TO: { label: "Geskei van", verb: ["is geskei van"], source: ["eksman", "eksvrou"] },
		IS_FATHER_IN_LAW_TO: { label: "Skoonpa van", verb: ["is die skoonpa van"], source: ["skoonpa", "skoonpa"], target: ["skoonseun", "skoondogter"] },
		IS_MOTHER_IN_LAW_TO: { label: "Skoonma van", verb: ["is die skoonma van"], source: ["skoonma", "skoonma"], target: ["skoonseun", "skoondogter"] },
		IS_CLOSE_FRIEND_TO: { label: "Goeie vriende", verb: ["is goeie vriende met"], source: ["goeie vriend", "goeie vriendin"] },
		ROOMATE_WITH: { label: "Woonmaat van", verb: ["is ’n woonmaat van"], source: ["woonmaat", "woonmaat"] },
	},
	hi: {
		IS_DIVORCED_TO: { label: "तलाक", verb: ["का तलाक हुआ है, इनसे:"], sentence: (a, b) => `${a} और ${b} का तलाक हो चुका है`, source: ["पूर्व पति", "पूर्व पत्नी"] },
		IS_FATHER_IN_LAW_TO: { label: "ससुर", verb: ["इनके ससुर हैं"], sentence: (a, b) => `${a}, ${b} के ससुर हैं`, source: ["ससुर", "ससुर"], target: ["दामाद", "बहू"] },
		IS_MOTHER_IN_LAW_TO: { label: "सास", verb: ["इनकी सास हैं"], sentence: (a, b) => `${a}, ${b} की सास हैं`, source: ["सास", "सास"], target: ["दामाद", "बहू"] },
		IS_CLOSE_FRIEND_TO: { label: "करीबी दोस्त", verb: ["इनके करीबी दोस्त हैं", "इनकी करीबी दोस्त हैं"], sentence: (a, b) => `${a} और ${b} करीबी दोस्त हैं`, source: ["करीबी दोस्त", "करीबी दोस्त"] },
		ROOMATE_WITH: { label: "रूममेट", verb: ["इनके साथ रहते हैं", "इनके साथ रहती हैं"], sentence: (a, b) => `${a} और ${b} रूममेट हैं`, source: ["रूममेट", "रूममेट"] },
	},
};

type Lang = keyof typeof relateWords;
const pick = (pair: [string, string?], sex?: Sex) => (sex === "female" ? pair[1] ?? pair[0] : pair[0]);
const nominative = (noun: string) => noun.split("/")[0];
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The noun for one end of such a relationship, or undefined for other types. */
export const typeNoun = (lang: Lang, name: string, isSource: boolean, sex: Sex) => {
	const w = types[lang][name];
	if (!w) {
		return undefined;
	}
	const [nom, gen] = pick(isSource ? w.source : w.target ?? w.source, sex).split("/");
	return { nom, gen: gen ?? nom };
};

const each = <T>(lang: Lang, make: (w: TypeWords) => T): Record<string, T> => {
	const out: Record<string, T> = {};
	Object.keys(types[lang]).forEach((name) => (out[name] = make(types[lang][name])));
	return out;
};

/** The same words in the shape of the website's dictionaries. */
export const webTypes = (lang: Lang) =>
	each(lang, (w) => ({
		type: w.label,
		edge: (sex?: Sex) => nominative(pick(w.source, sex)),
		sentence: (a: string, b: string, sex?: Sex) => w.sentence?.(a, b) ?? `${a} ${pick(w.verb, sex)} ${b}`,
		role: (otherIsSource: boolean, sex: Sex) => nominative(pick(otherIsSource ? w.source : w.target ?? w.source, sex)),
	}));

/** ... and of the app's. */
export const appTypes = (lang: Lang) =>
	each(lang, (w) => ({
		label: w.label,
		sentence: (sex: Sex) => pick(w.verb, sex),
		role: (sex: Sex) => capital(nominative(pick(w.source, sex))),
		inverseRole: (sex: Sex) => capital(nominative(pick(w.target ?? w.source, sex))),
	}));

/** "Jan Kowalski: there is already a father." for someone left out of the list. */
export const hiddenText = (w: RelateWords, choice: Choice, person: { name: string; gender: Sex }, reason: Reason) => {
	if (reason === "same" || reason === "gender") {
		return null;
	}
	const text =
		reason === "taken"
			? choice === SIBLING_OF
				? w.hidden.otherParents
				: (choice === CHILD_OF ? person.gender === "male" : choice === "IS_FATHER_OF")
				? w.hidden.hasFather
				: w.hidden.hasMother
			: w.hidden[reason];
	return `${person.name}: ${text}`;
};

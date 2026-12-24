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
	/** Shown when a search only finds people who are left out: "<name>: <reason>." */
	hidden: {
		duplicate: string;
		dates: string;
		family: string;
		hasFather: string;
		hasMother: string;
		otherParents: string;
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
		hidden: {
			duplicate: "already connected this way",
			dates: "the birth and death dates rule it out",
			family: "already related in another way",
			hasFather: "there is already a father",
			hasMother: "there is already a mother",
			otherParents: "they have different parents",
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
		hidden: {
			duplicate: "ta relacja już istnieje",
			dates: "wykluczają to daty urodzenia i śmierci",
			family: "łączy ich już inne pokrewieństwo",
			hasFather: "ojciec jest już w drzewie",
			hasMother: "matka jest już w drzewie",
			otherParents: "mają różnych rodziców",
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
		hidden: {
			duplicate: "esta relación ya existe",
			dates: "las fechas de nacimiento y muerte lo descartan",
			family: "ya les une otro parentesco",
			hasFather: "ya hay un padre",
			hasMother: "ya hay una madre",
			otherParents: "sus progenitores son distintos",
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
		hidden: {
			duplicate: "ce lien existe déjà",
			dates: "les dates de naissance et de décès l’excluent",
			family: "un autre lien de parenté existe déjà",
			hasFather: "il y a déjà un père",
			hasMother: "il y a déjà une mère",
			otherParents: "leurs parents sont différents",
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
		hidden: {
			duplicate: "diese Beziehung gibt es schon",
			dates: "Geburts- und Sterbedaten schließen es aus",
			family: "schon auf andere Weise verwandt",
			hasFather: "es gibt schon einen Vater",
			hasMother: "es gibt schon eine Mutter",
			otherParents: "sie haben verschiedene Eltern",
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
		hidden: {
			duplicate: "esta relação já existe",
			dates: "as datas de nascimento e morte excluem isso",
			family: "já existe outro parentesco",
			hasFather: "já existe um pai",
			hasMother: "já existe uma mãe",
			otherParents: "têm pais diferentes",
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
		hidden: {
			duplicate: "hierdie verhouding bestaan reeds",
			dates: "die geboorte- en sterfdatums sluit dit uit",
			family: "reeds op ’n ander manier verwant",
			hasFather: "daar is reeds ’n pa",
			hasMother: "daar is reeds ’n ma",
			otherParents: "hulle het verskillende ouers",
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
		hidden: {
			duplicate: "यह संबंध पहले से मौजूद है",
			dates: "जन्म और मृत्यु की तारीखों के कारण संभव नहीं",
			family: "पहले से दूसरा रिश्ता है",
			hasFather: "पिता पहले से मौजूद हैं",
			hasMother: "माँ पहले से मौजूद हैं",
			otherParents: "दोनों के माता-पिता अलग हैं",
		},
	},
};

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

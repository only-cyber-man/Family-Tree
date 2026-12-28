// Made-up families for the store pictures: the same sixteen people in every language, with names that fit.
const ROLES = ["tree", "a1", "a2", "b1", "b2", "b3", "b4", "c1", "c2", "c3", "c4", "c5", "d1", "d2", "d3", "d4", "d5"];
const NAMES = {
	en: ["Harper family", "Arthur Harper", "Edith Harper", "George Harper", "Margaret Harper", "Dorothy Ellis", "Walter Ellis", "Helen Bennett", "David Bennett", "James Ellis", "Laura Ellis", "Susan Ellis", "Emma Bennett", "Oliver Bennett", "Jack Ellis", "Lily Ellis", "Ben Ellis"],
	pl: ["Rodzina Kowalskich", "Stanisław Kowalski", "Helena Kowalska", "Jan Kowalski", "Halina Kowalska", "Krystyna Zielińska", "Zbigniew Zieliński", "Anna Wiśniewska", "Piotr Wiśniewski", "Tomasz Zieliński", "Magda Zielińska", "Ewa Zielińska", "Zofia Wiśniewska", "Kuba Wiśniewski", "Antek Zieliński", "Hania Zielińska", "Michał Zieliński"],
	de: ["Familie Becker", "Wilhelm Becker", "Elisabeth Becker", "Klaus Becker", "Ingrid Becker", "Renate Hoffmann", "Dieter Hoffmann", "Sabine Krüger", "Stefan Krüger", "Thomas Hoffmann", "Nicole Hoffmann", "Petra Hoffmann", "Lena Krüger", "Jonas Krüger", "Paul Hoffmann", "Mia Hoffmann", "Felix Hoffmann"],
	fr: ["Famille Moreau", "Marcel Moreau", "Germaine Moreau", "Jacques Moreau", "Monique Moreau", "Colette Girard", "Roger Girard", "Isabelle Laurent", "Philippe Laurent", "Nicolas Girard", "Céline Girard", "Sylvie Girard", "Camille Laurent", "Hugo Laurent", "Louis Girard", "Chloé Girard", "Julien Girard"],
	es: ["Familia García", "Manuel García", "Dolores Romero", "Antonio García", "Carmen Navarro", "Pilar García", "Francisco Castro", "Lucía García", "Javier Molina", "Sergio Castro", "Marta Vidal", "Elena Castro", "Paula Molina", "Diego Molina", "Mateo Castro", "Sofía Castro", "Álvaro Castro"],
	pt: ["Família Silva", "Joaquim Silva", "Conceição Silva", "José Silva", "Teresa Silva", "Helena Costa", "Antônio Costa", "Patrícia Almeida", "Ricardo Almeida", "Marcelo Costa", "Fernanda Costa", "Cláudia Costa", "Beatriz Almeida", "Lucas Almeida", "Pedro Costa", "Laura Costa", "Rafael Costa"],
	hi: ["शर्मा परिवार", "रामनाथ शर्मा", "शांति शर्मा", "महेश शर्मा", "कमला शर्मा", "सरला गुप्ता", "हरीश गुप्ता", "सुनीता वर्मा", "राजेश वर्मा", "अमित गुप्ता", "पूजा गुप्ता", "रेखा गुप्ता", "अनन्या वर्मा", "आरव वर्मा", "रोहन गुप्ता", "दीया गुप्ता", "विकास गुप्ता"],
	af: ["Botha-familie", "Jacobus Botha", "Johanna Botha", "Hendrik Botha", "Magdalena Botha", "Susanna van Wyk", "Gerrit van Wyk", "Annelie Steyn", "Johan Steyn", "Pieter van Wyk", "Marietjie van Wyk", "Elsabe van Wyk", "Anke Steyn", "Ruan Steyn", "Christiaan van Wyk", "Mia van Wyk", "Dirk van Wyk"],
};
export const LANGS = Object.keys(NAMES);
export const nameOf = (lang, role) => NAMES[lang][ROLES.indexOf(role)];

const pad = (n) => String(n).padStart(2, "0");
/** Month and day so many days from today, with the year in which that day gives the wanted age. */
const inDays = (days, age) => {
	const d = new Date(Date.now() + days * 864e5);
	return `${d.getFullYear() - age}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const year = new Date().getFullYear();

/** [role, sex, born, died] */
export const people = () => [
	["a1", "male", "1921-08-05", inDays(9, year - 1998)],
	["a2", "female", "1924-05-12", "2010-04-02"],
	["b1", "male", "1948-08-05", ""],
	["b2", "female", inDays(3, 75), ""],
	["b3", "female", "1945-04-18", ""],
	["b4", "male", "1943-07-30", "2015-06-11"],
	["c1", "female", "1976-06-14", ""],
	["c2", "male", "1974-09-21", ""],
	["c3", "male", "1979-11-09", ""],
	["c4", "female", "1981-03-27", ""],
	["c5", "female", "1971-10-02", ""],
	["d1", "female", "2004-05-23", ""],
	["d2", "male", inDays(16, 18), ""],
	["d3", "male", "2012-04-30", ""],
	["d4", "female", inDays(38, 12), ""],
	["d5", "male", "1999-12-12", ""],
];
/** Whoever holds the phone. */
export const ME = "d1";

const F = "IS_FATHER_OF", M = "IS_MOTHER_OF", W = "IS_MARRIED_TO";
export const links = [
	["a1", W, "a2"], ["a1", F, "b1"], ["a2", M, "b1"], ["a1", F, "b3"], ["a2", M, "b3"],
	["b1", W, "b2"], ["b1", F, "c1"], ["b2", M, "c1"], ["b4", F, "c3"], ["b3", M, "c3"],
	["b4", W, "b3"], ["b3", M, "c5"], ["b4", F, "c5"], ["c5", M, "d5"],
	["c2", W, "c1"], ["c1", M, "d1"], ["c2", F, "d1"], ["c1", M, "d2"], ["c2", F, "d2"],
	["c3", W, "c4"], ["c4", M, "d3"], ["c3", F, "d3"], ["c4", M, "d4"], ["c3", F, "d4"],
];
/** Left out for the picture in which the app suggests them. */
export const GAPS = [["c3", F, "d4"], ["c2", F, "d2"], ["b4", F, "c5"]];

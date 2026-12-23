import { resolveLang, type Lang } from "..";
import { useSettings } from "../../store/settings";
import af from "./af.json";
import countries from "./countries.json";
import de from "./de.json";
import en from "./en.json";
import es from "./es.json";
import fr from "./fr.json";
import hi from "./hi.json";
import pl from "./pl.json";
import pt from "./pt.json";

// Words of the celebrations feature, one file per language, all with the keys of en.json.
export type CelebrateWords = typeof en;

const all: Record<Lang, CelebrateWords> = { en, pl, es, fr, de, pt, af, hi };

/** For code outside React (notifications). */
export const getC = (): CelebrateWords => all[resolveLang(useSettings.getState().language)];

export const useC = (): CelebrateWords => {
	const pref = useSettings((s) => s.language);
	return all[resolveLang(pref)];
};

export const useCountryNames = (): Record<string, string> => {
	const pref = useSettings((s) => s.language);
	return countries[resolveLang(pref)];
};

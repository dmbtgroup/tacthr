import { AR } from "./ar";
import { FR } from "./fr";

export const LANGS = ["en", "fr", "ar"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_COOKIE = "lang";

export function isLang(s: unknown): s is Lang {
  return s === "en" || s === "fr" || s === "ar";
}

/** A company's languages in EN, FR, AR order; English when none is set. */
export function companyLangs(list: readonly string[] | null | undefined): Lang[] {
  const langs = LANGS.filter((l) => list?.includes(l));
  return langs.length ? langs : ["en"];
}

/** Arabic is written right to left. */
export function dirOf(lang: Lang) {
  return lang === "ar" ? "rtl" : "ltr";
}

/** Each language's own name, for the language choices. */
export const LANG_NAMES: Record<Lang, string> = { en: "English", fr: "Français", ar: "العربية" };

const DICTS: Record<Lang, Record<string, string>> = { en: {}, fr: FR, ar: AR };

/** Intl locales: Gregorian dates everywhere, and Western digits in Arabic too. */
const LOCALES: Record<Lang, string> = { en: "en-CA", fr: "fr-CA", ar: "ar-u-nu-latn-ca-gregory" };

/**
 * Translator for one language. Keys are the English text, so English needs no dictionary and any text
 * missing from the French or Arabic one shows in English. `{name}` placeholders are filled from `vars`.
 */
export function makeT(lang: Lang) {
  const dict = DICTS[lang] ?? {};
  const t = (text: string, vars?: Record<string, string | number>) => {
    const s = dict[text] ?? text;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
  };
  return Object.assign(t, {
    lang,
    locale: LOCALES[lang],
    /** Singular or plural by count; `{n}` is the count. */
    n: (n: number, one: string, many: string, vars?: Record<string, string | number>) =>
      t(n === 1 ? one : many, { n, ...vars }),
  });
}

export type T = ReturnType<typeof makeT>;

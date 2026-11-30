/** The product's name: RASD (Results Analytics & Staff Development), رصد in Persian. */
export const APP_NAME = { en: "RASD", fa: "رصد" } as const;
export const APP_FULL_NAME = "Results Analytics & Staff Development";

export function appName(lang: string) {
  return lang === "fa" ? APP_NAME.fa : APP_NAME.en;
}

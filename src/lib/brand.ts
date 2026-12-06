/** The product's name: RASAD (Results Analytics for Staff Assessment & Development), رصد in Persian. */
export const APP_NAME = { en: "RASAD", fa: "رصد" } as const;
export const APP_FULL_NAME = "Results Analytics for Staff Assessment & Development";

export function appName(lang: string) {
  return lang === "fa" ? APP_NAME.fa : APP_NAME.en;
}

/** House Of Management Engineering, who make RASAD: their phone. */
export const MAKER_CONTACT = {
  phone: { tel: "+989131153327", fa: "+۹۸ ۹۱۳ ۱۱۵ ۳۳۲۷", en: "+98 913 115 3327" },
} as const;

export function makerPhone(lang: string) {
  return lang === "fa" ? MAKER_CONTACT.phone.fa : MAKER_CONTACT.phone.en;
}

/** Email: info for new customers and general questions, support for customers already using RASAD. */
export const INFO_EMAIL = "info@shirouyehzad.ir";
export const SUPPORT_EMAIL = "support@shirouyehzad.ir";

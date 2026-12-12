/** The product's name: RASAD (Results Analytics for Staff Assessment & Development), رصد in Arabic. */
export const APP_NAME = { en: "RASAD", ar: "رصد" } as const;
export const APP_FULL_NAME = "Results Analytics for Staff Assessment & Development";

export function appName(lang: string) {
  return lang === "ar" ? APP_NAME.ar : APP_NAME.en;
}

/** House Of Management Engineering, who make RASAD: their phone. */
export const MAKER_CONTACT = {
  phone: { tel: "+989131153327", text: "+98 913 115 3327" },
} as const;

export function makerPhone() {
  return MAKER_CONTACT.phone.text;
}

/** Email: info for new customers and general questions, support for customers already using RASAD. */
export const INFO_EMAIL = "info@shirouyehzad.ir";
export const SUPPORT_EMAIL = "support@shirouyehzad.ir";

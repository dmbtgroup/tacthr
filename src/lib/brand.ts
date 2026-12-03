/** The product's name: RASD (Results Analytics & Staff Development), رصد in Persian. */
export const APP_NAME = { en: "RASD", fa: "رصد" } as const;
export const APP_FULL_NAME = "Results Analytics & Staff Development";

export function appName(lang: string) {
  return lang === "fa" ? APP_NAME.fa : APP_NAME.en;
}

/** House Of Management Engineering, who make RASD: their address and phone. */
export const MAKER_CONTACT = {
  address: { fa: "ایران، اصفهان، خیابان فردوسی، کوی بهشت، شماره ۳۵", en: "No. 35, Behesht Alley, Ferdowsi St., Isfahan, Iran" },
  phone: { tel: "+989131153327", fa: "+۹۸ ۹۱۳ ۱۱۵ ۳۳۲۷", en: "+98 913 115 3327" },
} as const;

export function makerAddress(lang: string) {
  return lang === "fa" ? MAKER_CONTACT.address.fa : MAKER_CONTACT.address.en;
}

export function makerPhone(lang: string) {
  return lang === "fa" ? MAKER_CONTACT.phone.fa : MAKER_CONTACT.phone.en;
}

/** Email: info for new customers and general questions, support for customers already using RASD. */
export const INFO_EMAIL = "info@shirouyehzad.ir";
export const SUPPORT_EMAIL = "support@shirouyehzad.ir";

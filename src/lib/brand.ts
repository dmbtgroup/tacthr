/** The product's name: RASAD (Results Analytics for Staff Assessment & Development), رصد in Arabic. */
export const APP_NAME = { en: "RASAD", ar: "رصد" } as const;
export const APP_FULL_NAME = "Results Analytics for Staff Assessment & Development";

export function appName(lang: string) {
  return lang === "ar" ? APP_NAME.ar : APP_NAME.en;
}

/** DMBT, who make RASAD: their phone. */
export const MAKER_CONTACT = {
  phone: { tel: "+16478739585", text: "+1 647 873 9585" },
} as const;

export function makerPhone() {
  return MAKER_CONTACT.phone.text;
}

/** Email: sales for new customers and general questions, support for customers already using RASAD. */
export const INFO_EMAIL = "sales@dmbtgroup.com";
export const SUPPORT_EMAIL = "support@dmbtgroup.com";

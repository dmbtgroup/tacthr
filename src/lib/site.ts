/**
 * The public site: one address per language for each public page, and what search engines are told.
 * Pure functions, tested in site.test.ts; robots.ts, sitemap.ts and the pages' metadata use them.
 */

export const SITE_URL = "https://tacthr.dmbtgroup.com";

export type SiteLang = "en" | "fa";

/** The public pages, English address and Persian twin. */
export const PUBLIC_PAGES: Record<SiteLang, string>[] = [
  { en: "/", fa: "/fa" },
  { en: "/pricing", fa: "/fa/pricing" },
  { en: "/signin", fa: "/fa/signin" },
];

/** The language a public address is in, or null for any other page. */
export function langOfPath(path: string): SiteLang | null {
  const p = path.replace(/\/+$/, "") || "/";
  for (const page of PUBLIC_PAGES) {
    if (page.en === p) return "en";
    if (page.fa === p) return "fa";
  }
  return null;
}

/** The same page in the other language (or in `to`); the home page for anything else. */
export function twinOf(path: string, to: SiteLang): string {
  const p = path.replace(/\/+$/, "") || "/";
  const page = PUBLIC_PAGES.find((x) => x.en === p || x.fa === p);
  return page ? page[to] : PUBLIC_PAGES[0][to];
}

/** <link rel="canonical"> and hreflang alternates for a public page. */
export function alternatesFor(path: string) {
  const page = PUBLIC_PAGES.find((x) => x.en === path || x.fa === path) ?? PUBLIC_PAGES[0];
  return {
    canonical: `${SITE_URL}${path === "/" ? "" : path}` || SITE_URL,
    languages: {
      en: `${SITE_URL}${page.en === "/" ? "" : page.en}`,
      "fa-IR": `${SITE_URL}${page.fa}`,
      "x-default": `${SITE_URL}${page.en === "/" ? "" : page.en}`,
    },
  };
}

/** The app's own pages, which search engines are kept out of. */
export const PRIVATE_PREFIXES = [
  "/login", "/try", "/demo", "/platform", "/home", "/staff", "/users", "/settings", "/factors", "/evaluations",
  "/reports", "/people", "/me", "/notifications", "/account", "/api", "/lang",
];

export function robotsRules() {
  return {
    rules: [{ userAgent: "*", allow: PUBLIC_PAGES.flatMap((p) => [p.en, p.fa]), disallow: PRIVATE_PREFIXES }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

export function sitemapEntries() {
  return PUBLIC_PAGES.flatMap((page) =>
    (["en", "fa"] as const).map((lang) => ({
      url: `${SITE_URL}${page[lang] === "/" ? "" : page[lang]}`,
      changeFrequency: "monthly" as const,
      priority: page.en === "/" ? 1 : 0.7,
      alternates: { languages: { en: `${SITE_URL}${page.en === "/" ? "" : page.en}`, "fa-IR": `${SITE_URL}${page.fa}` } },
    })),
  );
}

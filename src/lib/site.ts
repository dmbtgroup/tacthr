/**
 * The public site: one address per language for each public page, and what search engines are told.
 * Pure functions, tested in site.test.ts; robots.ts, sitemap.ts and the pages' metadata use them.
 */

export const SITE_URL = "https://tacthr.dmbtgroup.com";

export const SITE_LANGS = ["en", "fr", "ar"] as const;
export type SiteLang = (typeof SITE_LANGS)[number];

/** The public pages: English address, French and Arabic twins. */
export const PUBLIC_PAGES: Record<SiteLang, string>[] = [
  { en: "/", fr: "/fr", ar: "/ar" },
  { en: "/pricing", fr: "/fr/pricing", ar: "/ar/pricing" },
  { en: "/signin", fr: "/fr/signin", ar: "/ar/signin" },
];

const clean = (path: string) => path.replace(/\/+$/, "") || "/";
const full = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;
const pageOf = (path: string) => PUBLIC_PAGES.find((x) => SITE_LANGS.some((l) => x[l] === path));

/** The language a public address is in, or null for any other page. */
export function langOfPath(path: string): SiteLang | null {
  const p = clean(path);
  for (const page of PUBLIC_PAGES) for (const l of SITE_LANGS) if (page[l] === p) return l;
  return null;
}

/** The same page in another language; the home page for anything else. */
export function twinOf(path: string, to: SiteLang): string {
  return (pageOf(clean(path)) ?? PUBLIC_PAGES[0])[to];
}

/** <link rel="canonical"> and hreflang alternates for a public page. */
export function alternatesFor(path: string) {
  const page = pageOf(path) ?? PUBLIC_PAGES[0];
  return {
    canonical: full(path),
    languages: { en: full(page.en), fr: full(page.fr), ar: full(page.ar), "x-default": full(page.en) },
  };
}

/** The app's own pages, which search engines are kept out of. */
export const PRIVATE_PREFIXES = [
  "/login", "/try", "/demo", "/platform", "/home", "/staff", "/users", "/settings", "/factors", "/evaluations",
  "/reports", "/people", "/me", "/notifications", "/account", "/api", "/lang",
];

export function robotsRules() {
  return {
    rules: [{ userAgent: "*", allow: PUBLIC_PAGES.flatMap((p) => SITE_LANGS.map((l) => p[l])), disallow: PRIVATE_PREFIXES }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

export function sitemapEntries() {
  return PUBLIC_PAGES.flatMap((page) =>
    SITE_LANGS.map((lang) => ({
      url: full(page[lang]),
      changeFrequency: "monthly" as const,
      priority: page.en === "/" ? 1 : 0.7,
      alternates: { languages: { en: full(page.en), fr: full(page.fr), ar: full(page.ar) } },
    })),
  );
}

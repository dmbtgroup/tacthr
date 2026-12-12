import { test } from "node:test";
import assert from "node:assert/strict";
import { alternatesFor, langOfPath, robotsRules, sitemapEntries, SITE_URL, twinOf } from "./site";

test("each public page has an English, a French and an Arabic address", () => {
  assert.equal(langOfPath("/"), "en");
  assert.equal(langOfPath("/fr"), "fr");
  assert.equal(langOfPath("/ar/"), "ar");
  assert.equal(langOfPath("/pricing"), "en");
  assert.equal(langOfPath("/fr/pricing"), "fr");
  assert.equal(langOfPath("/ar/signin"), "ar");
  assert.equal(langOfPath("/fa"), null);
  assert.equal(langOfPath("/home"), null);
  assert.equal(langOfPath("/demo"), null);
});

test("the language switch goes to the twin page", () => {
  assert.equal(twinOf("/", "fr"), "/fr");
  assert.equal(twinOf("/ar", "en"), "/");
  assert.equal(twinOf("/pricing", "ar"), "/ar/pricing");
  assert.equal(twinOf("/fr/pricing", "ar"), "/ar/pricing");
  assert.equal(twinOf("/somewhere", "fr"), "/fr");
});

test("canonical and hreflang links", () => {
  const home = alternatesFor("/fr");
  assert.equal(home.canonical, `${SITE_URL}/fr`);
  assert.deepEqual(home.languages, { en: SITE_URL, fr: `${SITE_URL}/fr`, ar: `${SITE_URL}/ar`, "x-default": SITE_URL });
  const pricing = alternatesFor("/pricing");
  assert.equal(pricing.canonical, `${SITE_URL}/pricing`);
  assert.equal(pricing.languages.ar, `${SITE_URL}/ar/pricing`);
});

test("robots.txt allows the public pages and keeps the app out", () => {
  const r = robotsRules();
  assert.ok(r.rules[0].allow.includes("/fr/pricing"));
  assert.ok(r.rules[0].allow.includes("/ar/signin"));
  for (const p of ["/login", "/home", "/demo", "/try", "/reports"]) assert.ok(r.rules[0].disallow.includes(p));
  assert.equal(r.sitemap, `${SITE_URL}/sitemap.xml`);
});

test("the sitemap lists every public page in all three languages, with alternates", () => {
  const s = sitemapEntries();
  assert.equal(s.length, 9);
  assert.ok(s.some((e) => e.url === `${SITE_URL}/ar/pricing` && e.alternates.languages.en === `${SITE_URL}/pricing`));
});

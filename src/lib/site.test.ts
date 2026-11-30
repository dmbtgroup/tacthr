import { test } from "node:test";
import assert from "node:assert/strict";
import { alternatesFor, langOfPath, robotsRules, sitemapEntries, SITE_URL, twinOf } from "./site";

test("each public page has an English and a Persian address", () => {
  assert.equal(langOfPath("/"), "en");
  assert.equal(langOfPath("/fa"), "fa");
  assert.equal(langOfPath("/fa/"), "fa");
  assert.equal(langOfPath("/pricing"), "en");
  assert.equal(langOfPath("/fa/pricing"), "fa");
  assert.equal(langOfPath("/home"), null);
  assert.equal(langOfPath("/demo"), null);
});

test("the language switch goes to the twin page", () => {
  assert.equal(twinOf("/", "fa"), "/fa");
  assert.equal(twinOf("/fa", "en"), "/");
  assert.equal(twinOf("/pricing", "fa"), "/fa/pricing");
  assert.equal(twinOf("/fa/pricing", "en"), "/pricing");
  assert.equal(twinOf("/somewhere", "fa"), "/fa");
});

test("canonical and hreflang links", () => {
  const home = alternatesFor("/fa");
  assert.equal(home.canonical, `${SITE_URL}/fa`);
  assert.deepEqual(home.languages, { en: SITE_URL, "fa-IR": `${SITE_URL}/fa`, "x-default": SITE_URL });
  const pricing = alternatesFor("/pricing");
  assert.equal(pricing.canonical, `${SITE_URL}/pricing`);
  assert.equal(pricing.languages["fa-IR"], `${SITE_URL}/fa/pricing`);
});

test("robots.txt allows the public pages and keeps the app out", () => {
  const r = robotsRules();
  assert.ok(r.rules[0].allow.includes("/fa/pricing"));
  for (const p of ["/login", "/home", "/demo", "/try", "/reports"]) assert.ok(r.rules[0].disallow.includes(p));
  assert.equal(r.sitemap, `${SITE_URL}/sitemap.xml`);
});

test("the sitemap lists every public page in both languages, with alternates", () => {
  const s = sitemapEntries();
  assert.equal(s.length, 6);
  assert.ok(s.some((e) => e.url === `${SITE_URL}/fa/pricing` && e.alternates.languages.en === `${SITE_URL}/pricing`));
});

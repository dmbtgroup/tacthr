import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { makeT } from "@/lib/i18n";
import { APP_FULL_NAME, appName } from "@/lib/brand";
import { DEMO_SLUG, demoCompany } from "@/lib/demo";
import { alternatesFor, SITE_URL, twinOf, type SiteLang } from "@/lib/site";
import { PublicFooter, PublicHeader } from "../PublicFrame";
import { DemoCard, type DemoPerson } from "./DemoCard";

/** Titles and descriptions in the words people search for. */
const SEO = {
  en: {
    headline: "RASD: staff performance evaluation software",
    summary:
      "Evaluate staff on weighted efficiency and effectiveness factors, with up to three scorers per person, automatic averages, reminders and reports. In English and Persian.",
  },
  fa: {
    headline: "رصد: نرم‌افزار ارزیابی عملکرد کارکنان",
    summary:
      "ارزیابی عملکرد کارکنان بر اساس شاخص‌های وزن‌دار کارایی و اثربخشی، با حداکثر سه امتیازدهنده برای هر نفر، میانگین خودکار، یادآوری و گزارش. به فارسی و انگلیسی، با تاریخ شمسی.",
  },
};

export function landingMetadata(lang: SiteLang): Metadata {
  const path = twinOf("/", lang);
  const s = SEO[lang];
  const image = { url: `${SITE_URL}/og/${lang}.png`, width: 1200, height: 630, alt: s.headline };
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: s.headline },
    description: s.summary,
    alternates: alternatesFor(path),
    openGraph: {
      type: "website",
      url: alternatesFor(path).canonical,
      siteName: appName(lang),
      title: s.headline,
      description: s.summary,
      locale: lang === "fa" ? "fa_IR" : "en_US",
      images: [image],
    },
    twitter: { card: "summary_large_image", title: s.headline, description: s.summary, images: [image.url] },
  };
}

/** Organization and SoftwareApplication, with the yearly prices of the pricing page. */
function jsonLd(lang: SiteLang) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "DMBT",
      url: SITE_URL,
      logo: `${SITE_URL}/tacthr-mark.png`,
      email: "support@dmbtgroup.com",
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "RASD",
      alternateName: ["رصد", APP_FULL_NAME],
      url: alternatesFor(twinOf("/", lang)).canonical,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: ["en", "fa"],
      description: SEO[lang].summary,
      offers:
        lang === "fa"
          ? { "@type": "AggregateOffer", priceCurrency: "IRR", lowPrice: 250000000, highPrice: 2860000000, offerCount: 20 }
          : { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: 490, highPrice: 5610, offerCount: 20 },
    },
  ];
}

/** The demo people, one per role, for the sign-in card. */
async function demoPeople(lang: SiteLang): Promise<{ company: string; people: DemoPerson[] }> {
  const t = makeT(lang);
  const org = (await db.organization.findUnique({ where: { slug: DEMO_SLUG } })) ?? (await demoCompany());
  const roles = [
    ["HR", t("HR")],
    ["CEO", t("CEO / board")],
    ["MANAGER", t("Supervisor")],
    ["EMPLOYEE", t("Employee")],
  ] as const;
  const people: DemoPerson[] = [];
  for (const [role, label] of roles) {
    const u = await db.user.findFirst({
      where: { organizationId: org.id, role, active: true },
      include: { employee: { select: { code: true } } },
      orderBy: { employee: { code: "asc" } },
    });
    if (u) people.push({ role, label: `${label} · ${u.name}`, email: u.email });
  }
  // The demo company is Persian; the English page names it in English.
  const company = lang === "en" && /[\u0600-\u06FF]/.test(org.name) ? "Sample Company" : org.name;
  return { company, people };
}

/**
 * The public home page, entirely in one language (/ English, /fa Persian), in the Belcentra format: the
 * product shown in real screenshots of the demo, a demo card that signs straight in, and contact.
 */
export async function Landing({ lang }: { lang: SiteLang }) {
  const t = makeT(lang);
  const pic = (name: string) => `/home/${lang}/${name}.webp`;
  const { company, people } = await demoPeople(lang);
  const pricing = twinOf("/pricing", lang);
  return (
    <div className="lp lp-dark" lang={lang} dir={lang === "fa" ? "rtl" : "ltr"}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang)) }} />
      <PublicHeader lang={lang} path={twinOf("/", lang)} />
      <main className="lp-wrap">
        <section className="lp-hero">
          <div>
            <p className="lp-eyebrow">{t("Staff performance evaluation, made fair.")}</p>
            <h1>
              {t("Every person,")}
              <span className="lp-accent">{t("fairly evaluated.")}</span>
            </h1>
            <p className="lp-lead">
              {t("Weighted efficiency and effectiveness factors, up to three scorers per person, and clear results for HR, managers and staff, in Persian and English, on any device.")}
            </p>
            <div className="lp-buttons">
              <a className="lp-btn lp-btn-fill" href="#demo">{t("Try the demo")}</a>
              <Link className="lp-btn lp-btn-line" href={pricing}>{t("See pricing")}</Link>
            </div>
          </div>
          <div className="lp-frame">
            <div className="lp-frame-bar" aria-hidden>
              <span />
              <span />
              <span />
            </div>
            <img src={pic("hero")} width={1400} height={546} alt={t("The organization report: average scores, the trend over the periods and departments compared")} />
          </div>
        </section>

        <section className="lp-feature">
          <div className="lp-text">
            <p className="lp-eyebrow">{t("Scoring")}</p>
            <h2>{t("Scored by the people who know the work.")}</h2>
            <p className="lp-muted">
              {t("The supervisor and up to two more scorers each score the person from 1 to 5 on every factor, with the meaning of each option in front of them. The result is the average, worked out for you.")}
            </p>
            <ul className="lp-checks">
              <li>{t("Up to three scorers per person")}</li>
              <li>{t("Points and totals as you score")}</li>
              <li>{t("Ready-made factors, or your own")}</li>
            </ul>
          </div>
          <div className="lp-shot">
            <img src={pic("scoring")} width={1400} height={588} loading="lazy" alt={t("The scoring form: each factor's weight, a score from 1 to 5 and the points earned")} />
          </div>
        </section>

        <section className="lp-feature lp-flip">
          <div className="lp-text">
            <p className="lp-eyebrow">{t("Reports")}</p>
            <h2>{t("See strengths at a glance.")}</h2>
            <p className="lp-muted">
              {t("Each person's profile across the efficiency and effectiveness factors, against their department and the whole company. Trends over the periods show who is improving and where to help.")}
            </p>
          </div>
          <div className="lp-shot">
            <img src={pic("report")} width={1100} height={946} loading="lazy" alt={t("A radar chart of one person's efficiency factors against their department and the company")} />
          </div>
        </section>

        <section className="lp-feature">
          <div className="lp-text">
            <p className="lp-eyebrow">{t("Notifications")}</p>
            <h2>{t("Nobody misses a deadline.")}</h2>
            <p className="lp-muted">
              {t("HR is told when a period should open and each time a scorer completes. Scorers are reminded before the deadline, and two periods in a row under 50 % raise an alert.")}
            </p>
            <ul className="lp-checks">
              <li>{t("Reminders to scorers who haven't finished")}</li>
              <li>{t("HR follows every scoring as it comes in")}</li>
              <li>{t("Alerts for two periods in a row under 50 %")}</li>
            </ul>
          </div>
          <div className="lp-stack">
            <div className="lp-shot">
              <img src={pic("notifications")} width={1400} loading="lazy" alt={t("The notifications list")} />
            </div>
            <div className="lp-shot">
              <img src={pic("alerts")} width={1400} height={288} loading="lazy" alt={t("An alert for people under 50 % two periods in a row, with HR's decision")} />
            </div>
          </div>
        </section>

        <section className="lp-boxes">
          <div className="lp-box">
            <h3>{t("Your factors or ours")}</h3>
            <p>{t("Ready-made efficiency and effectiveness factors, or your own, each with its weight.")}</p>
          </div>
          <div className="lp-box">
            <h3>{t("Yearly to monthly")}</h3>
            <p>{t("Evaluate once a year, every 6 months, every season or every month.")}</p>
          </div>
          <div className="lp-box">
            <h3>{t("Import from Excel")}</h3>
            <p>{t("Bring in your staff list in one go, departments and supervisors included.")}</p>
          </div>
          <div className="lp-box">
            <h3>{t("Persian and English")}</h3>
            <p>{t("Every screen in both languages, with Jalali dates in Persian.")}</p>
          </div>
        </section>

        <section className="lp-demo" id="demo">
          <div>
            <p className="lp-eyebrow">{t("Try the demo")}</p>
            <h2>{t("Step inside a real company.")}</h2>
            <p className="lp-muted">
              {t("{company} is a made-up company with staff, scores and reports filled in. Choose who you want to be and sign in: score your team, read the reports, follow up the alerts.", { company })}
            </p>
          </div>
          <DemoCard
            lang={lang}
            company={company}
            people={people}
            text={{ demo: t("Demo"), signInAs: t("Sign in as"), email: t("Email"), password: t("Password"), button: t("Sign in to the demo") }}
          />
        </section>

        <section className="lp-contact">
          <h2>{t("Want RASD for your company?")}</h2>
          <p className="lp-muted">
            {t("We set up your company and import your staff, and you are ready to score.")}{" "}
            <Link href={pricing} className="lp-accent-link" style={{ color: "var(--lp-accent)", fontWeight: 700 }}>
              {t("See pricing")} <span className="inline-block rtl:rotate-180" aria-hidden>→</span>
            </Link>
          </p>
          <div className="lp-contact-boxes">
            <a className="lp-box" href="mailto:support@dmbtgroup.com">
              <h3>{t("Email us")}</h3>
              <p><b dir="ltr">support@dmbtgroup.com</b></p>
            </a>
            <Link className="lp-box" href={twinOf("/signin", lang)}>
              <h3>{t("Already a customer?")}</h3>
              <p><b>{t("Sign in at your company's address")}</b></p>
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter lang={lang} />
    </div>
  );
}

import type { Metadata } from "next";
import { getPrices, priceSpan, type Prices } from "@/lib/pricing";
import Link from "next/link";
import { db } from "@/lib/db";
import { makeT } from "@/lib/i18n";
import { APP_FULL_NAME, appName, INFO_EMAIL, MAKER_CONTACT, makerPhone, SUPPORT_EMAIL } from "@/lib/brand";
import { DEMO_SLUG, demoCompany } from "@/lib/demo";
import { alternatesFor, SITE_URL, twinOf, type SiteLang } from "@/lib/site";
import { PublicFooter, PublicHeader } from "../PublicFrame";
import { DemoCard, type DemoPerson } from "./DemoCard";
import { HeroVideo } from "./HeroVideo";
import { INTRO_SCRIPT, PageBackground } from "./PageBackground";

/** Titles and descriptions in the words people search for. */
const SEO = {
  en: {
    headline: "RASAD: AI-based staff performance assessment",
    summary:
      "AI-based staff performance assessment: your company's AI scores every person with a reason for each score, beside up to three human scorers, on weighted efficiency and effectiveness factors, with automatic averages, reminders and reports. In English and Persian.",
  },
  fa: {
    headline: "رصد: ارزیابی عملکرد کارکنان مبتنی بر هوش مصنوعی",
    summary:
      "ارزیابی عملکرد کارکنان مبتنی بر هوش مصنوعی: هوش مصنوعی شرکت شما به هر نفر با دلیل هر امتیاز نمره می‌دهد، کنار حداکثر سه امتیازدهنده انسانی، بر اساس شاخص‌های وزن‌دار کارایی و اثربخشی، با میانگین خودکار، یادآوری و گزارش. به فارسی و انگلیسی، با تاریخ شمسی.",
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
function jsonLd(lang: SiteLang, prices: Prices) {
  const toman = priceSpan(prices, "toman");
  const usd = priceSpan(prices, "usd");
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "DMBT",
      url: SITE_URL,
      logo: `${SITE_URL}/tacthr-mark.png`,
      email: INFO_EMAIL,
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "RASAD",
      alternateName: ["رصد", APP_FULL_NAME],
      url: alternatesFor(twinOf("/", lang)).canonical,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: ["en", "fa"],
      description: SEO[lang].summary,
      // Toman are tens of rials.
      offers:
        lang === "fa"
          ? toman && { "@type": "AggregateOffer", priceCurrency: "IRR", lowPrice: toman.low * 10, highPrice: toman.high * 10, offerCount: toman.count }
          : usd && { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: usd.low, highPrice: usd.high, offerCount: usd.count },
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
  const [{ company, people }, prices] = await Promise.all([demoPeople(lang), getPrices()]);
  const from = priceSpan(prices, lang === "fa" ? "toman" : "usd")?.low;
  const pricing = twinOf("/pricing", lang);
  const num = (n: number) => new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(n);
  return (
    <div className="lp lp-dark lp-home" lang={lang} dir={lang === "fa" ? "rtl" : "ltr"}>
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <PageBackground />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang, prices)) }} />
      <PublicHeader lang={lang} path={twinOf("/", lang)} />
      <main className="lp-wrap">
        <section className="lp-hero">
          <div>
            <p className="lp-eyebrow">{t("AI-based staff assessment")}</p>
            <h1>
              {t("Performance reviews, assessed by AI")}
              <span className="lp-accent">{t("and trusted by people.")}</span>
            </h1>
            <p className="lp-lead">
              {t("Your company's AI scores every person on weighted efficiency and effectiveness factors, with a reason for each score, beside their supervisor and up to two more scorers. It can even build your whole set of factors. HR approves, and staff see clear results. In Persian and English, on any device.")}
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
            <img src={pic("hero-figures")} width={1400} height={158} alt={t("The organization report: average scores, the trend over the periods and departments compared")} />
            <div className="lp-hero-charts">
              <HeroVideo src={`/home/${lang}/trend.mp4`} poster={pic("trend")} label={t("Organization average over the periods")} />
              <HeroVideo src={`/home/${lang}/departments.mp4`} poster={pic("departments")} label={t("Departments compared")} />
            </div>
          </div>
        </section>

        <section className="lp-strip">
          <div>
            <h2>{t("Step inside a made-up company")}</h2>
            <p>{t("Staff, scores and reports already filled in. No sign-up: choose who you want to be and look around.")}</p>
          </div>
          <a className="lp-btn lp-btn-fill" href="#demo">{t("Open the demo")}</a>
        </section>

        <section className="lp-block" id="problem">
          <p className="lp-eyebrow">{t("The problem")}</p>
          <h2>{t("Why yearly reviews go wrong")}</h2>
          <p className="lp-muted lp-narrow">{t("Most companies still run performance reviews the way they always have, and meet the same three problems every year.")}</p>
          <div className="lp-cols">
            <div className="lp-box">
              <h3>{t("One opinion decides a whole year")}</h3>
              <p>{t("One person scores, and that one number drives raises, promotions and morale, fair or not.")}</p>
            </div>
            <div className="lp-box">
              <h3>{t("Paper and Excel take weeks")}</h3>
              <p>{t("Forms go from hand to hand, versions get mixed up, and HR spends weeks chasing missing scores.")}</p>
            </div>
            <div className="lp-box">
              <h3>{t("Staff don't trust the result")}</h3>
              <p>{t("When nobody can see how a score was reached, every result is argued with, even the right ones.")}</p>
            </div>
          </div>
          <p className="lp-answer">
            <b>{t("RASAD fixes all three:")}</b> {t("AI-based scoring with a reason for every score, up to three human scorers, and weighted factors everyone can see.")}
          </p>
        </section>

        <section className="lp-block" id="how">
          <p className="lp-eyebrow">{t("How it works")}</p>
          <h2>{t("From an Excel file to AI-assessed reports, in three steps")}</h2>
          <ol className="lp-cols lp-steps">
            <li className="lp-box">
              <span className="lp-num">{num(1)}</span>
              <h3>{t("Import your staff from Excel")}</h3>
              <p>{t("Bring in your staff list in one go, departments and supervisors included.")}</p>
            </li>
            <li className="lp-box">
              <span className="lp-num">{num(2)}</span>
              <h3>{t("Connect your AI")}</h3>
              <p>{t("It suggests factors that fit your work, or builds the whole set. Or use ready-made factors or your own, evaluated yearly, every 6 months, every season or every month.")}</p>
            </li>
            <li className="lp-box">
              <span className="lp-num">{num(3)}</span>
              <h3>{t("The AI and your scorers score, RASAD does the rest")}</h3>
              <p>{t("The AI and each scorer score every factor from 1 to 5, the AI with a reason. RASAD works out the points and averages, reminds whoever hasn't finished and builds the reports.")}</p>
            </li>
          </ol>
        </section>

        <section className="lp-feature" id="ai">
          <div className="lp-text">
            <p className="lp-eyebrow">{t("AI assessment")}</p>
            <h2>{t("Your company's own AI joins the review.")}</h2>
            <p className="lp-muted">
              {t("Connect the AI your company already uses: Claude, ChatGPT or your own. It scores each person as a fourth scorer, with a reason for every score, and suggests factors that fit your work. HR stays in charge: every suggested factor waits for approval, and the AI can be switched off for anyone.")}
            </p>
            <ul className="lp-checks">
              <li>{t("A fourth scorer, with a reason for every score")}</li>
              <li>{t("Factors suggested for your company, approved by HR")}</li>
              <li>{t("Or let the AI build your whole set of factors")}</li>
            </ul>
          </div>
          <div className="lp-shot">
            <img src={pic("ai-suggestions")} width={1400} loading="lazy" alt={t("Factors suggested by the company's AI, each waiting for HR to accept or reject")} />
          </div>
        </section>

        <section className="lp-feature lp-flip">
          <div className="lp-text">
            <p className="lp-eyebrow">{t("Scoring")}</p>
            <h2>{t("Scored by the people who know the work, not just one boss.")}</h2>
            <p className="lp-muted">
              {t("The supervisor and up to two more scorers each score the person from 1 to 5 on every factor, with the meaning of each option in front of them. The result is the average, worked out for you.")}
            </p>
            <ul className="lp-checks">
              <li>{t("Up to three scorers per person, plus your AI")}</li>
              <li>{t("Points and totals as you score")}</li>
              <li>{t("Ready-made factors, or your own")}</li>
            </ul>
          </div>
          <div className="lp-shot">
            <img src={pic("scoring")} width={1400} height={588} loading="lazy" alt={t("The scoring form: each factor's weight, a score from 1 to 5 and the points earned")} />
          </div>
        </section>

        <section className="lp-feature">
          <div className="lp-text">
            <p className="lp-eyebrow">{t("Reports")}</p>
            <h2>{t("See who is improving, and where to help.")}</h2>
            <p className="lp-muted">
              {t("Each person's profile across the efficiency and effectiveness factors, against their department and the whole company. Trends over the periods show who is improving and where to help.")}
            </p>
          </div>
          <div className="lp-shot">
            <HeroVideo src={`/home/${lang}/report.mp4`} poster={pic("report-still")} label={t("A radar chart of one person's efficiency factors against their department and the company")} />
          </div>
        </section>

        <section className="lp-feature lp-flip">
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
            <h3>{t("Your factors, ours or your AI's")}</h3>
            <p>{t("Ready-made factors, your own, or a set your AI builds, each with its weight.")}</p>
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

        <section className="lp-teaser">
          <p className="lp-eyebrow">{t("Pricing")}</p>
          <h2>{t("Simple pricing, sized to your company")}</h2>
          {from != null && (
            <p className="lp-price">{lang === "fa" ? t("From {price} toman a year", { price: num(from) }) : t("From {price} a year", { price: `$${num(from)}` })}</p>
          )}
          <p className="lp-muted lp-narrow">{t("The price depends only on how many staff you evaluate, and how often, so a small company doesn't pay what a large one does. Every feature in every plan.")}</p>
          <Link className="lp-btn lp-btn-line" href={pricing}>{t("See pricing")}</Link>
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

        <section className="lp-block">
          <p className="lp-eyebrow">{t("After you buy")}</p>
          <h2>{t("We set it up, you start scoring")}</h2>
          <p className="lp-muted lp-narrow">{t("Setup takes about one week, and we do it with you.")}</p>
          <ol className="lp-cols lp-timeline">
            <li>
              <span>{t("Day 1")}</span>
              <h3>{t("Your company is created")}</h3>
              <p className="lp-muted">{t("Your company gets its own address and your HR account is ready to sign in.")}</p>
            </li>
            <li>
              <span>{t("During the first week")}</span>
              <h3>{t("Staff and factors are brought in")}</h3>
              <p className="lp-muted">{t("Your staff list is imported from Excel, and your factors and weights are set.")}</p>
            </li>
            <li>
              <span>{t("After about a week")}</span>
              <h3>{t("You run your first period")}</h3>
              <p className="lp-muted">{t("HR opens the period, scorers are reminded, and the reports fill in as the scores arrive.")}</p>
            </li>
          </ol>
        </section>

        <section className="lp-block" id="faq">
          <p className="lp-eyebrow">{t("FAQ")}</p>
          <h2>{t("Questions HR teams ask us")}</h2>
          <div className="lp-faq">
            {[
              [t("Does RASAD use AI?"), t("Yes. RASAD works with your company's own AI. Once connected, it scores every person as a fourth scorer with a reason for each score, and suggests factors, or builds the whole set, for HR to approve. It sees only names and personnel IDs, never salaries or other scorers' scores.")],
              [t("Can we use our own factors?"), t("Yes. Use the ready-made efficiency and effectiveness factors, or define your own and give each one its weight.")],
              [t("Can a scorer be changed?"), t("Yes. HR can change a person's supervisor or other scorers at any time, or give a whole department a new scorer at once.")],
              [t("What happens if someone is under 50 % twice in a row?"), t("HR gets an alert and records a decision, so it is followed up early, with a conversation, training or a change of role.")],
              [t("Does RASAD work in Persian with Jalali dates?"), t("Yes. Every screen is in Persian and English, and Persian screens use Jalali dates.")],
              [t("What will it cost for our company?"), t("It depends on how many staff you evaluate and how often. The pricing page shows the price for every size.")],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p className="lp-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lp-contact">
          <h2>{t("Want RASAD for your company?")}</h2>
          <p className="lp-muted">
            {t("We set up your company and import your staff, and you are ready to score.")}{" "}
            <Link href={pricing} className="lp-accent-link" style={{ color: "var(--lp-accent)", fontWeight: 700 }}>
              {t("See pricing")} <span className="inline-block rtl:rotate-180" aria-hidden>→</span>
            </Link>
          </p>
          <div className="lp-contact-boxes">
            <div className="lp-box">
              <h3>{t("Email us")}</h3>
              <p><a href={`mailto:${INFO_EMAIL}`}><b dir="ltr">{INFO_EMAIL}</b></a></p>
              <p className="lp-mail-note">{t("Support for customers:")} <a href={`mailto:${SUPPORT_EMAIL}`} dir="ltr">{SUPPORT_EMAIL}</a></p>
            </div>
            <Link className="lp-box" href={twinOf("/signin", lang)}>
              <h3>{t("Already a customer?")}</h3>
              <p><b>{t("Sign in with your email and password")}</b></p>
            </Link>
            <a className="lp-box" href={`tel:${MAKER_CONTACT.phone.tel}`}>
              <h3>{t("Call us")}</h3>
              <p><b dir="ltr">{makerPhone(lang)}</b></p>
            </a>
          </div>
        </section>
      </main>
      <PublicFooter lang={lang} />
    </div>
  );
}

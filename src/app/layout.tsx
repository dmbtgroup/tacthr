import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLang, getT } from "@/lib/i18n/server";
import { dirOf } from "@/lib/i18n";
import { I18nProvider } from "@/components/I18nProvider";
import { appName } from "@/lib/brand";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: appName(t.lang), template: `%s · ${appName(t.lang)}` },
    description: t("Staff performance evaluation, by DMBT"),
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} dir={dirOf(lang)} suppressHydrationWarning>
      <head>
        {/* Vazirmatn reads well in Arabic and Latin scripts alike. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <I18nProvider lang={lang}>{children}</I18nProvider>
      </body>
    </html>
  );
}

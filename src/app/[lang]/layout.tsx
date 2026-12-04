import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import "@fontsource/michroma/latin-400.css";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "@/styles/globals.css";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { Chargeur } from "@/components/musee/Chargeur";
import { MondeHote } from "@/components/musee/MondeHote";
import { LANGUES, accueil, estLangue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGUES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!estLangue(lang)) return {};
  const d = DICTIONNAIRES[lang].meta;
  return {
    title: { default: d.titre, template: d.gabarit },
    description: d.description,
    applicationName: DICTIONNAIRES[lang].ui.marque,
    authors: [{ name: "Équipe 404" }],
    alternates: {
      canonical: accueil(lang),
      languages: Object.fromEntries(LANGUES.map((l) => [l, accueil(l)])),
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#5d666b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // plein écran sur les téléphones à encoche : les marges de sécurité sont gérées en CSS (env(safe-area-inset-*))
  viewportFit: "cover",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!estLangue(lang)) notFound();
  const ui = DICTIONNAIRES[lang].ui;
  return (
    <html lang={lang}>
      <body>
        <a className="skip-link" href="#contenu">
          {ui.allerAuContenu}
        </a>
        {/* sans JavaScript, pas de monde 3D : l'écran de chargement ne doit pas rester */}
        <noscript>
          <style>{".chargeur-musee{display:none!important}"}</style>
        </noscript>
        <Chargeur langue={lang} />
        <MondeHote langue={lang} />
        <SiteHeader langue={lang} />
        <main id="contenu" tabIndex={-1}>
          {children as ReactNode}
        </main>
        <SiteFooter langue={lang} />
      </body>
    </html>
  );
}

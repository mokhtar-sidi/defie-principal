import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/spectral/300.css";
import "@fontsource/spectral/400.css";
import "@fontsource/spectral/500.css";
import "@fontsource/spectral/600.css";
import "@fontsource/spectral/400-italic.css";
import "@fontsource/spectral/500-italic.css";
import "@fontsource-variable/source-sans-3/index.css";
import "@/styles/globals.css";
import { QualityProvider } from "@/lib/quality";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SiteFooter } from "@/components/ui/SiteFooter";

export const metadata: Metadata = {
  title: {
    default: "Mémoires de 2046 — le musée numérique des réussites humaines",
    template: "%s · Mémoires de 2046",
  },
  description:
    "En 2026, l'Équipe 404 revient d'un voyage en 2046. Ses souvenirs s'effacent : elle ouvre un musée pour raconter les réussites humaines de 2006 à 2046. Suivez l'histoire d'une clé, de Nouakchott aux élèves d'une salle de lecture.",
  applicationName: "Mémoires de 2046",
  authors: [{ name: "Équipe 404" }],
};

export const viewport: Viewport = {
  themeColor: "#0b0b0f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <QualityProvider>
          <SiteHeader />
          <main id="contenu" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter />
        </QualityProvider>
      </body>
    </html>
  );
}

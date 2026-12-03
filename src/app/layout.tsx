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
import { NB_IMAGINEES, NB_REELLES } from "@/data/collection";
import { PERIODE_MUSEE, TITRE_MUSEE } from "@/data/story";
import { QualityProvider } from "@/lib/quality";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SiteFooter } from "@/components/ui/SiteFooter";

/** « Le musée des réussites de l'Humanité, 2006 → 2046 » */
const MUSEE = `${TITRE_MUSEE}, ${PERIODE_MUSEE}`;

export const metadata: Metadata = {
  title: {
    default: `Mémoires de 2046 — ${MUSEE}`,
    template: "%s · Mémoires de 2046",
  },
  description: `${MUSEE} : ${NB_REELLES} réussites réelles et ${NB_IMAGINEES} imaginées`,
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

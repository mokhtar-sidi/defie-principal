import { notFound } from "next/navigation";
import { banderole, repereDe } from "@/components/vol/banderoles";
import type { Etape } from "@/components/vol/monde";
import { Vol } from "@/components/vol/Vol";
import { ANNEE_PRESENT, chapitres } from "@/data/frise";
import { estLangue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";

/** Le vol est calculé ici, côté serveur, dans la langue demandée : le client ne reçoit que ces données. */
export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!estLangue(lang)) notFound();
  const ch = chapitres(lang);
  const passe = ch.filter((c) => c.ere === "passe");
  const futur = ch.filter((c) => c.ere === "futur");
  const etape = (c: (typeof ch)[number]): Etape => ({ annee: c.annee, banderole: banderole(c.annee, lang), ligne: c.accroche, ciel: c.ciel, repere: repereDe(c.annee) });
  const etapes: Etape[] = [
    ...passe.map(etape),
    { annee: ANNEE_PRESENT, banderole: banderole(ANNEE_PRESENT, lang), ligne: DICTIONNAIRES[lang].ui.charniere, ciel: "futur", repere: null },
    ...futur.map(etape),
  ];
  return <Vol langue={lang} etapes={etapes} chapitres={ch} />;
}

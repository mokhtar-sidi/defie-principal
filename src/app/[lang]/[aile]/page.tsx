import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Musee } from "@/components/musee/Musee";
import { AILES, NOMS_AILES, estAile, piecesDeAile } from "@/data/musee";
import { LANGUES, adresseAile, estLangue } from "@/i18n/config";

export const dynamicParams = false;

export function generateStaticParams() {
  return AILES.map((aile) => ({ aile }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[aile]">): Promise<Metadata> {
  const { lang, aile } = await params;
  if (!estLangue(lang) || !estAile(aile)) return {};
  return {
    title: NOMS_AILES[aile][lang],
    alternates: {
      canonical: adresseAile(lang, aile),
      languages: Object.fromEntries(LANGUES.map((l) => [l, adresseAile(l, aile)])),
    },
  };
}

export default async function Page({ params }: PageProps<"/[lang]/[aile]">) {
  const { lang, aile } = await params;
  if (!estLangue(lang) || !estAile(aile)) notFound();
  return (
    <>
      <h1 className="sr-only">{NOMS_AILES[aile][lang]}</h1>
      <Musee aile={aile} langue={lang} pieces={piecesDeAile(aile)} />
    </>
  );
}

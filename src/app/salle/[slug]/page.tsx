import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SalleScreen from "@/components/salle/SalleScreen";
import { SALLES, getSalle } from "@/data/collection";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SALLES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const salle = getSalle(slug);
  if (!salle) return { title: "Salle introuvable" };
  return {
    title: salle.titre,
    description: `${salle.accroche} Visite à 360° de la ${salle.titre.replace("Salle", "salle")} du musée « Mémoires de 2046 » : pièces documentées et récits imaginés.`,
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const salle = getSalle(slug);
  if (!salle) notFound();
  return <SalleScreen slug={salle.slug} />;
}

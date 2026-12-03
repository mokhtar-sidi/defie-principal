import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PIECES, getPiece } from "@/data/collection";
import { origineValide } from "@/components/piece/origine";
import { PieceView } from "@/components/piece/PieceView";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export function generateStaticParams() {
  return PIECES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const piece = getPiece(slug);
  if (!piece) return { title: "Pièce introuvable" };
  return {
    title: piece.titre,
    description: piece.evenement,
    openGraph: {
      title: `${piece.titre} · Mémoires de 2046`,
      description: piece.evenement,
      type: "article",
      locale: "fr_FR",
    },
  };
}

export default async function PiecePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const piece = getPiece(slug);
  if (!piece) notFound();
  return <PieceView piece={piece} from={origineValide(query.from)} />;
}

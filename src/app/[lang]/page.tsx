import { notFound } from "next/navigation";
import { Hall } from "@/components/musee/Hall";
import { estLangue } from "@/i18n/config";

/** L'entrée du musée : la rotonde en 3D, d'où partent les six ailes. */
export default async function Accueil({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!estLangue(lang)) notFound();
  return <Hall langue={lang} />;
}

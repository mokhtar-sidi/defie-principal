"use client";

/**
 * Monte le monde 3D dans la mise en page et le garde d'une page à l'autre. Rendu côté navigateur seulement : le
 * serveur voit l'adresse réécrite (/fr/espace) et le navigateur l'adresse publique (/espace) ; décider ici d'après
 * l'adresse produirait un HTML différent des deux côtés (erreur d'hydratation constatée). C'est le monde qui décide.
 */
import dynamic from "next/dynamic";
import type { Langue } from "@/i18n/config";

const Monde = dynamic(() => import("./Monde"), { ssr: false });

export function MondeHote({ langue }: { langue: Langue }) {
  return <Monde langue={langue} />;
}

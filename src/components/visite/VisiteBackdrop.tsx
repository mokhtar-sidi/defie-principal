"use client";

/**
 * Fond de la visite (derrière la liste des étapes et le panneau) :
 *  - le sol ivoire de la maquette ;
 *  - la maquette 3D du musée, sur laquelle la caméra vole d'une étape à l'autre (si la 3D est active) ;
 *  - une barre encre à la hauteur de l'en-tête du site (qui est transparent, texte ivoire, en haut de page).
 */
import dynamic from "next/dynamic";
import type { RefObject } from "react";
import type { NumeroEtape } from "@/data/visite";
import { useQuality } from "@/lib/quality";
import styles from "./VisiteBackdrop.module.css";

const Backdrop3D = dynamic(() => import("./Backdrop3D"), { ssr: false });

interface Props {
  etape: NumeroEtape;
  libreRef: RefObject<HTMLElement | null>;
  /** Opacité des murs de la maquette (curseur « Transparence des murs »). */
  coque: number;
  onReady3D: () => void;
}

export function VisiteBackdrop({ etape, libreRef, coque, onReady3D }: Props) {
  const { use3D } = useQuality();
  return (
    <div className={styles.backdrop}>
      {use3D && <Backdrop3D etape={etape} libreRef={libreRef} coque={coque} onReady={onReady3D} />}
      <div className={styles.barreHaut} aria-hidden="true" />
    </div>
  );
}

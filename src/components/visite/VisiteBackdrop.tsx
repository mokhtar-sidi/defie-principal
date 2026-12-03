"use client";

/**
 * Fond de la visite (derrière la liste des étapes et le panneau) :
 *  - le sol ivoire de la maquette ;
 *  - la maquette 3D du musée, sur laquelle la caméra vole d'une étape à l'autre (si la 3D est active) ;
 *  - à l'étape 4, la photographie de la cour éclairée de 2046 qui se fond par-dessus (la 3D se met alors en pause) ;
 *  - une barre encre à la hauteur de l'en-tête du site (qui est transparent, texte ivoire, en haut de page).
 */
import dynamic from "next/dynamic";
import type { RefObject } from "react";
import { useEffect, useState } from "react";
import { IMAGES } from "@/data/story";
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
  onGo: (n: number) => void;
}

/** Vrai quand la photographie recouvre entièrement la maquette (après le fondu) : la 3D peut se reposer. */
function useCouvert(photo: boolean, reduit: boolean) {
  const [couvert, setCouvert] = useState(false);
  useEffect(() => {
    if (!photo) {
      setCouvert(false);
      return;
    }
    const t = window.setTimeout(() => setCouvert(true), reduit ? 300 : 3000);
    return () => window.clearTimeout(t);
  }, [photo, reduit]);
  return couvert;
}

export function VisiteBackdrop({ etape, libreRef, coque, onReady3D, onGo }: Props) {
  const { use3D, reducedMotion } = useQuality();
  const photo = etape === 4;
  const couvert = useCouvert(photo, reducedMotion);
  const { src, width, height, alt } = IMAGES.courEclairee;

  return (
    <div className={styles.backdrop} data-photo={photo}>
      {use3D && <Backdrop3D etape={etape} libreRef={libreRef} couvert={couvert} coque={coque} onReady={onReady3D} onGo={onGo} />}

      <div className={styles.cour} data-visible={photo} aria-hidden={photo ? undefined : true} inert={photo ? undefined : true}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.photo} src={src} alt={alt} width={width} height={height} decoding="async" />
      </div>

      <div className={styles.barreHaut} aria-hidden="true" />
    </div>
  );
}

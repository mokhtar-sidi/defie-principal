import { IMAGES } from "@/data/story";
import styles from "./FramedPhoto.module.css";

/**
 * Le portrait de la gardienne en grand tirage encadré (cadre de laiton, passe-partout ivoire).
 * Photo SANS texte incrusté. Sur mobile (≤ 760 px) : recadrage autour de FOCUS_GARDIENNE.recadrageX
 * (visage, main et serrure conservés). Les proportions viennent des variables --fa-*, --pa-*, --op-*
 * posées par frameCssVars() ; la largeur du cadre vient de --fw (défini par le parent).
 */
export function FramedPhoto({ className, priority = false }: { className?: string; priority?: boolean }) {
  const img = IMAGES.gardienne;
  return (
    <div className={[styles.frame, className].filter(Boolean).join(" ")}>
      <div className={styles.mat}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.photo}
          src={img.src}
          alt={img.alt}
          width={img.width}
          height={img.height}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          draggable={false}
        />
      </div>
    </div>
  );
}

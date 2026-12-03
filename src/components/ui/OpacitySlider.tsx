"use client";

/**
 * Curseur « Transparence des murs » (grammaire d'interaction « Saydnaya » : − ▭ +).
 * `value` = opacité des murs, de 0 (invisibles) à 1 (pleins). Vrai <input type="range"> :
 * flèches, Début/Fin, PageHaut/PageBas au clavier ; boutons − et + par pas de 0,1.
 * Se positionne depuis le parent (`className`), par exemple en haut à droite de la scène.
 *
 *   <OpacitySlider value={coque} onChange={setCoque} className={styles.curseur} />
 */
import type { CSSProperties } from "react";
import styles from "./OpacitySlider.module.css";

const LABEL_DEFAUT = "Transparence des murs";
const PAS_BOUTON = 0.1;

/** Borne dans [0, 1] et aligne sur les multiples de 0,05 (évite 0,30000000000000004). */
const aligne = (v: number) => Math.round(Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0)) * 20) / 20;

export function OpacitySlider({
  value,
  onChange,
  label = LABEL_DEFAUT,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  label?: string;
  className?: string;
}) {
  const v = aligne(value);
  const pct = Math.round(v * 100);
  const personnalise = label !== LABEL_DEFAUT;
  const aller = (suivant: number) => {
    const n = aligne(suivant);
    if (n !== v) onChange(n);
  };
  const moins = personnalise ? `${label} : diminuer` : "Murs plus transparents";
  const plus = personnalise ? `${label} : augmenter` : "Murs plus opaques";

  return (
    <div className={className ? `${styles.root} ${className}` : styles.root} data-opacity-slider="">
      <button
        type="button"
        className={styles.step}
        aria-label={moins}
        title={moins}
        aria-disabled={v <= 0 ? true : undefined}
        onClick={() => aller(v - PAS_BOUTON)}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="M3 8h10" />
        </svg>
      </button>
      <input
        type="range"
        className={styles.range}
        min={0}
        max={1}
        step={0.05}
        value={v}
        aria-label={label}
        aria-valuetext={`${pct} %`}
        style={{ "--p": v } as CSSProperties}
        onChange={(e) => aller(parseFloat(e.target.value))}
      />
      <button
        type="button"
        className={styles.step}
        aria-label={plus}
        title={plus}
        aria-disabled={v >= 1 ? true : undefined}
        onClick={() => aller(v + PAS_BOUTON)}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="M3 8h10M8 3v10" />
        </svg>
      </button>
    </div>
  );
}

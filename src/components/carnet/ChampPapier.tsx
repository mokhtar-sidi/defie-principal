"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import styles from "./ChampPapier.module.css";

export const LIMITE_CARACTERES = 600;

/**
 * Zone d'écriture sur papier à lignes (réflexions d'une double page, mot de la fin).
 * Contrôlée par le carnet : chaque frappe est enregistrée tout de suite sur l'appareil (localStorage),
 * avec compteur de caractères et annonce discrète « Enregistré sur cet appareil ».
 */
export function ChampPapier({
  id,
  label,
  valeur,
  onChange,
  placeholder,
  aide,
  variante = "page",
  figee = false,
}: {
  id: string;
  label: string;
  valeur: string;
  onChange: (texte: string) => void;
  placeholder?: string;
  aide?: string;
  /** « page » : encre bleu nuit sur le papier du livre ; « fiche » : petite fiche bristol du panneau. */
  variante?: "page" | "fiche";
  /** Réplique visuelle non interactive (face de la feuille qui tourne). */
  figee?: boolean;
}) {
  const [aSaisi, setASaisi] = useState(false);
  const [annonce, setAnnonce] = useState("");
  const minuteur = useRef<number | undefined>(undefined);
  const enregistre = aSaisi || valeur.length > 0;
  const restant = LIMITE_CARACTERES - valeur.length;

  useEffect(() => () => window.clearTimeout(minuteur.current), []);

  const modifier = (texte: string) => {
    onChange(texte);
    setASaisi(true);
    setAnnonce("");
    window.clearTimeout(minuteur.current);
    minuteur.current = window.setTimeout(() => setAnnonce("Enregistré sur cet appareil."), 1400);
  };

  const idAide = `${id}-aide`;
  const idCompteur = `${id}-compteur`;
  const idEtat = `${id}-etat`;

  return (
    <div className={`${styles.champ} ${variante === "fiche" ? styles.fiche : ""}`} data-champ={id}>
      {figee ? (
        <span className={styles.label}>{label}</span>
      ) : (
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
      )}
      <div className={styles.zone}>
        {figee ? (
          <div className={`${styles.texte} ${styles.replique}`}>{valeur}</div>
        ) : (
          <textarea
            id={id}
            className={styles.texte}
            value={valeur}
            onChange={(e) => modifier(e.target.value)}
            placeholder={placeholder}
            maxLength={LIMITE_CARACTERES}
            spellCheck
            lang="fr"
            aria-describedby={[aide ? idAide : "", idCompteur, idEtat].filter(Boolean).join(" ")}
          />
        )}
      </div>
      <div className={styles.pied}>
        <span id={figee ? undefined : idEtat} className={styles.etat} data-enregistre={enregistre}>
          <Icon name={enregistre ? "check" : "info"} size={16} />
          {enregistre ? "Enregistré sur cet appareil" : "S’enregistre tout seul, sur cet appareil"}
        </span>
        <span id={figee ? undefined : idCompteur} className={styles.compteur} data-limite={restant <= 40}>
          {valeur.length}&nbsp;/&nbsp;{LIMITE_CARACTERES}
          <span className="sr-only"> caractères</span>
        </span>
      </div>
      {aide && !figee && (
        <span id={idAide} className="sr-only">
          {aide}
        </span>
      )}
      {!figee && (
        <span className="sr-only" role="status" aria-live="polite">
          {annonce || (restant <= 20 && aSaisi ? `Il reste ${restant} caractères.` : "")}
        </span>
      )}
    </div>
  );
}

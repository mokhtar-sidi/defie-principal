"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { SCHEMA } from "@/data/souvenir";
import { SchemaHorizontal, SchemaVertical } from "./SchemaGlace";
import styles from "./SchemaDialog.module.css";

const FOCUSABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface SchemaDialogProps {
  open: boolean;
  onClose: () => void;
  /** Élément qui a ouvert le dialogue : le focus lui est rendu à la fermeture. */
  returnFocusRef: RefObject<HTMLElement | null>;
}

/**
 * Petit schéma de la glace (de la glace du cratère à l'eau, à l'air et au carburant) : dialogue modal
 * (role="dialog", aria-modal).
 * Focus piégé puis rendu à l'élément d'origine, Échap et bouton « Fermer », clic sur le fond, défilement du fond bloqué,
 * reste de la page rendu inerte pour les lecteurs d'écran.
 */
export function SchemaDialog({ open, onClose, returnFocusRef }: SchemaDialogProps) {
  const [monte, setMonte] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const fermerRef = useRef<HTMLButtonElement>(null);
  const titreId = useId();
  const chapeauId = useId();

  useEffect(() => setMonte(true), []);

  useEffect(() => {
    if (!open || !monte) return;
    const retour = returnFocusRef.current ?? (document.activeElement as HTMLElement | null);

    // Le reste de la page devient inerte (clavier, pointeur, lecteurs d'écran) tant que le dialogue est ouvert.
    const rendus: HTMLElement[] = [];
    for (const el of Array.from(document.body.children)) {
      if (!(el instanceof HTMLElement) || el.contains(dialogRef.current) || el.inert) continue;
      if (["SCRIPT", "STYLE", "LINK", "NOSCRIPT"].includes(el.tagName)) continue;
      el.inert = true;
      rendus.push(el);
    }
    const overflowAvant = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    fermerRef.current?.focus();

    return () => {
      rendus.forEach((el) => {
        el.inert = false;
      });
      document.documentElement.style.overflow = overflowAvant;
      // rend le focus à l'élément qui a ouvert le schéma (s'il est toujours dans la page)
      if (retour && retour.isConnected) retour.focus({ preventScroll: true });
    };
  }, [open, monte, returnFocusRef]);

  if (!monte || !open) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLES) ?? []).filter(
      (el) => el.offsetParent !== null || el === document.activeElement,
    );
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const premier = items[0];
    const dernier = items[items.length - 1];
    const actif = document.activeElement;
    if (e.shiftKey && (actif === premier || !dialogRef.current?.contains(actif))) {
      e.preventDefault();
      dernier.focus();
    } else if (!e.shiftKey && (actif === dernier || !dialogRef.current?.contains(actif))) {
      e.preventDefault();
      premier.focus();
    }
  };

  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titreId}
        aria-describedby={chapeauId}
        onKeyDown={onKeyDown}
        data-souvenir-schema=""
      >
        <header className={styles.entete}>
          <div>
            <p className={styles.mention}>
              <Icon name="sparkle" size={14} />
              {SCHEMA.mention}
            </p>
            <h2 id={titreId} className={styles.titre}>
              {SCHEMA.titre}
            </h2>
          </div>
          <button ref={fermerRef} type="button" className="btn btn--on-paper btn--sm" aria-label={SCHEMA.fermer} onClick={onClose}>
            <Icon name="close" size={18} />
            Fermer
          </button>
        </header>

        <div className={styles.corps}>
          <p id={chapeauId} className={styles.chapeau}>
            {SCHEMA.chapeau}
          </p>

          <div className={styles.schema}>
            <SchemaHorizontal />
            <SchemaVertical />
          </div>

          {/* Description textuelle équivalente du schéma */}
          <section className={styles.enClair} aria-labelledby={`${titreId}-clair`}>
            <h3 id={`${titreId}-clair`}>En clair</h3>
            <ol>
              {SCHEMA.etapes.map((e) => (
                <li key={e.id}>{e.texte}</li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}

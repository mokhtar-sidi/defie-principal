"use client";

import { useAmbient } from "@/lib/ambient";
import { Icon } from "./Icon";
import styles from "./SoundToggle.module.css";

/**
 * Interrupteur « Son d'ambiance » (désactivé par défaut) pour l'en-tête.
 * Intitulé visible sur grand écran ; icône seule en dessous (nom accessible et infobulle conservés).
 * Masqué si Web Audio n'est pas disponible (et côté serveur).
 */
export function SoundToggle({ className }: { className?: string }) {
  const { supported, on, toggle } = useAmbient();
  if (!supported) return null;
  return (
    <button
      type="button"
      className={className ? `${styles.toggle} ${className}` : styles.toggle}
      aria-pressed={on}
      aria-label="Son d'ambiance"
      title={on ? "Couper le son d’ambiance" : "Activer le son d’ambiance"}
      onClick={toggle}
    >
      <Icon name={on ? "sound" : "sound-off"} size={20} />
      <span className={styles.label} aria-hidden="true">
        Son d’ambiance
      </span>
    </button>
  );
}

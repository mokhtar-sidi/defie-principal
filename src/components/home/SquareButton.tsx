import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import styles from "./SquareButton.module.css";

interface SquareButtonProps {
  href: string;
  label: string;
  /** Petite précision au-dessus du libellé (décorative). */
  kicker?: string;
  /** primary : laiton (action principale) ; secondary : encre. */
  variant?: "primary" | "secondary";
  /** light : sur fond ivoire ; dark : sur la galerie sombre. */
  tone?: "light" | "dark";
}

/** Gros bouton carré (grammaire de l'écran d'intro de saydnaya.amnesty.org : deux blocs carrés). */
export function SquareButton({ href, label, kicker, variant = "primary", tone = "light" }: SquareButtonProps) {
  return (
    <Link href={href} className={[styles.sq, styles[variant], styles[tone]].join(" ")}>
      <Icon name="arrow-up-right" size={24} className={styles.arrow} />
      <span className={styles.text}>
        {kicker && (
          <small className={styles.kicker} aria-hidden="true">
            {kicker}
          </small>
        )}
        <span className={styles.label}>{label}</span>
      </span>
    </Link>
  );
}

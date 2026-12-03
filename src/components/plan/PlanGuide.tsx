"use client";

/**
 * Sous la maquette : le mode d'emploi en trois gestes et la mention d'honnêteté (documenté / imaginé).
 * Apparition au défilement (Reveal) et léger parallaxe des pictogrammes sur grand écran (désactivé si l'on réduit les animations).
 */
import { useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { StatusChip } from "@/components/ui/StatusChip";
import { gsap, useGSAP } from "@/lib/gsap";
import styles from "./PlanGuide.module.css";

const GESTES = [
  { icone: "rotate", titre: "Tourner", texte: "Faites glisser pour faire le tour du bâtiment ; la molette ou le pincement rapproche et éloigne la caméra." },
  { icone: "eye", titre: "Voir à travers", texte: "Le curseur « Transparence des murs » ouvre la coque : chaque aile garde son objet-repère à l’intérieur." },
  { icone: "hand", titre: "Entrer", texte: "Cliquez une aile ou choisissez dans la liste : la caméra file vers la salle, puis la porte s’ouvre." },
] as const;

export function PlanGuide() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 961px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>("[data-depth]").forEach((el) => {
          const d = Number(el.dataset.depth ?? 1);
          gsap.fromTo(
            el,
            { y: 26 * d },
            { y: -26 * d, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 } },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.guide} aria-labelledby="plan-guide-titre">
      <div className="container">
        <Reveal>
          <p className="eyebrow">Mode d’emploi</p>
          <h2 id="plan-guide-titre" className={styles.title}>
            Lire la maquette en trois gestes
          </h2>
        </Reveal>
        <ol className={styles.gestes}>
          {GESTES.map((g, i) => (
            <Reveal as="li" key={g.titre} delay={0.08 * i} className={styles.geste}>
              <span className={styles.picto} data-depth={1 + i * 0.4} aria-hidden="true">
                <Icon name={g.icone} size={28} />
              </span>
              <h3 className={styles.gesteTitre}>
                <span className={styles.n}>{i + 1}</span> {g.titre}
              </h3>
              <p className={styles.gesteTexte}>{g.texte}</p>
            </Reveal>
          ))}
        </ol>
        <Reveal delay={0.1} className={styles.honnetete}>
          <p>
            <strong>Le musée lui-même est imaginé.</strong> Les pièces de 2006 à 2021 racontent des faits documentés, sources à l’appui ; celles de 2029 à 2046 sont des scénarios imaginés.
          </p>
          <div className={styles.chips}>
            <StatusChip statut="documente" />
            <StatusChip statut="imagine" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

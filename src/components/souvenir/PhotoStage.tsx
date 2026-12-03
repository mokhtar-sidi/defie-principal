"use client";

import { useRef, useState, type CSSProperties, type RefObject } from "react";
import { Icon } from "@/components/ui/Icon";
import { gsap, useGSAP } from "@/lib/gsap";
import { useQuality } from "@/lib/quality";
import { MENTION_SCENARIO } from "@/data/story";
import { ALT_TIRAGE, DESSINS, IMAGE_H, IMAGE_L, REPERES, TRAJET, type RepereNum } from "@/data/souvenir";
import type { Phase, ReperId } from "./types";
import styles from "./PhotoStage.module.css";

interface PhotoStageProps {
  phase: Phase;
  selected: ReperId;
  schemaOpen: boolean;
  onPick: (id: RepereNum, el: HTMLButtonElement) => void;
  frameRef: RefObject<HTMLDivElement | null>;
}

const pct = (v: number, max: number) => `${((v / max) * 100).toFixed(3)}%`;

/** Légende du tirage, toujours visible : le récit est imaginé (en texte, jamais en pastille sur l'image). */
const LEGENDE: Record<Phase, string> = {
  croquis: "croquis au crayon, inachevé",
  retrouve: "dessin à l’encre et au lavis",
  finale: "dessin à l’encre et au lavis",
};

/**
 * Le tirage : la base lunaire dessinée au crayon et la même base à l'encre et au lavis sont EMPILÉES dans un cadre
 * de même rapport (1280 × 655), donc alignées au pixel. La lumière se révèle par un fondu + un masque radial qui
 * s'élargit depuis les hublots des modules.
 * Les trois repères sont des ÉTIQUETTES ENCRE (vraies <button>) reliées à un point de la scène par un trait de rappel
 * fin ; ×1,1 au survol et au focus.
 */
export function PhotoStage({ phase, selected, schemaOpen, onPick, frameRef }: PhotoStageProps) {
  const { reducedMotion } = useQuality();
  const driftRef = useRef<HTMLDivElement>(null);
  const [chaud, setChaud] = useState<ReperId>(0); // survol ou focus
  const retrouve = phase !== "croquis";
  const zone = selected > 0 ? REPERES[selected - 1].zone : null;

  // Léger zoom lent du dessin pendant le défilement (ordinateur, animations permises uniquement).
  useGSAP(
    () => {
      const drift = driftRef.current;
      if (!drift || reducedMotion) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1000px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          drift,
          { scale: 1 },
          {
            scale: 1.06,
            ease: "none",
            transformOrigin: "50% 50%",
            scrollTrigger: { start: 0, end: "max", scrub: 0.9 },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: frameRef, dependencies: [reducedMotion] },
  );

  return (
    <div className={styles.frameWrap} ref={frameRef} data-phase={phase} id="souvenir-tirage">
      <figure className={styles.frame} aria-label={ALT_TIRAGE}>
        <div className={styles.mat}>
          <div className={styles.viewport}>
            <div className={styles.zoom}>
              <div className={styles.drift} ref={driftRef}>
                {/* Version au crayon : toujours dessous. Elle porte la description tant que le souvenir est incomplet. */}
                <img
                  className={styles.photo}
                  src={DESSINS.trait.src}
                  width={IMAGE_L}
                  height={IMAGE_H}
                  alt={retrouve ? "" : DESSINS.trait.alt}
                  aria-hidden={retrouve ? true : undefined}
                  decoding="async"
                  draggable={false}
                />
                {/* Version à l'encre et au lavis : mêmes dimensions, mêmes coordonnées. */}
                <img
                  className={`${styles.photo} ${styles.lit}`}
                  data-souvenir-lit=""
                  src={DESSINS.eclaire.src}
                  width={IMAGE_L}
                  height={IMAGE_H}
                  alt={retrouve ? DESSINS.eclaire.alt : ""}
                  aria-hidden={retrouve ? undefined : true}
                  decoding="async"
                  draggable={false}
                />
                <div className={styles.glow} aria-hidden="true" />
                <div
                  className={styles.dim}
                  aria-hidden="true"
                  data-on={phase === "retrouve" && zone !== null}
                  style={
                    zone
                      ? ({
                          "--souv-sx": `${zone.x}%`,
                          "--souv-sy": `${zone.y}%`,
                          "--souv-rx": `${zone.rx}%`,
                          "--souv-ry": `${zone.ry}%`,
                        } as CSSProperties)
                      : undefined
                  }
                />

                {/* Liaisons (câble d'énergie, conduite de l'eau) : mêmes coordonnées que le dessin (viewBox 1280 × 655). */}
                <svg
                  className={styles.line}
                  viewBox={`0 0 ${IMAGE_L} ${IMAGE_H}`}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                  data-on={phase === "retrouve"}
                >
                  {TRAJET.map((seg, i) => {
                    // le flux anime les liaisons qui mènent au repère choisi
                    const actif = phase === "retrouve" && selected === seg.vers;
                    return (
                      <g key={seg.id} style={{ "--seg": i } as CSSProperties}>
                        <path className={styles.halo} d={seg.d} pathLength={1} />
                        <path className={styles.core} d={seg.d} pathLength={1} />
                        {actif && <path key={`flux-${selected}`} className={styles.flux} d={seg.d} />}
                      </g>
                    );
                  })}
                </svg>

                {/* Traits de rappel : de chaque étiquette au point de la scène qu'elle désigne (trait fin, épaisseur constante). */}
                <svg
                  className={styles.rappels}
                  viewBox={`0 0 ${IMAGE_L} ${IMAGE_H}`}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                  data-on={phase === "retrouve"}
                >
                  {REPERES.map((r, i) => (
                    <g key={r.id} data-chaud={chaud === r.id || selected === r.id} style={{ "--i": i } as CSSProperties}>
                      <line className={styles.rappelOmbre} x1={r.ancre.x} y1={r.ancre.y} x2={r.etiquette.x} y2={r.etiquette.y} />
                      <line className={styles.rappel} x1={r.ancre.x} y1={r.ancre.y} x2={r.etiquette.x} y2={r.etiquette.y} />
                    </g>
                  ))}
                </svg>

                {/* Points d'ancrage sur la scène (décoratifs). */}
                <div className={styles.points} aria-hidden="true" data-on={phase === "retrouve"}>
                  {REPERES.map((r, i) => (
                    <span
                      key={r.id}
                      className={styles.point}
                      data-chaud={chaud === r.id}
                      data-selected={selected === r.id}
                      style={
                        {
                          "--px": pct(r.ancre.x, IMAGE_L),
                          "--py": pct(r.ancre.y, IMAGE_H),
                          "--i": i,
                        } as CSSProperties
                      }
                    />
                  ))}
                </div>

                {/* Étiquettes encre : vraies <button>, ordre de tabulation 1 → 2 → 3. */}
                <ol className={styles.etiquettes} role="list" aria-label="Repères de la base lunaire" data-visible={phase === "retrouve"}>
                  {REPERES.map((r, i) => {
                    const choisi = selected === r.id;
                    return (
                      <li
                        key={r.id}
                        className={styles.etiquette}
                        style={
                          {
                            "--px": pct(r.etiquette.x, IMAGE_L),
                            "--py": pct(r.etiquette.y, IMAGE_H),
                            "--i": i,
                          } as CSSProperties
                        }
                      >
                        <button
                          type="button"
                          className={styles.bouton}
                          data-repere={r.id}
                          data-selected={choisi}
                          aria-label={`Repère ${r.id} sur 3 : ${r.legende}`}
                          {...(r.ouvreSchema
                            ? { "aria-haspopup": "dialog" as const, "aria-expanded": schemaOpen }
                            : { "aria-pressed": choisi })}
                          onClick={(e) => onPick(r.id, e.currentTarget)}
                          onPointerEnter={() => setChaud(r.id)}
                          onPointerLeave={() => setChaud(0)}
                          onFocus={() => setChaud(r.id)}
                          onBlur={() => setChaud(0)}
                        >
                          <span className={styles.bloc} aria-hidden="true">
                            <span className={styles.num}>{r.id}</span>
                            <span className={styles.texte}>{r.court}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
            <div className={styles.shade} aria-hidden="true" />
          </div>

          {/* La mention reste sous le dessin, quelle que soit la phase : le récit est imaginé. */}
          <figcaption className={styles.legende}>
            <span className={styles.mention}>
              <Icon name="sparkle" size={13} />
              {MENTION_SCENARIO}
            </span>
            <span className={styles.technique}>{LEGENDE[phase]}</span>
          </figcaption>
        </div>
      </figure>
    </div>
  );
}

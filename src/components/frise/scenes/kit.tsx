/**
 * Kit commun des scènes : toile SVG 640 × 360, réglages d'animation et classes de couleur.
 * Les couleurs suivent l'époque de l'écran (--c1 trait principal, --c2 clair, --c3 sourd, --fond).
 */
import type { CSSProperties, ReactNode } from "react";
import a from "../anim.module.css";
import c from "./scene.module.css";

export { a, c };

/** Joint des classes. */
export const cx = (...k: (string | false | undefined)[]) => k.filter(Boolean).join(" ");

/** Réglages d'animation d'un élément : t délai (s), d durée (s), x/y départ (px), s échelle, r rotation (deg). */
export function v(o: { t?: number; d?: number; x?: number; y?: number; s?: number; r?: number; o?: string }): CSSProperties {
  const st: Record<string, string> = {};
  if (o.t !== undefined) st["--t"] = `${o.t}s`;
  if (o.d !== undefined) st["--d"] = `${o.d}s`;
  if (o.x !== undefined) st["--x"] = `${o.x}px`;
  if (o.y !== undefined) st["--y"] = `${o.y}px`;
  if (o.s !== undefined) st["--s"] = String(o.s);
  if (o.r !== undefined) st["--r"] = `${o.r}deg`;
  if (o.o !== undefined) st["--o"] = o.o;
  return st as CSSProperties;
}

/** Toile de la scène. Décorative : la description est portée par le cadre (role="img"). */
export function Toile({ accroche, children }: { accroche: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label={accroche} className={c.toile}>
      {children}
    </svg>
  );
}

/** Petit personnage stylisé (tête + buste), origine aux pieds. */
export function Silhouette({ x, y, k = 1, className, style }: { x: number; y: number; k?: number; className?: string; style?: CSSProperties }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <g className={className} style={style}>
        <circle cx={0} cy={-46} r={11} className={c.f2} />
        <path d="M-17 0 v-18 a17 17 0 0 1 34 0 v18 z" className={c.f2} />
      </g>
    </g>
  );
}

/** Pluie d'étoiles fixe (positions déterministes). */
export function Etoiles({ n = 40, seed = 7 }: { n?: number; seed?: number }) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return (
    <g className={c.f2} opacity={0.5}>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={r() * 640} cy={r() * 360} r={r() * 1.3 + 0.3} className={i % 5 === 0 ? a.blink : undefined} style={v({ t: r() * 2, d: 1.5 + r() * 2 })} />
      ))}
    </g>
  );
}

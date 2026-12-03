import { useId, type CSSProperties } from "react";

/**
 * Éléments de décor du carnet, dessinés en SVG (aucune image, aucune ressource réseau).
 * Tous sont décoratifs : aria-hidden, jamais focalisables.
 */

const nettoyer = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "");

/** Pince de laiton (trombone) qui retient une vignette. */
export function PinceLaiton({ className, style }: { className?: string; style?: CSSProperties }) {
  const id = nettoyer(useId());
  return (
    <svg className={className} style={style} viewBox="-2 -3 28 30" width="28" height="30" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e6ab" />
          <stop offset="0.35" stopColor="#c79d48" />
          <stop offset="0.62" stopColor="#8a6522" />
          <stop offset="1" stopColor="#dcbd70" />
        </linearGradient>
      </defs>
      <g transform="rotate(-45 12 12)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
          stroke={`url(#${id}-l)`}
          strokeWidth="1.9"
        />
        <path
          d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
          stroke="#fff6cf"
          strokeOpacity="0.55"
          strokeWidth="0.55"
          transform="translate(-0.5 -0.5)"
        />
      </g>
    </svg>
  );
}

/** Tampon d'encre « 2046 » (couronne de laurier + légende circulaire). */
export function TamponAnnee({ className }: { className?: string }) {
  const id = nettoyer(useId());
  // Feuilles de laurier le long de deux arcs, côté gauche et côté droit
  const feuilles = Array.from({ length: 7 }, (_, i) => {
    const a = 128 + i * 15; // degrés (depuis le bas-gauche, vers le haut)
    return a;
  });
  const placer = (deg: number, cote: 1 | -1) => {
    const r = 29;
    const rad = (deg * Math.PI) / 180;
    const x = 60 + cote * r * Math.cos(rad) * -1;
    const y = 60 + r * Math.sin(rad);
    const rot = cote === 1 ? deg - 90 + 180 : -(deg - 90) + 180;
    return `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})`;
  };
  return (
    <svg className={className} viewBox="0 0 120 120" width="120" height="120" aria-hidden="true" focusable="false">
      <defs>
        <path id={`${id}-cercle`} d="M60 60 m-45 0 a45 45 0 1 1 90 0 a45 45 0 1 1 -90 0" />
        <filter id={`${id}-usure`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8" result="b" />
          <feDisplacementMap in="SourceGraphic" in2="b" scale="1.6" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" result="m" />
          <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75" result="masque" />
          <feComposite in="d" in2="masque" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}-usure)`} fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="56" strokeWidth="2.6" />
        <circle cx="60" cy="60" r="51" strokeWidth="0.9" />
        <circle cx="60" cy="60" r="35.5" strokeWidth="0.9" />
        <text fill="currentColor" stroke="none" fontSize="8.6" letterSpacing="2.6" style={{ fontFamily: "var(--font-sans)", fontWeight: 700 }}>
          <textPath href={`#${id}-cercle`} startOffset="0">
            MÉMOIRES DE 2046 · ÉQUIPE 404 · MUSÉE NUMÉRIQUE ·
          </textPath>
        </text>
        <text
          x="60"
          y="68"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="25"
          style={{ fontFamily: "var(--font-serif)", fontWeight: 500, letterSpacing: "0.02em" }}
        >
          2046
        </text>
        {feuilles.map((deg) => (
          <g key={`g${deg}`} fill="currentColor" stroke="none">
            <ellipse cx="0" cy="0" rx="1.6" ry="4" transform={placer(deg, 1)} />
            <ellipse cx="0" cy="0" rx="1.6" ry="4" transform={placer(deg, -1)} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Sangle de cuir avec boucle de laiton (fermoir), posée sur le bord gauche de la couverture. */
export function FermoirLaiton({ className }: { className?: string }) {
  const id = nettoyer(useId());
  return (
    <svg className={className} viewBox="0 0 64 150" width="64" height="150" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-cuir`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a170c" />
          <stop offset="0.18" stopColor="#53321c" />
          <stop offset="0.55" stopColor="#40261a" />
          <stop offset="1" stopColor="#24130a" />
        </linearGradient>
        <linearGradient id={`${id}-laiton`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e6ab" />
          <stop offset="0.3" stopColor="#c79d48" />
          <stop offset="0.65" stopColor="#8a6522" />
          <stop offset="1" stopColor="#d9b865" />
        </linearGradient>
        <filter id={`${id}-ombre`} x="-30%" y="-20%" width="160%" height="150%">
          <feDropShadow dx="1.5" dy="3" stdDeviation="2.2" floodColor="#000" floodOpacity="0.5" />
        </filter>
      </defs>
      <g filter={`url(#${id}-ombre)`}>
        {/* sangle */}
        <rect x="14" y="2" width="34" height="146" rx="3" fill={`url(#${id}-cuir)`} />
        <path d="M18.500 6v138M43.500 6v138" stroke="#d6aa6c" strokeOpacity="0.55" strokeWidth="1.3" strokeDasharray="3.200 3.200" fill="none" />
        {/* rivets */}
        <circle cx="31" cy="16" r="3.600" fill={`url(#${id}-laiton)`} />
        <circle cx="31" cy="134" r="3.600" fill={`url(#${id}-laiton)`} />
        {/* boucle */}
        <rect x="6" y="48" width="50" height="54" rx="8" fill="none" stroke={`url(#${id}-laiton)`} strokeWidth="6.500" />
        <rect x="9.500" y="51.500" width="43" height="47" rx="5.500" fill="none" stroke="#fff3c4" strokeOpacity="0.35" strokeWidth="0.8" />
        {/* ardillon */}
        <path d="M31 66v22" stroke={`url(#${id}-laiton)`} strokeWidth="5" strokeLinecap="round" />
        <circle cx="31" cy="75" r="2.200" fill="#2a170c" />
      </g>
    </svg>
  );
}

/** Signet de soie vert patiné, qui dépasse en bas du livre. */
export function SignetRuban({ className }: { className?: string }) {
  const id = nettoyer(useId());
  return (
    <svg className={className} viewBox="0 0 30 150" width="30" height="150" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-soie`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2b5546" />
          <stop offset="0.28" stopColor="#5f9680" />
          <stop offset="0.5" stopColor="#7fb39c" />
          <stop offset="0.78" stopColor="#4a8069" />
          <stop offset="1" stopColor="#27493c" />
        </linearGradient>
        <filter id={`${id}-ombre`} x="-60%" y="-5%" width="220%" height="115%">
          <feDropShadow dx="1.5" dy="3" stdDeviation="2.4" floodColor="#000" floodOpacity="0.55" />
        </filter>
      </defs>
      <g filter={`url(#${id}-ombre)`}>
        <path d="M4 0h22v146l-11-13L4 146z" fill={`url(#${id}-soie)`} />
        <path d="M4 0h22v146l-11-13L4 146z" fill="none" stroke="#173629" strokeOpacity="0.5" strokeWidth="0.8" />
        <path d="M9.500 0v140M20.500 0v140" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="0.7" />
      </g>
    </svg>
  );
}

/** Contour de croquis à la mine de plomb : une clé (page vide du carnet). */
export function CroquisCle({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 220 120" width="220" height="120" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* anneau, tête, tige, dents : traits légèrement tremblés, comme dessinés à la main */}
        <path d="M168 24c19-3 34 9 35 26 1 17-12 30-29 31-17 1-31-10-33-26-2-15 8-28 27-31z" strokeWidth="1.6" />
        <path d="M170 36c9-1 16 5 16 13 0 8-6 14-14 14-8 0-15-5-15-13s5-13 13-14z" strokeWidth="1.2" />
        <path d="M144 62C118 70 92 79 60 92c-14 6-30 12-44 20" strokeWidth="1.6" />
        <path d="M150 74c-27 11-52 22-83 36-14 6-27 11-40 14" strokeWidth="1.6" opacity="0.8" />
        <path d="M16 112l8 6M27 108l6 7M40 103l5 7M53 99l4 6M66 93l3 6M79 88l3 6" strokeWidth="1.4" />
        <path d="M18 110c-3 2-4 5-2 9" strokeWidth="1.3" />
        <path d="M122 64c-4 1-6 4-6 8M102 74c-3 1-5 4-5 8" strokeWidth="1.2" opacity="0.7" />
        {/* quelques hachures d'ombre */}
        <path d="M156 78l-8 14M162 82l-7 12M168 84l-6 11" strokeWidth="0.9" opacity="0.5" />
      </g>
    </svg>
  );
}

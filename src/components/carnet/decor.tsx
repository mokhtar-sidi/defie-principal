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

/** Croquis à la mine de plomb : une boussole de poche (page blanche du carnet vide). */
export function CroquisBoussole({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 160" width="160" height="160" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* boîtier : deux traits concentriques, légèrement décalés comme à la main */}
        <path d="M142 90c0 34.200-27.800 62-62 62S18 124.200 18 90 45.800 28 80 28s62 27.800 62 62z" strokeWidth="1.7" />
        <path d="M136.600 90.400c0 30.900-25 56-56 56s-56-25.100-56-56 25-56 56-56 56 25.100 56 56z" strokeWidth="1.1" opacity="0.8" />
        {/* couronne et anneau */}
        <path d="M88 15c0 4.400-3.600 8-8 8s-8-3.600-8-8 3.600-8 8-8 8 3.600 8 8z" strokeWidth="1.5" />
        <path d="M83.500 15c0 1.900-1.600 3.500-3.500 3.500s-3.500-1.600-3.500-3.500 1.600-3.500 3.500-3.500 3.500 1.600 3.500 3.500z" strokeWidth="1" opacity="0.8" />
        <path d="M75.500 22.500l1.500 6M84.500 22.500l-1.500 6M73 29h14" strokeWidth="1.4" />
        {/* graduations */}
        <path d="M80.0 50.2L80.0 39.3M88.0 44.6L88.8 40.1M95.7 46.7L97.4 42.2M101.5 52.7L105.5 45.8M109.3 55.1L112.7 51.0M114.9 60.7L118.8 57.4M117.6 68.3L124.4 64.4M122.9 74.4L127.7 72.6M125.4 82.0L130.6 81.1M120.1 90.0L130.9 90.0M125.8 98.1L129.9 98.8M123.6 105.9L127.8 107.4M117.4 111.6L123.9 115.3M115.1 119.4L119.3 122.9M109.4 125.0L112.8 129.1M101.8 127.8L105.4 134.1M95.7 133.3L97.3 137.6M87.9 134.9L88.8 140.0M80.0 130.2L80.0 140.9M72.0 135.1L71.1 140.3M64.3 133.2L62.6 137.8M58.1 127.9L54.4 134.3M50.6 125.0L47.2 129.1M44.7 119.6L40.7 123.0M42.1 111.9L36.0 115.4M36.3 105.9L32.4 107.3M34.8 98.0L29.6 98.9M40.3 90.0L29.0 90.0M35.2 82.1L29.6 81.1M36.5 74.2L32.0 72.5M42.0 68.1L36.0 64.6M44.6 60.3L40.9 57.2M50.4 54.7L47.2 51.0M58.1 52.0L54.3 45.5M64.3 46.8L62.5 42.0M72.1 45.1L71.1 39.6" strokeWidth="1" opacity="0.85" />
        {/* le nord */}
        <path d="M68 70V60l7 10V60" strokeWidth="1.3" />
        {/* aiguille : moitié nord hachurée */}
        <path d="M93 43L85.800 91.500L67 137L74.200 88.500z" strokeWidth="1.5" />
        <path d="M77.6 80.3L87.1 82.8M80.6 73.0L88.2 75.0M83.6 65.8L89.4 67.2M86.6 58.5L90.6 59.5M89.6 51.2L91.7 51.7" strokeWidth="0.9" opacity="0.7" />
        <path d="M80 90.500m-2.200 0a2.200 2.200 0 1 0 4.400 0a2.200 2.200 0 1 0-4.400 0" strokeWidth="1.2" />
        {/* hachures d'ombre sous le boîtier */}
        <path d="M128 118c-6 10-14 17-24 22M133 112c-7 12-16 20-28 26M138 105c-4 9-9 16-15 22" strokeWidth="0.9" opacity="0.5" />
      </g>
    </svg>
  );
}

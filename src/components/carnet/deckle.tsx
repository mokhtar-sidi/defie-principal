/**
 * Bords irréguliers du papier (« deckle »), sous forme de chemins de découpe SVG en unités relatives :
 * ils s'adaptent à la taille de la page. Générés une fois, de façon déterministe (même rendu serveur/client).
 *   #carnet-deckle-g : page de gauche (dos droit, trois bords irréguliers)
 *   #carnet-deckle-d : page de droite (dos gauche droit)
 *   #carnet-deckle-f : feuille isolée (quatre bords irréguliers, mobile)
 */

function hasard(graine: number) {
  let s = graine >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Profil d'un bord : vagues lentes + petit bruit, valeurs de 0 à `amp`. */
function bord(n: number, amp: number, graine: number): number[] {
  const r = hasard(graine);
  const p1 = r() * Math.PI * 2;
  const p2 = r() * Math.PI * 2;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const lent = 0.5 + 0.3 * Math.sin(t * 15 + p1) + 0.2 * Math.sin(t * 43 + p2);
    return Math.min(1, Math.max(0, lent * 0.45 + r() * 0.78)) * amp;
  });
}

interface Cotes {
  haut: boolean;
  droite: boolean;
  bas: boolean;
  gauche: boolean;
}

function chemin(cotes: Cotes, graine: number): string {
  const nx = 80;
  const ny = 100;
  const ax = 0.0105; // amplitude des bords haut/bas (fraction de la hauteur)
  const ay = 0.0135; // amplitude des bords gauche/droite (fraction de la largeur)
  const haut = bord(nx, ax, graine + 1);
  const droite = bord(ny, ay, graine + 2);
  const bas = bord(nx, ax, graine + 3);
  const gauche = bord(ny, ay, graine + 4);
  const pts: string[] = [];
  const f = (v: number) => v.toFixed(4);
  for (let i = 0; i <= nx; i++) pts.push(`${f(i / nx)},${f(cotes.haut ? haut[i] : 0)}`);
  for (let j = 1; j <= ny; j++) pts.push(`${f(1 - (cotes.droite ? droite[j] : 0))},${f(j / ny)}`);
  for (let i = nx - 1; i >= 0; i--) pts.push(`${f(i / nx)},${f(1 - (cotes.bas ? bas[i] : 0))}`);
  for (let j = ny - 1; j >= 1; j--) pts.push(`${f(cotes.gauche ? gauche[j] : 0)},${f(j / ny)}`);
  return `M${pts.join("L")}Z`;
}

const CHEMINS = {
  g: chemin({ haut: true, droite: false, bas: true, gauche: true }, 11),
  d: chemin({ haut: true, droite: true, bas: true, gauche: false }, 29),
  f: chemin({ haut: true, droite: true, bas: true, gauche: true }, 47),
};

/** À monter une seule fois dans le livre (les pages y font référence par `clip-path: url(#…)`). */
export function DeckleDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        {(Object.keys(CHEMINS) as (keyof typeof CHEMINS)[]).map((k) => (
          <clipPath key={k} id={`carnet-deckle-${k}`} clipPathUnits="objectBoundingBox">
            <path d={CHEMINS[k]} />
          </clipPath>
        ))}
      </defs>
    </svg>
  );
}

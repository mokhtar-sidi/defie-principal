/**
 * Atlas dessinés une fois au chargement : toutes les gravures et tous les cartels d'une aile tiennent dans
 * deux textures. Chaque instance lit sa case par un attribut (`aCase`) : une seule passe de dessin par famille.
 */
import * as THREE from "three";
import { EMBLEMES, type Embleme, type Piece } from "@/data/musee";
import type { Langue } from "@/i18n/config";
import { dessinerEmbleme } from "./emblemes";

export interface Atlas {
  tex: THREE.CanvasTexture;
  colonnes: number;
  lignes: number;
}

function toile(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, x: c.getContext("2d")! };
}

function texture(c: HTMLCanvasElement, couleur: boolean) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = couleur ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Gravures : un emblème blanc sur noir par case (8 × 8 cases de 256 px) ; sert de masque d'intensité. */
export function atlasEmblemes(): Atlas {
  const n = 8;
  const k = 256;
  const { c, x } = toile(n * k, n * k);
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = "#fff";
  EMBLEMES.forEach((e, i) => {
    const cx = (i % n) * k;
    const cy = Math.floor(i / n) * k;
    // trait net et fin, comme une gravure laser : un halo épais devenait une tache blanche une fois additionné
    dessinerEmbleme(x, e, cx + 28, cy + 28, k - 56, 1.5);
  });
  return { tex: texture(c, false), colonnes: n, lignes: n };
}

export const caseEmbleme = (e: Embleme) => EMBLEMES.indexOf(e);

const STATUT: Record<Piece["status"], Record<Langue, string>> = {
  real: { fr: "RÉEL", en: "REAL" },
  planned: { fr: "PRÉVU", en: "PLANNED" },
  speculative: { fr: "SPÉCULATIF", en: "SPECULATIVE" },
};

/** Cartels : année, titre, statut ; papier ivoire (réel) ou céramique blanche (futur). 4 colonnes de 512 × 128 px. */
export function atlasCartels(pieces: Piece[], langue: Langue): Atlas {
  const colonnes = 4;
  const lignes = Math.max(1, Math.ceil(pieces.length / colonnes));
  const W = 512;
  const H = 128;
  const { c, x } = toile(colonnes * W, lignes * H);
  const tex = texture(c, true);
  const dessiner = () => pieces.forEach((p, i) => {
    const ox = (i % colonnes) * W;
    const oy = Math.floor(i / colonnes) * H;
    x.fillStyle = p.isFuture ? "#f4f7f8" : "#f3eee4";
    x.fillRect(ox, oy, W, H);
    x.fillStyle = p.isFuture ? "#1c8fb0" : "#9a5a1c";
    x.fillRect(ox, oy, 6, H);
    x.textBaseline = "alphabetic";
    x.font = '500 22px "JetBrains Mono", monospace';
    x.fillStyle = "#5b5a55";
    x.fillText(`${p.year}  ·  ${STATUT[p.status][langue]}`, ox + 28, oy + 40);
    let t = 30;
    x.font = `400 ${t}px "Michroma", sans-serif`;
    const titre = p.title[langue];
    while (x.measureText(titre).width > W - 56 && t > 14) {
      t -= 1;
      x.font = `400 ${t}px "Michroma", sans-serif`;
    }
    x.fillStyle = "#1d1c1a";
    x.fillText(titre, ox + 28, oy + 96);
  });
  dessiner();
  // la police du futur se charge à la demande : on redessine dès qu'elle est prête
  void document.fonts?.load('400 30px "Michroma"').then(() => {
    x.clearRect(0, 0, c.width, c.height);
    dessiner();
    tex.needsUpdate = true;
  });
  return { tex, colonnes, lignes };
}

/** Grands millésimes peints au mur : une case par pièce (8 colonnes de 256 × 128 px), blanc sur transparent. */
const cacheAnnees = new Map<string, Atlas>();
export function atlasAnnees(pieces: Piece[]): Atlas {
  // les six ailes ont les mêmes années : un seul atlas pour toutes
  const cle = pieces.map((p) => p.year).join(",");
  const deja = cacheAnnees.get(cle);
  if (deja) return deja;
  const a = dessinerAnnees(pieces);
  cacheAnnees.set(cle, a);
  return a;
}

function dessinerAnnees(pieces: Piece[]): Atlas {
  const colonnes = 8;
  const lignes = Math.max(1, Math.ceil(pieces.length / colonnes));
  const W = 256;
  const H = 128;
  const { c, x } = toile(colonnes * W, lignes * H);
  const tex = texture(c, false);
  const dessiner = () => {
    x.clearRect(0, 0, c.width, c.height);
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = '400 54px "Michroma", sans-serif';
    pieces.forEach((p, i) => x.fillText(String(p.year), (i % colonnes) * W + W / 2, Math.floor(i / colonnes) * H + H / 2 + 4));
  };
  dessiner();
  void document.fonts?.load('400 54px "Michroma"').then(() => {
    dessiner();
    tex.needsUpdate = true;
  });
  return { tex, colonnes, lignes };
}

/**
 * Injecte la lecture d'une case d'atlas dans un matériau standard : l'attribut `aCase` (une valeur par instance)
 * déplace les coordonnées de texture vers sa case. `uv` du plan : (0,0) en bas à gauche.
 */
export const GLSL_CASE = (colonnes: number, lignes: number) => `
attribute float aCase;
varying vec2 vCase;
void caseAtlas(vec2 uvLocal) {
  float col = mod(aCase, ${colonnes.toFixed(1)});
  float lig = floor(aCase / ${colonnes.toFixed(1)});
  vCase = vec2((col + uvLocal.x) / ${colonnes.toFixed(1)}, 1.0 - (lig + 1.0 - uvLocal.y) / ${lignes.toFixed(1)});
}
`;

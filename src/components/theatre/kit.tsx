"use client";

/**
 * Kit de modélisation des objets de la frise.
 *
 * Contrat d'un modèle : un composant R3F qui rend un <group>, origine au centre de sa base (y = 0 = sol),
 * hauteur de l'ordre de 1 à 1,6 unité ; le théâtre le recadre de toute façon d'après sa boîte englobante.
 * Matériaux PBR partagés (créés une fois, jamais par image), éclairés par l'environnement studio du théâtre.
 * Aucune ressource réseau : toutes les formes sont générées.
 */
import { useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type V3 = [number, number, number];

/* ─────────── matériaux partagés ─────────── */

const cache = new Map<string, THREE.Material>();
function memo<T extends THREE.Material>(cle: string, cree: () => T): T {
  let m = cache.get(cle) as T | undefined;
  if (!m) {
    m = cree();
    cache.set(cle, m);
  }
  return m;
}

/**
 * Micro-rugosité partagée : un objet réel n'a jamais une rugosité uniforme (traces de doigts, grain,
 * usure). Une seule texture 256 px de bruit à plusieurs échelles, valeurs 0,8 à 1 (multiplie la rugosité),
 * générée une fois et répétée : les reflets cessent d'être des aplats parfaits, coût négligeable.
 */
let grain: THREE.Texture | null = null;
function microRugosite(): THREE.Texture {
  if (grain) return grain;
  const n = 256;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d")!;
  const img = x.createImageData(n, n);
  let graine = 2046;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const grossier = Array.from({ length: 16 * 16 }, alea);
  const g = (a: number, b: number) => grossier[((b + 16) % 16) * 16 + ((a + 16) % 16)];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 16;
      const v = (j / n) * 16;
      const i0 = Math.floor(u);
      const j0 = Math.floor(v);
      const fu = u - i0;
      const fv = v - j0;
      const lisse = g(i0, j0) * (1 - fu) * (1 - fv) + g(i0 + 1, j0) * fu * (1 - fv) + g(i0, j0 + 1) * (1 - fu) * fv + g(i0 + 1, j0 + 1) * fu * fv;
      const val = 0.8 + 0.12 * lisse + 0.08 * alea();
      const k = (j * n + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(val * 255);
      img.data[k + 3] = 255;
    }
  x.putImageData(img, 0, 0);
  grain = new THREE.CanvasTexture(c);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(3, 3);
  grain.colorSpace = THREE.NoColorSpace;
  return grain;
}

const std = (color: string, metalness: number, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, roughnessMap: microRugosite(), ...extra });

/** Métal brossé : reflets étirés dans le sens du brossage (anisotropie), comme un aluminium usiné. */
const brosse = (color: string, roughness: number) =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, anisotropy: 0.65, roughnessMap: microRugosite() });

/** Laque : peinture sous vernis (carrosserie, plastique laqué). */
const laque = (color: string, roughness: number) =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness, clearcoat: 0.8, clearcoatRoughness: 0.12, roughnessMap: microRugosite() });

/** Bibliothèque de matériaux : valeurs de matériaux réels (métal = 1, diélectrique = 0), rugosités mesurées à l'œil. */
export const M = {
  alu: () => memo("alu", () => brosse("#c8ccd2", 0.34)),
  aluSombre: () => memo("aluSombre", () => brosse("#55595f", 0.4)),
  acier: () => memo("acier", () => std("#9ea4aa", 0.9, 0.42)),
  laiton: () => memo("laiton", () => std("#c9a04a", 1, 0.28)),
  cuivre: () => memo("cuivre", () => std("#c4734a", 1, 0.3)),
  or: () => memo("or", () => std("#e2b54f", 1, 0.22)),
  noir: () => memo("noir", () => std("#1c1e22", 0, 0.48)),
  graphite: () => memo("graphite", () => std("#34373d", 0, 0.55)),
  blanc: () => memo("blanc", () => std("#f1efea", 0, 0.42)),
  gris: () => memo("gris", () => std("#b9bcc1", 0, 0.5)),
  caoutchouc: () => memo("caoutchouc", () => std("#202124", 0, 0.92)),
  ceramique: () =>
    memo("ceramique", () => new THREE.MeshPhysicalMaterial({ color: "#f5f2ec", roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.15, roughnessMap: microRugosite() })),
  verre: () =>
    memo(
      "verre",
      () =>
        new THREE.MeshPhysicalMaterial({
          color: "#dfe9ef",
          roughness: 0.06,
          metalness: 0,
          transparent: true,
          opacity: 0.28,
          envMapIntensity: 1.6,
          depthWrite: false,
        }),
    ),
  ecran: () => memo("ecran", () => std("#0c1320", 0.2, 0.14)),
  /** Eau de mer en coupe : vert-bleu profond, translucide, surface lisse. */
  eau: () =>
    memo(
      "eau",
      () => new THREE.MeshPhysicalMaterial({ color: "#1f5f73", roughness: 0.08, transparent: true, opacity: 0.62, envMapIntensity: 1.4, depthWrite: false }),
    ),
  /** Milieu de culture d'un bioréacteur : liquide ambré très clair. */
  milieu: () =>
    memo(
      "milieu",
      () => new THREE.MeshPhysicalMaterial({ color: "#f2c9a8", roughness: 0.05, transparent: true, opacity: 0.2, envMapIntensity: 1.2, depthWrite: false }),
    ),
  /** Couleur unie (plastique peint, tissu…) */
  peint: (color: string, roughness = 0.5) => memo(`peint${color}${roughness}`, () => std(color, 0, roughness)),
  /** Métal teinté (anodisé) */
  metal: (color: string, roughness = 0.3) => memo(`metal${color}${roughness}`, () => std(color, 1, roughness)),
  /** Peinture laquée (carrosserie, objets vernis) */
  laque: (color: string, roughness = 0.35) => memo(`laque${color}${roughness}`, () => laque(color, roughness)),
  /** Lumière émise (écran allumé, voyant, plasma) : ne dépend pas de l'éclairage. */
  lumiere: (color: string, intensite = 1.6) =>
    memo(`lum${color}${intensite}`, () => std("#000000", 0, 1, { emissive: new THREE.Color(color), emissiveIntensity: intensite })),
};

export type Mat = THREE.Material;

/* ─────────── formes de base ─────────── */

interface P {
  m: Mat;
  position?: V3;
  rotation?: V3;
  scale?: V3 | number;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function geo<T extends THREE.BufferGeometry>(cle: string, cree: () => T): T {
  let g = geoCache.get(cle) as T | undefined;
  if (!g) {
    g = cree();
    geoCache.set(cle, g);
  }
  return g;
}

/** Boîte, arrondie si r > 0. */
export function Boite({ w, h, d, r = 0, m, ...t }: P & { w: number; h: number; d: number; r?: number }) {
  const g = geo(`b${w},${h},${d},${r}`, () =>
    r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) / 2 - 1e-4)) : new THREE.BoxGeometry(w, h, d),
  );
  return <mesh geometry={g} material={m} castShadow receiveShadow {...t} />;
}

/** Cylindre (ou tronc de cône) vertical. */
export function Cyl({ r, r2, h, s = 32, m, ouvert = false, ...t }: P & { r: number; r2?: number; h: number; s?: number; ouvert?: boolean }) {
  const g = geo(`c${r},${r2 ?? r},${h},${s},${ouvert}`, () => new THREE.CylinderGeometry(r2 ?? r, r, h, s, 1, ouvert));
  return <mesh geometry={g} material={m} castShadow receiveShadow {...t} />;
}

export function Sphere({ r, s = 32, m, ...t }: P & { r: number; s?: number }) {
  const g = geo(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.round(s * 0.75)));
  return <mesh geometry={g} material={m} castShadow receiveShadow {...t} />;
}

/** Tore couché dans le plan XY (le faire tourner pour le coucher au sol). */
export function Tore({ R, r, s = 64, arc = Math.PI * 2, m, ...t }: P & { R: number; r: number; s?: number; arc?: number }) {
  const g = geo(`t${R},${r},${s},${arc}`, () => new THREE.TorusGeometry(R, r, 16, s, arc));
  return <mesh geometry={g} material={m} castShadow receiveShadow {...t} />;
}

/** Solide de révolution autour de Y, profil [rayon, hauteur]. */
export function Tour({ profil, s = 48, m, ...t }: P & { profil: [number, number][]; s?: number }) {
  const cle = `l${profil.flat().join(",")},${s}`;
  const g = geo(cle, () => new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(x, y)), s));
  return <mesh geometry={g} material={m} castShadow receiveShadow {...t} />;
}

/** Tube le long d'une courbe passant par des points. */
export function Tube({ points, r, s = 64, ferme = false, m, ...t }: P & { points: V3[]; r: number; s?: number; ferme?: boolean }) {
  const g = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), ferme), s, r, 10, ferme),
    // les points sont des littéraux stables dans chaque modèle
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(points), r, s, ferme],
  );
  return <mesh geometry={g} material={m} castShadow receiveShadow {...t} />;
}

/** Plaque plate extrudée d'une forme 2D (contour [x, y]). */
export function Plaque({ contour, ep, m, ...t }: P & { contour: [number, number][]; ep: number }) {
  const cle = `p${contour.flat().join(",")},${ep}`;
  const g = geo(cle, () => {
    const s = new THREE.Shape(contour.map(([x, y]) => new THREE.Vector2(x, y)));
    const e = new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: true, bevelSize: Math.min(0.01, ep / 3), bevelThickness: Math.min(0.01, ep / 3), bevelSegments: 2 });
    e.translate(0, 0, -ep / 2);
    return e;
  });
  return <mesh geometry={g} material={m} castShadow receiveShadow {...t} />;
}

/** Groupe positionné (lisibilité des modèles). */
export function G({ children, position, rotation, scale }: { children: ReactNode; position?: V3; rotation?: V3; scale?: V3 | number }) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {children}
    </group>
  );
}

/** Répète un élément n fois sur un cercle (rayon R, dans le plan XZ). */
export function Couronne({ n, R, y = 0, children, decalage = 0 }: { n: number; R: number; y?: number; decalage?: number; children: (i: number) => ReactNode }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = decalage + (i / n) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * R, y, Math.sin(a) * R]} rotation={[0, -a, 0]}>
            {children(i)}
          </group>
        );
      })}
    </>
  );
}

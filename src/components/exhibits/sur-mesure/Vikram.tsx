"use client";

/**
 * Chandrayaan-3 (2023) — maquette de l'atterrisseur indien Vikram, posé près du pôle Sud de la Lune, et du petit
 * rover Pragyan qui descend sa rampe. Pièce DOCUMENTÉE (atterrissage du 23 août 2023).
 *  - Vikram (≈ 2 m réels → corps de 0,34 m, échelle ≈ 1:6) : caisson sous couverture isolante dorée froissée
 *    (carte de normales à facettes), quatre pieds amortis, panneau solaire sur la face +X, parabole et antennes ;
 *  - Pragyan : six roues, bogies, panneau solaire relevé, mât à deux caméras ;
 *  - socle : disque de régolithe gris clair (Ø 0,96 m), trois petits cratères, halo clair laissé par l'atterrissage.
 * Origine = centre de la base du socle ; +Y vers le haut ; 1 unité = 1 m (taille de maquette).
 * `explode` (0 → 1) : le rover achève sa descente et pose ses six roues sur le régolithe.
 */
import type { ExhibitProps } from "../types";
import * as THREE from "three";
import { Assembly, AssemblyView, type Built, clamp01, inkMaterial, lerp, makeNoise, matte, mul, once, smoothstep, T, TEINTES, type V3 } from "./heros-b/kit";
import { addDisc, aimY, dishGeometry, strut } from "./heros-b/shapes";
import { bakeGround, craterHeight, type Crater, foilMaps, hexRgb, mixRgb, type RGB, scatterCraters, solarTexture, strataTexture } from "./heros-b/textures";

type Key = "sol" | "tranche" | "dessous" | "feuille" | "ivoire" | "alu" | "anthracite" | "laiton" | "solaire" | "solairePetit";

/* ───────────── Implantation (mètres, repère du socle) ───────────── */

/** Rayon du disque de régolithe. */
export const VIKRAM_R = 0.48;
const R = VIKRAM_R;
/** Niveau du sol autour de l'atterrisseur. */
const G0 = 0.045;
/** Atterrisseur : centre au sol et lacet (la rampe regarde vers l'avant gauche, le panneau vers l'avant droit). */
const LANDER = { x: 0.03, z: -0.08, yaw: -0.35 };
const CRATERS: Crater[] = [
  { x: 0.3, z: 0.17, r: 0.06, d: 0.012 },
  { x: -0.3, z: -0.18, r: 0.045, d: 0.009 },
  { x: 0.13, z: 0.4, r: 0.028, d: 0.006 },
];

/* ───────────── Atterrisseur (repère local : origine au sol sous le centre, +Z = rampe, +X = panneau) ───────────── */

const BODY = { w: 0.34, h: 0.19, y0: 0.135 };
const FOOT = 0.24;
const RAMP = { y: 0.14, z: BODY.w / 2 + 0.007, L: 0.27 };
const RAMP_ANGLE = Math.asin((RAMP.y - 0.002) / RAMP.L);

/* ───────────── Sol ───────────── */

const noise = makeNoise(23, 64);
const landerDist = (x: number, z: number) => Math.hypot(x - LANDER.x, z - LANDER.z);

function groundHeight(x: number, z: number): number {
  // sol parfaitement plan sous les pieds et la rampe, légèrement bosselé au-delà
  const rough = smoothstep(0.42, 0.56, landerDist(x, z));
  let h = G0 + (noise.fbm(x * 7 + 3.1, z * 7 + 1.7, 3) - 0.5) * 0.008 * rough;
  for (const c of CRATERS) h += craterHeight(c, x, z);
  return h;
}

/** Index grossier des petits cratères (texture seulement) : liste par case d'une grille 16 × 16. */
function craterGrid(list: Crater[], cells = 16): (x: number, z: number) => Crater[] {
  const grid: Crater[][] = Array.from({ length: cells * cells }, () => []);
  const cell = (2 * R) / cells;
  for (const c of list) {
    const reach = c.r * 1.7;
    const i0 = Math.max(0, Math.floor((c.x - reach + R) / cell));
    const i1 = Math.min(cells - 1, Math.floor((c.x + reach + R) / cell));
    const j0 = Math.max(0, Math.floor((c.z - reach + R) / cell));
    const j1 = Math.min(cells - 1, Math.floor((c.z + reach + R) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * cells + i].push(c);
  }
  return (x, z) => {
    const i = Math.min(cells - 1, Math.max(0, Math.floor((x + R) / cell)));
    const j = Math.min(cells - 1, Math.max(0, Math.floor((z + R) / cell)));
    return grid[j * cells + i];
  };
}

const grain = (x: number, z: number) => {
  const s = Math.sin(x * 12.9898 * 97 + z * 78.233 * 97) * 43758.5453;
  return s - Math.floor(s);
};

function bakeVikramGround() {
  const micro = scatterCraters(41, 70, R, 0.005, 0.028, (x, z, r) => landerDist(x, z) < 0.3 + r || CRATERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r * 1.7 + r));
  const near = craterGrid([...CRATERS, ...micro]);
  const nearMicro = craterGrid(micro);
  const BASE = hexRgb("#c0bcb3");
  const DARK = hexRgb("#9e9a91");
  const LIGHT = hexRgb("#d9d5cb");
  const SCORCH = hexRgb("#8b877f");
  return bakeGround({
    R,
    size: 768,
    nsize: 512,
    color: (x, z): RGB => {
      const n = noise.fbm(x * 9 + 2.3, z * 9 + 7.1, 4);
      let c = mixRgb(DARK, BASE, smoothstep(0.25, 0.6, n));
      c = mixRgb(c, LIGHT, smoothstep(0.62, 0.85, n) * 0.5);
      // halo clair soufflé par les moteurs à l'atterrissage, sol noirci juste dessous
      const d = landerDist(x, z);
      c = mixRgb(c, LIGHT, smoothstep(0.5, 0.26, d) * smoothstep(0.08, 0.2, d) * 0.5);
      c = mixRgb(c, SCORCH, smoothstep(0.16, 0.05, d) * 0.6);
      for (const cr of near(x, z)) {
        const t = Math.hypot(x - cr.x, z - cr.z) / cr.r;
        if (t > 1.7) continue;
        c = mixRgb(c, DARK, smoothstep(0.95, 0.3, t) * 0.5);
        c = mixRgb(c, LIGHT, Math.exp(-(((t - 1.08) / 0.2) ** 2)) * 0.55);
      }
      const g = (grain(x, z) - 0.5) * 16;
      return [c[0] + g, c[1] + g, c[2] + g];
    },
    detail: (x, z) => {
      let h = (noise.fbm(x * 70 + 5, z * 70 + 9, 3) - 0.5) * 0.0012;
      for (const cr of nearMicro(x, z)) h += craterHeight(cr, x, z);
      return h;
    },
    strength: 1,
  });
}

/* ───────────── Constructions ───────────── */

function buildGround(): Built<Key> {
  const A = new Assembly<Key>(30);
  addDisc(A, { R, rings: 30, segs: 104, height: groundHeight }, { top: "sol", side: "tranche", bottom: "dessous" });
  return A.build();
}

function buildLander(): Built<Key> {
  const A = new Assembly<Key>(30);
  const { w, h, y0 } = BODY;
  const yc = y0 + h / 2;
  const top = y0 + h + 0.014;

  // caisson sous feuille d'or, pont supérieur (radiateur blanc), pont inférieur
  A.add("feuille", new THREE.BoxGeometry(w, h, w), { p: [0, yc, 0] });
  A.add("ivoire", new THREE.BoxGeometry(w + 0.012, 0.014, w + 0.012), { p: [0, y0 + h + 0.007, 0] });
  A.add("anthracite", new THREE.BoxGeometry(w - 0.03, 0.012, w - 0.03), { p: [0, y0 - 0.006, 0] });
  // radiateurs blancs (faces −X et −Z), logement du rover (face +Z, au-dessus de la rampe)
  A.add("ivoire", new THREE.BoxGeometry(0.004, 0.11, 0.2), { p: [-w / 2 - 0.002, yc + 0.012, 0.02] });
  A.add("ivoire", new THREE.BoxGeometry(0.22, 0.1, 0.004), { p: [-0.02, yc + 0.016, -w / 2 - 0.002] });
  A.add("anthracite", new THREE.BoxGeometry(0.17, 0.09, 0.004), { p: [0, y0 + 0.05, w / 2 + 0.002] });
  // grand panneau solaire (face +X) sur deux pattes
  A.add("solaire", new THREE.BoxGeometry(0.006, 0.17, 0.3), { p: [w / 2 + 0.012, yc + 0.004, 0] });
  for (const z of [-0.1, 0.1]) A.add("anthracite", new THREE.BoxGeometry(0.012, 0.014, 0.014), { p: [w / 2 + 0.005, yc + 0.004, z] });
  // quatre moteurs sous le pont inférieur
  for (const [x, z] of [
    [-0.07, -0.07],
    [0.07, -0.07],
    [-0.07, 0.07],
    [0.07, 0.07],
  ] as const) {
    A.add("anthracite", new THREE.CylinderGeometry(0.011, 0.02, 0.03, 16), { p: [x, y0 - 0.012 - 0.015, z] });
  }
  // quatre pieds : jambe amortie (fourreau doré + tige), deux bracons, semelle
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      A.add("alu", new THREE.CylinderGeometry(0.026, 0.031, 0.012, 20), { p: [sx * FOOT, 0.004, sz * FOOT] });
      const foot: V3 = [sx * (FOOT - 0.004), 0.018, sz * (FOOT - 0.004)];
      const hip: V3 = [sx * 0.165, 0.262, sz * 0.165];
      const at = (t: number): V3 => [lerp(hip[0], foot[0], t), lerp(hip[1], foot[1], t), lerp(hip[2], foot[2], t)];
      strut(A, "feuille", hip, at(0.56), 0.0095, 14);
      strut(A, "alu", at(0.5), foot, 0.0062, 12);
      strut(A, "alu", foot, [sx * (w / 2), 0.142, sz * 0.07], 0.0042, 10);
      strut(A, "alu", foot, [sx * 0.07, 0.142, sz * (w / 2)], 0.0042, 10);
    }

  // pont supérieur : parabole, deux antennes fouets, caméra, boîtier cylindrique
  strut(A, "alu", [-0.1, top - 0.002, -0.1], [-0.1, top + 0.05, -0.1], 0.0055, 12);
  const dish = aimY([-0.1, top + 0.05, -0.1], [-0.45, 0.78, -0.45]);
  A.add("ivoire", dishGeometry(0.043, 0.014, 0.003), { m: dish });
  A.add("laiton", new THREE.CylinderGeometry(0.0016, 0.0016, 0.032, 6), { m: mul(dish, T([0, 0.018, 0])), edges: false });
  A.add("laiton", new THREE.CylinderGeometry(0.005, 0.004, 0.007, 14), { m: mul(dish, T([0, 0.034, 0])) });
  for (const z of [0.13, -0.13]) {
    A.add("alu", new THREE.CylinderGeometry(0.0016, 0.0024, 0.11, 8), { p: [0.14, top + 0.055, z], edges: false });
    A.add("laiton", new THREE.SphereGeometry(0.0045, 10, 6), { p: [0.14, top + 0.112, z], edges: false });
  }
  A.add("anthracite", new THREE.BoxGeometry(0.045, 0.026, 0.03), { p: [0.05, top + 0.013, 0.12] });
  A.add("laiton", new THREE.CylinderGeometry(0.0075, 0.0075, 0.01, 16), { p: [0.05, top + 0.013, 0.137], r: [Math.PI / 2, 0, 0] });
  A.add("ivoire", new THREE.CylinderGeometry(0.032, 0.032, 0.03, 24), { p: [0.03, top + 0.015, -0.07] });
  A.add("laiton", new THREE.CylinderGeometry(0.034, 0.034, 0.005, 24), { p: [0.03, top + 0.0025, -0.07] });

  // rampe en deux volets, dépliée jusqu'au sol (repère de la rampe : origine à la charnière, +Z vers le bas de pente)
  const ramp = mul(T([0, RAMP.y, RAMP.z]), T([0, 0, 0], [RAMP_ANGLE, 0, 0]));
  A.add("alu", new THREE.BoxGeometry(0.15, 0.006, RAMP.L), { m: mul(ramp, T([0, -0.003, RAMP.L / 2])) });
  for (const sx of [-1, 1]) A.add("anthracite", new THREE.BoxGeometry(0.006, 0.016, RAMP.L), { m: mul(ramp, T([sx * 0.078, 0.004, RAMP.L / 2])) });
  A.add("laiton", new THREE.CylinderGeometry(0.005, 0.005, 0.164, 14), { m: mul(ramp, T([0, -0.0035, RAMP.L * 0.5], [0, 0, Math.PI / 2])) });
  A.add("anthracite", new THREE.CylinderGeometry(0.0065, 0.0065, 0.164, 14), { m: mul(ramp, T([0, -0.002, 0.003], [0, 0, Math.PI / 2])) });
  return A.build();
}

/** Pragyan (repère local : origine au sol sous le centre, +Z = avant). */
function buildRover(): Built<Key> {
  const A = new Assembly<Key>(30);
  const wheel = new THREE.CylinderGeometry(0.021, 0.021, 0.013, 18);
  for (const sx of [-1, 1]) for (const z of [-0.056, 0, 0.056]) A.add("alu", wheel, { p: [sx * 0.058, 0.021, z], r: [0, 0, Math.PI / 2] });
  // bogies (balancier + bogie) de chaque côté
  for (const sx of [-1, 1]) {
    const x = sx * 0.0485;
    const p1: V3 = [x, 0.05, -0.012];
    const p2: V3 = [x, 0.036, 0.03];
    strut(A, "anthracite", [x, 0.021, -0.056], p1, 0.0028);
    strut(A, "anthracite", p1, p2, 0.0028);
    strut(A, "anthracite", p2, [x, 0.021, 0], 0.0026);
    strut(A, "anthracite", p2, [x, 0.021, 0.056], 0.0026);
  }
  A.add("feuille", new THREE.BoxGeometry(0.09, 0.036, 0.112), { p: [0, 0.063, 0] });
  A.add("ivoire", new THREE.BoxGeometry(0.094, 0.004, 0.116), { p: [0, 0.083, 0] });
  // panneau solaire relevé sur sa charnière (bord −X)
  const hinge = T([-0.047, 0.086, -0.008], [0, 0, 0.5]);
  A.add("solairePetit", new THREE.BoxGeometry(0.096, 0.004, 0.092), { m: mul(hinge, T([0.048, 0.002, 0])) });
  // mât de navigation et ses deux caméras, antenne arrière
  A.add("alu", new THREE.CylinderGeometry(0.0035, 0.0035, 0.05, 10), { p: [0, 0.11, 0.047], edges: false });
  A.add("anthracite", new THREE.BoxGeometry(0.046, 0.014, 0.016), { p: [0, 0.138, 0.047] });
  for (const sx of [-1, 1]) A.add("laiton", new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 14), { p: [sx * 0.016, 0.138, 0.057], r: [Math.PI / 2, 0, 0] });
  A.add("alu", new THREE.CylinderGeometry(0.0014, 0.0018, 0.05, 6), { p: [-0.03, 0.11, -0.045], edges: false });
  return A.build();
}

/** Pose du rover (repère de l'atterrisseur) : sur la rampe, puis sur le sol au-delà du pied de rampe. */
function roverPose(t: number): { p: [number, number, number]; pitch: number } {
  const L = RAMP.L;
  const a = RAMP_ANGLE;
  const s = lerp(0.42 * L, L + 0.055, t);
  const onRamp: V3 = [0, RAMP.y - Math.sin(a) * s, RAMP.z + Math.cos(a) * s];
  const footZ = RAMP.z + Math.cos(a) * L;
  const onGround: V3 = [0, 0.001, footZ + (s - L)];
  const b = smoothstep(L - 0.05, L + 0.05, s);
  return { p: [0, lerp(onRamp[1], onGround[1], b), lerp(onRamp[2], onGround[2], b)], pitch: lerp(a, 0, b) };
}

/* ───────────── Ressources partagées (créées une fois, côté client) ───────────── */

const assets = once(() => {
  const foil = foilMaps(11);
  foil.map?.repeat.set(2, 1.4);
  foil.normalMap?.repeat.set(2, 1.4);
  const ground = bakeVikramGround();
  const materials: Record<Key, THREE.Material> = {
    sol: matte({ color: "#ffffff", map: ground.map, normalMap: ground.normalMap, roughness: 0.96 }),
    tranche: matte({ color: "#ffffff", map: strataTexture(3), roughness: 0.95 }),
    dessous: matte({ color: TEINTES.anthracite, roughness: 0.9 }),
    feuille: matte({
      color: TEINTES.feuille,
      map: foil.map,
      normalMap: foil.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.42,
      metalness: 0.55,
    }),
    ivoire: matte({ color: TEINTES.ivoire, roughness: 0.8 }),
    alu: matte({ color: TEINTES.alu, roughness: 0.5, metalness: 0.35 }),
    anthracite: matte({ color: TEINTES.anthracite, roughness: 0.65, metalness: 0.15 }),
    laiton: matte({ color: TEINTES.laiton, roughness: 0.35, metalness: 0.75 }),
    solaire: matte({ color: "#ffffff", map: solarTexture(6, 3), roughness: 0.32, metalness: 0.25 }),
    solairePetit: matte({ color: "#ffffff", map: solarTexture(3, 3), roughness: 0.32, metalness: 0.25 }),
  };
  return { materials, ink: inkMaterial(0.42), ground: buildGround(), lander: buildLander(), rover: buildRover() };
});

/** Nombre de triangles de la maquette (contrôle du budget < 15 k). */
export const vikramTriangles = () => {
  const a = assets();
  return a.ground.triangles + a.lander.triangles + a.rover.triangles;
};

export default function Vikram({ explode = 0 }: ExhibitProps) {
  const a = assets();
  const pose = roverPose(clamp01(explode));
  return (
    <group>
      <AssemblyView built={a.ground} materials={a.materials} ink={a.ink} />
      <group position={[LANDER.x, G0, LANDER.z]} rotation={[0, LANDER.yaw, 0]}>
        <AssemblyView built={a.lander} materials={a.materials} ink={a.ink} />
        <group position={pose.p} rotation={[pose.pitch, 0, 0]}>
          <AssemblyView built={a.rover} materials={a.materials} ink={a.ink} />
        </group>
      </group>
    </group>
  );
}

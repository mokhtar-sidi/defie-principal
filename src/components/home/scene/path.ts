/**
 * Trajet de caméra de l'accueil, calculé à partir de :
 *   - la maquette : poses et repères de components/three/museumLayout.ts (aucune coordonnée en dur) ;
 *   - la galerie : géométrie de ./world.ts ;
 *   - les « fentes d'art » mesurées dans le DOM (layout.ts) : la caméra cadre son sujet DANS la fente
 *     (distance ajustée + décalage du point principal), de sorte que la 3D ne passe jamais sous le texte.
 *
 * Deux mondes : A (extérieur, maquette qui tourne) jusqu'à P_FLASH, B (galerie) ensuite.
 * Positions : spline de Catmull-Rom centripète ; angles, champ, décalage : interpolation monotone (sans dépassement).
 */
import * as THREE from "three";
import { DIM, LIEUX, POSES, fitPoseToAspect } from "@/components/three/museumLayout";
import { framing, type ArtSlot, type SceneLayout } from "../layout";
import { P_FLASH, pathParam } from "../timeline";
import { FAR_X, HALL, PORTRAIT, VITRINE } from "./world";

export interface CamSample {
  x: number;
  y: number;
  z: number;
  /** Lacet (rad), 0 = regard vers −Z, + = vers la gauche (−X). */
  yaw: number;
  /** Tangage (rad), + = vers le haut. */
  pitch: number;
  /** Champ vertical (degrés). */
  fov: number;
  /** Décalage du point principal, en fraction de la fenêtre : + = le contenu glisse vers la droite / vers le haut. */
  sx: number;
  sy: number;
}

export const newSample = (): CamSample => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 40, sx: 0, sy: 0 });

/** Repères de progression (cf. timeline.ts) : monde A puis monde B. */
const ANCH_A = [0, 0.1, P_FLASH] as const;
const HOLD_A = [0.05, 0, 0.012] as const;
const ANCH_B = [P_FLASH, 0.3, 0.5, 0.72, 1] as const;
const HOLD_B = [0.02, 0.02, 0.02, 0.02, 0] as const;

const DEG = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

interface Key {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  fov: number;
  sx: number;
  sy: number;
}

const mix = (a: Key, b: Key): Key => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
  z: (a.z + b.z) / 2,
  yaw: (a.yaw + b.yaw) / 2,
  pitch: (a.pitch + b.pitch) / 2,
  fov: (a.fov + b.fov) / 2,
  sx: (a.sx + b.sx) / 2,
  sy: (a.sy + b.sy) / 2,
});

/** Interpolation cubique monotone (Fritsch-Carlson) sur nœuds uniformes : jamais de dépassement entre deux clés. */
function track(v: number[]): (u: number) => number {
  const n = v.length;
  const h = 1 / (n - 1);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / h);
  const m: number[] = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (u) => {
    const x = clamp(u, 0, 1) * (n - 1);
    const i = Math.min(n - 2, Math.floor(x));
    const t = x - i;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * v[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

function sampler(keys: Key[]): (u: number, out: CamSample) => void {
  const curve = new THREE.CatmullRomCurve3(
    keys.map((k) => new THREE.Vector3(k.x, k.y, k.z)),
    false,
    "centripetal",
  );
  const yaw = track(keys.map((k) => k.yaw));
  const pitch = track(keys.map((k) => k.pitch));
  const fov = track(keys.map((k) => k.fov));
  const sx = track(keys.map((k) => k.sx));
  const sy = track(keys.map((k) => k.sy));
  const v = new THREE.Vector3();
  return (u, out) => {
    curve.getPoint(clamp(u, 0, 1), v);
    out.x = v.x;
    out.y = v.y;
    out.z = v.z;
    out.yaw = yaw(u);
    out.pitch = pitch(u);
    out.fov = fov(u);
    out.sx = sx(u);
    out.sy = sy(u);
  };
}

/* ── Outils de cadrage ── */

const _cam = new THREE.PerspectiveCamera();
const _v = new THREE.Vector3();

/** Direction de regard (unitaire) pour un lacet / tangage donnés. */
export function forward(yaw: number, pitch: number, out = new THREE.Vector3()) {
  const c = Math.cos(pitch);
  return out.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c);
}

function anglesOf(fwd: THREE.Vector3) {
  return { yaw: Math.atan2(-fwd.x, -fwd.z), pitch: Math.asin(clamp(fwd.y, -1, 1)) };
}

function boxOf(cam: THREE.PerspectiveCamera, pts: THREE.Vector3[]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    _v.copy(p).project(cam);
    if (_v.x < minX) minX = _v.x;
    if (_v.x > maxX) maxX = _v.x;
    if (_v.y < minY) minY = _v.y;
    if (_v.y > maxY) maxY = _v.y;
  }
  return { minX, maxX, minY, maxY };
}

interface Fit {
  d: number;
  sx: number;
  sy: number;
}

/**
 * Recule la caméra le long de son axe jusqu'à ce que `pts` tienne dans la fente `slot` (taux de remplissage `fill`),
 * puis calcule le décalage du point principal qui centre le sujet dans la fente.
 */
function fitToSlot(focus: THREE.Vector3, fwd: THREE.Vector3, pts: THREE.Vector3[], slot: ArtSlot, fill: number, d0: number, dMin: number, dMax: number): Fit {
  let d = clamp(d0, dMin, dMax);
  const place = () => {
    _cam.position.copy(focus).addScaledVector(fwd, -d);
    _cam.rotation.order = "YXZ";
    const a = anglesOf(fwd);
    _cam.rotation.set(a.pitch, a.yaw, 0);
    _cam.updateMatrixWorld(true);
  };
  for (let i = 0; i < 5; i++) {
    place();
    const b = boxOf(_cam, pts);
    const w = Math.max(1e-3, b.maxX - b.minX);
    const h = Math.max(1e-3, b.maxY - b.minY);
    const s = Math.min((2 * slot.w * fill) / w, (2 * slot.h * fill) / h);
    d = clamp(d / s, dMin, dMax);
  }
  place();
  const b = boxOf(_cam, pts);
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  return { d, sx: (2 * slot.cx - 1 - cx) / 2, sy: (1 - 2 * slot.cy - cy) / 2 };
}

/** Décalage du point principal qui place le centre de l'écran au centre de la fente. */
const slotShift = (s: ArtSlot) => ({ sx: s.cx - 0.5, sy: 0.5 - s.cy });

/**
 * Rayon du socle rond de la maquette (m). Valeur de plan/layout.ts (BASE_R = 15,6) + marge : le socle et les arbres
 * font partie de ce que la caméra doit cadrer. À remplacer par un export de museumLayout.ts si le kit en publie un.
 */
const MODEL_R = 15.9;

/** Points qui bornent la maquette (invariants par rotation : socle, couronne des ailes et des arbres, lanterne). */
function buildingPoints(): THREE.Vector3[] {
  const wingR = Math.hypot(DIM.hallR + DIM.wingL - 0.4, DIM.wingW / 2);
  const top = DIM.hallH + 3.6;
  const pts: THREE.Vector3[] = [new THREE.Vector3(0, top, 0)];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    pts.push(new THREE.Vector3(MODEL_R * Math.cos(a), 0, MODEL_R * Math.sin(a)), new THREE.Vector3(wingR * Math.cos(a), DIM.wingH + 2.2, wingR * Math.sin(a)));
  }
  return pts;
}

const vec = (t: readonly [number, number, number]) => new THREE.Vector3(t[0], t[1], t[2]);

/** Champ vertical de la galerie : champ HORIZONTAL constant (58° ordinateur, 40° mobile), vertical borné à 68°. */
export function galleryFov(aspect: number, mobile: boolean) {
  const h = (mobile ? 40 : 58) * DEG;
  return clamp((2 * Math.atan(Math.tan(h / 2) / Math.max(0.3, aspect))) / DEG, 30, 68);
}

/* ── Monde A : de la vue d'ensemble au seuil de la porte verte ── */
function worldA(aspect: number, L: SceneLayout): Key[] {
  const hero = POSES.hero;
  const target = vec(hero.cible);
  const fwd = target.clone().sub(vec(hero.position)).normalize();
  _cam.fov = hero.fov;
  _cam.aspect = aspect;
  _cam.updateProjectionMatrix();
  const f = fitToSlot(target, fwd, buildingPoints(), L.model, 0.9, vec(hero.position).distanceTo(target), 10, 140);
  const p0 = target.clone().addScaledVector(fwd, -f.d);
  const k0: Key = { x: p0.x, y: p0.y, z: p0.z, ...anglesOf(fwd), fov: hero.fov, sx: f.sx, sy: f.sy };

  const e = fitPoseToAspect(POSES.entree, aspect);
  const ef = vec(e.cible).sub(vec(e.position)).normalize();
  const k2: Key = { x: e.position[0], y: e.position[1], z: e.position[2], ...anglesOf(ef), fov: e.fov, sx: 0, sy: 0 };

  // seuil : face à la porte verte, assez près pour qu'elle remplisse l'écran
  const c = LIEUX.entree.centre;
  const k4: Key = { x: c[0], y: c[1], z: c[2] + 1.7, yaw: 0, pitch: 0, fov: e.fov, sx: 0, sy: 0 };
  return [k0, mix(k0, k2), k2, mix(k2, k4), k4];
}

/* ── Monde B : la galerie ── */
function worldB(aspect: number, L: SceneLayout): Key[] {
  const fov = galleryFov(aspect, L.mobile);
  _cam.fov = fov;
  _cam.aspect = aspect;
  _cam.updateProjectionMatrix();
  const full = L.full;
  const shift = slotShift(full);

  // arrivée : dans l'axe, juste devant la porte, regard vers le fond
  const arrival: Key = { x: 0, y: 1.65, z: HALL.zDoor + 1.4, yaw: 0, pitch: 0, fov, sx: 0, sy: 0 };

  // portrait : face au mur ouest, tirage cadré dans la fente
  const fr = framing(L.mobile);
  const pf = vec([PORTRAIT.x, PORTRAIT.y, PORTRAIT.z]);
  const pFwd = new THREE.Vector3(-1, 0, 0);
  const pPts = [-1, 1].flatMap((a) => [-1, 1].map((b) => new THREE.Vector3(PORTRAIT.x, PORTRAIT.y + (b * fr.frameH) / 2, PORTRAIT.z + (a * fr.frameW) / 2)));
  const pFit = fitToSlot(pf, pFwd, pPts, full, 0.84, 5, 2.4, 2 * HALL.halfW - 1.0);
  const pp = pf.clone().addScaledVector(pFwd, -pFit.d);
  const portrait: Key = { x: pp.x, y: PORTRAIT.y + 0.05, z: pp.z, yaw: Math.PI / 2, pitch: 0, fov, sx: pFit.sx, sy: pFit.sy };

  // voyage : la perspective de la galerie, point de fuite dans la fente
  const voyage: Key = { x: 0, y: 1.75, z: -4.5, yaw: 0, pitch: -0.02, fov, ...shift };

  // clé : la vitrine, cadrée dans la fente
  const kc = new THREE.Vector3(VITRINE.x, VITRINE.plinthH + VITRINE.glassH * 0.4, VITRINE.z);
  const kFwd = forward(0, -0.07);
  const h = VITRINE.plinthH + VITRINE.glassH + 0.1;
  const kPts = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [VITRINE.plinthH * 0.62, h].map((y) => new THREE.Vector3(VITRINE.x + a * VITRINE.plinthHalf, y, VITRINE.z + b * VITRINE.plinthHalf))));
  const kFit = fitToSlot(kc, kFwd, kPts, full, 0.82, 4, 2.2, 9);
  const kp = kc.clone().addScaledVector(kFwd, -kFit.d);
  const key: Key = { x: kp.x, y: kp.y, z: kp.z, yaw: 0, pitch: -0.07, fov, sx: kFit.sx, sy: kFit.sy };

  // trois salles : le mur du fond et ses trois arches
  const rc = new THREE.Vector3(0, 2.05, HALL.zFar);
  const rFwd = forward(0, -0.09);
  const halfOpen = HALL.farOpenW / 2 + 0.25;
  const top = HALL.farSpring + HALL.farOpenW / 2 + 0.25;
  const rPts = [FAR_X[0] - halfOpen, FAR_X[2] + halfOpen].flatMap((x) => [0, top].map((y) => new THREE.Vector3(x, y, HALL.zFar)));
  const rFit = fitToSlot(rc, rFwd, rPts, full, 0.9, 16, 8, HALL.zDoor - HALL.zFar - 3);
  const rp = rc.clone().addScaledVector(rFwd, -rFit.d);
  const rooms: Key = { x: rp.x, y: rp.y, z: rp.z, yaw: 0, pitch: -0.09, fov, sx: rFit.sx, sy: rFit.sy };

  return [arrival, mix(arrival, portrait), portrait, mix(portrait, voyage), voyage, mix(voyage, key), key, mix(key, rooms), rooms];
}

export interface HomePath {
  /** Échantillonne la caméra à la progression p (monde A avant P_FLASH, B ensuite). */
  sample: (p: number, out: CamSample) => void;
}

export function buildPath(aspect: number, layout: SceneLayout): HomePath {
  const a = sampler(worldA(aspect, layout));
  const b = sampler(worldB(aspect, layout));
  return {
    sample: (p, out) => {
      if (p < P_FLASH) a(pathParam(p, ANCH_A, HOLD_A), out);
      else b(pathParam(p, ANCH_B, HOLD_B), out);
    },
  };
}

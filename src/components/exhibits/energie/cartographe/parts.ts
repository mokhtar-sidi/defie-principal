/**
 * Pièces du « Cartographe » : nacelle caméra (objectif à reflet), moteur pousseur et hélice, antenne, support de laiton,
 * plaque de verre portant la carte. Repère de l'aéronef : x = envergure, y = haut, z = vers le nez.
 */
import * as THREE from "three";
import { merge, xf } from "../shared/geo";
import { yFoil, type Foil } from "../shared/airfoil";
import { lathe, loft, type Station } from "./loft";
import { Z_NOSE, chordAt, surfaceY } from "./wing";

const TAU = Math.PI * 2;

/** Spline passant par des points [rayon, hauteur] → profil de révolution (ordre croissant en hauteur : normales sortantes). */
function smoothProfile(pts: [number, number][], n: number): [number, number][] {
  const c = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  return c.getPoints(n).map((v): [number, number] => [Math.max(0, v.x), v.y]);
}

/** Axe +Y du profil → axe +Z de l'aéronef. */
const alongZ = (g: THREE.BufferGeometry) => {
  g.rotateX(Math.PI / 2);
  return g;
};

/* ───────────── nacelle caméra ───────────── */

export const POD_Y = -0.037;
const BALL = new THREE.Vector3(0, POD_Y - 0.002, 0.246);
export const LENS_DIR = new THREE.Vector3(0, -0.5, 0.866).normalize();

export function buildPod() {
  const prof = smoothProfile(
    [
      [0.0005, -0.045],
      [0.0075, -0.04],
      [0.0135, -0.026],
      [0.0185, -0.004],
      [0.0218, 0.03],
      [0.0238, 0.08],
      [0.0242, 0.14],
      [0.0236, 0.19],
      [0.0222, 0.222],
      [0.016, 0.238],
      [0.0005, 0.244],
    ],
    18,
  );
  const body = alongZ(lathe(prof, 20));
  body.translate(0, POD_Y, 0);
  const ball = new THREE.SphereGeometry(0.0255, 22, 14);
  ball.translate(BALL.x, BALL.y, BALL.z);

  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), LENS_DIR);
  const barrel = lathe(
    [
      [0, 0.0215],
      [0.015, 0.0215],
      [0.015, 0.0335],
      [0.016, 0.0345],
      [0.016, 0.0362],
      [0.0128, 0.0368],
      [0.0112, 0.0362],
      [0.0112, 0.0345],
      [0, 0.0345],
    ],
    28,
  );
  barrel.applyQuaternion(q);
  barrel.translate(BALL.x, BALL.y, BALL.z);

  const rb = 0.011;
  const hcap = 0.0058;
  const Rc = (rb * rb + hcap * hcap) / (2 * hcap);
  const th = Math.asin(rb / Rc);
  const glass = new THREE.SphereGeometry(Rc, 28, 8, 0, TAU, 0, th);
  glass.translate(0, 0.0352 + hcap - Rc, 0);
  const uv = glass.attributes.uv as THREE.BufferAttribute;
  const pos = glass.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (2 * rb), 0.5 + pos.getZ(i) / (2 * rb));
  glass.applyQuaternion(q);
  glass.translate(BALL.x, BALL.y, BALL.z);

  return { pod: merge([body, ball]), barrel, glass };
}

/* ───────────── moteur pousseur + hélice ───────────── */

const HUB_Z = -0.2125;

export function buildMotor() {
  const can = alongZ(
    lathe(
      [
        [0, -0.2125],
        [0.0132, -0.2125],
        [0.0146, -0.2105],
        [0.0148, -0.196],
        [0.015, -0.182],
        [0.0158, -0.168],
        [0.0172, -0.152],
        [0.0192, -0.133],
        [0.0215, -0.115],
        [0.0235, -0.098],
      ],
      24,
    ),
  );
  const spinner = alongZ(
    lathe(
      [
        [0, -0.2465],
        [0.0033, -0.2445],
        [0.0064, -0.2395],
        [0.0092, -0.2315],
        [0.0112, -0.2225],
        [0.0124, -0.215],
        [0.0128, -0.2125],
      ],
      22,
    ),
  );
  return { can, spinner };
}

const BLADE_FOIL: Foil = { m: 0.04, p: 0.4, t: 0.09 };

export function buildProp(psi = (24 * Math.PI) / 180) {
  const K = 9;
  const st: Station[] = [];
  for (let k = 0; k < K; k++) {
    const t = k / (K - 1);
    const r = 0.011 + 0.098 * t;
    const C = 0.018 + 0.011 * Math.sin(Math.PI * Math.pow(t, 0.7)) - 0.006 * t;
    const phi = ((34 - 24 * Math.pow(t, 0.8)) * Math.PI) / 180;
    const cp = Math.cos(phi);
    const sp = Math.sin(phi);
    st.push({
      P: new THREE.Vector3(r, -0.5 * C * cp, HUB_Z - 0.5 * C * sp),
      cdir: new THREE.Vector3(0, cp, sp),
      udir: new THREE.Vector3(0, -sp, cp),
      chord: C,
      s: t,
    });
  }
  const blade = loft(st, (c, side) => yFoil(c, side, BLADE_FOIL), { nc: 7 });
  const b2 = xf(blade.clone(), [0, 0, 0], [0, 0, Math.PI]);
  const both = merge([blade, b2]);
  return xf(both, [0, 0, 0], [0, 0, psi]);
}

/* ───────────── antenne en aileron de requin + coupole GPS ───────────── */

export function buildTopDetails() {
  const c0 = chordAt(0);
  const yAt = (z: number) => surfaceY(0, (Z_NOSE - z) / c0, 1);
  // antenne : profil dans le plan (z, y), épaisseur selon x
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.036, 0);
  s.lineTo(0.036, 0.0035);
  s.lineTo(0.022, 0.0165);
  s.lineTo(0.013, 0.0165);
  s.lineTo(0.0, 0.0045);
  s.closePath();
  const fin = new THREE.ExtrudeGeometry(s, { depth: 0.0028, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 1, steps: 1 });
  fin.rotateY(-Math.PI / 2);
  fin.translate(0.0014, 0, 0);
  const zf = -0.085;
  fin.translate(0, Math.min(yAt(zf), yAt(zf + 0.036)) - 0.002, zf);
  const puck = lathe(
    [
      [0.0115, 0],
      [0.0115, 0.0022],
      [0.0105, 0.0036],
      [0.007, 0.0046],
      [0, 0.0049],
    ],
    22,
  );
  const zp = 0.05;
  puck.translate(0, yAt(zp) - 0.002, zp);
  return { fin, puck };
}

/* ───────────── support de laiton ───────────── */

/** Pied : disque chanfreiné qui s'effile en trompette jusqu'à la tige. */
export function buildFoot(rRod: number) {
  const pts: [number, number][] = [
    [0, 0],
    [0.074, 0],
    [0.074, 0.0035],
    [0.07, 0.0078],
  ];
  for (let i = 1; i <= 10; i++) {
    const t = i / 10;
    const y = 0.0078 + 0.047 * Math.pow(t, 1.35);
    pts.push([rRod + 0.062 * Math.exp(-(y - 0.0078) / 0.0085), y]);
  }
  return lathe(pts, 28);
}

export function buildRod(yBottom: number, yTop: number, r: number) {
  const g = new THREE.CylinderGeometry(r, r, yTop - yBottom, 14, 1, true);
  g.translate(0, (yTop + yBottom) / 2, 0);
  return g;
}

export const BALL_R = 0.0074;

/** Rotule : bille + coupelle (à loger dans le repère de l'aéronef, centrée sur la bille). */
export function buildJoint() {
  const ball = new THREE.SphereGeometry(BALL_R, 18, 12);
  const cup = lathe(
    [
      [0.0079, -0.0045],
      [0.0113, -0.0045],
      [0.0113, 0.0082],
      [0.0079, 0.0082],
      [0.0079, -0.0045],
    ],
    20,
  );
  return { ball, cup };
}

export function buildStandoff(h: number) {
  const r = 0.0085;
  return lathe(
    [
      [0, 0],
      [r - 0.0008, 0],
      [r, 0.0008],
      [r, h - 0.0008],
      [r - 0.0008, h],
      [0, h],
    ],
    14,
  );
}

export function buildScrew() {
  return lathe(
    [
      [0.0064, 0],
      [0.0064, 0.0004],
      [0.0056, 0.0015],
      [0.0032, 0.0022],
      [0, 0.0023],
    ],
    14,
  );
}

/* ───────────── plaque de verre + lisière de laiton + plan de la carte ───────────── */

export const PLATE = { R: 0.6, h: 0.006, y: 0.04, rh: 0.0108, bw: 0.012 };

export function buildPlate() {
  const { R, h, rh, bw } = PLATE;
  const b = 0.0012;
  const glass = lathe(
    [
      [rh, 0],
      [R - b, 0],
      [R, b],
      [R, h - b],
      [R - b, h],
      [rh, h],
      [rh, 0],
    ],
    64,
  );
  const hb = 0.0098;
  const bezel = lathe(
    [
      [R + 0.0003, 0],
      [R + bw, 0],
      [R + bw, hb - 0.0024],
      [R + bw - 0.0024, hb],
      [R + 0.0003, hb],
      [R + 0.0003, 0],
    ],
    64,
  );
  const grommet = lathe(
    [
      [0.0058, -0.0006],
      [rh, -0.0006],
      [rh, h],
      [0.0146, h],
      [0.0146, h + 0.0026],
      [0.0058, h + 0.0026],
      [0.0058, -0.0006],
    ],
    20,
  );
  const map = new THREE.RingGeometry(rh + 0.0004, R - 0.0004, 64, 1);
  map.rotateX(-Math.PI / 2);
  map.translate(0, h + 0.0004, 0);
  return { glass, bezel, grommet, map };
}


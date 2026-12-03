"use client";

/**
 * Drone de livraison médicale à voilure fixe (Ghana, 2019) — maquette d'exposition ≈ 60 cm d'envergure.
 * Fuselage capsule blanc, aile haute effilée, deux poutres de queue, deux hélices propulsives (arrière),
 * colis sanglé sous le ventre avec croix verte patinée ; le tout sur un fin support de laiton.
 * Repère de l'avion : nez vers +X, haut +Y, envergure le long de Z. Unités : mètres de scène.
 */
import { useMemo } from "react";
import * as THREE from "three";
import { COLORS } from "@/components/three/palette";
import type { ExhibitProps } from "../types";
import {
  canvasTex,
  clamp01,
  crossGeometry,
  fillNoise,
  hexRgb,
  latheGeo,
  makeNoise,
  mixn,
  patinaTex,
  roundedBox,
  smoothstep,
  strapRingGeometry,
  tubeGeo,
  useMade,
  wingLoft,
  type Pt,
  type Station,
} from "./kit";

const FUS_R = 0.03; // rayon max du fuselage
const NOSE_X = -0.135;
const FUS_END = 0.126; // fin du fuselage blanc (un petit embout sombre prolonge)
const FUS_FLAT = 0.94; // aplatissement vertical de la section
const WING_Y = 0.033; // plan moyen de l'aile au-dessus de l'axe du fuselage
const HALF_SPAN = 0.3;
const BOOM_Z = 0.088;
const BOOM_Y = 0.0275;
const NAC_Z = 0.165;
const NAC_X1 = 0.0795; // plan des hélices
const PROP_R = 0.032;
const POD = { x: -0.012, w: 0.046, h: 0.044, l: 0.095 };

/** Rayon du fuselage à l'abscisse x (nez en superellipse, section cylindrique, queue effilée). */
const fusR = (x: number) => {
  if (x <= -0.03) {
    const t = (-0.03 - x) / 0.105;
    return FUS_R * Math.pow(Math.max(0, 1 - Math.pow(t, 2.3)), 1 / 2.3);
  }
  if (x <= 0.005) return FUS_R;
  const t = (x - 0.005) / 0.13;
  return FUS_R * Math.pow(Math.max(0, 1 - Math.pow(t, 1.75)), 1 / 1.75);
};

/** Fraction d'index (0..1) d'une valeur dans une liste croissante : sert à retrouver la coordonnée v d'un loft/lathe. */
function idxFrac(vals: number[], x: number): number {
  let lo = 0;
  let hi = vals.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (vals[m] <= x) lo = m;
    else hi = m;
  }
  const t = (x - vals[lo]) / (vals[hi] - vals[lo] || 1);
  return (lo + clamp01(t)) / (vals.length - 1);
}

const WHITE: [number, number, number] = hexRgb("#f4f1e8");
const VERD = "#5f927c";
const VERD_DARK = "#41725f";
const PANEL = "rgba(44,48,56,0.55)";

/* ───────────────────────────── géométries ───────────────────────────── */

function buildFuselage() {
  const N = 30;
  const xs: number[] = [];
  const prof: Pt[] = [];
  const L = FUS_END - NOSE_X;
  for (let i = 0; i < N; i++) {
    const x = NOSE_X + L * (1 - Math.cos((Math.PI * (i / (N - 1))) / 2));
    xs.push(x);
    prof.push([i === 0 ? 0 : fusR(x), x]);
  }
  const g = latheGeo(prof, 32);
  g.rotateZ(-Math.PI / 2); // l'axe Y de révolution devient +X (nez)
  g.scale(1, FUS_FLAT, 1);
  return { g, xs };
}

function wingStations(): Station[] {
  const sList = [0, 0.05, 0.1, 0.14, 0.18, 0.22, 0.25, 0.272, 0.285, 0.2945, 0.2985, 0.3];
  const half = sList.map((s) => {
    let chord: number;
    if (s <= 0.1) chord = 0.078;
    else if (s <= 0.275) chord = mixn(0.078, 0.04, (s - 0.1) / 0.175);
    else chord = 0.04 * Math.sqrt(Math.max(0, 1 - ((s - 0.275) / 0.025) ** 2));
    const xLE = -0.0215 + 0.06 * Math.max(0, s - 0.1) + (s > 0.275 ? 0.4 * (0.04 - chord) : 0);
    return {
      s,
      chord: Math.max(chord, 0.0006),
      xLE,
      off: WING_Y + 0.052 * Math.max(0, s - 0.1),
      tc: mixn(0.125, 0.095, clamp01(s / 0.275)),
    };
  });
  return [...half.slice(1).reverse().map((st) => ({ ...st, s: -st.s })), ...half];
}

function finStations(zOff: number): Station[] {
  // de bas en haut (Y) ; on traverse la poutre à BOOM_Y
  const rows: [number, number][] = [
    [0.013, 0.008], [0.014, 0.03], [0.0165, 0.044], [0.0205, 0.05], [BOOM_Y, 0.052],
    [0.038, 0.049], [0.05, 0.044], [0.061, 0.038], [0.068, 0.032], [0.0715, 0.026], [0.0733, 0.017], [0.074, 0.004],
  ];
  return rows.map(([y, chord]) => ({
    s: y,
    chord,
    xLE: 0.262 + 0.34 * Math.max(0, y - BOOM_Y) + 0.2 * Math.max(0, BOOM_Y - y) + (y > 0.0715 || y < 0.0145 ? 0.2 * (0.03 - chord) : 0),
    off: zOff,
    tc: 0.1,
  }));
}

function stabStations(): Station[] {
  const half: [number, number][] = [[0, 0.042], [0.04, 0.041], [0.07, 0.038], [0.088, 0.034], [0.095, 0.027], [0.0985, 0.017], [0.1, 0.004]];
  const mk = (s: number, chord: number): Station => ({ s, chord, xLE: 0.27 + 0.4 * (0.042 - chord), off: BOOM_Y + 0.0006, tc: 0.095 });
  return [...half.slice(1).reverse().map(([s, c]) => mk(-s, c)), ...half.map(([s, c]) => mk(s, c))];
}

function nacelleProfile(): Pt[] {
  const p: Pt[] = [];
  for (let i = 0; i <= 5; i++) {
    const x = -0.022 + (0.018 * i) / 5;
    p.push([i === 0 ? 0 : 0.0085 * Math.sqrt(Math.max(0, 1 - ((x + 0.004) / 0.018) ** 2)), x]);
  }
  p.push([0.0085, 0.02], [0.0085, 0.036]);
  for (let i = 1; i <= 6; i++) {
    const x = 0.036 + (0.038 * i) / 6;
    p.push([mixn(0.0085, 0.0052, smoothstep(0, 1, i / 6)), x]);
  }
  return p;
}

/** Une pale d'hélice : plan de pale extrudé, vrillé, avec une extrémité verdigris (couleurs de sommets). Axe radial = +Y. */
function buildBlade() {
  const r0 = 0.0045;
  const chordAt = (r: number) => {
    const t = (r - r0) / (PROP_R - r0);
    return mixn(0.0056, 0.0092, Math.sin(clamp01(t / 0.62) * Math.PI * 0.5)) * (t > 0.62 ? mixn(1, 0.5, (t - 0.62) / 0.38) : 1);
  };
  const shape = new THREE.Shape();
  const n = 9;
  const rs: number[] = [];
  for (let i = 0; i <= n; i++) rs.push(mixn(r0, PROP_R - 0.003, i / n));
  shape.moveTo(rs[0], 0.3 * chordAt(rs[0]));
  rs.forEach((r) => shape.lineTo(r, 0.3 * chordAt(r) + 0.0004 * ((r - r0) / PROP_R) ** 2));
  // extrémité arrondie
  const rt = PROP_R - 0.003;
  const ct = chordAt(rt);
  for (let i = 1; i <= 4; i++) {
    const a = (i / 5) * Math.PI;
    shape.lineTo(rt + Math.sin(a) * 0.003, 0.3 * ct - 0.5 * ct * (1 - Math.cos(a)));
  }
  for (let i = n; i >= 0; i--) shape.lineTo(rs[i], -0.7 * chordAt(rs[i]));
  shape.lineTo(rs[0], 0.3 * chordAt(rs[0]));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.0007, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -0.00035);
  // (x radial, y corde, z épaisseur) → (X épaisseur, Y radial, Z corde)
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const cDark = new THREE.Color("#2a2c31");
  const cTip = new THREE.Color(VERD);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const t = clamp01((v.y - r0) / (PROP_R - r0));
    const th = mixn(0.6, 0.24, t); // vrille : pas fort au pied, faible au bout
    const c = Math.cos(th);
    const s = Math.sin(th);
    p.setXYZ(i, v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
    const k = t > 0.8 ? cTip : cDark;
    col[i * 3] = k.r;
    col[i * 3 + 1] = k.g;
    col[i * 3 + 2] = k.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/* ───────────────────────────── textures ───────────────────────────── */

function fuselageTexture(xs: number[]) {
  const nz = makeNoise(21, 64);
  return canvasTex(1024, 512, (g, W, H) => {
    fillNoise(g, W, H, WHITE, 0.018, nz, 8, 32, 4);
    const cy = (x: number) => (1 - idxFrac(xs, x)) * H;
    const ux = (u: number) => u * W;
    // nez verdigris + filet de laiton
    const yNose = cy(-0.108);
    const grad = g.createLinearGradient(0, yNose, 0, H);
    grad.addColorStop(0, VERD);
    grad.addColorStop(1, "#4d7f6a");
    g.fillStyle = grad;
    g.fillRect(0, yNose, W, H - yNose);
    g.fillStyle = "#c79d48";
    g.fillRect(0, yNose - 3, W, 3);
    // bandeaux latéraux verdigris (ligne de ceinture), flancs tribord (u=0/1) et bâbord (u=0.5)
    const y0 = cy(0.118);
    const y1 = cy(-0.1);
    g.fillStyle = VERD_DARK;
    for (const uc of [0, 0.5, 1]) g.fillRect(ux(uc) - 16, y0, 32, y1 - y0);
    // lignes de panneaux
    g.strokeStyle = PANEL;
    g.lineWidth = 1.5;
    for (const x of [-0.068, -0.03, 0.028, 0.072]) {
      g.beginPath();
      g.moveTo(0, cy(x));
      g.lineTo(W, cy(x));
      g.stroke();
    }
    g.beginPath();
    g.roundRect(ux(0.7), cy(0.02), ux(0.1), cy(-0.07) - cy(0.02), 10);
    g.stroke();
    // petites vis
    g.fillStyle = "rgba(50,54,62,0.5)";
    for (let i = 0; i < 9; i++) {
      const yy = cy(-0.066 + i * 0.0105);
      g.beginPath();
      g.arc(ux(0.7) + 6, yy, 1.4, 0, 7);
      g.arc(ux(0.8) - 6, yy, 1.4, 0, 7);
      g.fill();
    }
  });
}

function wingTexture(sList: number[]) {
  const nz = makeNoise(33, 64);
  return canvasTex(1024, 512, (g, W, H) => {
    fillNoise(g, W, H, WHITE, 0.018, nz, 16, 16, 4);
    // la texture est symétrique : v = 0 au bout bâbord, 1 au bout tribord
    const full: number[] = [...sList.slice(1).reverse().map((s) => -s), ...sList];
    const vyy = (s: number) => (1 - idxFrac(full, s)) * H;
    const ux = (x: number, top: boolean) => (top ? (1 - x) * 0.5 : 0.5 + x * 0.5) * W;
    // bouts d'aile verdigris
    g.fillStyle = VERD;
    g.fillRect(0, 0, W, vyy(0.2855));
    g.fillRect(0, vyy(-0.2855), W, H - vyy(-0.2855));
    g.fillStyle = "#c79d48";
    g.fillRect(0, vyy(0.2855), W, 2.5);
    g.fillRect(0, vyy(-0.2855) - 2.5, W, 2.5);
    // ailerons (extrados + intrados) et lignes de nervure
    g.strokeStyle = PANEL;
    g.lineWidth = 1.5;
    for (const top of [true, false]) {
      for (const sg of [-1, 1]) {
        const a = vyy(sg * 0.125);
        const b = vyy(sg * 0.268);
        const xh = ux(0.74, top);
        const xe = ux(1, top);
        g.beginPath();
        g.moveTo(xe, a);
        g.lineTo(xh, a);
        g.lineTo(xh, b);
        g.lineTo(xe, b);
        g.stroke();
      }
    }
    g.lineWidth = 1;
    g.strokeStyle = "rgba(44,48,56,0.28)";
    for (const sg of [-1, 1]) {
      for (const s of [0.06, 0.17, 0.21, 0.245]) {
        g.beginPath();
        g.moveTo(ux(0.98, true), vyy(sg * s));
        g.lineTo(ux(0.04, true), vyy(sg * s));
        g.stroke();
      }
    }
    // trappe de service au centre
    g.strokeStyle = PANEL;
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(ux(0.7, true), vyy(0.05), ux(0.3, true) - ux(0.7, true), vyy(-0.05) - vyy(0.05), 8);
    g.stroke();
  });
}

function tailTexture() {
  const nz = makeNoise(45, 64);
  return canvasTex(256, 256, (g, W, H) => {
    fillNoise(g, W, H, WHITE, 0.016, nz, 8, 8, 3);
    g.fillStyle = VERD;
    g.fillRect(0, 0, W, H * 0.07);
    g.fillRect(0, H * 0.93, W, H * 0.07);
    g.strokeStyle = PANEL;
    g.lineWidth = 1.5;
    for (const x of [0.5 * (1 - 0.64), 0.5 + 0.5 * 0.64]) {
      g.beginPath();
      g.moveTo(x * W, H * 0.08);
      g.lineTo(x * W, H * 0.92);
      g.stroke();
    }
  });
}

/* ───────────────────────────── assemblage ───────────────────────────── */

const AC_POS = new THREE.Vector3(-0.07, 0.205, 0);
const AC_EULER = new THREE.Euler(0.12, 0, -0.08, "XYZ"); // gîte légère, nez cabré

export default function DroneMedical({ explode = 0 }: ExhibitProps) {
  const k = useMade(() => {
    const fus = buildFuselage();
    const sList = [0, 0.05, 0.1, 0.14, 0.18, 0.22, 0.25, 0.272, 0.285, 0.2945, 0.2985, 0.3];
    const wing = wingLoft(wingStations(), "wing", 12, 0.03);
    const stab = wingLoft(stabStations(), "wing", 10);
    const finR = wingLoft(finStations(BOOM_Z), "fin", 10);
    const finL = wingLoft(finStations(-BOOM_Z), "fin", 10);

    const nac = latheGeo(nacelleProfile(), 16);
    nac.rotateZ(-Math.PI / 2);

    const spinner = latheGeo([[0.0053, 0], [0.0051, 0.003], [0.0042, 0.0075], [0.0024, 0.0112], [0.0008, 0.0132], [0, 0.0136]], 16);
    spinner.rotateZ(-Math.PI / 2);

    const bell = new THREE.CylinderGeometry(0.0057, 0.0057, 0.0062, 16, 1);
    bell.rotateZ(-Math.PI / 2);

    const boomPts: Pt[] = [[0, -0.004]];
    for (let i = 0; i <= 8; i++) {
      const x = 0.0 + (0.3 * i) / 8;
      boomPts.push([mixn(0.0046, 0.003, Math.max(0, (x - 0.05) / 0.25)), x]);
    }
    boomPts.push([0.0022, 0.3035], [0, 0.3048]);
    const boom = latheGeo(boomPts, 10);
    boom.rotateZ(-Math.PI / 2);

    const nozzle = latheGeo([[fusR(FUS_END), FUS_END - 0.003], [0.0089, FUS_END - 0.0005], [0.0088, 0.1295], [0.0074, 0.1335], [0.0036, 0.1358], [0, 0.1366]], 24);
    nozzle.rotateZ(-Math.PI / 2);
    nozzle.scale(1, FUS_FLAT, 1);

    // fairing de jonction aile / fuselage
    const fairing = new THREE.SphereGeometry(1, 16, 8);
    fairing.scale(0.056, 0.0075, 0.021);

    const pod = roundedBox(POD.l, POD.h, POD.w, 0.009, 2);
    const strap = strapRingGeometry(POD.w, POD.h, 0.009, 0.0012, 0.007);
    const buckle = roundedBox(0.012, 0.0024, 0.015, 0.0008, 2);
    const cross = crossGeometry(0.024, 0.0012);

    const lens = new THREE.SphereGeometry(0.0068, 14, 8);
    const gps = new THREE.SphereGeometry(1, 14, 6);
    gps.scale(0.0085, 0.0034, 0.0085);

    // support de laiton
    const base = latheGeo(
      [
        [0, 0], [0.08, 0], [0.0865, 0.0012], [0.088, 0.0035], [0.088, 0.0085], [0.0865, 0.0107], [0.08, 0.0122],
        [0.062, 0.0122], [0.0605, 0.0108], [0.0575, 0.0108], [0.0562, 0.0121], [0.0, 0.0121],
      ],
      64,
    );
    const flare: Pt[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      flare.push([mixn(0.0036, 0.0125, Math.pow(1 - t, 2.6)), 0.0118 + 0.0205 * t]);
    }
    const trumpet = latheGeo(flare, 20);

    const fusX = 0.062;
    const rf = fusR(fusX) * FUS_FLAT;
    const belt = new THREE.Vector3(fusX, -rf - 0.0016, 0).applyEuler(AC_EULER).add(AC_POS);
    const top = new THREE.Vector3(0, 0.0335, 0);
    const rod = tubeGeo(
      [top, new THREE.Vector3(0, belt.y - 0.062, 0), new THREE.Vector3(belt.x * 0.45, belt.y - 0.026, 0), belt.clone()],
      0.0033,
      20,
      8,
    );
    const saddle = new THREE.TorusGeometry(fusR(fusX) + 0.0004, 0.0016, 6, 20, 2.7);
    saddle.rotateZ(-Math.PI / 2 - 1.35);
    saddle.rotateY(Math.PI / 2);
    saddle.scale(1, FUS_FLAT, 1);

    const blade = buildBlade();
    const pitot = new THREE.CylinderGeometry(0.0009, 0.0012, 0.03, 6, 1);
    pitot.rotateZ(-Math.PI / 2);
    const ant = new THREE.CylinderGeometry(0.0006, 0.0009, 0.026, 6, 1);

    const patina = patinaTex(256, 9);
    const fuselageTex = fuselageTexture(fus.xs);
    const wingTex = wingTexture(sList);
    const tailTex = tailTexture();

    const paint = (map: THREE.Texture | null) =>
      new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: map ?? undefined, roughness: 0.36, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.05 });

    const mats = {
      fuselage: paint(fuselageTex),
      wing: paint(wingTex),
      tail: paint(tailTex),
      pod: new THREE.MeshPhysicalMaterial({ color: "#f1eee4", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 1 }),
      verdigris: new THREE.MeshPhysicalMaterial({ color: VERD, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.35, envMapIntensity: 1 }),
      cross: new THREE.MeshStandardMaterial({ color: "#ffffff", map: patina ?? undefined, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.9 }),
      graphite: new THREE.MeshStandardMaterial({ color: "#2b2d32", roughness: 0.5, metalness: 0.35, envMapIntensity: 1.1 }),
      blade: new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide, envMapIntensity: 1 }),
      brass: new THREE.MeshStandardMaterial({ color: COLORS.brass400, roughness: 0.27, metalness: 1, envMapIntensity: 1.6 }),
      brassBase: new THREE.MeshPhysicalMaterial({ color: COLORS.brass400, roughness: 0.3, metalness: 1, anisotropy: 0.3, envMapIntensity: 1.6 }),
      strap: new THREE.MeshStandardMaterial({ color: COLORS.indigo700, roughness: 0.88, metalness: 0, envMapIntensity: 0.6 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#07080c", roughness: 0.06, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8 }),
    };
    return { fus, wing, stab, finR, finL, nac, spinner, bell, boom, nozzle, fairing, pod, strap, buckle, cross, lens, gps, base, trumpet, rod, saddle, blade, pitot, ant, mats, belt, textures: [patina, fuselageTex, wingTex, tailTex] };
  });
  const m = k.mats;
  const dropY = -explode * 0.055;

  // moteurs : groupe répété à bâbord et à tribord
  const motor = (z: number) => {
    const y = WING_Y + 0.052 * Math.max(0, Math.abs(z) - 0.1);
    return (
      <group key={z} position={[0, y, z]}>
        <mesh geometry={k.nac} material={m.pod} castShadow />
        <mesh geometry={k.bell} material={m.graphite} position={[0.0766, 0, 0]} castShadow />
        <mesh geometry={k.spinner} material={m.verdigris} position={[NAC_X1, 0, 0]} castShadow />
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={k.blade} material={m.blade} position={[NAC_X1 + 0.0004, 0, 0]} rotation={[(i * Math.PI * 2) / 3 + (z > 0 ? 0.4 : 1.2), 0, 0]} castShadow />
        ))}
      </group>
    );
  };

  return (
    <group>
      {/* support de laiton : socle tourné, trompette, tige, selle */}
      <mesh geometry={k.base} material={m.brassBase} castShadow />
      <mesh geometry={k.trumpet} material={m.brass} castShadow />
      <mesh geometry={k.rod} material={m.brass} castShadow />

      {/* l'avion : légère assiette et gîte */}
      <group position={AC_POS} rotation={AC_EULER}>
        <mesh geometry={k.saddle} material={m.brass} position={[0.062, 0, 0]} castShadow />
        <mesh geometry={k.fus.g} material={m.fuselage} castShadow />
        <mesh geometry={k.nozzle} material={m.graphite} castShadow />
        <mesh geometry={k.wing} material={m.wing} castShadow />
        <mesh geometry={k.fairing} material={m.wing} position={[0.012, WING_Y - 0.0035, 0]} castShadow />
        {motor(NAC_Z)}
        {motor(-NAC_Z)}
        {[BOOM_Z, -BOOM_Z].map((z) => (
          <mesh key={z} geometry={k.boom} material={m.pod} position={[0, BOOM_Y, z]} castShadow />
        ))}
        <mesh geometry={k.finR} material={m.tail} castShadow />
        <mesh geometry={k.finL} material={m.tail} castShadow />
        <mesh geometry={k.stab} material={m.tail} castShadow />
        {/* nez : tube de Pitot, dôme optique sous le nez, puck GPS, antenne */}
        <mesh geometry={k.pitot} material={m.brass} position={[NOSE_X - 0.012, 0, 0]} castShadow />
        <mesh geometry={k.lens} material={m.glass} position={[-0.098, -0.0205, 0]} castShadow />
        <mesh geometry={k.gps} material={m.graphite} position={[-0.074, 0.0262, 0]} castShadow />
        <mesh geometry={k.ant} material={m.graphite} position={[0.082, 0.0335, 0]} castShadow />

        {/* colis médical sanglé sous le ventre */}
        <group position={[POD.x, -fusR(POD.x) * FUS_FLAT + 0.001 - POD.h / 2 + dropY, 0]}>
          <mesh geometry={k.pod} material={m.pod} castShadow />
          {[-0.025, 0.025].map((dx) => (
            <group key={dx} position={[dx, 0, 0]}>
              <mesh geometry={k.strap} material={m.strap} castShadow />
              <mesh geometry={k.buckle} material={m.brass} position={[0, -POD.h / 2 - 0.0012, 0.006]} castShadow />
            </group>
          ))}
          <mesh geometry={k.cross} material={m.cross} position={[0, 0, POD.w / 2 - 0.0002]} castShadow />
          <mesh geometry={k.cross} material={m.cross} position={[0, 0, -POD.w / 2 + 0.0002]} rotation={[0, Math.PI, 0]} castShadow />
        </group>
      </group>
    </group>
  );
}

/**
 * Géométrie du premier étage de la Falcon 9 posé debout après son retour (21 décembre 2015, Landing Zone 1, cap Canaveral),
 * construite en MÈTRES RÉELS : Ø 3,66 m, ≈ 41 m avec l'interétage (proportion ≈ 1:11), pieds déployés (≈ 18 m d'envergure).
 * Repère : +Y = haut, y = 0 = dessous de l'aire d'atterrissage circulaire ; l'axe de l'étage passe par l'origine.
 * Le composant (Falcon9.tsx) applique l'échelle de maquette (1:42) et la pose.
 *
 * Pièces : réservoir blanc à suie légère (texture canvas), gaine de câbles (raceway), interétage sombre à 4 ailerons en grille
 * et 2 blocs de propulseurs à gaz froid, 4 pieds déployés (jambe effilée + vérin télescopique + patin), jupe des 9 moteurs Merlin
 * (8 en couronne + 1 au centre), aire d'atterrissage en béton (marquage peint, brûlure du jet) cerclée de laiton.
 */
import * as THREE from "three";
import { DEG, TAU, beam, box, canvasTexture, cyl, lathe, merge, once, put, rng, rod, type V3 } from "./kit";

export const FALCON = {
  /** Échelle de maquette : 1:42 (≈ 1,06 m de haut avec l'aire). */
  scale: 1 / 42,
  /** Pose : les pieds en X vus depuis la fiche (≈ +28°), la gaine de câbles face au visiteur. */
  yaw: -18 * DEG,
  /** Levée de l'interétage et descente des moteurs à explode = 1 (m réels). */
  liftTop: 3.6,
  dropEngines: 0.9,
};

const R = 1.83;
export const PAD_R = 11.5;
const PAD_H = 1.0;
const YB = PAD_H + 3.1; // dessous de l'étage (bouclier thermique)
const YI = YB + 34.2; // début de l'interétage
export const YT = YI + 6.4; // sommet
const LEGS = [0, 90, 180, 270].map((a) => a * DEG);
const UP = new THREE.Vector3(0, 1, 0);

const radial = (phi: number) => new THREE.Vector3(Math.sin(phi), 0, Math.cos(phi));
const at = (phi: number, r: number, y: number): V3 => [Math.sin(phi) * r, y, Math.cos(phi) * r];
const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];

/* ───────────── textures ───────────── */

/** Gaussienne approchée (somme de trois tirages). */
const gauss = (r: () => number) => (r() + r() + r() - 1.5) / 1.5;

/** Peau du réservoir : blanc cassé, suie du moteur en bas, stries montantes sur un flanc, voile sous l'interétage. */
function paintHull(g: CanvasRenderingContext2D, w: number, h: number) {
  const r = rng(20151221);
  g.fillStyle = "#ebe4d3";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = `rgba(95,86,74,${0.012 + r() * 0.03})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 4);
  }
  // suie basse (jupe des moteurs) : le canvas est à l'endroit, le bas de l'image = bas du réservoir
  const base = g.createLinearGradient(0, h, 0, h * 0.7);
  base.addColorStop(0, "rgba(36,32,29,0.6)");
  base.addColorStop(0.22, "rgba(48,43,39,0.3)");
  base.addColorStop(1, "rgba(60,54,48,0)");
  g.fillStyle = base;
  g.fillRect(0, h * 0.7, w, h * 0.3);
  // stries montantes, plus denses sur un flanc
  for (let i = 0; i < 170; i++) {
    const u = (((0.3 + gauss(r) * 0.2) % 1) + 1) % 1;
    const len = h * (0.05 + r() * r() * 0.55);
    const a = 0.035 + r() * 0.085;
    const gr = g.createLinearGradient(0, h, 0, h - len);
    gr.addColorStop(0, `rgba(38,34,31,${a})`);
    gr.addColorStop(1, "rgba(38,34,31,0)");
    g.fillStyle = gr;
    g.fillRect(u * w, h - len, 1 + r() * 3, len);
  }
  // voile sous l'interétage et coulures descendantes (côté opposé)
  const top = g.createLinearGradient(0, 0, 0, h * 0.05);
  top.addColorStop(0, "rgba(38,34,31,0.3)");
  top.addColorStop(1, "rgba(38,34,31,0)");
  g.fillStyle = top;
  g.fillRect(0, 0, w, h * 0.05);
  for (let i = 0; i < 70; i++) {
    const u = (((0.78 + gauss(r) * 0.18) % 1) + 1) % 1;
    const len = h * (0.02 + r() * r() * 0.22);
    const a = 0.03 + r() * 0.07;
    const gr = g.createLinearGradient(0, 0, 0, len);
    gr.addColorStop(0, `rgba(38,34,31,${a})`);
    gr.addColorStop(1, "rgba(38,34,31,0)");
    g.fillStyle = gr;
    g.fillRect(u * w, 0, 1 + r() * 2, len);
  }
}

/** Dessus de l'aire : béton, joints de dalles, brûlure radiale du jet, marquage peint (cercle, cible). */
function paintPad(g: CanvasRenderingContext2D, w: number, h: number) {
  const r = rng(1512);
  const cx = w / 2;
  const cy = h / 2;
  const Rp = w / 2;
  g.fillStyle = "#d5cfc1";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(110,102,90,${0.04 + r() * 0.06})` : `rgba(255,252,244,${0.05 + r() * 0.07})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  g.strokeStyle = "rgba(105,97,86,0.22)";
  g.lineWidth = 1.5;
  for (let k = 1; k < 7; k++) {
    const p = (k / 7) * w;
    g.beginPath();
    g.moveTo(p, 0);
    g.lineTo(p, h);
    g.moveTo(0, p);
    g.lineTo(w, p);
    g.stroke();
  }
  // brûlure : halo + stries radiales
  const burn = g.createRadialGradient(cx, cy, 0, cx, cy, Rp * 0.55);
  burn.addColorStop(0, "rgba(42,38,34,0.45)");
  burn.addColorStop(0.45, "rgba(52,47,42,0.18)");
  burn.addColorStop(1, "rgba(52,47,42,0)");
  g.fillStyle = burn;
  g.fillRect(0, 0, w, h);
  g.lineCap = "round";
  for (let i = 0; i < 110; i++) {
    const a = r() * TAU;
    const r0 = Rp * (0.05 + r() * 0.1);
    const r1 = Rp * (0.22 + r() * 0.36);
    g.strokeStyle = `rgba(40,36,32,${0.04 + r() * 0.08})`;
    g.lineWidth = 1 + r() * 3;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.stroke();
  }
  // marquage peint (usé)
  g.strokeStyle = "rgba(247,244,237,0.9)";
  g.lineWidth = w * 0.028;
  g.beginPath();
  g.arc(cx, cy, Rp * 0.86, 0, TAU);
  g.stroke();
  g.lineWidth = w * 0.013;
  g.beginPath();
  g.arc(cx, cy, Rp * 0.24, 0, TAU);
  g.stroke();
  g.lineWidth = w * 0.011;
  g.beginPath();
  g.moveTo(cx - Rp * 0.14, cy);
  g.lineTo(cx + Rp * 0.14, cy);
  g.moveTo(cx, cy - Rp * 0.14);
  g.lineTo(cx, cy + Rp * 0.14);
  g.stroke();
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(150,142,128,${0.06 + r() * 0.1})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

/* ───────────── ailerons en grille ───────────── */

/** Un aileron en grille déployé (repère local : x radial depuis l'axe, y vertical, z tangentiel). */
function gridFin(): THREE.BufferGeometry[] {
  const x0 = R + 0.34;
  const Lr = 1.3;
  const Wt = 1.5;
  const Dp = 0.26;
  const bar = 0.07;
  const plate = 0.028;
  const parts: THREE.BufferGeometry[] = [
    box(bar, Dp, Wt, [x0 + bar / 2, 0, 0]),
    box(bar, Dp, Wt, [x0 + Lr - bar / 2, 0, 0]),
    box(Lr, Dp, bar, [x0 + Lr / 2, 0, Wt / 2 - bar / 2]),
    box(Lr, Dp, bar, [x0 + Lr / 2, 0, -Wt / 2 + bar / 2]),
    box(0.36, 0.16, 0.3, [R + 0.17, 0, 0]), // bras de charnière
    box(0.3, 0.62, 0.46, [R + 0.13, 0.42, 0]), // carter de l'actionneur
  ];
  // treillis à ±45° (espacement perpendiculaire 0,2 m), découpé dans le cadre
  const umin = bar;
  const umax = Lr - bar;
  const zmin = -Wt / 2 + bar;
  const zmax = Wt / 2 - bar;
  const step = 0.2 * Math.SQRT2;
  for (const sg of [1, -1]) {
    for (let k = -10; k <= 10; k++) {
      const c = Lr / 2 + k * step; // droites u + sg·z = c
      let z0: number;
      let z1: number;
      if (sg > 0) {
        z0 = Math.max(zmin, c - umax);
        z1 = Math.min(zmax, c - umin);
      } else {
        z0 = Math.max(zmin, umin - c);
        z1 = Math.min(zmax, umax - c);
      }
      if (z1 - z0 < 0.03) continue;
      const u0 = c - sg * z0;
      const u1 = c - sg * z1;
      const len = Math.hypot(u1 - u0, z1 - z0);
      parts.push(box(len, Dp * 0.92, plate, [x0 + (u0 + u1) / 2, 0, (z0 + z1) / 2], [0, sg > 0 ? -135 * DEG : -45 * DEG, 0]));
    }
  }
  return parts;
}

/* ───────────── assemblage ───────────── */

function build() {
  const ivory: THREE.BufferGeometry[] = [];
  const darkLow: THREE.BufferGeometry[] = [];
  const darkTop: THREE.BufferGeometry[] = [];
  const brassLow: THREE.BufferGeometry[] = [];

  /* réservoir (texturé à part) + dôme du réservoir d'oxygène (visible quand l'interétage se lève) */
  const hull = cyl(R, R, YI - YB, 48, [0, (YB + YI) / 2, 0], [0, 0, 0], true);
  ivory.push(
    lathe(
      [
        [R, YI],
        [R * 0.93, YI + 0.45],
        [R * 0.72, YI + 0.82],
        [R * 0.4, YI + 1.02],
        [0, YI + 1.08],
      ],
      24,
      false,
    ),
  );
  // anneaux de jonction (soudures) : de fins traits sur le fût
  for (const y of [YB + 2.8, YB + 13.4]) ivory.push(cyl(R + 0.022, R + 0.022, 0.14, 48, [0, y, 0], [0, 0, 0], true));
  // gaine de câbles (raceway)
  {
    const phi = 45 * DEG;
    const y0 = YB + 2.4;
    ivory.push(box(0.3, YI - y0, 0.16, at(phi, R + 0.07, (y0 + YI) / 2), [0, phi, 0]));
  }

  /* interétage (se lève avec explode) */
  darkTop.push(cyl(R + 0.012, R + 0.012, YT - YI, 48, [0, (YI + YT) / 2, 0], [0, 0, 0], true));
  darkTop.push(
    lathe(
      [
        [R + 0.012, YT],
        [R - 0.12, YT],
        [R - 0.12, YT - 0.45],
        [0, YT - 0.45],
      ],
      48,
    ),
  );
  for (const phi of LEGS) {
    const rho = radial(phi);
    const basis = new THREE.Matrix4().makeBasis(rho, UP, new THREE.Vector3().crossVectors(rho, UP)).setPosition(0, YT - 1.05, 0);
    for (const p of gridFin()) darkTop.push(p.applyMatrix4(basis));
  }
  for (const phi of [45 * DEG, 225 * DEG]) darkTop.push(box(0.62, 0.95, 0.3, at(phi, R + 0.14, YT - 3.4), [0, phi, 0])); // gaz froid

  /* pieds déployés : jambe effilée, vérin télescopique, patin de laiton */
  for (const phi of LEGS) {
    const rho = radial(phi);
    const tau = new THREE.Vector3().crossVectors(UP, rho);
    const H = rho.clone().multiplyScalar(R + 0.1).setY(YB + 0.55);
    const F = rho.clone().multiplyScalar(8.6).setY(PAD_H + 0.38);
    darkLow.push(beam(v3(H), v3(F), 1.2, 0.42, 0.46, 0.2, v3(tau)));
    darkLow.push(box(1.1, 0.72, 0.5, at(phi, R + 0.16, YB + 0.55), [0, phi, 0])); // charnière
    const A = rho.clone().multiplyScalar(R + 0.06).setY(YB + 3.3);
    const Q = H.clone().lerp(F, 0.6).addScaledVector(UP, 0.24);
    const M = A.clone().lerp(Q, 0.55);
    darkLow.push(rod(v3(A), v3(M), 0.2, 10), rod(v3(M), v3(Q), 0.12, 8));
    darkLow.push(box(0.55, 0.6, 0.3, at(phi, R + 0.1, YB + 3.3), [0, phi, 0])); // ancrage du vérin
    brassLow.push(cyl(0.6, 0.7, 0.3, 14, at(phi, 8.7, PAD_H + 0.15)));
  }

  /* jupe des moteurs (descend avec explode) : bouclier thermique, 9 tuyères Merlin, colliers de laiton */
  // profil décrit de la sortie vers le col : la face avant de la révolution regarde vers l'extérieur
  const nozzle = lathe(
    [
      [0.405, -1.6],
      [0.39, -1.4],
      [0.35, -1.05],
      [0.29, -0.7],
      [0.22, -0.35],
      [0.19, -0.15],
      [0.24, 0.05],
    ],
    14,
    false,
  );
  const nozzles: THREE.BufferGeometry[] = [];
  const collars: THREE.BufferGeometry[] = [];
  const spots: [number, number][] = [[0, 0]];
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * 45 * DEG;
    spots.push([Math.sin(a) * 1.18, Math.cos(a) * 1.18]);
  }
  for (const [x, z] of spots) {
    nozzles.push(put(nozzle.clone(), [x, YB, z]));
    collars.push(cyl(0.25, 0.25, 0.14, 12, [x, YB - 0.1, z]));
  }
  const shield = put(new THREE.CircleGeometry(R, 48), [0, YB, 0], [Math.PI / 2, 0, 0]);

  /* aire d'atterrissage : dessus texturé, bord chanfreiné, ceinture de laiton */
  const padTop = put(new THREE.CircleGeometry(PAD_R - 0.3, 64), [0, PAD_H, 0], [-Math.PI / 2, 0, 0]);
  const padSide = lathe(
    [
      [PAD_R, 0],
      [PAD_R, PAD_H - 0.3],
      [PAD_R - 0.3, PAD_H],
    ],
    64,
  );
  brassLow.push(cyl(PAD_R + 0.025, PAD_R + 0.025, 0.22, 64, [0, 0.36, 0], [0, 0, 0], true));

  return {
    hull,
    ivory: merge(ivory),
    darkTop: merge(darkTop),
    darkLow: merge(darkLow),
    brassLow: merge(brassLow),
    nozzles: merge(nozzles),
    collars: merge(collars),
    shield,
    padTop,
    padSide,
  };
}

/** Géométries de l'étage (construites une fois, partagées entre montages). */
export const falconGeometry = once(build);

/** Textures canvas (construites une fois, partagées). */
export const falconTextures = once(() => {
  const hull = canvasTexture(256, 1024, paintHull);
  const pad = canvasTexture(512, 512, paintPad);
  return { hull, pad };
});

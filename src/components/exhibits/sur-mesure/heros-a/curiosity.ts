/**
 * Géométrie du rover Curiosity (Mars Science Laboratory, 2012), construite en MÈTRES RÉELS
 * (≈ 2,9 m de long, 2,7 m de large, 2,2 m au sommet du mât ; roues de 50 cm).
 * Repère du rover : +X = avant, +Y = haut, +Z = flanc droit ; y = 0 = sol sous les roues ; origine = centre de l'empattement.
 * Le composant (Curiosity.tsx) applique l'échelle de maquette et la pose de trois quarts.
 *
 * Pièces : caisse (WEB) et pont, suspension à balancier et bogie (rocker-bogie), six roues à crampons et rayons courbes,
 * mât (RSM) et tête de caméras (ChemCam, Mastcam, Navcam), antenne grand gain hexagonale sur cardan, antenne UHF,
 * générateur MMRTG à ailettes incliné à l'arrière entre ses deux échangeurs, bras robotique replié devant (tourelle d'outils).
 */
import * as THREE from "three";
import { DEG, TAU, box, chamferBox, cyl, frameAlong, merge, once, prism, put, rod, xform, type V3 } from "./kit";

export const CURIOSITY = {
  /** Échelle de maquette : ≈ 1:3,6 (≈ 0,85 m de long, 0,62 m de haut). */
  scale: 0.28,
  /** Pose de trois quarts : l'avant tourne légèrement vers le visiteur (la fiche le regarde depuis ≈ +28°). */
  yaw: -0.2,
};

const WHEEL_R = 0.25;
const WHEEL_W = 0.4;
const WHEEL_X = [1.03, 0.0, -1.0];
/** Demi-voie : centre des roues. */
const TRACK = 1.12;
/** Plan des balanciers et des jambes de roue. */
const ARM_Z = 0.84;
/** Dessus du pont. */
const DECK = 1.172;

const Q_X = Math.PI / 2; // cylindre d'axe Y → axe Z
const AXIS_X: V3 = [0, 0, -Math.PI / 2]; // cylindre d'axe Y → axe +X

/* ───────────── roue ───────────── */

function wheelParts() {
  const N = 20; // crampons
  const R0 = 0.241;
  const RI = 0.228;
  const s = new THREE.Shape();
  let first = true;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    for (const [r, da] of [
      [R0, -0.075],
      [WHEEL_R, -0.042],
      [WHEEL_R, 0.042],
      [R0, 0.075],
    ] as [number, number][]) {
      const x = r * Math.cos(a + da);
      const y = r * Math.sin(a + da);
      if (first) {
        s.moveTo(x, y);
        first = false;
      } else s.lineTo(x, y);
    }
  }
  s.closePath();
  const hole = new THREE.Path();
  const M = 20;
  for (let i = 0; i < M; i++) {
    const a = ((i + 0.5) / M) * TAU;
    if (i === 0) hole.moveTo(RI * Math.cos(a), RI * Math.sin(a));
    else hole.lineTo(RI * Math.cos(a), RI * Math.sin(a));
  }
  hole.closePath();
  s.holes.push(hole);
  const tire = new THREE.ExtrudeGeometry(s, { depth: WHEEL_W, bevelEnabled: false, steps: 1, curveSegments: 1 });
  tire.translate(0, 0, -WHEEL_W / 2);

  // six rayons courbes (titane) sur la face extérieure
  const spokes: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const th0 = (k / 6) * TAU;
    const c = (t: number): [number, number] => {
      const r = 0.066 + 0.168 * t;
      const th = th0 + 0.8 * t * t;
      return [r * Math.cos(th), r * Math.sin(th)];
    };
    const L: [number, number][] = [];
    const Rr: [number, number][] = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const [x, y] = c(t);
      const [x1, y1] = c(Math.max(0, t - 0.02));
      const [x2, y2] = c(Math.min(1, t + 0.02));
      const l = Math.hypot(x2 - x1, y2 - y1);
      const tx = (x2 - x1) / l;
      const ty = (y2 - y1) / l;
      const w = 0.012 - 0.003 * t;
      L.push([x - ty * w, y + tx * w]);
      Rr.push([x + ty * w, y - tx * w]);
    }
    spokes.push(prism([...L, ...Rr.reverse()], 0.014, WHEEL_W / 2 - 0.045));
  }

  const hub = cyl(0.075, 0.075, 0.16, 12, [0, 0, 0.1], [Q_X, 0, 0]);
  const drive = cyl(0.068, 0.068, 0.16, 10, [0, 0, -0.25], [Q_X, 0, 0]);
  const cap = cyl(0.042, 0.042, 0.02, 12, [0, 0, 0.19], [Q_X, 0, 0]);
  return { tire, spokes: merge(spokes), hub, drive, cap };
}

/* ───────────── bras robotique ───────────── */

export const ARM_S = new THREE.Vector3(1.0, 0.9, -0.34);
const L1 = 0.88;
const L2 = 0.82;
const Y = new THREE.Vector3(0, 1, 0);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const dir = (yaw: number, pitch: number) =>
  new THREE.Vector3(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw));

export interface ArmPose {
  S: THREE.Vector3;
  E: THREE.Vector3;
  W: THREE.Vector3;
  q1: THREE.Quaternion;
  q2: THREE.Quaternion;
  /** Rotation de la tourelle autour de Y (son +X suit l'avant-bras). */
  turretYaw: number;
}

/** Pose du bras : 0 = replié devant la caisse (transport), 1 = déplié, foret posé au sol devant le rover. */
export function armPose(explode: number): ArmPose {
  const e = Math.min(1, Math.max(0, explode));
  const t = e * e * (3 - 2 * e);
  const y1 = lerp(88, 8, t) * DEG;
  const p1 = lerp(-3, 12, t) * DEG;
  const y2 = lerp(-80, 4, t) * DEG;
  const p2 = lerp(-9, -48, t) * DEG;
  const d1 = dir(y1, p1);
  const d2 = dir(y2, p2);
  const E = ARM_S.clone().addScaledVector(d1, L1);
  const W = E.clone().addScaledVector(d2, L2);
  return {
    S: ARM_S.clone(),
    E,
    W,
    q1: new THREE.Quaternion().setFromUnitVectors(Y, d1),
    q2: new THREE.Quaternion().setFromUnitVectors(Y, d2),
    turretYaw: -y2,
  };
}

/* ───────────── assemblage ───────────── */

function build() {
  const ivory: THREE.BufferGeometry[] = [];
  const bone: THREE.BufferGeometry[] = [];
  const dark: THREE.BufferGeometry[] = [];
  const graphite: THREE.BufferGeometry[] = [];
  const brass: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const wheels: THREE.BufferGeometry[] = [];

  /* roues */
  const wp = wheelParts();
  let spin = 0.3;
  for (const s of [1, -1]) {
    for (const x of WHEEL_X) {
      const p: V3 = [x, WHEEL_R, s * TRACK];
      const r: V3 = [0, s < 0 ? Math.PI : 0, spin];
      spin += 0.83;
      wheels.push(put(wp.tire.clone(), p, r), put(wp.spokes.clone(), p, r));
      graphite.push(put(wp.hub.clone(), p, r), put(wp.drive.clone(), p, r));
      brass.push(put(wp.cap.clone(), p, r));
    }
  }

  /* caisse (WEB) et pont */
  ivory.push(chamferBox(1.86, 0.48, 1.32, 0.03, [-0.05, 0.9, 0]));
  bone.push(chamferBox(1.92, 0.036, 1.38, 0.012, [-0.05, DECK - 0.018, 0]));
  // plateau d'électronique surélevé + couvercles d'instruments
  bone.push(chamferBox(0.56, 0.035, 0.52, 0.01, [-0.32, DECK + 0.017, -0.02]));
  bone.push(chamferBox(0.16, 0.08, 0.14, 0.01, [0.12, DECK + 0.04, -0.24])); // RAD
  brass.push(cyl(0.035, 0.035, 0.012, 12, [0.12, DECK + 0.085, -0.24]));
  brass.push(cyl(0.03, 0.03, 0.045, 12, [0.3, DECK + 0.022, 0.04]), cyl(0.03, 0.03, 0.045, 12, [0.3, DECK + 0.022, 0.14])); // entrées SAM
  graphite.push(box(0.1, 0.03, 0.1, [0.04, DECK + 0.015, 0.3])); // entrée CheMin
  bone.push(chamferBox(0.2, 0.024, 0.13, 0.008, [0.46, DECK + 0.012, -0.08])); // plateau d'observation
  // cadran solaire d'étalonnage (Mastcam)
  graphite.push(rod([-0.22, DECK, 0.5], [-0.22, DECK + 0.08, 0.5], 0.008, 6));
  brass.push(box(0.075, 0.01, 0.075, [-0.22, DECK + 0.085, 0.5]), rod([-0.22, DECK + 0.09, 0.5], [-0.22, DECK + 0.135, 0.5], 0.006, 6));
  // caméras de danger (Hazcam) avant et arrière
  dark.push(box(0.06, 0.07, 0.5, [0.91, 0.73, 0]), box(0.06, 0.07, 0.5, [-1.01, 0.73, 0]));
  for (const z of [-0.2, -0.12, 0.12, 0.2]) {
    glass.push(cyl(0.017, 0.017, 0.02, 8, [0.946, 0.73, z], AXIS_X));
    glass.push(cyl(0.017, 0.017, 0.02, 8, [-1.046, 0.73, z], [0, 0, Math.PI / 2]));
  }

  /* suspension à balancier et bogie */
  for (const s of [1, -1]) {
    const z = s * ARM_Z;
    const P: V3 = [0.22, 0.88, z];
    const B: V3 = [-0.5, 0.64, z];
    const Tf: V3 = [WHEEL_X[0], 0.6, z];
    const Tm: V3 = [WHEEL_X[1], 0.5, z];
    const Tr: V3 = [WHEEL_X[2], 0.56, z];
    bone.push(rod(P, Tf, 0.04, 10), rod(P, B, 0.04, 10), rod(B, Tm, 0.034, 10), rod(B, Tr, 0.034, 10));
    for (const T of [Tf, Tm, Tr]) bone.push(rod(T, [T[0], WHEEL_R, z], 0.032, 8));
    graphite.push(cyl(0.066, 0.066, 0.3, 14, [0.22, 0.88, s * 0.75], [Q_X, 0, 0])); // pivot (différentiel)
    graphite.push(cyl(0.056, 0.056, 0.13, 12, [B[0], B[1], z], [Q_X, 0, 0])); // pivot du bogie
    graphite.push(cyl(0.045, 0.045, 0.1, 10, [Tm[0], Tm[1], z], [Q_X, 0, 0]));
    for (const T of [Tf, Tr]) brass.push(cyl(0.056, 0.056, 0.1, 12, [T[0], T[1] + 0.02, z])); // actionneurs de direction
  }

  /* mât (RSM) et tête de caméras */
  const MX = 0.62;
  const MZ = 0.44;
  ivory.push(chamferBox(0.2, 0.1, 0.2, 0.012, [MX, DECK + 0.05, MZ]));
  ivory.push(rod([MX, DECK + 0.08, MZ], [MX, 1.84, MZ], 0.055, 12));
  graphite.push(cyl(0.064, 0.064, 0.035, 12, [MX, 1.5, MZ]));
  for (const a of [40 * DEG, -150 * DEG]) {
    const end: V3 = [MX + 0.2 * Math.cos(a), 1.5, MZ + 0.2 * Math.sin(a)];
    graphite.push(rod([MX, 1.5, MZ], end, 0.011, 6), box(0.05, 0.028, 0.028, end, [0, -a, 0])); // perches REMS
  }
  brass.push(cyl(0.072, 0.072, 0.05, 14, [MX, 1.865, MZ]));
  {
    const head = { ivory: [] as THREE.BufferGeometry[], bone: [] as THREE.BufferGeometry[], dark: [] as THREE.BufferGeometry[], brass: [] as THREE.BufferGeometry[], glass: [] as THREE.BufferGeometry[] };
    head.dark.push(cyl(0.05, 0.05, 0.3, 12, [0, 0.07, 0], [Q_X, 0, 0]));
    head.bone.push(chamferBox(0.12, 0.075, 0.46, 0.01, [0.05, 0.075, 0])); // barre des caméras
    head.ivory.push(chamferBox(0.34, 0.17, 0.22, 0.015, [0.0, 0.205, 0])); // ChemCam
    head.bone.push(box(0.12, 0.02, 0.1, [-0.06, 0.3, 0]));
    head.brass.push(cyl(0.068, 0.068, 0.02, 16, [0.176, 0.205, 0], AXIS_X));
    head.glass.push(cyl(0.054, 0.054, 0.02, 16, [0.188, 0.205, 0], AXIS_X));
    for (const z of [-0.05, 0.05]) {
      head.brass.push(cyl(0.024, 0.024, 0.016, 10, [0.115, 0.075, z], AXIS_X)); // Mastcam
      head.glass.push(cyl(0.017, 0.017, 0.016, 10, [0.122, 0.075, z], AXIS_X));
    }
    for (const z of [-0.2, 0.2]) {
      head.dark.push(box(0.07, 0.05, 0.05, [0.075, 0.075, z])); // Navcam
      head.glass.push(cyl(0.012, 0.012, 0.012, 8, [0.113, 0.075, z], AXIS_X));
    }
    // regard : légèrement baissé et tourné vers le visiteur
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(MX, 1.89, MZ),
      new THREE.Quaternion().setFromAxisAngle(Y, -20 * DEG).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -8 * DEG)),
      new THREE.Vector3(1, 1, 1),
    );
    ivory.push(...xform(head.ivory, m));
    bone.push(...xform(head.bone, m));
    dark.push(...xform(head.dark, m));
    brass.push(...xform(head.brass, m));
    glass.push(...xform(head.glass, m));
  }

  /* antenne grand gain (plaque hexagonale sur cardan), antenne UHF, antenne faible gain */
  {
    const HX = -0.52;
    const HZ = -0.4;
    brass.push(rod([HX, DECK, HZ], [HX, 1.33, HZ], 0.028, 10));
    graphite.push(box(0.075, 0.07, 0.075, [HX, 1.35, HZ]));
    const r: V3 = [-0.35, 0, 0.5];
    const c: V3 = [HX, 1.43, HZ];
    ivory.push(put(cyl(0.17, 0.17, 0.028, 6), c, r));
    bone.push(put(cyl(0.138, 0.138, 0.006, 6, [0, 0.016, 0]), c, r));
  }
  graphite.push(cyl(0.045, 0.05, 0.16, 12, [-0.78, DECK + 0.08, 0.42]));
  brass.push(cyl(0.028, 0.045, 0.03, 12, [-0.78, DECK + 0.175, 0.42]));
  graphite.push(rod([-0.86, DECK, 0.06], [-0.86, DECK + 0.24, 0.06], 0.018, 8));
  bone.push(cyl(0.0, 0.05, 0.09, 10, [-0.86, DECK + 0.285, 0.06]));

  /* générateur MMRTG à ailettes, incliné à l'arrière, entre ses deux échangeurs de chaleur */
  {
    const A = new THREE.Vector3(-Math.cos(60 * DEG), Math.sin(60 * DEG), 0);
    const C = new THREE.Vector3(-1.39, 1.0, 0);
    const m = frameAlong(A, C);
    const core: THREE.BufferGeometry[] = [cyl(0.15, 0.15, 0.64, 16)];
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * TAU;
      core.push(box(0.13, 0.6, 0.014, [0.215 * Math.cos(a), 0, 0.215 * Math.sin(a)], [0, -a, 0]));
    }
    dark.push(...xform(core, m));
    brass.push(...xform([cyl(0.12, 0.12, 0.03, 16, [0, 0.335, 0]), cyl(0.12, 0.12, 0.03, 16, [0, -0.335, 0])], m));
    // fixations sur la face arrière de la caisse
    const low = C.clone().addScaledVector(A, -0.2);
    for (const s of [1, -1]) graphite.push(rod([-0.97, 0.8, s * 0.16], [low.x, low.y, s * 0.1], 0.024, 8));
    // échangeurs : deux plaques parallèles à l'axe, ouvertes en V de part et d'autre
    for (const s of [1, -1]) {
      const W = new THREE.Vector3(0, 0.35, s).addScaledVector(A, -new THREE.Vector3(0, 0.35, s).dot(A)).normalize();
      const N = new THREE.Vector3().crossVectors(W, A);
      const center = C.clone().addScaledVector(W, 0.47);
      const basis = new THREE.Matrix4().makeBasis(A, N, W).setPosition(center);
      ivory.push(chamferBox(0.62, 0.016, 0.34, 0.005).applyMatrix4(basis));
      const edge = C.clone().addScaledVector(W, 0.3);
      graphite.push(rod([-0.97, 1.08, s * 0.42], [edge.x, edge.y, edge.z], 0.018, 6));
    }
  }

  /* bras : embase et épaule (fixes) */
  dark.push(box(0.1, 0.16, 0.16, [0.93, ARM_S.y, ARM_S.z]));
  dark.push(cyl(0.062, 0.062, 0.13, 12, [ARM_S.x, ARM_S.y, ARM_S.z]));
  brass.push(cyl(0.066, 0.066, 0.02, 12, [ARM_S.x, ARM_S.y + 0.07, ARM_S.z]));

  /* bras : segments mobiles (repère local, axe +Y depuis l'origine) */
  const upperArm = rod([0, 0, 0], [0, L1, 0], 0.042, 10);
  const forearm = rod([0, 0, 0], [0, L2, 0], 0.036, 10);
  const elbow = cyl(0.058, 0.058, 0.13, 12);
  const wrist = cyl(0.05, 0.05, 0.1, 12);
  // tourelle d'outils (repère local : origine au poignet, +X = sens de l'avant-bras)
  const turretDark = merge([
    cyl(0.095, 0.095, 0.12, 14, [0, -0.12, 0]),
    box(0.08, 0.07, 0.07, [-0.15, -0.12, 0]), // MAHLI
  ]);
  const turretGraphite = merge([
    rod([0, 0, 0], [0, -0.07, 0], 0.03, 8),
    rod([0, -0.12, 0.09], [0, -0.12, 0.2], 0.034, 10), // APXS
    rod([0, -0.12, -0.09], [0, -0.12, -0.18], 0.028, 8), // brosse DRT
  ]);
  const turretBone = merge([
    rod([0, -0.18, 0], [0, -0.36, 0], 0.034, 10), // foret
    chamferBox(0.16, 0.1, 0.1, 0.01, [0.17, -0.12, 0]), // CHIMRA
  ]);
  const turretBrass = merge([rod([0, -0.36, 0], [0, -0.42, 0], 0.012, 6), cyl(0.03, 0.03, 0.012, 10, [0, -0.12, 0.206], [Q_X, 0, 0])]);
  const turretGlass = cyl(0.02, 0.02, 0.012, 10, [-0.196, -0.12, 0], [0, 0, Math.PI / 2]);

  return {
    ivory: merge(ivory),
    bone: merge(bone),
    dark: merge(dark),
    graphite: merge(graphite),
    brass: merge(brass),
    glass: merge(glass),
    wheels: merge(wheels),
    upperArm,
    forearm,
    elbow,
    wrist,
    turretDark,
    turretGraphite,
    turretBone,
    turretBrass,
    turretGlass,
  };
}

/** Géométries du rover (construites une fois, partagées entre montages). */
export const curiosityGeometry = once(build);

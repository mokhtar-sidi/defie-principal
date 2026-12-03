/**
 * Poses de caméra du visualiseur : vue d'ensemble (celle de la photographie), échelle de main, deux gros plans.
 * Une pose = point visé + angles (azimut 0 = côté spectateur, élévation depuis l'horizontale) + distance.
 */
import * as THREE from "three";
import { MM } from "./data";
import { getKeyParts } from "./geometry";

export const FOV = 30;
/** Élévation de la photographie (≈ 68°) : la vue d'ensemble par défaut est celle du cliché. */
export const PHOTO_ELEVATION = THREE.MathUtils.degToRad(67.9);

export interface Pose {
  target: [number, number, number];
  azimuth: number;
  elevation: number;
  distance: number;
}

export type DetailId = "laiton" | "ivoire";

/** Limites de l'orbite (m, rad). */
export const LIMITS = {
  minDistance: 0.034,
  maxDistance: 0.46,
  minPolar: 0.04,
  maxPolar: 1.38,
};

/** Dimensions de l'échelle de main (m) et position de son centre dans le plan de la table. */
export const HAND = { length: 0.185, width: 0.092, centerX: 0.0, centerZ: 0.104 };

const dirOf = (azimuth: number, elevation: number) =>
  new THREE.Vector3(Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.cos(azimuth));

/** Plus petite distance pour laquelle tous les points tiennent dans le cadre (marges mx, my en fraction du demi-cadre). */
function fitDistance(points: THREE.Vector3[], target: THREE.Vector3, azimuth: number, elevation: number, aspect: number, mx: number, my: number) {
  const dir = dirOf(azimuth, elevation);
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up, dir).normalize();
  const camUp = new THREE.Vector3().crossVectors(dir, right).normalize();
  const t = Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
  let d = 0;
  const rel = new THREE.Vector3();
  for (const p of points) {
    rel.copy(p).sub(target);
    const x = Math.abs(rel.dot(right));
    const y = Math.abs(rel.dot(camUp));
    const depth = rel.dot(dir);
    d = Math.max(d, depth + x / (mx * t * aspect), depth + y / (my * t));
  }
  return d;
}

const corners = (box: THREE.Box3) => {
  const pts: THREE.Vector3[] = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) pts.push(new THREE.Vector3(x, y, z));
  return pts;
};

export function widePose(aspect: number, compact = false): Pose {
  const { bounds } = getKeyParts();
  const c = bounds.getCenter(new THREE.Vector3());
  const target = new THREE.Vector3(c.x, 0.004, c.z);
  const elevation = PHOTO_ELEVATION;
  const distance = fitDistance(corners(bounds), target, 0, elevation, aspect, compact ? 0.9 : 0.86, compact ? 0.74 : 0.66);
  return { target: [target.x, target.y, target.z], azimuth: 0, elevation, distance: Math.min(LIMITS.maxDistance, distance) };
}

/** Échelle de main : la clé et la silhouette d'une main (≈ 18 cm) dans le même cadre. */
export function handPose(aspect: number): Pose {
  const { bounds } = getKeyParts();
  const box = bounds.clone();
  box.expandByPoint(new THREE.Vector3(HAND.centerX - HAND.length / 2 - 0.012, 0, HAND.centerZ - HAND.width / 2 - 0.004));
  box.expandByPoint(new THREE.Vector3(HAND.centerX + HAND.length / 2 + 0.012, 0.002, HAND.centerZ + HAND.width / 2 + 0.03));
  const c = box.getCenter(new THREE.Vector3());
  const target = new THREE.Vector3(c.x, 0.002, c.z);
  const elevation = THREE.MathUtils.degToRad(62);
  const distance = fitDistance(corners(box), target, 0, elevation, aspect, 0.88, 0.7);
  return { target: [target.x, target.y, target.z], azimuth: 0, elevation, distance: Math.min(LIMITS.maxDistance, distance) };
}

/** Gros plan sur la tête de laiton ou sur le porte-clés (la lumière rasante révèle rayures et fissures). */
export function detailPose(id: DetailId, aspect: number, compact = false): Pose {
  const { anchors } = getKeyParts();
  const t = Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
  if (id === "laiton") {
    const [hx, , hz] = anchors.head;
    // la tête (⌀ 27 mm) occupe ~ 70 % de la hauteur du cadre
    const half = 0.0205;
    const elevation = THREE.MathUtils.degToRad(58);
    const need = Math.max(half / (0.7 * t), half / (0.62 * t * aspect));
    const distance = Math.max(LIMITS.minDistance + 0.006, Math.min(need, 0.1)) * (compact ? 1.08 : 1);
    return { target: [hx - 0.0035, 0.003, hz + 0.0015], azimuth: THREE.MathUtils.degToRad(-14), elevation, distance };
  }
  const [cx, , cz] = anchors.tagCenter;
  const elevation = THREE.MathUtils.degToRad(56);
  const half = 0.0335; // demi-longueur du porte-clés (≈ 6,7 cm de long, vu en biais)
  const need = Math.max(half / (0.7 * t), half / (0.66 * t * aspect));
  const distance = Math.max(LIMITS.minDistance + 0.008, Math.min(need, 0.16)) * (compact ? 1.08 : 1);
  return { target: [cx + 0.002, 0.003, cz - 0.001], azimuth: THREE.MathUtils.degToRad(12), elevation, distance };
}

export const poseEquals = (a: Pose, b: Pose) =>
  Math.abs(a.azimuth - b.azimuth) < 1e-4 &&
  Math.abs(a.elevation - b.elevation) < 1e-4 &&
  Math.abs(a.distance - b.distance) < 1e-5 &&
  a.target.every((v, i) => Math.abs(v - b.target[i]) < 1e-5);

export const MM_TO_M = MM;

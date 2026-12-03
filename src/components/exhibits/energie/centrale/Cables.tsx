"use client";

import * as THREE from "three";
import { box, cyl, merge, taperTube } from "../shared/geo";
import { useAsset } from "../shared/tex";
import { ARRAY, ARRAY_X1, BUILD, groundY, MOD, POLE, TRANSFO } from "./layout";

/** Tube suivant une polyligne lissée (câble). */
function cable(pts: THREE.Vector3[], radius: number, seg: number, radial = 5) {
  const c = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  return taperTube(c, () => radius, seg, radial);
}

/** Pose un point au sol (y = sable + rayon). */
const gp = (x: number, z: number, r: number, lift = 0) => new THREE.Vector3(x, groundY(x, z) + r + lift, z);

/**
 * Coffrets de raccordement en bout de rangée, câbles de chaîne vers le collecteur, câble principal jusqu'au bâtiment,
 * poteau de la ligne et trois conducteurs reliant le transformateur au poteau.
 */
export function Cables() {
  const a = useAsset(() => {
    const cab: THREE.BufferGeometry[] = [];
    const steel: THREE.BufferGeometry[] = [];
    const concrete: THREE.BufferGeometry[] = [];
    const ceramic: THREE.BufferGeometry[] = [];
    const wire: THREE.BufferGeometry[] = [];
    const white: THREE.BufferGeometry[] = [];
    const glass: THREE.BufferGeometry[] = [];

    // — station météo (mât, anémomètre à coupelles, pyranomètre, cellule de référence)
    const mx = ARRAY_X1 + 0.084;
    const mz = 0.112;
    const mg = groundY(mx, mz);
    concrete.push(cyl(0.0036, 0.0042, 0.003, [mx, mg + 0.0015, mz], 10));
    steel.push(cyl(0.00115, 0.0014, 0.038, [mx, mg + 0.019, mz], 8));
    steel.push(box(0.0165, 0.0009, 0.0009, [mx, mg + 0.0345, mz]));
    steel.push(cyl(0.0004, 0.0004, 0.0065, [mx + 0.0078, mg + 0.0345 + 0.0033, mz], 5));
    for (let k = 0; k < 3; k++) {
      const a0 = (k / 3) * Math.PI * 2;
      white.push(new THREE.SphereGeometry(0.0015, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).translate(mx + 0.0078 + Math.cos(a0) * 0.0032, mg + 0.0345 + 0.0045, mz + Math.sin(a0) * 0.0032));
    }
    steel.push(box(0.0009, 0.0009, 0.0125, [mx, mg + 0.0265, mz - 0.0062]));
    white.push(cyl(0.0036, 0.0036, 0.0022, [mx, mg + 0.0275, mz - 0.0125], 12));
    glass.push(new THREE.SphereGeometry(0.0025, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(mx, mg + 0.0286, mz - 0.0125));
    steel.push(box(0.0011, 0.0011, 0.0095, [mx, mg + 0.0125, mz + 0.0048]));
    white.push(box(0.0125, 0.0018, 0.0085, [mx, mg + 0.0175, mz + 0.0105], { rot: [0.42, 0, 0] }));

    const bx = ARRAY_X1 + 0.012;
    const trunkX = ARRAY_X1 + 0.052;
    const rr = 0.0011;
    for (let r = 0; r < ARRAY.rows; r++) {
      const z = ARRAY.z0 + r * ARRAY.pitchZ;
      const g = groundY(bx, z);
      concrete.push(box(0.0085, 0.0028, 0.0085, [bx, g + 0.0014, z]));
      steel.push(box(0.0072, 0.0058, 0.0072, [bx, g + 0.0028 + 0.0029, z]));
      steel.push(box(0.0078, 0.0009, 0.0078, [bx, g + 0.0028 + 0.0058 + 0.00045, z]));
      // du rail du dernier module au coffret
      const yTop = g + 0.0095 + 0.0058;
      cab.push(cable([new THREE.Vector3(ARRAY_X1 - 0.002, g + MOD.lift + 0.0075, z), new THREE.Vector3(ARRAY_X1 + 0.004, g + 0.018, z + 0.001), new THREE.Vector3(bx - 0.001, yTop - 0.0015, z + 0.0004)], 0.0008, 5, 4));
      // du coffret au collecteur, posé sur le sable
      cab.push(
        cable(
          [gp(bx + 0.0042, z, rr, 0.001), gp(bx + 0.014, z + 0.005, rr), gp(bx + 0.028, z - 0.003, rr), gp(trunkX - 0.004, z + 0.001, rr), gp(trunkX, z, rr)],
          rr,
          10,
          4,
        ),
      );
    }
    // collecteur : du coffret de la rangée avant jusqu'à la rangée du fond, puis vers le bâtiment
    const zf = ARRAY.z0 + (ARRAY.rows - 1) * ARRAY.pitchZ;
    const zb = ARRAY.z0;
    const doorX = BUILD.x + 0.0046;
    const doorZ = BUILD.z + BUILD.d / 2 + 0.0016;
    cab.push(
      cable(
        [
          gp(trunkX, zf, 0.0017),
          gp(trunkX + 0.001, (zf + zb) / 2, 0.0017),
          gp(trunkX, zb + 0.02, 0.0017),
          gp(trunkX + 0.02, zb - 0.025, 0.0017),
          gp(doorX - 0.025, BUILD.z + BUILD.d / 2 + 0.014, 0.0017),
          gp(doorX - 0.004, doorZ + 0.0045, 0.0017),
          gp(doorX, doorZ + 0.0008, 0.0014, 0.0008),
        ],
        0.0015,
        28,
        5,
      ),
    );
    // transformateur → bâtiment
    cab.push(
      cable(
        [gp(TRANSFO.x - TRANSFO.w / 2 + 0.004, TRANSFO.z + 0.006, 0.0012, 0.004), gp(TRANSFO.x - TRANSFO.w / 2 - 0.006, TRANSFO.z + 0.004, 0.0012), gp(doorX + 0.02, doorZ + 0.014, 0.0012), gp(doorX + 0.004, doorZ + 0.0035, 0.0012), gp(doorX + 0.0006, doorZ + 0.0006, 0.0011, 0.001)],
        0.0012,
        12,
        4,
      ),
    );

    // poteau électrique + traverse + isolateurs
    const pg = groundY(POLE.x, POLE.z);
    const pole = taperTube(new THREE.LineCurve3(new THREE.Vector3(POLE.x, pg, POLE.z), new THREE.Vector3(POLE.x, pg + POLE.h, POLE.z)), (t) => 0.0027 - 0.0012 * t, 6, 8);
    concrete.push(cyl(0.0036, 0.0042, 0.005, [POLE.x, pg + 0.0025, POLE.z], 10));
    steel.push(box(0.03, 0.0021, 0.0021, [POLE.x, pg + POLE.h - 0.005, POLE.z]));
    const tankTop = TRANSFO.x;
    for (const dx of [-0.0092, 0, 0.0092]) {
      ceramic.push(cyl(0.0012, 0.0016, 0.0052, [POLE.x + dx, pg + POLE.h - 0.005 + 0.0036, POLE.z], 8));
      const a0 = new THREE.Vector3(tankTop + dx, groundY(TRANSFO.x, TRANSFO.z) + 0.0032 + 0.0218 + 0.0098, TRANSFO.z);
      const a1 = new THREE.Vector3(POLE.x + dx, pg + POLE.h - 0.0006, POLE.z);
      const p1 = a0.clone().lerp(a1, 0.34);
      const p2 = a0.clone().lerp(a1, 0.68);
      p1.y = a0.y + (a1.y - a0.y) * 0.34 - 0.0035;
      p2.y = a0.y + (a1.y - a0.y) * 0.68 - 0.0045;
      wire.push(cable([a0, p1, p2, a1], 0.0006, 12, 4));
    }

    return {
      cabGeo: merge(cab),
      steelGeo: merge(steel),
      concreteGeo: merge(concrete),
      ceramicGeo: merge(ceramic),
      whiteGeo: merge(white),
      glassGeo: merge(glass),
      wireGeo: merge(wire),
      poleGeo: pole,
      cabMat: new THREE.MeshStandardMaterial({ color: "#1e1e22", roughness: 0.62, envMapIntensity: 0.7 }),
      steelMat: new THREE.MeshStandardMaterial({ color: "#8f979f", metalness: 0.75, roughness: 0.5, envMapIntensity: 1.1 }),
      concreteMat: new THREE.MeshStandardMaterial({ color: "#8b857b", roughness: 0.95, envMapIntensity: 0.4 }),
      ceramicMat: new THREE.MeshStandardMaterial({ color: "#7d5b45", roughness: 0.25, envMapIntensity: 1 }),
      poleMat: new THREE.MeshStandardMaterial({ color: "#8d6f50", roughness: 0.9, envMapIntensity: 0.35 }),
      wireMat: new THREE.MeshStandardMaterial({ color: "#26262a", roughness: 0.5, metalness: 0.4, envMapIntensity: 0.8 }),
      whiteMat: new THREE.MeshStandardMaterial({ color: "#c9c7bf", roughness: 0.5, envMapIntensity: 0.7 }),
      glassMat: new THREE.MeshPhysicalMaterial({ color: "#10141c", roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 1.6 }),
    };
  });

  return (
    <group>
      <mesh geometry={a.cabGeo} material={a.cabMat} castShadow receiveShadow />
      <mesh geometry={a.steelGeo} material={a.steelMat} castShadow receiveShadow />
      <mesh geometry={a.concreteGeo} material={a.concreteMat} castShadow receiveShadow />
      <mesh geometry={a.ceramicGeo} material={a.ceramicMat} castShadow receiveShadow />
      <mesh geometry={a.poleGeo} material={a.poleMat} castShadow receiveShadow />
      <mesh geometry={a.wireGeo} material={a.wireMat} castShadow />
      <mesh geometry={a.whiteGeo} material={a.whiteMat} castShadow receiveShadow />
      <mesh geometry={a.glassGeo} material={a.glassMat} castShadow />
    </group>
  );
}

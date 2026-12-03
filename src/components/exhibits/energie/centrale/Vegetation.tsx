"use client";

import * as THREE from "three";
import { crease, frond, merge, taperTube, xf } from "../shared/geo";
import { makeNoise, rng, useAsset } from "../shared/tex";
import { ACACIAS, groundY, PALMS } from "./layout";
import { makeBark, makeFoliage, makeFrond } from "./textures";

/** Palmier-dattier stylisé : tronc annelé légèrement penché + couronne de frondes pennées (texture alpha). */
function buildPalm(seed: number, H: number, lean: number) {
  const r = rng(seed);
  const top = new THREE.Vector3(lean * H * 0.9, H, lean * H * 0.25);
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * H * 0.12, H * 0.3, lean * H * 0.03),
      new THREE.Vector3(lean * H * 0.45, H * 0.65, lean * H * 0.12),
      top,
    ],
    false,
    "catmullrom",
    0.5,
  );
  const trunk = taperTube(curve, (t) => 0.0029 + 0.0016 * Math.exp(-t * 11) + 0.0005 * t, 12, 7);
  // regarde le haut du tronc : la couronne est centrée sur `top`
  const parts: THREE.BufferGeometry[] = [];
  const N = 15;
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1);
    // jeunes palmes dressées au centre, vieilles palmes pendantes en périphérie
    const rise = t < 0.25 ? 1.55 - t * 1.6 : t < 0.7 ? 0.95 - (t - 0.25) * 1.2 : 0.45 - (t - 0.7) * 1.1;
    const droop = t < 0.25 ? 0.45 + t * 0.8 : t < 0.7 ? 0.75 + (t - 0.25) * 0.4 : 1.0 + (t - 0.7) * 0.9;
    const len = H * (0.5 + 0.1 * Math.sin(t * 6 + seed) + (t > 0.7 ? 0.04 : 0)) * (0.94 + r() * 0.12);
    const g = frond(len, H * 0.225, 6, rise, droop, 0.2);
    const az = k * 2.399963 + r() * 0.35;
    xf(g, [0, 0, 0], [0, az, 0]);
    // léger roulis pour casser la symétrie
    xf(g, [0, 0, 0], [(r() - 0.5) * 0.18, 0, 0]);
    xf(g, [top.x, top.y - 0.001, top.z]);
    parts.push(g);
  }
  return { trunk, fronds: merge(parts) };
}

/** Acacia (umbelle) : tronc tors, quelques charpentières et ombrelle de touffes aplaties en feuillage olive. */
function buildAcacia(seed: number) {
  const r = rng(seed);
  const N = makeNoise(seed + 5);
  const H = 0.034;
  const c = new THREE.CatmullRomCurve3(
    [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.003, H * 0.35, -0.002), new THREE.Vector3(-0.002, H * 0.7, 0.0025), new THREE.Vector3(0.001, H, 0)],
    false,
    "catmullrom",
    0.5,
  );
  const wood: THREE.BufferGeometry[] = [taperTube(c, (t) => 0.0027 * (1 - 0.45 * t) + 0.0011 * Math.exp(-t * 9), 7, 6)];
  const leaves: THREE.BufferGeometry[] = [];
  const blobs: [number, number, number, number][] = [
    [0, H + 0.006, 0, 0.022],
    [0.015, H + 0.003, 0.004, 0.017],
    [-0.015, H + 0.004, -0.003, 0.017],
    [0.003, H + 0.002, -0.014, 0.016],
    [-0.004, H + 0.001, 0.015, 0.016],
  ];
  const light = new THREE.Color("#ffffff");
  const dark = new THREE.Color("#6b6a58");
  for (const [bx, by, bz, br] of blobs) {
    const b = new THREE.CatmullRomCurve3(
      [new THREE.Vector3(0.001, H * (0.62 + r() * 0.15), 0), new THREE.Vector3(bx * 0.45, (H * 0.8 + by) / 2, bz * 0.45), new THREE.Vector3(bx, by - br * 0.22, bz)],
      false,
      "catmullrom",
      0.5,
    );
    wood.push(taperTube(b, (t) => 0.0011 * (1 - 0.7 * t), 3, 4));
    const ico = new THREE.IcosahedronGeometry(1, 1);
    const p = ico.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const n = 0.8 + 0.45 * N.fbm(x * 1.6 + bx * 80, y * 1.6 + z * 1.2 + bz * 60, 3);
      p.setXYZ(i, x * n, y * n * 0.46, z * n);
    }
    ico.scale(br, br, br);
    ico.translate(bx, by, bz);
    const sm = crease(ico, Math.PI);
    // ombre propre : dessous plus sombre
    const q = sm.attributes.position;
    const col = new Float32Array(q.count * 3);
    for (let i = 0; i < q.count; i++) {
      const t = Math.min(1, Math.max(0, ((q.getY(i) - (by - br * 0.46)) / (br * 0.92)) * 0.9 + 0.1));
      const cc = dark.clone().lerp(light, t);
      col[i * 3] = cc.r;
      col[i * 3 + 1] = cc.g;
      col[i * 3 + 2] = cc.b;
    }
    sm.setAttribute("color", new THREE.BufferAttribute(col, 3));
    leaves.push(sm);
  }
  return { wood: merge(wood), leaves: merge(leaves) };
}

/** Palmiers et acacias de la maquette. */
export function Vegetation() {
  const a = useAsset(() => {
    const barkTex = makeBark();
    const fr = makeFrond();
    const foliage = makeFoliage();
    const palmsGeo = [buildPalm(3, 0.118, 0.14), buildPalm(8, 0.098, -0.1), buildPalm(14, 0.108, 0.1)];
    const acaciaGeo = [buildAcacia(2), buildAcacia(9)];
    const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: "#cdbfa8", roughness: 0.92, envMapIntensity: 0.4 });
    barkTex.repeat.set(1, 3);
    const frondMat = new THREE.MeshStandardMaterial({
      map: fr.map,
      alphaMap: fr.alpha,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      color: "#b4b890",
      roughness: 0.78,
      envMapIntensity: 0.45,
    });
    const leafMat = new THREE.MeshStandardMaterial({ map: foliage, vertexColors: true, color: "#c2bf9c", roughness: 0.92, envMapIntensity: 0.4 });
    const woodMat = new THREE.MeshStandardMaterial({ color: "#5d4a38", roughness: 0.95, envMapIntensity: 0.3 });
    return { barkTex, fr, foliage, palmsGeo, acaciaGeo, barkMat, frondMat, leafMat, woodMat };
  });

  return (
    <group>
      {PALMS.map((p, i) => {
        const g = a.palmsGeo[i % a.palmsGeo.length];
        return (
          <group key={`p${i}`} position={[p.x, groundY(p.x, p.z) - 0.001, p.z]} rotation={[0, p.rot, 0]} scale={p.s}>
            <mesh geometry={g.trunk} material={a.barkMat} castShadow receiveShadow />
            <mesh geometry={g.fronds} material={a.frondMat} castShadow receiveShadow />
          </group>
        );
      })}
      {ACACIAS.map((p, i) => {
        const g = a.acaciaGeo[i % a.acaciaGeo.length];
        return (
          <group key={`a${i}`} position={[p.x, groundY(p.x, p.z) - 0.001, p.z]} rotation={[0, p.rot, 0]} scale={p.s}>
            <mesh geometry={g.wood} material={a.woodMat} castShadow receiveShadow />
            <mesh geometry={g.leaves} material={a.leafMat} castShadow receiveShadow />
          </group>
        );
      })}
    </group>
  );
}

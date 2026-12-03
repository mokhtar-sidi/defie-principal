"use client";

import * as THREE from "three";
import { box, merge, xf } from "../shared/geo";
import { useAsset } from "../shared/tex";
import { FENCE, groundY } from "./layout";
import { makeChain } from "./textures";

/** Ouverture du portail (centre x, largeur) sur le côté visiteur. */
export const GATE = { x: 0.06, w: 0.06 };

/**
 * Clôture grillagée : poteaux en acier, lisses haute et basse, maille losange translucide,
 * portail à deux vantaux ouverts vers l'intérieur.
 */
export function Fence() {
  const a = useAsset(() => {
    const { x0, x1, z0, z1, h } = FENCE;
    const posts: THREE.BufferGeometry[] = [];
    const rails: THREE.BufferGeometry[] = [];
    const meshes: THREE.BufferGeometry[] = [];
    const chain = makeChain();
    const pitch = 0.0046;

    /** Une travée droite de (ax, az) vers (bx, bz) : poteaux, lisses, grillage. */
    const run = (ax: number, az: number, bx: number, bz: number, withMesh = true) => {
      const L = Math.hypot(bx - ax, bz - az);
      const ang = Math.atan2(-(bz - az), bx - ax); // rotation autour de Y
      const n = Math.max(1, Math.round(L / 0.088));
      const cx = (ax + bx) / 2;
      const cz = (az + bz) / 2;
      const gy = groundY(cx, cz);
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const px = ax + (bx - ax) * t;
        const pz = az + (bz - az) * t;
        posts.push(box(0.0021, h + 0.0012, 0.0021, [px, groundY(px, pz) + (h + 0.0012) / 2, pz]));
      }
      rails.push(xf(box(L, 0.0011, 0.0011), [cx, gy + h, cz], [0, ang, 0]));
      rails.push(xf(box(L, 0.0009, 0.0009), [cx, gy + 0.0022, cz], [0, ang, 0]));
      if (withMesh) {
        const pl = new THREE.PlaneGeometry(L, h - 0.0036);
        const uv = pl.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / pitch, (uv.getY(i) * (h - 0.0036)) / pitch);
        xf(pl, [cx, gy + 0.0022 + (h - 0.0036) / 2 + 0.0004, cz], [0, ang, 0]);
        meshes.push(pl);
      }
    };

    const gx0 = GATE.x - GATE.w / 2;
    const gx1 = GATE.x + GATE.w / 2;
    run(x0, z0, x1, z0); // fond
    run(x1, z0, x1, z1); // droite
    run(x1, z1, gx1, z1); // face droite
    run(gx0, z1, x0, z1); // face gauche
    run(x0, z1, x0, z0); // gauche

    // poteaux de portail, plus gros
    for (const gx of [gx0, gx1]) {
      posts.push(box(0.0036, h + 0.004, 0.0036, [gx, groundY(gx, z1) + (h + 0.004) / 2, z1]));
      posts.push(box(0.0062, 0.0035, 0.0062, [gx, groundY(gx, z1) + 0.00175, z1]));
    }
    // poteaux d'angle
    for (const [px, pz] of [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ] as [number, number][]) {
      posts.push(box(0.0034, h + 0.003, 0.0034, [px, groundY(px, pz) + (h + 0.003) / 2, pz]));
    }

    // vantaux ouverts (charnière sur les poteaux, rotation vers l'intérieur : -z)
    const leafW = GATE.w / 2 - 0.0025;
    const leaf = (hx: number, side: 1 | -1, open: number) => {
      const parts: THREE.BufferGeometry[] = [];
      const lh = h - 0.002;
      parts.push(box(0.0016, lh, 0.0016, [0, lh / 2, 0]));
      parts.push(box(0.0016, lh, 0.0016, [side * leafW, lh / 2, 0]));
      parts.push(box(leafW, 0.0014, 0.0014, [(side * leafW) / 2, lh - 0.0007, 0]));
      parts.push(box(leafW, 0.0014, 0.0014, [(side * leafW) / 2, 0.003, 0]));
      const dg = Math.hypot(leafW, lh - 0.0037);
      parts.push(xf(box(dg, 0.001, 0.001), [(side * leafW) / 2, 0.003 + (lh - 0.0037) / 2, 0], [0, 0, side * Math.atan2(lh - 0.0037, leafW)]));
      const g = merge(parts);
      xf(g, [0, 0, 0], [0, side * open, 0]);
      xf(g, [hx, groundY(hx, z1), z1 - 0.0004]);
      return g;
    };
    posts.push(leaf(gx0 + 0.0, 1, 1.35));
    posts.push(leaf(gx1 - 0.0, -1, 1.35));
    // grillage des vantaux
    for (const [hx, side] of [
      [gx0, 1],
      [gx1, -1],
    ] as [number, 1 | -1][]) {
      const pl = new THREE.PlaneGeometry(leafW, h - 0.0056);
      const uv = pl.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * leafW) / pitch, (uv.getY(i) * (h - 0.0056)) / pitch);
      xf(pl, [(side * leafW) / 2, 0.0035 + (h - 0.0056) / 2, 0.0004], [0, 0, 0]);
      xf(pl, [0, 0, 0], [0, side * 1.35, 0]);
      xf(pl, [hx, groundY(hx, z1), z1 - 0.0004]);
      meshes.push(pl);
    }

    const steelGeo = merge([...posts, ...rails]);
    const meshGeo = merge(meshes);
    const steelMat = new THREE.MeshStandardMaterial({ color: "#a4aab1", metalness: 0.8, roughness: 0.5, envMapIntensity: 1.1 });
    const meshMat = new THREE.MeshStandardMaterial({
      map: chain.map,
      alphaMap: chain.alpha,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: "#d4d8de",
      metalness: 0.6,
      roughness: 0.5,
      envMapIntensity: 1.0,
    });
    return { chain, steelGeo, meshGeo, steelMat, meshMat };
  });

  return (
    <group>
      <mesh geometry={a.steelGeo} material={a.steelMat} castShadow receiveShadow />
      <mesh geometry={a.meshGeo} material={a.meshMat} renderOrder={2} />
    </group>
  );
}

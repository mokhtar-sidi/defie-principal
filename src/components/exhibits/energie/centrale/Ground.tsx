"use client";

import * as THREE from "three";
import { frameRing, slab } from "../shared/geo";
import { useAsset } from "../shared/tex";
import { groundY, RIM, SLAB, TRAY } from "./layout";
import { makeSand, makeWalnut } from "./textures";

/** Socle fin en noyer, liseré de laiton, et plateau de sable texturé (dunes douces autour de l'enceinte). */
export function Ground() {
  const a = useAsset(() => {
    const wood = makeWalnut();
    wood.repeat.set(1 / 0.5, 1 / 0.5);
    const sand = makeSand();

    const body = slab(SLAB.w, SLAB.d, SLAB.h, 0.009, 0.003);
    // fine bande de laiton incrustée sur le pourtour du socle
    const band = frameRing(SLAB.w + 0.0012, SLAB.d + 0.0012, 0.0034, 0.0022, 0.0095, 0.00035);
    // liseré de laiton qui encadre le plateau de sable
    const rim = frameRing(TRAY.w + 2 * RIM.bw, TRAY.d + 2 * RIM.bw, RIM.bw, RIM.top - SLAB.h + 0.0004, 0.0065, 0.0009);

    // terrain : plan déformé par groundY
    const seg: [number, number] = [32, 22];
    const terrain = new THREE.PlaneGeometry(TRAY.w, TRAY.d, seg[0], seg[1]);
    terrain.rotateX(-Math.PI / 2);
    const p = terrain.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)));
    terrain.computeVertexNormals();

    const woodMat = new THREE.MeshStandardMaterial({ map: wood, color: "#b9b0a6", roughness: 0.38, metalness: 0, envMapIntensity: 0.9 });
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: "#dcbd70",
      metalness: 1,
      roughness: 0.27,
      envMapIntensity: 1.7,
      anisotropy: 0.55,
      anisotropyRotation: 0.0,
    });
    const sandMat = new THREE.MeshStandardMaterial({
      map: sand.map,
      bumpMap: sand.bump,
      bumpScale: 2.6,
      color: "#b3aa9c",
      roughness: 0.98,
      metalness: 0,
      envMapIntensity: 0.35,
    });
    return { wood, sand, body, band, rim, terrain, woodMat, brassMat, sandMat };
  });

  return (
    <group>
      <mesh geometry={a.body} material={a.woodMat} castShadow receiveShadow />
      <mesh geometry={a.band} material={a.brassMat} position={[0, 0.0105, 0]} />
      <mesh geometry={a.rim} material={a.brassMat} position={[0, SLAB.h - 0.0004, 0]} castShadow receiveShadow />
      <mesh geometry={a.terrain} material={a.sandMat} receiveShadow />
    </group>
  );
}

"use client";

import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { useAsset, rng } from "../shared/tex";
import { box } from "../shared/geo";
import { ARRAY, ARRAY_LEN, ARRAY_XC, arrayModules, groundY, MOD, TILT } from "./layout";
import { makePV } from "./textures";

const X_AXIS = new THREE.Vector3(1, 0, 0);

/** Pose les matrices (et couleurs facultatives) d'un InstancedMesh. */
function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, mats: THREE.Matrix4[], colors?: THREE.Color[]) {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    mats.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
    if (colors) {
      colors.forEach((c, i) => m.setColorAt(i, c));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    m.computeBoundingSphere();
  }, [ref, mats, colors]);
}

/**
 * Cinq rangées de modules photovoltaïques inclinés (InstancedMesh) : verre bleu nuit à cellules et barres
 * collectrices, cadre aluminium, rails et poteaux en acier galvanisé, plots béton.
 */
export function Panels() {
  const a = useAsset(() => {
    const pv = makePV();
    const glassGeo = new THREE.PlaneGeometry(MOD.w - 0.0009, MOD.l - 0.0009);
    glassGeo.rotateX(-Math.PI / 2);
    glassGeo.translate(0, MOD.t / 2 + 0.00012, 0);
    const frameGeo = new THREE.BoxGeometry(MOD.w, MOD.t, MOD.l);
    const postGeo = box(0.0026, 1, 0.0026, [0, 0.5, 0]);
    const railGeo = box(1, 0.0024, 0.0024);

    const glassMat = new THREE.MeshPhysicalMaterial({
      map: pv,
      color: "#ffffff",
      roughness: 0.62,
      metalness: 0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.24,
      specularIntensity: 0.4,
      envMapIntensity: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: "#8c919a", metalness: 0.85, roughness: 0.42, envMapIntensity: 1.1 });
    const steelMat = new THREE.MeshStandardMaterial({ color: "#9aa0a8", metalness: 0.85, roughness: 0.48, envMapIntensity: 1.2 });

    // — matrices des modules
    const mods = arrayModules();
    const mats: THREE.Matrix4[] = [];
    const cols: THREE.Color[] = [];
    const r = rng(19);
    const q = new THREE.Quaternion().setFromAxisAngle(X_AXIS, TILT);
    const one = new THREE.Vector3(1, 1, 1);
    const idQ = new THREE.Quaternion();
    const yc = MOD.lift + (MOD.l / 2) * Math.sin(TILT) + (MOD.t / 2) * Math.cos(TILT);
    for (const m of mods) {
      mats.push(new THREE.Matrix4().compose(new THREE.Vector3(m.x, groundY(m.x, m.z) + yc, m.z), q, one));
      const v = 0.86 + r() * 0.14;
      cols.push(new THREE.Color(v * 0.97, v * 0.99, v));
    }

    // — poteaux, plots et rails
    const posts: THREE.Matrix4[] = [];
    const rails: THREE.Matrix4[] = [];
    const sinT = Math.sin(TILT);
    const cosT = Math.cos(TILT);
    for (let row = 0; row < ARRAY.rows; row++) {
      const zc = ARRAY.z0 + row * ARRAY.pitchZ;
      const zf = zc + (MOD.l / 2) * cosT; // bord bas (avant)
      for (const f of [0.065, 0.36, 0.64, 0.935]) {
        const x = ARRAY.x0 + ARRAY_LEN * f;
        const gy = groundY(x, zc);
        for (const s of [0.007, MOD.l - 0.0075]) {
          const z = zf - s * cosT;
          const top = MOD.lift + s * sinT - MOD.t * 0.55;
          posts.push(new THREE.Matrix4().compose(new THREE.Vector3(x, gy, z), idQ, new THREE.Vector3(1, top, 1)));
        }
      }
      for (const s of [0.2 * MOD.l, 0.78 * MOD.l]) {
        const z = zf - s * cosT;
        const y = groundY(ARRAY_XC, zc) + MOD.lift + s * sinT - MOD.t * 0.55 - 0.0012;
        rails.push(new THREE.Matrix4().compose(new THREE.Vector3(ARRAY_XC, y, z), idQ, new THREE.Vector3(ARRAY_LEN - 0.002, 1, 1)));
      }
    }
    return { pv, glassGeo, frameGeo, postGeo, railGeo, glassMat, frameMat, steelMat, mats, cols, posts, rails };
  });

  const glassRef = useRef<THREE.InstancedMesh>(null);
  const frameRef = useRef<THREE.InstancedMesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  const railRef = useRef<THREE.InstancedMesh>(null);
  useInstances(glassRef, a.mats, a.cols);
  useInstances(frameRef, a.mats);
  useInstances(postRef, a.posts);
  useInstances(railRef, a.rails);

  const n = a.mats.length;
  return (
    <group>
      <instancedMesh ref={glassRef} args={[a.glassGeo, a.glassMat, n]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={frameRef} args={[a.frameGeo, a.frameMat, n]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={postRef} args={[a.postGeo, a.steelMat, a.posts.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={railRef} args={[a.railGeo, a.steelMat, a.rails.length]} castShadow receiveShadow frustumCulled={false} />
    </group>
  );
}

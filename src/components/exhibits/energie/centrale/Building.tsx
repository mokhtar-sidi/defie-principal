"use client";

import * as THREE from "three";
import { box, cyl, frameRing, merge, worldUV, xf } from "../shared/geo";
import { useAsset } from "../shared/tex";
import { BUILD, groundY, TRANSFO } from "./layout";
import { makeConcrete, makeSash, makeStucco } from "./textures";

/**
 * Bâtiment technique (onduleurs / batteries) en enduit sable écaillé : porte double vert patiné à croisillons,
 * fenêtres, acrotère, climatiseur et évents sur le toit, descente d'eau, coffret de comptage — et, devant,
 * le poste de transformation à ailettes. Repère local : centre de l'empreinte au sol, porte vers +z.
 */
export function Building() {
  const a = useAsset(() => {
    const { w, d, h } = BUILD;
    const hw = w / 2;
    const hd = d / 2;

    const stucco: THREE.BufferGeometry[] = [];
    const concrete: THREE.BufferGeometry[] = [];
    const paint: THREE.BufferGeometry[] = [];
    const metal: THREE.BufferGeometry[] = [];
    const dark: THREE.BufferGeometry[] = [];
    const ceramic: THREE.BufferGeometry[] = [];
    const steel: THREE.BufferGeometry[] = [];

    // — volume principal
    stucco.push(box(w, h, d, [0, h / 2, 0]));
    concrete.push(box(w + 0.003, 0.005, d + 0.003, [0, 0.0025, 0]));

    // — toiture : dalle débordante, acrotère, membrane
    concrete.push(box(w + 0.007, 0.0042, d + 0.007, [0, h + 0.0021, 0]));
    concrete.push(xf(frameRing(w + 0.007, d + 0.007, 0.0028, 0.0046, 0.0012, 0.0004), [0, h + 0.0042, 0]));
    dark.push(box(w + 0.0012, 0.0008, d + 0.0012, [0, h + 0.0046, 0]));

    // — porte double
    const door = { x: -0.026, w: 0.028, h: 0.044, y0: 0.0046 };
    const fz = hd + 0.0011;
    paint.push(box(0.0022, door.h + 0.0022, 0.0022, [door.x - door.w / 2 - 0.0011, door.y0 + (door.h + 0.0022) / 2, fz]));
    paint.push(box(0.0022, door.h + 0.0022, 0.0022, [door.x + door.w / 2 + 0.0011, door.y0 + (door.h + 0.0022) / 2, fz]));
    paint.push(box(door.w + 0.0044, 0.0022, 0.0022, [door.x, door.y0 + door.h + 0.0011, fz]));
    concrete.push(box(door.w + 0.012, 0.0028, 0.0034, [door.x, door.y0 + door.h + 0.0036, hd + 0.0017]));
    concrete.push(box(door.w + 0.011, 0.0036, 0.0095, [door.x, 0.0018, hd + 0.0048]));
    concrete.push(box(door.w + 0.004, 0.0012, 0.004, [door.x, door.y0 - 0.0006 + 0.0006, hd + 0.0014]));
    const doorPlane = new THREE.PlaneGeometry(door.w, door.h);
    doorPlane.translate(door.x, door.y0 + door.h / 2, hd + 0.0006);

    // — fenêtre de façade
    const win = { x: 0.034, w: 0.026, h: 0.022, yc: 0.035 };
    paint.push(box(0.0022, win.h + 0.0044, 0.0022, [win.x - win.w / 2 - 0.0011, win.yc, fz]));
    paint.push(box(0.0022, win.h + 0.0044, 0.0022, [win.x + win.w / 2 + 0.0011, win.yc, fz]));
    paint.push(box(win.w, 0.0022, 0.0022, [win.x, win.yc + win.h / 2 + 0.0011, fz]));
    paint.push(box(win.w, 0.0022, 0.0022, [win.x, win.yc - win.h / 2 - 0.0011, fz]));
    concrete.push(box(win.w + 0.0085, 0.002, 0.0062, [win.x, win.yc - win.h / 2 - 0.0032, hd + 0.0031]));
    const winPlane = new THREE.PlaneGeometry(win.w, win.h);
    winPlane.translate(win.x, win.yc, hd + 0.0006);

    // — petite fenêtre sur le pignon droit
    const sw = { z: -0.008, w: 0.016, h: 0.02, yc: 0.034 };
    paint.push(box(0.0022, sw.h + 0.0044, 0.0022, [hw + 0.0011, sw.yc, sw.z - sw.w / 2 - 0.0011]));
    paint.push(box(0.0022, sw.h + 0.0044, 0.0022, [hw + 0.0011, sw.yc, sw.z + sw.w / 2 + 0.0011]));
    paint.push(box(0.0022, 0.0022, sw.w, [hw + 0.0011, sw.yc + sw.h / 2 + 0.0011, sw.z]));
    paint.push(box(0.0022, 0.0022, sw.w, [hw + 0.0011, sw.yc - sw.h / 2 - 0.0011, sw.z]));
    concrete.push(box(0.0062, 0.002, sw.w + 0.0075, [hw + 0.0031, sw.yc - sw.h / 2 - 0.0032, sw.z]));
    const sidePlane = new THREE.PlaneGeometry(sw.w, sw.h);
    sidePlane.rotateY(Math.PI / 2);
    sidePlane.translate(hw + 0.0006, sw.yc, sw.z);

    // — porte de service au dos (même vert patiné)
    const back = { x: 0.024, w: 0.017, h: 0.034, y0: 0.0046 };
    paint.push(box(0.0022, back.h + 0.0022, 0.0022, [back.x - back.w / 2 - 0.0011, back.y0 + (back.h + 0.0022) / 2, -hd - 0.0011]));
    paint.push(box(0.0022, back.h + 0.0022, 0.0022, [back.x + back.w / 2 + 0.0011, back.y0 + (back.h + 0.0022) / 2, -hd - 0.0011]));
    paint.push(box(back.w + 0.0044, 0.0022, 0.0022, [back.x, back.y0 + back.h + 0.0011, -hd - 0.0011]));
    concrete.push(box(back.w + 0.01, 0.0034, 0.0075, [back.x, 0.0017, -hd - 0.0039]));
    dark.push(box(0.0075, 0.0048, 0.0006, [back.x - 0.025, 0.04, -hd - 0.0003]));
    const backPlane = new THREE.PlaneGeometry(back.w, back.h);
    backPlane.rotateY(Math.PI);
    backPlane.translate(back.x, back.y0 + back.h / 2, -hd - 0.0006);

    // — grille de ventilation sur le pignon gauche
    dark.push(box(0.001, 0.022, 0.02, [-hw - 0.0005, 0.036, 0.004]));
    for (let k = 0; k < 5; k++) metal.push(box(0.0022, 0.0011, 0.019, [-hw - 0.0012, 0.0272 + k * 0.0042, 0.004], { rot: [0, 0, -0.35] }));

    // — coffret de comptage + goulotte
    metal.push(box(0.009, 0.0125, 0.0032, [0.0046, 0.033, hd + 0.0016]));
    dark.push(box(0.0058, 0.0042, 0.0006, [0.0046, 0.0345, hd + 0.0033]));
    dark.push(cyl(0.0009, 0.0009, 0.0262, [0.0046, 0.0138, hd + 0.0016], 6));

    // — descente d'eau pluviale
    metal.push(cyl(0.0013, 0.0013, h, [-hw + 0.0016, h / 2, hd + 0.0018], 8));
    metal.push(box(0.0034, 0.0018, 0.0026, [-hw + 0.0016, 0.0009, hd + 0.0024]));

    // — équipements de toiture
    const ry = h + 0.0050;
    metal.push(box(0.022, 0.012, 0.017, [-0.03, ry + 0.006, -0.012]));
    dark.push(cyl(0.0058, 0.0058, 0.0007, [-0.03, ry + 0.0123, -0.012], 20));
    metal.push(box(0.0034, 0.001, 0.0034, [-0.037, ry + 0.0005, -0.003]));
    for (const [px, pz] of [
      [0.034, -0.017],
      [0.047, -0.012],
    ] as [number, number][]) {
      metal.push(cyl(0.0024, 0.0024, 0.0135, [px, ry + 0.00675, pz], 10));
      metal.push(cyl(0.0034, 0.0027, 0.0013, [px, ry + 0.0142, pz], 10));
    }
    dark.push(cyl(0.0006, 0.0006, 0.034, [-0.006, ry + 0.017, 0.014], 6));
    dark.push(box(0.016, 0.0005, 0.0005, [-0.006, ry + 0.0275, 0.014]));
    dark.push(box(0.011, 0.0005, 0.0005, [-0.006, ry + 0.0225, 0.014]));
    ceramic.push(new THREE.SphereGeometry(0.0013, 8, 6).translate(-0.006, ry + 0.034, 0.014));

    // — poste de transformation
    const tx = TRANSFO.x - BUILD.x;
    const tz = TRANSFO.z - BUILD.z;
    const tb = 0.0032;
    concrete.push(box(TRANSFO.w, tb, TRANSFO.d, [tx, tb / 2, tz]));
    steel.push(box(0.034, 0.02, 0.0215, [tx, tb + 0.01, tz]));
    steel.push(box(0.0364, 0.0018, 0.0236, [tx, tb + 0.0209, tz]));
    for (let k = -5; k <= 5; k++) {
      steel.push(box(0.0012, 0.0166, 0.0058, [tx + k * 0.0029, tb + 0.0105, tz + 0.0107 + 0.0029]));
      steel.push(box(0.0012, 0.0166, 0.0058, [tx + k * 0.0029, tb + 0.0105, tz - 0.0107 - 0.0029]));
    }
    for (const bx of [-0.0092, 0, 0.0092]) {
      ceramic.push(cyl(0.0016, 0.002, 0.0086, [tx + bx, tb + 0.0218 + 0.0043, tz], 10));
      dark.push(cyl(0.0021, 0.0021, 0.0012, [tx + bx, tb + 0.0218 + 0.0092, tz], 10));
    }
    metal.push(box(0.0075, 0.0048, 0.0004, [tx + 0.007, tb + 0.0112, tz + 0.0109 + 0.0058 + 0.0002]));

    const stuccoGeo = worldUV(merge(stucco), 1 / 0.075);
    const concreteGeo = merge(concrete);
    const paintGeo = merge(paint);
    const metalGeo = merge(metal);
    const darkGeo = merge(dark);
    const ceramicGeo = merge(ceramic);
    const steelGeo = merge(steel);

    const stuccoTex = makeStucco();
    const concreteTex = makeConcrete();
    concreteTex.repeat.set(1 / 0.06, 1 / 0.06);
    const doorTex = makeSash({ w: 256, h: 408, cols: 4, rows: 4, gy0: 0.04, gy1: 0.66, seam: true, seed: 17 });
    const winTex = makeSash({ w: 256, h: 218, cols: 3, rows: 3, gy0: 0.07, gy1: 0.93, seed: 23 });
    const sideTex = makeSash({ w: 160, h: 200, cols: 2, rows: 3, gy0: 0.07, gy1: 0.93, seed: 29 });
    const backTex = makeSash({ w: 160, h: 330, cols: 2, rows: 2, gy0: 0.05, gy1: 0.42, seed: 31 });

    const mats = {
      stucco: new THREE.MeshStandardMaterial({ map: stuccoTex, color: "#c4baa9", roughness: 0.96, envMapIntensity: 0.35 }),
      concrete: new THREE.MeshStandardMaterial({ map: concreteTex, color: "#aaa59b", roughness: 0.95, envMapIntensity: 0.4 }),
      paint: new THREE.MeshStandardMaterial({ color: "#35604f", roughness: 0.55, metalness: 0.04, envMapIntensity: 0.8 }),
      metal: new THREE.MeshStandardMaterial({ color: "#b4bac2", metalness: 0.85, roughness: 0.42, envMapIntensity: 1.3 }),
      dark: new THREE.MeshStandardMaterial({ color: "#1d1d21", roughness: 0.78, envMapIntensity: 0.5 }),
      ceramic: new THREE.MeshStandardMaterial({ color: "#7d5b45", roughness: 0.25, envMapIntensity: 1.1 }),
      steel: new THREE.MeshStandardMaterial({ color: "#6d7b86", metalness: 0.5, roughness: 0.5, envMapIntensity: 0.9 }),
      door: new THREE.MeshStandardMaterial({ map: doorTex, color: "#d2d2d2", roughness: 0.5, envMapIntensity: 0.8 }),
      win: new THREE.MeshStandardMaterial({ map: winTex, color: "#d2d2d2", roughness: 0.5, envMapIntensity: 0.8 }),
      side: new THREE.MeshStandardMaterial({ map: sideTex, color: "#d2d2d2", roughness: 0.5, envMapIntensity: 0.8 }),
      back: new THREE.MeshStandardMaterial({ map: backTex, color: "#d2d2d2", roughness: 0.5, envMapIntensity: 0.8 }),
    };
    return { geo: { stuccoGeo, concreteGeo, paintGeo, metalGeo, darkGeo, ceramicGeo, steelGeo, doorPlane, winPlane, sidePlane, backPlane }, mats, stuccoTex, concreteTex, doorTex, winTex, sideTex, backTex };
  });

  const { geo: g, mats: m } = a;
  return (
    <group position={[BUILD.x, groundY(BUILD.x, BUILD.z), BUILD.z]}>
      <mesh geometry={g.stuccoGeo} material={m.stucco} castShadow receiveShadow />
      <mesh geometry={g.concreteGeo} material={m.concrete} castShadow receiveShadow />
      <mesh geometry={g.paintGeo} material={m.paint} castShadow receiveShadow />
      <mesh geometry={g.metalGeo} material={m.metal} castShadow receiveShadow />
      <mesh geometry={g.darkGeo} material={m.dark} castShadow receiveShadow />
      <mesh geometry={g.ceramicGeo} material={m.ceramic} castShadow receiveShadow />
      <mesh geometry={g.steelGeo} material={m.steel} castShadow receiveShadow />
      <mesh geometry={g.doorPlane} material={m.door} receiveShadow />
      <mesh geometry={g.winPlane} material={m.win} receiveShadow />
      <mesh geometry={g.sidePlane} material={m.side} receiveShadow />
      <mesh geometry={g.backPlane} material={m.back} receiveShadow />
    </group>
  );
}

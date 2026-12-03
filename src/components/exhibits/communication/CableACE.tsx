"use client";

/**
 * Câble sous-marin ACE (2012) — tronçon d'exposition grossi, ≈ 40 cm, en coupe, avec une bobine de câble derrière.
 * Couches (de l'extérieur vers le centre) : gaine de polyéthylène noire, armure de 24 fils d'acier en hélice,
 * gaine interne, tube de cuivre, gel, bloc central et fibres optiques (très légère lueur chaude).
 * La moitié gauche du tronçon est « effeuillée » : chaque couche s'arrête un peu plus loin que la précédente ;
 * l'extrémité droite est une coupe franche qui montre toutes les couches à plat.
 * Repère : origine = centre du socle, +Y vers le haut ; le câble est couché le long de X.
 */
import * as THREE from "three";
import type { ExhibitProps } from "../types";
import { useQuality } from "@/lib/quality";
import { useAssets } from "./kit/assets";
import type { Disposable } from "./kit/canvas";
import {
  boxProjectUV,
  buildLathe,
  discProfile,
  extrudeShape,
  mergeGeos,
  ringProfile,
  tubeGeometry,
} from "./kit/geometry";
import { hash1, mulberry32 } from "./kit/noise";
import { useOak } from "./kit/oak";
import { radialGlowTexture, striationTextures } from "./kit/textures";

/* ───────────── Rayons des couches (m) : grossissement ≈ ×2 d'un câble réel ───────────── */
const R_SH_O = 0.046; // gaine extérieure
const R_SH_I = 0.0412;
const R_ARM_ORBIT = 0.0365; // orbite des fils d'armure
const R_WIRE = 0.0047; // rayon d'un fil
const N_WIRE = 24;
const R_IN_O = 0.0318; // gaine interne
const R_IN_I = 0.028;
const R_CU_O = 0.028; // tube de cuivre
const R_CU_I = 0.0215;
const R_GEL_O = 0.0215; // gel
const R_BLK = 0.0115; // bloc central
const LAY = 0.3; // pas de l'hélice d'armure

/* ───────────── Plan axial (m, le long du câble) ───────────── */
const Y_FACE = 0.2; // coupe franche
const Y_SH_END = -0.015; // fin de la gaine extérieure
const Y_ARM_END = -0.095; // fin de l'armure
const Y_IN_END = -0.118; // fin de la gaine interne
const Y_CU_END = -0.148; // fin du tube de cuivre
const Y_GEL_END = -0.168; // fin du gel
const Y_BLK_END = -0.183; // fin du bloc central

/* ───────────── Implantation ───────────── */
const CABLE_Z = 0.15;
const CABLE_Y = 0.054; // axe du câble au-dessus du socle
const CRADLES_X = [0.15, 0.03];
const COIL = { x: -0.03, z: -0.055, base: 0.158, tube: 0.0125, rings: [0.0735, 0.0985, 0.1235], segs: [30, 38, 46], layers: 4, baseH: 0.01 };

const FIBER_TINTS = ["#ece0b8", "#e9c98e", "#d9dfcb", "#c6d0d9", "#e6b9a0", "#f4eee2", "#e1d2a4", "#cfd6c2", "#ecc7a0", "#d6d8e0", "#efdcb4", "#e3c3a8"];

function helixWire(): THREE.BufferGeometry {
  const n = 5;
  const y0 = Y_ARM_END;
  const y1 = -0.004;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const a = (2 * Math.PI * (y - y0)) / LAY;
    pts.push(new THREE.Vector3(R_ARM_ORBIT * Math.cos(a), y, R_ARM_ORBIT * Math.sin(a)));
  }
  return tubeGeometry(pts, R_WIRE, 8, true);
}

/** Fibres libres au bout du bloc : 12 brins qui s'écartent et retombent légèrement. */
function looseFibers() {
  const rnd = mulberry32(7);
  const tubes: THREE.BufferGeometry[] = [];
  const tips: THREE.Vector3[] = [];
  for (let i = 0; i < 12; i++) {
    const inner = i < 6;
    const rho = inner ? 0.0058 : 0.0088;
    const ang = (inner ? 0 : Math.PI / 6) + (i % 6) * (Math.PI / 3);
    const spread = 1.5 + rnd() * 0.9;
    const droop = 0.002 + rnd() * 0.006;
    const len = 0.021 + rnd() * 0.005;
    const p = (t: number) => {
      const r = rho * (1 + (spread - 1) * t * t);
      return new THREE.Vector3(r * Math.cos(ang) + droop * t * t, Y_BLK_END + 0.002 - len * t, r * Math.sin(ang));
    };
    const path = [0, 0.25, 0.5, 0.75, 1].map(p);
    tubes.push(tubeGeometry(path, 0.0007, 5, true));
    tips.push(path[path.length - 1]);
  }
  const g = mergeGeos(tubes);
  tubes.forEach((t) => t.dispose());
  return { geo: g, tips };
}

/** Berceau en chêne : bloc évasé, creusé d'une encoche circulaire qui épouse la gaine. */
function cradleGeometry(): THREE.BufferGeometry {
  const rn = R_SH_O + 0.0015;
  const yAxis = CABLE_Y - R_SH_O + rn; // centre de l'encoche (fond à 8 mm du socle)
  const BV = 0.0022;
  const H = yAxis + 0.012;
  const zi = Math.sqrt(rn * rn - 0.012 * 0.012);
  const th = Math.atan2(0.012, zi);
  const sh = new THREE.Shape();
  sh.moveTo(-0.044, BV);
  sh.lineTo(0.044, BV);
  sh.lineTo(0.054, H);
  sh.lineTo(zi, H);
  sh.absarc(0, yAxis, rn, th, -(Math.PI + th), true);
  sh.lineTo(-0.054, H);
  sh.lineTo(-0.044, BV);
  const g = extrudeShape(sh, 0.03, BV, 1, 14);
  g.rotateY(-Math.PI / 2);
  g.translate(0.015, 0, 0);
  return g;
}

function makeAssets(q: number, oak: { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture } | null) {
  const dispose: Disposable[] = [];
  const keep = <T extends Disposable>(x: T): T => {
    dispose.push(x);
    return x;
  };
  const k = (list: Array<Disposable | undefined | null>) => list.forEach((x) => keep(x ?? null));

  /* textures de stries (gaine extrudée, fils d'acier, cuivre étiré) */
  const striaPE = striationTextures({ seed: 3, strength: 1.3, lines: 72, roughBase: 0.6, roughVar: 0.05, repeat: [4, 9] }, q);
  const striaSteel = striationTextures({ seed: 5, strength: 2.6, lines: 40, roughBase: 0.4, roughVar: 0.1, repeat: [2, 20] }, q);
  const striaCu = striationTextures({ seed: 9, strength: 2.0, lines: 64, roughBase: 0.34, roughVar: 0.08, repeat: [3, 10] }, q);
  const striaCoil = striationTextures({ seed: 13, strength: 1.3, lines: 72, roughBase: 0.6, roughVar: 0.05, repeat: [3, 5] }, q);
  [striaPE, striaSteel, striaCu, striaCoil].forEach((s) => k([s?.normal, s?.rough]));

  const mats = {
    pe: keep(
      new THREE.MeshPhysicalMaterial({
        color: "#0d0d11",
        roughness: 1,
        roughnessMap: striaPE?.rough ?? null,
        normalMap: striaPE?.normal ?? null,
        normalScale: new THREE.Vector2(0.3, 0.3),
        clearcoat: 0.1,
        clearcoatRoughness: 0.55,
        envMapIntensity: 0.8,
      }),
    ),
    peCoil: keep(
      new THREE.MeshPhysicalMaterial({
        color: "#0e0e12",
        roughness: 1,
        roughnessMap: striaCoil?.rough ?? null,
        normalMap: striaCoil?.normal ?? null,
        normalScale: new THREE.Vector2(0.3, 0.3),
        clearcoat: 0.12,
        clearcoatRoughness: 0.5,
        envMapIntensity: 0.8,
      }),
    ),
    inner: keep(new THREE.MeshStandardMaterial({ color: "#222227", roughness: 0.62 })),
    filler: keep(new THREE.MeshStandardMaterial({ color: "#101013", roughness: 0.9 })),
    steel: keep(
      new THREE.MeshStandardMaterial({
        color: "#9ea3ab",
        metalness: 1,
        roughness: 1,
        roughnessMap: striaSteel?.rough ?? null,
        normalMap: striaSteel?.normal ?? null,
        normalScale: new THREE.Vector2(0.5, 0.5),
        envMapIntensity: 0.9,
      }),
    ),
    copper: keep(
      new THREE.MeshStandardMaterial({
        color: "#c0763f",
        metalness: 1,
        roughness: 1,
        roughnessMap: striaCu?.rough ?? null,
        normalMap: striaCu?.normal ?? null,
        normalScale: new THREE.Vector2(0.45, 0.45),
        envMapIntensity: 1.05,
      }),
    ),
    gel: keep(
      new THREE.MeshPhysicalMaterial({
        color: "#d8c186",
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        emissive: new THREE.Color("#a8741f"),
        emissiveIntensity: 0.3,
      }),
    ),
    block: keep(new THREE.MeshStandardMaterial({ color: "#d3cab6", roughness: 0.42 })),
    fiber: keep(new THREE.MeshStandardMaterial({ color: "#efe6d0", roughness: 0.3, emissive: new THREE.Color("#ffc98a"), emissiveIntensity: 0.5 })),
    fiberFace: keep(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3, emissive: new THREE.Color("#ffc98a"), emissiveIntensity: 0.55 })),
    tip: keep(new THREE.MeshStandardMaterial({ color: "#fff1d6", roughness: 0.3, emissive: new THREE.Color("#ffd49a"), emissiveIntensity: 1.5 })),
    brass: keep(new THREE.MeshStandardMaterial({ color: "#a28850", metalness: 1, roughness: 0.46, envMapIntensity: 0.95 })),
    wood: keep(
      new THREE.MeshStandardMaterial({
        map: oak?.map ?? null,
        normalMap: oak?.normal ?? null,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughnessMap: oak?.rough ?? null,
        roughness: 1,
        color: oak ? "#ad9c88" : "#7a5632",
        envMapIntensity: 0.4,
      }),
    ),
  };

  /* halo chaud très discret autour des brins libres */
  const glowTex = keep(radialGlowTexture([[0, "rgba(255,214,150,0.55)"], [0.4, "rgba(255,190,110,0.16)"], [1, "rgba(255,170,90,0)"]], 128));
  const glow = glowTex
    ? keep(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 }))
    : null;

  /* couches du câble (axe = +Y local) */
  const sheath = keep(buildLathe(ringProfile(R_SH_I, R_SH_O, Y_SH_END, Y_FACE, { bBot: 0.0016, bTop: 0.0005, bInBot: 0.0007, bInTop: 0.0003, steps: 2 }), 40));
  const inner = keep(buildLathe(ringProfile(R_IN_I, R_IN_O, Y_IN_END, Y_FACE, { b: 0.0004, steps: 1 }), 36));
  const copper = keep(buildLathe(ringProfile(R_CU_I, R_CU_O, Y_CU_END, Y_FACE, { b: 0.0005, steps: 1 }), 36));
  const gel = keep(buildLathe(ringProfile(R_BLK, R_GEL_O, Y_GEL_END, Y_FACE, { b: 0.0006, steps: 1 }), 36));
  const block = keep(buildLathe(discProfile(R_BLK, Y_BLK_END, Y_FACE, { b: 0.0005, steps: 1 }), 32));
  const fillerFace = keep(new THREE.RingGeometry(R_IN_O, R_SH_I + 0.0002, 40, 1).rotateX(-Math.PI / 2).translate(0, Y_FACE - 0.0002, 0));
  const collar = keep(buildLathe(ringProfile(R_SH_O - 0.0002, R_SH_O + 0.0019, 0, 0.0155, { b: 0.0006, steps: 1 }), 32));

  /* fils d'armure en hélice (instances) */
  const wireGeo = keep(helixWire());
  const wires = new THREE.InstancedMesh(wireGeo, mats.steel, N_WIRE);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N_WIRE; i++) wires.setMatrixAt(i, m4.makeRotationY((i / N_WIRE) * Math.PI * 2));
  wires.instanceMatrix.needsUpdate = true;
  wires.castShadow = true;
  wires.frustumCulled = false;
  keep(wires);

  /* bouts des fils sur la coupe franche */
  const wireDisc = keep(new THREE.CircleGeometry(R_WIRE, 14).rotateX(-Math.PI / 2));
  const wireEnds = new THREE.InstancedMesh(wireDisc, mats.steel, N_WIRE);
  for (let i = 0; i < N_WIRE; i++) {
    const a = (i / N_WIRE) * Math.PI * 2;
    wireEnds.setMatrixAt(i, m4.makeTranslation(R_ARM_ORBIT * Math.cos(a), Y_FACE + 0.0004, R_ARM_ORBIT * Math.sin(a)));
  }
  wireEnds.instanceMatrix.needsUpdate = true;
  wireEnds.frustumCulled = false;
  keep(wireEnds);

  /* fibres sur la coupe : 12 points + un brin central en acier */
  const fiberDisc = keep(new THREE.CircleGeometry(0.0017, 10).rotateX(-Math.PI / 2));
  const fiberEnds = new THREE.InstancedMesh(fiberDisc, mats.fiberFace, 13);
  const col = new THREE.Color();
  for (let i = 0; i < 12; i++) {
    const inner6 = i < 6;
    const rho = inner6 ? 0.0058 : 0.0088;
    const ang = (inner6 ? 0 : Math.PI / 6) + (i % 6) * (Math.PI / 3);
    fiberEnds.setMatrixAt(i, m4.makeTranslation(rho * Math.cos(ang), Y_FACE + 0.0003, rho * Math.sin(ang)));
    fiberEnds.setColorAt(i, col.set(FIBER_TINTS[i]));
  }
  fiberEnds.setMatrixAt(12, m4.compose(new THREE.Vector3(0, Y_FACE + 0.0003, 0), new THREE.Quaternion(), new THREE.Vector3(1.5, 1, 1.5)));
  fiberEnds.setColorAt(12, col.set("#8a8d94"));
  fiberEnds.instanceMatrix.needsUpdate = true;
  if (fiberEnds.instanceColor) fiberEnds.instanceColor.needsUpdate = true;
  fiberEnds.frustumCulled = false;
  keep(fiberEnds);

  /* brins libres et leurs pointes lumineuses */
  const loose = looseFibers();
  keep(loose.geo);
  const tipGeo = keep(new THREE.SphereGeometry(0.0012, 5, 3));
  const tips = new THREE.InstancedMesh(tipGeo, mats.tip, loose.tips.length);
  loose.tips.forEach((t, i) => tips.setMatrixAt(i, m4.makeTranslation(t.x, t.y, t.z)));
  tips.instanceMatrix.needsUpdate = true;
  tips.frustumCulled = false;
  keep(tips);

  /* berceaux et socle de la bobine */
  const cradle = keep(cradleGeometry());
  const coilBase = keep(boxProjectUV(buildLathe(discProfile(COIL.base, 0, COIL.baseH, { b: 0.0018, steps: 2 }), 48), 1));

  /* bobine : tores empilés (un InstancedMesh par rayon) */
  const coils: THREE.InstancedMesh[] = COIL.rings.map((R, ri) => {
    const g = new THREE.TorusGeometry(R, COIL.tube, 5, COIL.segs[ri]);
    g.rotateX(Math.PI / 2);
    // u/v échangés : les stries suivent la longueur du câble
    const uv = g.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
    keep(g);
    const mesh = new THREE.InstancedMesh(g, mats.peCoil, COIL.layers);
    const qn = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (let l = 0; l < COIL.layers; l++) {
      const jitter = (hash1(ri * 7 + l, 4) - 0.5) * 0.0007;
      e.set((hash1(ri * 5 + l, 9) - 0.5) * 0.012, hash1(ri + l * 3, 2) * 6.28, (hash1(ri * 3 + l, 6) - 0.5) * 0.012);
      qn.setFromEuler(e);
      mesh.setMatrixAt(l, m4.compose(new THREE.Vector3(jitter, COIL.baseH + COIL.tube + l * 2 * COIL.tube, -jitter), qn, new THREE.Vector3(1, 1, 1)));
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return keep(mesh);
  });

  return {
    value: { sheath, inner, copper, gel, block, fillerFace, collar, wires, wireEnds, fiberEnds, looseGeo: loose.geo, tips, cradle, coilBase, coils, glow, mats },
    dispose,
  };
}

export default function CableACE(_props: ExhibitProps) {
  const { tier } = useQuality();
  const q = tier === "low" ? 0.6 : 1;
  const oak = useOak(q);
  const A = useAssets(() => makeAssets(q, oak), [q, oak]);

  return (
    <group>
      {/* tronçon couché le long de X : l'axe local +Y du groupe devient +X */}
      <group position={[0, CABLE_Y, CABLE_Z]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh geometry={A.sheath} material={A.mats.pe} castShadow />
        <mesh geometry={A.inner} material={A.mats.inner} castShadow />
        <mesh geometry={A.fillerFace} material={A.mats.filler} />
        <mesh geometry={A.copper} material={A.mats.copper} castShadow />
        <mesh geometry={A.gel} material={A.mats.gel} castShadow />
        <mesh geometry={A.block} material={A.mats.block} castShadow />
        <primitive object={A.wires} />
        <primitive object={A.wireEnds} />
        <primitive object={A.fiberEnds} />
        <mesh geometry={A.looseGeo} material={A.mats.fiber} />
        <primitive object={A.tips} />
        {A.glow && <sprite material={A.glow} position={[0.002, -0.197, 0]} scale={[0.07, 0.07, 1]} />}
        <mesh geometry={A.collar} material={A.mats.brass} position={[0, 0.092, 0]} castShadow />
        <mesh geometry={A.collar} material={A.mats.brass} position={[0, -0.004, 0]} castShadow />
      </group>
      {CRADLES_X.map((x) => (
        <mesh key={x} geometry={A.cradle} material={A.mats.wood} position={[x, 0, CABLE_Z]} castShadow receiveShadow />
      ))}

      {/* bobine de câble : tores empilés sur un socle de chêne (sert aussi d'icône dans le plan du musée) */}
      <group position={[COIL.x, 0, COIL.z]}>
        <mesh geometry={A.coilBase} material={A.mats.wood} castShadow receiveShadow />
        {A.coils.map((c, i) => (
          <primitive key={i} object={c} />
        ))}
      </group>
    </group>
  );
}

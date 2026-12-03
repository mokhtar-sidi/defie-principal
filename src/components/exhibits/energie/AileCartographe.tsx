"use client";

/**
 * « Aile Cartographe » (2042) — OBJET IMAGINÉ : drone solaire à aile volante qui relevait les terres après la crue.
 * Aile en flèche aux cellules bleu nuit, nacelle caméra à objectif irisé, hélice pousseuse, ailerons discrets ;
 * suspendu à une tige de laiton au-dessus d'une plaque de verre gravée de courbes de niveau (côte, zone inondée, pistes).
 * Envergure de la maquette ≈ 1,4 m. Origine = centre de la base ; y = 0 = dessus du socle ; 1 unité = 1 m.
 */
import * as THREE from "three";
import type { ExhibitProps } from "../types";
import { DebugStats } from "./shared/DebugStats";
import { merge, xf } from "./shared/geo";
import { useAsset } from "./shared/tex";
import { makeBrass, makeWeave } from "./shared/wingTex";
import { buildWing, buildWinglet } from "./cartographe/wing";
import {
  PLATE,
  buildFoot,
  buildJoint,
  buildMotor,
  buildPlate,
  buildPod,
  buildProp,
  buildRod,
  buildScrew,
  buildStandoff,
  buildTopDetails,
} from "./cartographe/parts";
import { makeLensTex, makeMap, makeTopSkin, makeUnderSkin } from "./cartographe/textures";

const D2R = Math.PI / 180;
/** Attitude de l'aéronef : lacet, tangage (nez légèrement piqué), roulis (aile droite basse) : l'extrados se présente au visiteur. */
const POSE = new THREE.Euler(3.5 * D2R, -24 * D2R, -7 * D2R, "YXZ");
/** Point d'accroche sous la nacelle (repère de l'aéronef) : la tige reste verticale dans le repère du monde. */
const ATT = new THREE.Vector3(0, -0.0595, 0.012);
const BALL_H = 0.29;
const ROD_R = 0.0045;
const ATT_W = ATT.clone().applyEuler(POSE);
const AC_POS: [number, number, number] = [-ATT_W.x, BALL_H - ATT_W.y, -ATT_W.z];

function build() {
  const top = makeTopSkin();
  const under = makeUnderSkin();
  const lensTex = makeLensTex();
  const mapTex = makeMap();
  const weave = makeWeave();
  weave.repeat.set(3, 6);
  const { brass, brushed } = makeBrass();

  const wing = buildWing();
  const wingletR = buildWinglet(1);
  const wingletL = buildWinglet(-1);
  const { pod, barrel, glass } = buildPod();
  const { can, spinner } = buildMotor();
  const prop = buildProp();
  const { fin, puck } = buildTopDetails();
  const foot = buildFoot(ROD_R);
  const rod = buildRod(0.05, BALL_H, ROD_R);
  const joint = buildJoint();
  const plate = buildPlate();

  const ring = 0.545;
  const standoffs: THREE.BufferGeometry[] = [];
  const screws: THREE.BufferGeometry[] = [];
  const so = buildStandoff(PLATE.y);
  const sc = buildScrew();
  for (let k = 0; k < 4; k++) {
    const a = (45 + 90 * k) * D2R;
    const x = Math.sin(a) * ring;
    const z = Math.cos(a) * ring;
    standoffs.push(xf(so.clone(), [x, 0, z]));
    screws.push(xf(sc.clone(), [x, PLATE.y + PLATE.h, z]));
  }

  const topMat = new THREE.MeshPhysicalMaterial({
    map: top.map,
    bumpMap: top.bump,
    bumpScale: 1.6,
    color: "#c9ced7",
    roughness: 0.46,
    metalness: 0.02,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
    specularIntensity: 0.6,
    envMapIntensity: 0.6,
  });
  const underMat = new THREE.MeshStandardMaterial({ map: under, color: "#d2d6dc", roughness: 0.55, envMapIntensity: 0.45 });
  const filmMat = new THREE.MeshStandardMaterial({ color: "#d3d6dc", roughness: 0.5, envMapIntensity: 0.5 });
  const anod = new THREE.MeshPhysicalMaterial({ color: "#2e3139", metalness: 0.8, roughness: 0.36, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 1.1 });
  const black = new THREE.MeshStandardMaterial({ color: "#14161a", metalness: 0.5, roughness: 0.4, envMapIntensity: 0.8 });
  const lensMat = new THREE.MeshPhysicalMaterial({
    map: lensTex,
    metalness: 0.1,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    iridescence: 1,
    iridescenceIOR: 1.7,
    iridescenceThicknessRange: [220, 540],
    envMapIntensity: 2.4,
  });
  const carbon = new THREE.MeshPhysicalMaterial({
    map: weave,
    color: "#a9aab0",
    roughness: 0.42,
    metalness: 0.12,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#cfe0e8",
    transparent: true,
    opacity: 0.14,
    roughness: 0.05,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    specularIntensity: 1,
    envMapIntensity: 1.3,
    depthWrite: false,
  });
  const mapMat = new THREE.MeshStandardMaterial({
    map: mapTex.map,
    alphaMap: mapTex.alpha,
    transparent: true,
    depthWrite: false,
    roughness: 0.6,
    metalness: 0,
    envMapIntensity: 0.5,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: mapTex.map,
    emissiveIntensity: 0.14,
  });

  return {
    top,
    under,
    lensTex,
    mapTex,
    weave,
    brass,
    brushed,
    wing,
    wingletR,
    wingletL,
    pod,
    barrel,
    glass,
    can,
    spinner,
    prop,
    fin,
    puck,
    foot,
    rod,
    ball: joint.ball,
    cup: joint.cup,
    plate,
    standoffs: merge(standoffs),
    screws: merge(screws),
    topMat,
    underMat,
    filmMat,
    anod,
    black,
    lensMat,
    carbon,
    glassMat,
    mapMat,
  };
}

export default function AileCartographe({ explode = 0 }: ExhibitProps) {
  const a = useAsset(build);
  return (
    <DebugStats label="cartographe">
      {/* support, plaque et carte (repère du monde) */}
      <mesh geometry={a.foot} material={a.brass} castShadow receiveShadow />
      <mesh geometry={a.rod} material={a.brass} castShadow />
      <mesh geometry={a.standoffs} material={a.brass} castShadow receiveShadow />
      <mesh geometry={a.screws} material={a.brass} receiveShadow />
      <group position={[0, PLATE.y, 0]}>
        <mesh geometry={a.plate.glass} material={a.glassMat} receiveShadow renderOrder={2} />
        <mesh geometry={a.plate.map} material={a.mapMat} receiveShadow renderOrder={3} />
        <mesh geometry={a.plate.bezel} material={a.brass} castShadow receiveShadow />
        <mesh geometry={a.plate.grommet} material={a.brass} receiveShadow />
      </group>

      {/* aéronef */}
      <group position={AC_POS} rotation={POSE}>
        <mesh geometry={a.wing} material={[a.topMat, a.underMat, a.filmMat]} castShadow receiveShadow />
        <group position={[explode * 0.05, explode * 0.02, 0]}>
          <mesh geometry={a.wingletR} material={a.filmMat} castShadow receiveShadow />
        </group>
        <group position={[-explode * 0.05, explode * 0.02, 0]}>
          <mesh geometry={a.wingletL} material={a.filmMat} castShadow receiveShadow />
        </group>
        <group position={[0, -explode * 0.09, explode * 0.02]}>
          <mesh geometry={a.pod} material={a.anod} castShadow receiveShadow />
          <mesh geometry={a.barrel} material={a.black} castShadow />
          <mesh geometry={a.glass} material={a.lensMat} />
        </group>
        <group position={[0, 0, -explode * 0.08]}>
          <mesh geometry={a.can} material={a.anod} castShadow receiveShadow />
          <mesh geometry={a.spinner} material={a.anod} castShadow />
          <mesh geometry={a.prop} material={a.carbon} castShadow />
        </group>
        <mesh geometry={a.fin} material={a.filmMat} castShadow />
        <mesh geometry={a.puck} material={a.black} castShadow />
        <group position={ATT}>
          <mesh geometry={a.ball} material={a.brass} castShadow />
          <mesh geometry={a.cup} material={a.brass} castShadow />
        </group>
      </group>
    </DebugStats>
  );
}

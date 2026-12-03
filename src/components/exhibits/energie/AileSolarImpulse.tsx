"use client";

/**
 * Section d'aile de Solar Impulse 2 (2016) — pièce documentée.
 * Profil NACA cambré extrudé (ExtrudeGeometry) puis effilé : extrados couvert de cellules bleu nuit, film blanc nervuré,
 * longerons creux en carbone, nervures allégées. Une baie découpée à droite et l'extrémité coupée montrent la structure.
 * Posée sur un berceau de laiton (deux trépieds à patins de feutre). Envergure de la maquette ≈ 1,2 m.
 * Origine = centre de la base ; y = 0 = dessus du socle ; 1 unité = 1 m.
 */
import * as THREE from "three";
import type { ExhibitProps } from "../types";
import { DebugStats } from "./shared/DebugStats";
import { chordSpan, holePath, innerShape, noseShape, stripShape, surf, wedgeShape, wingPart, yFoil, type Foil } from "./shared/airfoil";
import { box, crease, merge, rrShape, slab } from "./shared/geo";
import { useAsset } from "./shared/tex";
import { makeBrushed, makeFelt, makeFilm, makeWeave, makeWingCells } from "./shared/wingTex";

const FOIL: Foil = { m: 0.04, p: 0.4, t: 0.13 };
const HALF = 0.6;
const SPAN = 2 * HALF;
const C0 = 0.46; // corde à l'extrémité gauche (racine)
const TAPER_END = 0.83; // échelle de la corde à l'extrémité coupée (x = +0,6)
const TH = 0.0036; // épaisseur de peau, exagérée pour rester lisible à l'échelle de la maquette
const C_NOSE = 0.1;
const C_TE = 0.8;
const WINDOW_X = 0.17; // l'extrados s'arrête ici : baie découpée jusqu'à l'extrémité droite
const RIBS = [-0.52, -0.39, -0.26, -0.13, 0, 0.13, 0.26, 0.39, 0.52];
const PITCH = (3.5 * Math.PI) / 180;
const H = 0.165; // hauteur du pivot de l'aile au-dessus du socle
const BASE_H = 0.013;
const CELL_TILE = 0.349; // largeur d'un motif de 16 cellules, en m
const RIB_STEP = 0.13;

const sOf = (X: number) => 1 - (1 - TAPER_END) * ((X + HALF) / SPAN);
const TAPER = { s: sOf, zLE: C0 / 2 };

/** Aile (repère local de l'aile) → monde : pivot, tangage (nez levé) et hauteur. */
const cP = Math.cos(PITCH);
const sP = Math.sin(PITCH);
const toWorld = (z: number, y: number): [number, number] => [-y * sP + z * cP, y * cP + z * sP + H];

function sparGeo(cC: number, w: number, hPad: number): THREE.BufferGeometry {
  const cx = cC * C0;
  const yU = yFoil(cC, 1, FOIL) * C0 - TH - hPad;
  const yL = yFoil(cC, -1, FOIL) * C0 + TH + hPad;
  const h = yU - yL;
  const cy = (yU + yL) / 2;
  const outer = rrShape(w, h, Math.min(w, h) * 0.3, cx, cy);
  outer.holes.push(rrShape(w - 0.0072, h - 0.0072, Math.min(w, h) * 0.2, cx, cy));
  return wingPart(outer, -HALF, HALF, TAPER, { C: C0 });
}

/** Passage du longeron dans une nervure (gabarit + jeu). */
function sparHole(cC: number, w: number, hPad: number): THREE.Path {
  const cx = cC * C0;
  const yU = yFoil(cC, 1, FOIL) * C0 - TH - hPad;
  const yL = yFoil(cC, -1, FOIL) * C0 + TH + hPad;
  return rrShape(w + 0.0016, yU - yL + 0.0016, Math.min(w, yU - yL) * 0.3, cx, (yU + yL) / 2);
}

function ribGeo(X: number): THREE.BufferGeometry {
  const sh = innerShape(C_TE, FOIL, C0, TH, 0.0005);
  const interior = (c: number) => (yFoil(c, 1, FOIL) - yFoil(c, -1, FOIL)) * C0 - 2 * TH;
  const mid = (c: number) => ((yFoil(c, 1, FOIL) + yFoil(c, -1, FOIL)) / 2) * C0;
  for (const [c, f] of [
    [0.118, 0.3],
    [0.465, 0.33],
    [0.725, 0.27],
  ] as [number, number][]) {
    sh.holes.push(holePath(c * C0, mid(c), interior(c) * f, 16));
  }
  sh.holes.push(sparHole(0.3, 0.034, 0.0016), sparHole(0.6, 0.022, 0.0016));
  return wingPart(sh, X - 0.002, X + 0.002, TAPER, { C: C0 });
}

/** Trépied de berceau : plaque de laiton qui épouse l'intrados, arche d'allègement, patin de feutre. */
function cradle(Xc: number) {
  const sc = sOf(Xc);
  const cs = chordSpan(16, 0.12, 0.78);
  const low = cs.map((c) => {
    const [px, py] = surf(c, -1, FOIL, C0 * sc, 0);
    const [z, y] = toWorld(C0 / 2 - px, py);
    return { z, y };
  });
  const pad = 0.0034;
  const top = low.map((p) => ({ z: p.z, y: p.y - pad }));
  const zf = top[0].z;
  const za = top[top.length - 1].z;
  const zm = (zf + za) / 2;
  const foot = 0.085;
  const sh = new THREE.Shape();
  sh.moveTo(-(zm + foot), BASE_H);
  sh.lineTo(-(zm - foot), BASE_H);
  // du côté aft vers l'avant en suivant la courbe : (sx = −z)
  for (let i = top.length - 1; i >= 0; i--) sh.lineTo(-top[i].z, top[i].y);
  sh.closePath();
  const yMin = Math.min(...top.map((p) => p.y));
  const hw = (zf - za) * 0.2;
  const hy0 = BASE_H + 0.026;
  const hy1 = yMin - 0.026;
  const hole = rrShape(hw * 2, hy1 - hy0, Math.min(hw, (hy1 - hy0) / 2) * 0.98, -zm, (hy0 + hy1) / 2);
  sh.holes.push(hole);
  const t = 0.012;
  const b = 0.0017;
  const g = new THREE.ExtrudeGeometry(sh, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 6, steps: 1 });
  g.rotateY(Math.PI / 2);
  g.translate(Xc - (t - 2 * b) / 2, 0, 0);

  // patin de feutre le long de l'intrados
  const ps = new THREE.Shape();
  low.forEach((p, i) => (i === 0 ? ps.moveTo(-p.z, p.y + 0.0003) : ps.lineTo(-p.z, p.y + 0.0003)));
  for (let i = top.length - 1; i >= 0; i--) ps.lineTo(-top[i].z, top[i].y + 0.0004);
  ps.closePath();
  const pd = t - 0.004;
  const pg = new THREE.ExtrudeGeometry(ps, { depth: pd, bevelEnabled: false, steps: 1 });
  pg.rotateY(Math.PI / 2);
  pg.translate(Xc - pd / 2, 0, 0);

  // patin de base
  const footG = slab(0.05, foot * 2 + 0.02, BASE_H, 0.01, 0.003);
  footG.translate(Xc, 0, zm);
  return { plate: crease(g, 0.5), pad: pg, foot: footG, zm };
}

function build() {
  const cells = makeWingCells(16, 14, 32, 12);
  const film = makeFilm();
  const weave = makeWeave();
  weave.repeat.set(1 / 0.03, 1 / 0.03);
  const felt = makeFelt();
  const brushed = makeBrushed(0.3, 0.14);

  const cellUV = (X: number, c: number): [number, number] => [X / CELL_TILE, (c - C_NOSE) / (C_TE - C_NOSE)];
  const filmUV = (X: number, c: number): [number, number] => [X / RIB_STEP, c];

  const nose = wingPart(noseShape(C_NOSE, FOIL, C0, TH), -HALF, HALF, TAPER, { C: C0, uv: filmUV });
  const bottom = wingPart(stripShape(-1, C_NOSE, C_TE, FOIL, C0, TH), -HALF, HALF, TAPER, { C: C0, uv: filmUV });
  const top = wingPart(stripShape(1, C_NOSE, C_TE, FOIL, C0, TH), -HALF, WINDOW_X, TAPER, { C: C0, uv: cellUV });
  const wedge = wingPart(wedgeShape(C_TE, FOIL, C0), -HALF, HALF, TAPER, { C: C0, uv: filmUV });
  const spars = merge([sparGeo(0.3, 0.034, 0.0016), sparGeo(0.6, 0.022, 0.0016)]);
  const ribs = merge(RIBS.map(ribGeo));

  const cl = [cradle(-0.3), cradle(0.3)];
  const plates = merge(cl.map((c) => c.plate));
  const pads = merge(cl.map((c) => c.pad));
  const feet = merge([...cl.map((c) => c.foot), box(0.6, 0.0075, 0.0075, [0, 0.0045, cl[0].zm - 0.07])]);

  const carbon = new THREE.MeshPhysicalMaterial({
    map: weave,
    bumpMap: weave,
    bumpScale: 1.2,
    color: "#a2a3a8",
    roughness: 0.4,
    metalness: 0.15,
    clearcoat: 0.7,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.9,
  });
  const cellsMat = new THREE.MeshPhysicalMaterial({
    map: cells.tex,
    color: "#ffffff",
    roughness: 0.5,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
    specularIntensity: 0.6,
    envMapIntensity: 0.65,
  });
  const filmMat = new THREE.MeshStandardMaterial({ map: film, color: "#bcb9b0", roughness: 0.55, envMapIntensity: 0.45 });
  const foamMat = new THREE.MeshStandardMaterial({ color: "#b8ae98", roughness: 0.85, envMapIntensity: 0.35 });
  const ribMat = new THREE.MeshStandardMaterial({ color: "#a39d8c", roughness: 0.8, envMapIntensity: 0.4 });
  const brass = new THREE.MeshPhysicalMaterial({
    color: "#dcbd70",
    metalness: 1,
    roughness: 1,
    roughnessMap: brushed,
    anisotropy: 0.55,
    envMapIntensity: 1.7,
  });
  const feltMat = new THREE.MeshStandardMaterial({ map: felt, color: "#9a9288", roughness: 1, envMapIntensity: 0.2 });
  return { cells, film, weave, felt, brushed, nose, bottom, top, wedge, spars, ribs, plates, pads, feet, carbon, cellsMat, filmMat, foamMat, ribMat, brass, feltMat };
}

export default function AileSolarImpulse({ explode = 0 }: ExhibitProps) {
  const a = useAsset(build);
  return (
    <DebugStats label="solar-impulse">
      <group position={[0, H, 0]} rotation={[-PITCH, 0, 0]}>
        <mesh geometry={a.nose} material={[a.carbon, a.filmMat]} castShadow receiveShadow />
        <mesh geometry={a.bottom} material={[a.carbon, a.filmMat]} castShadow receiveShadow />
        <mesh geometry={a.wedge} material={[a.foamMat, a.filmMat]} castShadow receiveShadow />
        <mesh geometry={a.spars} material={a.carbon} castShadow receiveShadow />
        <mesh geometry={a.ribs} material={a.ribMat} castShadow receiveShadow />
        <group position={[0, explode * 0.16, 0]}>
          <mesh geometry={a.top} material={[a.carbon, a.cellsMat]} castShadow receiveShadow />
        </group>
      </group>
      <mesh geometry={a.plates} material={a.brass} castShadow receiveShadow />
      <mesh geometry={a.pads} material={a.feltMat} receiveShadow />
      <mesh geometry={a.feet} material={a.brass} castShadow receiveShadow />
    </DebugStats>
  );
}

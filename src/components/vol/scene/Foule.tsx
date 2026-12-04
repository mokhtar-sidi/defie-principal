"use client";

/**
 * Les habitants de chaque époque, autour de la voiture : piétons, robots, passants sur planches volantes,
 * voitures volantes dans les couloirs aériens. C'est ce qui rend le temps visible au premier regard.
 *
 * Chaque famille est un maillage instancié dont les individus sont recyclés dans une fenêtre qui suit la caméra
 * (de 150 m derrière à 900 m devant) : toujours du monde autour de soi, pour un coût fixe. Un individu n'est
 * montré que si le monde de son année le prévoit (paramètres volants, robots, planches, piétons).
 */
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAS, mondeEn, type Etape, type Monde } from "../monde";
import { aleatoire, cheminX, reliefSol } from "../trajet";

const DERRIERE = 150;
const DEVANT = 900;
const FENETRE = DERRIERE + DEVANT;

interface Individu {
  /** Décalage le long de la fenêtre (m) et vitesse le long de la route (m/s, négatif = même sens que nous). */
  z0: number;
  v: number;
  /** Décalage latéral par rapport à l'axe de la route (m) et hauteur au-dessus du sol (m). */
  x: number;
  h: number;
  phase: number;
  /** Seuil de présence : visible si le paramètre du monde dépasse ce seuil. */
  seuil: number;
}

function population(n: number, graine: number, fabrique: (r: () => number) => Omit<Individu, "seuil" | "phase" | "z0">): Individu[] {
  const r = aleatoire(graine);
  return Array.from({ length: n }, (_, i) => ({ ...fabrique(r), z0: r() * FENETRE, phase: r() * 6.28, seuil: (i * 0.618034) % 1 }));
}

/* ─────────── géométries ─────────── */

function geoHumain() {
  const corps = new THREE.CapsuleGeometry(0.22, 0.85, 4, 8).translate(0, 1.0, 0);
  const tete = new THREE.SphereGeometry(0.13, 10, 8).translate(0, 1.72, 0);
  const jambes = new THREE.BoxGeometry(0.32, 0.55, 0.18).translate(0, 0.28, 0);
  return mergeGeometries([corps, tete, jambes].map((g) => (g.index ? g.toNonIndexed() : g)));
}
function geoRobot() {
  const torse = new THREE.BoxGeometry(0.55, 0.7, 0.32).translate(0, 1.2, 0);
  const tete = new THREE.BoxGeometry(0.34, 0.26, 0.28).translate(0, 1.72, 0);
  const cou = new THREE.CylinderGeometry(0.06, 0.06, 0.15, 6).translate(0, 1.55, 0);
  const jambes = [-0.13, 0.13].map((x) => new THREE.CylinderGeometry(0.07, 0.06, 0.85, 8).translate(x, 0.43, 0));
  const bras = [-0.36, 0.36].map((x) => new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8).translate(x, 1.12, 0));
  return mergeGeometries([torse, tete, cou, ...jambes, ...bras].map((g) => (g.index ? g.toNonIndexed() : g)));
}
function geoVolante() {
  const caisse = new THREE.CapsuleGeometry(0.9, 2.6, 6, 12).rotateX(Math.PI / 2).scale(1, 0.62, 1).translate(0, 0, 0);
  const bulle = new THREE.SphereGeometry(0.75, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1.4).translate(0, 0.45, -0.3);
  return mergeGeometries([caisse, bulle].map((g) => (g.index ? g.toNonIndexed() : g)));
}
function geoPlanche() {
  const planche = new THREE.BoxGeometry(0.42, 0.06, 1.2).translate(0, 0, 0);
  const humain = geoHumain().translate(0, 0.05, 0);
  return mergeGeometries([planche.toNonIndexed(), humain]);
}

/* ─────────── une famille ─────────── */

interface Famille {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  gens: Individu[];
  /** Paramètre du monde qui règle la présence. */
  cle: keyof Monde;
  ombre: boolean;
  /** Mouvement vertical propre (flottement, marche). */
  houle: (t: number, ind: Individu) => number;
  couleurs?: THREE.Color[];
}

function Famille({ f, etapes, cam }: { f: Famille; etapes: Etape[]; cam: { current: THREE.Vector3 } }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), e: new THREE.Euler() }), []);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im || !f.couleurs) return;
    f.gens.forEach((_, k) => im.setColorAt(k, f.couleurs![k % f.couleurs!.length]));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    (im.material as THREE.Material).needsUpdate = true;
  }, [f]);
  useFrame(({ clock }) => {
    const im = ref.current;
    if (!im) return;
    const t = clock.elapsedTime;
    const zc = cam.current.z;
    const debut = zc + DERRIERE;
    f.gens.forEach((ind, k) => {
      // position dans la fenêtre qui suit la caméra, avec le déplacement propre de l'individu
      const u = (((ind.z0 + ind.v * t - (debut - zc)) % FENETRE) + FENETRE) % FENETRE;
      const z = debut - u;
      const w = mondeEn(etapes, Math.max(0, -z / PAS));
      const present = (w[f.cle] as number) > ind.seuil;
      const cx = cheminX(z);
      const x = cx + ind.x;
      tmp.p.set(x, reliefSol(x, z, w.desert) + ind.h + f.houle(t, ind), z);
      tmp.e.set(0, ind.v < 0 ? 0 : Math.PI, 0);
      tmp.q.setFromEuler(tmp.e);
      tmp.s.setScalar(present ? 1 : 0);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      im.setMatrixAt(k, tmp.m);
    });
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[f.geo, f.mat, f.gens.length]} castShadow={f.ombre} frustumCulled={false} />;
}

/** Côté de la route : trottoirs au-delà des voies (la chaussée fait 24 m). */
const trottoir = (r: () => number) => (r() < 0.5 ? -1 : 1) * (14 + r() * 9);

export function Foule({ etapes, cam, ruine }: { etapes: Etape[]; cam: { current: THREE.Vector3 }; ruine: { value: number } }) {
  const familles = useMemo<Famille[]>(() => {
    const peau = ["#8d5524", "#c68642", "#e0ac69", "#f1c27d", "#5a3825"].map((c) => new THREE.Color(c));
    const habits = ["#2b3a55", "#7a2e2e", "#d9d4c7", "#3b5d3a", "#1d1d1f", "#c48f2c"].map((c) => new THREE.Color(c));
    // robots : corps en céramique, visière lumineuse cyan, rouge pendant le Soulèvement
    const matRobot = new THREE.MeshStandardMaterial({ color: "#e9ecef", roughness: 0.35, metalness: 0.2 });
    matRobot.onBeforeCompile = (sh) => {
      sh.uniforms.uRuine = ruine;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vHaut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHaut = position.y;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vHaut;\nuniform float uRuine;")
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
float visiere = step(1.68, vHaut) * step(vHaut, 1.78);
totalEmissiveRadiance += mix(vec3(0.15, 0.85, 1.0), vec3(1.0, 0.12, 0.05), uRuine) * visiere * 3.0;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.17, 0.19), uRuine * 0.8);`,
        );
    };
    const matVolante = new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, emissive: "#0d4a5c", emissiveIntensity: 0.4 });
    const matPlanche = new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: "#29d3ff", emissiveIntensity: 0.25 });
    const matPieton = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    return [
      {
        geo: geoHumain(),
        mat: matPieton,
        gens: population(150, 11, (r) => ({ x: trottoir(r), h: 0, v: (r() < 0.5 ? -1 : 1) * (1 + r() * 0.6) })),
        cle: "pietons",
        ombre: false,
        houle: (t, i) => Math.abs(Math.sin(t * 5 + i.phase)) * 0.05,
        couleurs: habits.flatMap((h, k) => [h, peau[k % peau.length]]),
      },
      {
        geo: geoRobot(),
        mat: matRobot,
        gens: population(110, 12, (r) => ({ x: trottoir(r), h: 0, v: (r() < 0.5 ? -1 : 1) * (1.2 + r() * 0.5) })),
        cle: "robots",
        ombre: false,
        houle: (t, i) => Math.abs(Math.sin(t * 4 + i.phase)) * 0.04,
      },
      {
        geo: geoPlanche(),
        mat: matPlanche,
        gens: population(80, 13, (r) => ({ x: trottoir(r) * (0.9 + r() * 0.4), h: 1 + r() * 2.5, v: (r() < 0.6 ? -1 : 1) * (6 + r() * 6) })),
        cle: "planches",
        ombre: false,
        houle: (t, i) => Math.sin(t * 1.7 + i.phase) * 0.25,
        couleurs: habits,
      },
      {
        geo: geoVolante(),
        mat: matVolante,
        gens: population(90, 14, (r) => {
          const couloir = Math.floor(r() * 3);
          return { x: (r() - 0.5) * 140, h: 16 + couloir * 16 + r() * 4, v: (couloir % 2 ? 1 : -1) * (25 + r() * 20) };
        }),
        cle: "volants",
        ombre: true,
        houle: (t, i) => Math.sin(t * 0.9 + i.phase) * 0.6,
        couleurs: ["#f4f6f8", "#1c1f24", "#c9302c", "#2b6cb0", "#e2b54f", "#f4f6f8"].map((c) => new THREE.Color(c)),
      },
    ];
  }, [ruine]);
  return (
    <>
      {familles.map((f, i) => (
        <Famille key={i} f={f} etapes={etapes} cam={cam} />
      ))}
    </>
  );
}

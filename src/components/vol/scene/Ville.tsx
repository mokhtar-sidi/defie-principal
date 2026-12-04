"use client";

/**
 * Ce qui pousse sur le sol, année après année, en instances (un appel de dessin par famille d'objets) :
 * immeubles, arbres, champs solaires, autoroute et voitures. Chaque cellule d'une grille de 36 m tire son
 * contenu d'après le monde de son année : la ville grandit, verdit, s'équipe en solaire, puis tombe en ruine.
 *
 * Façades : motif d'étages et de fenêtres calculé en coordonnées monde dans le shader (aucune texture),
 * fenêtres éclairées selon le monde (attribut par instance) et la nuit (uniforme global).
 */
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAS, mondeEn, type Etape } from "../monde";
import { aleatoire, cheminX, reliefSol } from "../trajet";

const CELLULE = 36;
const DEMI_LARGEUR = 1150;
/** Couloir laissé libre sous la trajectoire (l'autoroute) : m de part et d'autre. */
const COULOIR = 34;

/** Matières de façade courantes : béton, pierre claire, enduit, brique (albédos réalistes, sRGB). */
const MATIERES = ["#8f8a82", "#a39a88", "#7d7770", "#b0a690", "#7a4e3c", "#6b4436", "#958b78"].map((c) => new THREE.Color(c));

interface Plans {
  toits: THREE.Matrix4[];
  immeubles: { m: THREE.Matrix4; c: THREE.Color; lum: number }[];
  arbres: { m: THREE.Matrix4; c: THREE.Color }[];
  panneaux: THREE.Matrix4[];
}

function planifier(etapes: Etape[]): Plans {
  const r = aleatoire(2046);
  const out: Plans = { immeubles: [], arbres: [], panneaux: [], toits: [] };
  const zMin = -(etapes.length - 1) * PAS - 900;
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (let z = 700; z > zMin; z -= CELLULE) {
    const w = mondeEn(etapes, Math.max(0, -z / PAS));
    const cx = cheminX(z);
    for (let x = -DEMI_LARGEUR; x < DEMI_LARGEUR; x += CELLULE) {
      const px = x + (r() - 0.5) * 10;
      const pz = z + (r() - 0.5) * 10;
      const dx = Math.abs(px - cx);
      if (dx < COULOIR) continue;
      const y = reliefSol(px, pz, w.desert);
      const centre = Math.exp(-((dx / 700) ** 2));
      const tirage = r();
      // ville dense autour de la trajectoire, faubourgs, puis campagne
      const pVille = w.ville * (0.15 + 1.1 * centre);
      if (tirage < pVille) {
        // îlot bâti : 1 à 3 bâtiments qui remplissent la cellule, gabarits et matériaux variés
        const nb = 1 + Math.floor(r() * 3);
        for (let k = 0; k < nb; k++) {
          // morphologie urbaine réelle : surtout du bas (2-5 étages), un peu de moyen (6-12),
          // des tours seulement dans quelques quartiers d'affaires (repérés par un champ lent)
          const affaires = Math.sin(pz / 900 + 1.7) * Math.sin(px / 650 - 0.4) > 0.55 && centre > 0.5;
          const tire = r();
          const futur = w.hauteur > 70;
          const etages = (affaires || (futur && centre > 0.6)) && tire > (futur ? 0.4 : 0.55) ? 14 + r() * (futur ? 45 : 26) : tire < 0.72 ? 2 + r() * 3.5 : 6 + r() * 6;
          const echelleEpoque = 0.6 + w.hauteur / 70; // la ville monte avec les années
          const tour = etages > 13;
          // gabarit : pleine parcelle, ou bâtiments mitoyens qui se partagent la cellule (tissu urbain continu)
          const haut = Math.max(5, etages * 3.3 * echelleEpoque * (1 - 0.8 * w.ruine * r()));
          // la caméra roule au ras de la route : les immeubles peuvent monter librement (gratte-ciel du futur)
          const hauteur = Math.min(haut, 260);
          const part = (CELLULE - 4) / nb;
          const lx = part - 1.5 - r() * 2;
          const lz = CELLULE - 5 - r() * 6;
          const ox = (k - (nb - 1) / 2) * part;
          const oz = (r() - 0.5) * 3;
          e.set(0, (r() - 0.5) * 0.04, 0);
          q.setFromEuler(e);
          v.set(px + ox, y + hauteur / 2 - 0.5, pz + oz);
          s.set(lx, hauteur, lz);
          const teinte = tour
            ? new THREE.Color().setHSL(0.58 + r() * 0.04, 0.14 + r() * 0.1, 0.3 + r() * 0.1)
            : MATIERES[Math.floor(r() * MATIERES.length)].clone().offsetHSL(0, 0, (r() - 0.5) * 0.08);
          if (w.ruine > 0.3) teinte.lerp(new THREE.Color("#2b2522"), w.ruine * 0.8);
          out.immeubles.push({ m: new THREE.Matrix4().compose(v.clone(), q.clone(), s.clone()), c: teinte, lum: Math.min(1, w.ruine > 0.5 ? 0 : 0.3 + w.lumieres) });
          // équipements de toit : climatiseurs, cage d'ascenseur
          if (w.ruine < 0.5 && hauteur > 8) {
            const nt = 1 + Math.floor(r() * 3);
            for (let t = 0; t < nt; t++) {
              const tx = v.x + (r() - 0.5) * lx * 0.6;
              const tz = v.z + (r() - 0.5) * lz * 0.6;
              const th = 1.2 + r() * 2.2;
              out.toits.push(new THREE.Matrix4().compose(new THREE.Vector3(tx, y + hauteur - 0.5 + th / 2, tz), q.clone(), new THREE.Vector3(2 + r() * 3, th, 2 + r() * 3)));
            }
          }
        }
        continue;
      }
      if (tirage < pVille + w.vert * 0.75 + (w.desert < 0.5 ? 0.06 : 0)) {
        // bosquet de 1 à 4 arbres
        const nb = 1 + Math.floor(r() * 4);
        for (let k = 0; k < nb; k++) {
          const tx = px + (r() - 0.5) * 24;
          const tz = pz + (r() - 0.5) * 24;
          const h = 6 + r() * 9;
          v.set(tx, reliefSol(tx, tz, w.desert), tz);
          s.set(h * (0.55 + r() * 0.2), h, h * (0.55 + r() * 0.2));
          e.set(0, r() * 6.28, 0);
          q.setFromEuler(e);
          const c = new THREE.Color().setHSL(0.22 + r() * 0.08, 0.35 + r() * 0.2, 0.18 + r() * 0.1);
          if (w.ruine > 0.3) c.lerp(new THREE.Color("#1c1714"), w.ruine);
          out.arbres.push({ m: new THREE.Matrix4().compose(v.clone(), q.clone(), s.clone()), c });
        }
        continue;
      }
      if (dx > 420 && r() < w.solaire * 1.2) {
        // rangées de panneaux solaires, orientées plein sud (+Z), inclinées à 25°
        for (let k = 0; k < 4; k++) {
          v.set(px, y + 1.6, pz - 12 + k * 8);
          e.set(-0.44, 0, 0);
          q.setFromEuler(e);
          s.set(30, 0.25, 4.2);
          out.panneaux.push(new THREE.Matrix4().compose(v.clone(), q.clone(), s.clone()));
        }
      }
    }
  }
  return out;
}

/** Façades : étages de 3,3 m, travées de 2,9 m, fenêtres sombres et reflétantes, certaines éclairées. */
function materiauFacades(nuit: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.0, envMapIntensity: 0.45 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNuit = nuit;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aLum;\nvarying float vLum;\nvarying vec3 vMur;\nvarying vec3 vMurN;")
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
vLum = aLum;
vec4 wpos = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
vMur = wpos.xyz;
vMurN = normalize(mat3(modelMatrix * instanceMatrix) * objectNormal);`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uNuit;
varying float vLum;
varying vec3 vMur;
varying vec3 vMurN;
float hb(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 15731.743); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float toit = step(0.7, abs(vMurN.y));
vec2 uvm = vec2(dot(vMur.xz, normalize(vec2(-vMurN.z, vMurN.x) + 1e-5)), vMur.y);
vec2 cellf = vec2(uvm.x / 2.9, uvm.y / 3.3);
vec2 dans = fract(cellf);
float vitre = (1.0 - toit) * step(0.16, dans.x) * step(dans.x, 0.84) * step(0.22, dans.y) * step(dans.y, 0.82) * step(1.5, vMur.y - 0.0);
float allume = step(1.0 - vLum * (0.2 + 0.25 * uNuit), hb(floor(cellf) + floor(vMur.xz / 40.0)));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62, toit);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025, 0.03, 0.04), vitre);
float vitreAllumee = vitre * allume;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.12, vitre);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(1.0, 0.68, 0.36) * vitreAllumee * (0.06 + 0.5 * uNuit);`,
      );
  };
  return m;
}

/** Arbre : tronc + houppier à deux volumes, sommets bruités (silhouette irrégulière). */
function geometrieArbre() {
  const tronc = new THREE.CylinderGeometry(0.05, 0.08, 0.4, 5).translate(0, 0.2, 0);
  const h1 = new THREE.IcosahedronGeometry(0.42, 1).translate(0, 0.62, 0);
  const h2 = new THREE.IcosahedronGeometry(0.3, 1).translate(0.12, 0.88, 0.05);
  const r = aleatoire(7);
  for (const h of [h1, h2]) {
    const p = h.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.85 + r() * 0.3), p.getY(i) * (0.85 + r() * 0.3), p.getZ(i) * (0.85 + r() * 0.3));
  }
  const g = mergeGeometries([tronc.toNonIndexed(), h1.index ? h1.toNonIndexed() : h1, h2.index ? h2.toNonIndexed() : h2]);
  g.computeVertexNormals();
  return g;
}

/** Longueur d'un tronçon de ville (m) : une année. Seuls les tronçons visibles sont dessinés. */
const TRONCON = PAS;

interface Instance {
  m: THREE.Matrix4;
  c?: THREE.Color;
  lum?: number;
}

/**
 * Découpe une famille d'objets en tronçons le long de la route : un maillage instancié par tronçon, créé complet
 * avant son premier rendu (positions, couleurs, attributs), avec sa sphère englobante. Le moteur n'envoie au GPU
 * que les tronçons visibles (mesuré : sans ce découpage, toute la ville des 18 km était dessinée à chaque image).
 */
function tronconner(liste: Instance[], geo: THREE.BufferGeometry, mat: THREE.Material, ombre: { porte: boolean; recoit: boolean }) {
  const groupes = new Map<number, Instance[]>();
  const p = new THREE.Vector3();
  for (const it of liste) {
    p.setFromMatrixPosition(it.m);
    const k = Math.floor(-p.z / TRONCON);
    let g = groupes.get(k);
    if (!g) groupes.set(k, (g = []));
    g.push(it);
  }
  const maillages: THREE.InstancedMesh[] = [];
  for (const g of groupes.values()) {
    const geom = g[0].lum !== undefined ? geo.clone() : geo;
    if (g[0].lum !== undefined) geom.setAttribute("aLum", new THREE.InstancedBufferAttribute(Float32Array.from(g.map((x) => x.lum ?? 0)), 1));
    const im = new THREE.InstancedMesh(geom, mat, g.length);
    g.forEach((x, k) => {
      im.setMatrixAt(k, x.m);
      if (x.c) im.setColorAt(k, x.c);
    });
    im.castShadow = ombre.porte;
    im.receiveShadow = ombre.recoit;
    im.computeBoundingSphere();
    maillages.push(im);
  }
  return maillages;
}

export function Ville({ etapes, nuit }: { etapes: Etape[]; nuit: { value: number } }) {
  const plans = useMemo(() => planifier(etapes), [etapes]);
  const maillages = useMemo(() => {
    const boite = new THREE.BoxGeometry(1, 1, 1);
    const facades = materiauFacades(nuit);
    const toit = new THREE.MeshStandardMaterial({ color: "#8c8f93", roughness: 0.6, metalness: 0.3 });
    const arbre = new THREE.MeshStandardMaterial({ roughness: 0.95 });
    const panneau = new THREE.MeshPhysicalMaterial({ color: "#121c33", metalness: 0.4, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
    return [
      ...tronconner(plans.immeubles, boite, facades, { porte: true, recoit: true }),
      // petits objets : pas d'ombre portée (invisible à cette distance, coûteuse dans la passe d'ombre)
      ...tronconner(plans.toits.map((m) => ({ m })), boite, toit, { porte: false, recoit: true }),
      ...tronconner(plans.arbres, geometrieArbre(), arbre, { porte: false, recoit: true }),
      ...tronconner(plans.panneaux.map((m) => ({ m })), boite, panneau, { porte: false, recoit: true }),
    ];
  }, [plans, nuit]);

  return (
    <>
      {maillages.map((m) => (
        <primitive key={m.uuid} object={m} />
      ))}
      <Autoroute etapes={etapes} />
    </>
  );
}

/* ─────────── l'autoroute et ses voitures ─────────── */

/** Voies de la circulation (m) : la voie −5 est réservée à la voiture du récit. */
const VOIES = [-9.5, -9.5, 2.5, 7.5];

function Autoroute({ etapes }: { etapes: Etape[] }) {
  const zDebut = 900;
  const zFin = -(etapes.length - 1) * PAS - 900;
  const ruban = useMemo(() => {
    const pts: number[] = [];
    const uvs: number[] = [];
    const ids: number[] = [];
    const pas = 12;
    let k = 0;
    for (let z = zDebut; z >= zFin; z -= pas, k++) {
      const w = mondeEn(etapes, Math.max(0, -z / PAS));
      const cx = cheminX(z);
      const y = reliefSol(cx, z, w.desert) + 0.25;
      pts.push(cx - 12, y, z, cx + 12, y, z);
      uvs.push(0, (zDebut - z) / 6, 1, (zDebut - z) / 6);
      if (k > 0) {
        const a = (k - 1) * 2;
        // ordre direct vu d'en haut : normale vers le ciel (l'ordre inverse faisait éliminer la route)
        ids.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(ids);
    g.computeVertexNormals();
    return g;
  }, [etapes, zFin]);

  /* l'autoroute devient jardin quand le monde le dit (2039) : couleur mêlée dans le shader */
  const routeParZ = useMemo(() => {
    const n = 512;
    const d = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const z = zDebut + ((zFin - zDebut) * i) / (n - 1);
      const w = mondeEn(etapes, Math.max(0, -z / PAS));
      d.set([w.route, w.ruine, 0, 1], i * 4);
    }
    const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.FloatType);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }, [etapes, zFin]);

  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uRoute = { value: routeParZ };
      sh.uniforms.uZ = { value: new THREE.Vector2(zDebut, zFin) };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vR;\nvarying float vZ;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvR = uv;\nvZ = (modelMatrix * vec4(position, 1.0)).z;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uRoute;\nuniform vec2 uZ;\nvarying vec2 vR;\nvarying float vZ;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
vec4 rt = texture2D(uRoute, vec2((vZ - uZ.x) / (uZ.y - uZ.x), 0.5));
float x = vR.x;
float tiret = step(0.5, fract(vR.y));
float ligne = 0.0;
ligne += (1.0 - smoothstep(0.004, 0.008, abs(x - 0.5)));
ligne += tiret * (1.0 - smoothstep(0.004, 0.008, abs(x - 0.29))) + tiret * (1.0 - smoothstep(0.004, 0.008, abs(x - 0.71)));
ligne += (1.0 - smoothstep(0.006, 0.01, abs(x - 0.04))) + (1.0 - smoothstep(0.006, 0.01, abs(x - 0.96)));
vec3 bitume = vec3(0.05, 0.05, 0.052);
vec3 marquage = vec3(0.75, 0.74, 0.7);
vec3 route = mix(bitume, marquage, clamp(ligne, 0.0, 1.0));
// le jardin qui remplace la route : allées claires et plates-bandes
float bande = step(0.5, fract(x * 6.0 + 0.25));
// allée centrale claire, plates-bandes de part et d'autre
vec3 jardin = mix(vec3(0.07, 0.15, 0.04), vec3(0.32, 0.28, 0.2), 1.0 - step(0.12, abs(x - 0.5)));
jardin = mix(jardin, vec3(0.09, 0.2, 0.05), bande * 0.5 * step(0.12, abs(x - 0.5)));
diffuseColor.rgb = mix(jardin, route, rt.x);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.025, 0.02), rt.y * 0.7);`,
        );
    };
    return m;
  }, [routeParZ, zFin]);

  /* voitures : 260 véhicules, position calculée chaque image le long du ruban */
  const N = 260;
  const ref = useRef<THREE.InstancedMesh>(null);
  const voitures = useMemo(() => {
    const r = aleatoire(404);
    return Array.from({ length: N }, () => {
      const voie = Math.floor(r() * 4);
      return { voie, z0: zDebut - r() * (zDebut - zFin), v: (voie < 2 ? 1 : -1) * (24 + r() * 10), c: new THREE.Color().setHSL(r(), r() < 0.5 ? 0.05 : 0.55, 0.25 + r() * 0.5) };
    });
  }, [zFin]);
  const geoVoiture = useMemo(() => {
    const caisse = new THREE.BoxGeometry(1.9, 0.7, 4.4).translate(0, 0.55, 0);
    const toit = new THREE.BoxGeometry(1.6, 0.5, 2.2).translate(0, 1.1, -0.2);
    return mergeGeometries([caisse, toit]);
  }, []);
  const matVoiture = useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), e: new THREE.Euler() }), []);
  useLayoutEffect(() => {
    voitures.forEach((v, k) => ref.current?.setColorAt(k, v.c));
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
    if (ref.current) (ref.current.material as THREE.Material).needsUpdate = true;
  }, [voitures]);
  useFrame(({ clock }) => {
    const im = ref.current;
    if (!im) return;
    const t = clock.elapsedTime;
    const L = zDebut - zFin;
    voitures.forEach((v, k) => {
      let z = v.z0 - v.v * t;
      z = zFin + ((((z - zFin) % L) + L) % L);
      const w = mondeEn(etapes, Math.max(0, -z / PAS));
      const present = w.voitures > ((k * 0.618) % 1);
      const cx = cheminX(z);
      const dz = 2;
      const pente = (cheminX(z - dz) - cx) / dz;
      tmp.p.set(cx + VOIES[v.voie], reliefSol(cx, z, w.desert) + 0.25, z);
      tmp.e.set(0, Math.atan(pente) * (v.v > 0 ? 1 : -1) + (v.v > 0 ? 0 : Math.PI), 0);
      tmp.q.setFromEuler(tmp.e);
      tmp.s.setScalar(present ? 1 : 0);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      im.setMatrixAt(k, tmp.m);
    });
    im.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh geometry={ruban} material={mat} receiveShadow />
      <instancedMesh ref={ref} args={[geoVoiture, matVoiture, N]} castShadow frustumCulled={false} />
    </>
  );
}

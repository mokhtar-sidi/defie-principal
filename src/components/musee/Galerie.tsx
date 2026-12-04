"use client";

/**
 * La galerie d'une aile : un long couloir, une travée par pièce, de 2006 au fond jusqu'à 2046.
 *
 * Architecture : sol, murs et plafond sont trois maillages dont l'aspect est calculé dans le shader à partir de
 * la position dans le monde ; le passage du réel au futur (seuil « Aujourd'hui ») change la pierre en céramique,
 * l'enduit chaud en panneaux blancs à joints lumineux, la lumière chaude en lumière froide.
 * Pièces : les cristaux de mémoire, leurs socles, leurs gravures, les cartels, les millésimes muraux et les
 * flaques de lumière au sol sont chacun UN maillage instancié (une passe de dessin par famille, quel que soit
 * le nombre d'années). Les pièces héros (6 à 8 par aile) sont des modèles détaillés, dessinés seulement quand
 * le plan lointain de la caméra le permet (95 m, sous le brouillard), après précompilation de tous les shaders.
 * Lumière : environnement de studio (RoomEnvironment, généré localement), lumière d'ambiance hémisphérique,
 * une lumière principale à ombres qui suit le visiteur, un projecteur qui glisse vers la pièce regardée.
 * Le nombre de lumières ne change jamais (en ajouter une ferait recompiler tous les matériaux).
 */
import { useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, memo, useEffect, useLayoutEffect, useMemo, useRef, type ComponentType } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { modele } from "@/components/theatre/registre";
import type { Piece } from "@/data/musee";
import type { Langue } from "@/i18n/config";
import { GLSL_CASE, atlasAnnees, atlasCartels, type Atlas } from "./atlas";

/** Distance entre deux pièces (m). */
export const PAS = 8;
export const DEMI_LARGEUR = 6;
export const HAUTEUR = 5.6;
/** Le visiteur s'arrête à cette distance devant un cristal, et devant une pièce héros (m). */
export const RECUL = 1.8;
export const RECUL_HEROS = 3.6;
export const OEIL = 1.58;
/**
 * Marche dans une aile, en pièces (8 m) par seconde : 0,45 (3,6 m/s, un pas pressé) pour une pièce ; plus vite quand la
 * destination est loin (jusqu'à 2,6, comme un tapis roulant), toujours en continu : on voit le chemin parcouru.
 */
export const VMIN = 0.45;
export const VLOIN = 2.6;
export const ACCEL = 1.3;
/** Écart latéral maximal du visiteur quand il longe une pièce (m). */
export const ECART = 2.1;

export interface Pilotage {
  /** Progression demandée, en pièces (réel). */
  cible: number;
  reduit: boolean;
  /** Regard libre (glisser à la souris), en radians ; revient à zéro au relâchement. */
  regard: { x: number; y: number };
}

export const zDe = (i: number) => -i * PAS;
/** Bannières au millésime : suspendues derrière chaque pièce, d'un côté puis de l'autre, tournées vers l'allée. */
const Y_BANNIERE = 3.1;
const banniere = (i: number, dz: number, dy = 0) => {
  const cote = i % 2 === 0 ? -1 : 1;
  return mat4(cote * 2.9, Y_BANNIERE + dy, zDe(i) - 2.2 + dz, -cote * 0.38);
};
export const lisse = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ─────────── matériaux de l'architecture ─────────── */

const GLSL_MONDE_V = ["#include <common>\nvarying vec3 vMonde;", "#include <project_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;"] as const;

function avecMonde(sh: THREE.WebGLProgramParametersWithUniforms, seuil: number) {
  sh.uniforms.uSeuil = { value: seuil };
  sh.vertexShader = sh.vertexShader.replace("#include <common>", GLSL_MONDE_V[0]).replace("#include <project_vertex>", GLSL_MONDE_V[1]);
  sh.fragmentShader = sh.fragmentShader.replace(
    "#include <common>",
    `#include <common>
varying vec3 vMonde;
uniform float uSeuil;
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float futur() { return smoothstep(uSeuil + 1.2, uSeuil - 1.2, vMonde.z); }`,
  );
}

/**
 * Le musée est un bâtiment de 2046 : céramique blanche, résine polie, joints lumineux. Seule la lumière dit
 * l'époque de ce qu'on regarde : ambre pour le réel (jusqu'en 2026), cyan pour les projections.
 */
const GLSL_LUMIERE = `vec3 lumiereEre(float fu) { return mix(vec3(1.0, 0.68, 0.32), vec3(0.35, 0.85, 1.0), fu); }`;

/** Sol : résine polie en grandes dalles, deux filets lumineux le long de l'allée. */
export function matSol(seuil: number) {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2 });
  m.onBeforeCompile = (sh) => {
    avecMonde(sh, seuil);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLSL_LUMIERE}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float fu = futur();
float dalle = max(1.0 - smoothstep(0.004, 0.009, (0.5 - abs(fract(vMonde.z / 4.0) - 0.5)) * 4.0),
                  1.0 - smoothstep(0.004, 0.009, (0.5 - abs(fract(vMonde.x / 4.0 + 0.5) - 0.5)) * 4.0));
float ton = 0.96 + 0.05 * hash21(floor(vMonde.xz / 4.0));
diffuseColor.rgb = mix(vec3(0.6, 0.585, 0.56), vec3(0.62, 0.65, 0.67), fu) * 0.42 * ton * (1.0 - 0.35 * dalle);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = 0.12 + 0.35 * dalle;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
float filet = 1.0 - smoothstep(0.015, 0.04, abs(abs(vMonde.x) - 3.4));
totalEmissiveRadiance += lumiereEre(fu) * filet * 1.4;`,
      );
  };
  return m;
}

/** Murs : panneaux de céramique blanche, joints creux, deux lignes de lumière (plinthe et corniche). */
export function matMur(seuil: number) {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4 });
  m.onBeforeCompile = (sh) => {
    avecMonde(sh, seuil);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLSL_LUMIERE}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float fu = futur();
float y = vMonde.y;
float jointV = 1.0 - smoothstep(0.004, 0.01, (0.5 - abs(fract((vMonde.z + vMonde.x) / 2.4) - 0.5)) * 2.4);
float jointH = 1.0 - smoothstep(0.004, 0.01, (0.5 - abs(fract(y / 1.4) - 0.5)) * 1.4);
float grain = 0.985 + 0.015 * hash21(floor(vMonde.zy * 30.0));
diffuseColor.rgb = mix(vec3(0.83, 0.82, 0.8), vec3(0.81, 0.84, 0.86), fu) * 0.5 * grain * (1.0 - 0.4 * max(jointV, jointH));`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = 0.32;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
float ligne = (1.0 - smoothstep(0.01, 0.025, abs(y - 0.3))) + (1.0 - smoothstep(0.01, 0.025, abs(y - 4.6)));
totalEmissiveRadiance += lumiereEre(fu) * ligne * 1.6;`,
      );
  };
  return m;
}

/** Plafond : caissons clairs et deux longues verrières lumineuses (chaudes, puis froides). */
export function matPlafond(seuil: number) {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 });
  m.onBeforeCompile = (sh) => {
    avecMonde(sh, seuil);
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float fu = futur();
float poutre = 1.0 - smoothstep(0.12, 0.16, (0.5 - abs(fract(vMonde.z / 4.0) - 0.5)) * 4.0);
diffuseColor.rgb = vec3(0.76, 0.77, 0.78) * (1.0 - 0.45 * poutre);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
float verriere = (1.0 - smoothstep(0.5, 0.56, abs(abs(vMonde.x) - 3.0))) * (1.0 - poutre);
totalEmissiveRadiance += mix(vec3(1.0, 0.94, 0.84), vec3(0.9, 0.97, 1.0), fu) * verriere * 1.6;`,
      );
  };
  return m;
}

/* ─────────── familles instanciées ─────────── */

/** Lecture d'une case d'atlas par instance dans un matériau standard ou basique. */
function avecCase(m: THREE.Material, a: Atlas) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${GLSL_CASE(a.colonnes, a.lignes)}`)
      .replace("#include <uv_vertex>", "#include <uv_vertex>\ncaseAtlas(uv);\n#ifdef USE_MAP\nvMapUv = vCase;\n#endif\n#ifdef USE_ALPHAMAP\nvAlphaMapUv = vCase;\n#endif");
  };
  return m;
}

function attribut(geo: THREE.BufferGeometry, valeurs: number[]) {
  const g = geo.clone();
  g.setAttribute("aCase", new THREE.InstancedBufferAttribute(new Float32Array(valeurs), 1));
  return g;
}

/** Remplit un maillage instancié d'après une liste de matrices (avant le premier rendu). */
function remplir(im: THREE.InstancedMesh | null, matrices: THREE.Matrix4[], couleurs?: THREE.Color[]) {
  if (!im) return;
  matrices.forEach((m, k) => im.setMatrixAt(k, m));
  im.instanceMatrix.needsUpdate = true;
  if (couleurs) {
    couleurs.forEach((c, k) => im.setColorAt(k, c));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  im.computeBoundingSphere();
}

const mat4 = (x: number, y: number, z: number, ry = 0, s: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(...s));

/**
 * Verre du cristal : presque invisible de face, lumineux sur la tranche (Fresnel), comme un bloc de verre réel ;
 * sans cela, le bloc n'était qu'une ombre pâle et l'on ne voyait pas l'objet.
 */
function verre() {
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.1, envMapIntensity: 2.5, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float tranche = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);
outgoingLight += vec3(1.0) * tranche * 0.55;
diffuseColor.a = mix(diffuseColor.a, 0.75, tranche);
#include <opaque_fragment>`,
    );
  };
  return m;
}

/** Décodeur Draco servi localement (public/draco) : les objets Blender sont compressés. */
const draco = new DRACOLoader().setDecoderPath("/draco/");
const configurer = (l: GLTFLoader) => {
  l.setDRACOLoader(draco);
};
/** Taille d'un objet dans sa vitrine (m) : largeur et profondeur, hauteur. */
const VITRINE_L = 0.5;
const VITRINE_H = 0.5;

/**
 * Prépare un objet Blender une fois (ses matériaux sont partagés entre toutes ses copies) : le verre réfracté
 * (transmission) coûterait une passe de rendu de plus, il devient un verre transparent ; puis le recadrage qui le
 * fait tenir dans la vitrine, posé au centre.
 */
function preparer(g: GLTF) {
  if (g.userData.racine) return g.userData.racine as THREE.Group;
  // fusion des pièces par matériau : un objet Blender compte des dizaines de pièces, il n'en reste qu'une par
  // matériau (de 4 à 6 passes de dessin au lieu de 30 à 80 ; mesuré : 365 à 574 passes par image avant fusion)
  g.scene.updateMatrixWorld(true);
  const parMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  g.scene.traverse((o) => {
    const me = o as THREE.Mesh;
    if (!me.isMesh) return;
    const m = me.material as THREE.MeshPhysicalMaterial;
    if (m.transmission > 0) {
      m.transmission = 0;
      m.transparent = true;
      m.opacity = 0.32;
      m.depthWrite = false;
    }
    const geo = me.geometry.clone().applyMatrix4(me.matrixWorld);
    for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    const liste = parMat.get(m) ?? [];
    liste.push(geo.index ? geo.toNonIndexed() : geo);
    parMat.set(m, liste);
  });
  const racine = new THREE.Group();
  parMat.forEach((geos, m) => {
    const fusion = mergeGeometries(geos);
    if (!fusion) return;
    const me = new THREE.Mesh(fusion, m);
    me.castShadow = !m.transparent;
    racine.add(me);
  });
  g.userData.racine = racine;
  {
    const b = new THREE.Box3().setFromObject(racine);
    const t = b.getSize(new THREE.Vector3());
    const k = Math.min(VITRINE_L / Math.max(t.x, t.z, 1e-4), VITRINE_H / Math.max(t.y, 1e-4));
    const c = b.getCenter(new THREE.Vector3());
    racine.userData = { k, decalage: new THREE.Vector3(-c.x * k, -b.min.y * k, -c.z * k) };
  }
  return racine;
}

/* ─────────── la galerie : un tunnel de lumière, les pièces en ligne ─────────── */

/**
 * Chaque aile est une galerie droite sous une voûte, arcs de lumière tous les 4 m (ambre au-dessus du réel, cyan
 * au-dessus des projections). Les pièces sont en ligne, une tous les 8 m, de 2006 à 2046.
 *
 * Repère local : l'allée suit −Z, la pièce k est en z = −8k. Le mur d'entrée de la galerie est en z = DEBUT ;
 * un couloir voûté étroit le relie à la rotonde (z = ENTREE_Z) : assez long pour que les galeries voisines
 * (45° d'écart autour de la rotonde, 12 m de large) ne se chevauchent pas.
 */
const DEBUT = 17.8;
const COULOIR_SALLE = 8;
/** Bout du couloir côté rotonde, dans le repère de la galerie. */
export const ENTREE_Z = DEBUT + COULOIR_SALLE;
/** Couloir : demi-largeur et hauteur des murs droits sous la voûte (sa section est une arche en plein cintre). */
const COULOIR_L = 2.2;
const COULOIR_PIED = 2.6;
/** Arche de la rotonde, au bout du couloir. */
const ARCHE_L = 1.75;
const ARCHE_PIED = 3.0;
/** Écrasement vertical de la voûte (rayon 6 m : 5,7 m sous la clé). */
const VOUTE_Y = 0.95;

export interface Place {
  pos: THREE.Vector3;
  ry: number;
  /** Direction vers laquelle la pièce fait face (vers le visiteur qui arrive). */
  front: THREE.Vector3;
}

export function placer(pieces: Piece[]): Place[] {
  return pieces.map((_, i) => ({ pos: new THREE.Vector3(0, 0, zDe(i)), ry: 0, front: new THREE.Vector3(0, 0, 1) }));
}

export function geometrieAile(pieces: Piece[]) {
  const n = pieces.length;
  const premierFutur = Math.max(1, pieces.findIndex((p) => p.isFuture));
  return { n, pieces, places: placer(pieces), seuil: zDe(premierFutur) + 6.8, longueur: DEBUT - zDe(n - 1) + 9 };
}
export type GeometrieAile = ReturnType<typeof geometrieAile>;

/**
 * Pose du visiteur (repère local) à la progression s ∈ [−2, n − 1] :
 *  −2 dans le couloir (côté rotonde) ; −1 à l'entrée de la galerie, d'où l'on voit toute la ligne des pièces ;
 *  k arrêté devant la pièce k, qu'il contourne ensuite par un côté puis par l'autre.
 */
export function poseLocale(g: GeometrieAile, s: number, pos: THREE.Vector3, vise?: THREE.Vector3) {
  const sc = Math.max(-2, Math.min(g.n - 1, s));
  const recul = (k: number) => (g.pieces[Math.max(0, Math.min(g.n - 1, k))].isHero ? RECUL_HEROS : RECUL);
  const hauteur = (k: number) => (g.pieces[Math.max(0, Math.min(g.n - 1, k))].isHero ? 1.3 : 1.25);
  if (sc < 0) {
    // couloir → entrée de la galerie → devant la première pièce
    const t = sc + 2;
    const P = [new THREE.Vector3(0, OEIL, ENTREE_Z - 2), new THREE.Vector3(0, OEIL + 0.3, DEBUT - 2.5), new THREE.Vector3(0, OEIL, recul(0))];
    const V = [new THREE.Vector3(0, OEIL, -40), new THREE.Vector3(0, 1.0, -70), new THREE.Vector3(0, hauteur(0), 0)];
    const k = t < 1 ? 0 : 1;
    const f = lisse(0, 1, t - k);
    pos.lerpVectors(P[k], P[k + 1], f);
    if (vise) vise.lerpVectors(V[k], V[k + 1], f);
    return pos;
  }
  const i0 = Math.floor(sc);
  const f = sc - i0;
  pos.set(ECART * Math.sin(Math.PI * sc), OEIL, zDe(sc) + recul(i0) + (recul(i0 + 1) - recul(i0)) * lisse(0, 1, f));
  if (vise) {
    const w = lisse(0.32, 0.8, f);
    vise.set(0, hauteur(i0) + (hauteur(i0 + 1) - hauteur(i0)) * w, zDe(i0) + (zDe(Math.min(g.n - 1, i0 + 1)) - zDe(i0)) * w);
  }
  return pos;
}

/** Direction du chemin à la progression s (repère local), dans le sens des s croissants. */
export function tangenteLocale(g: GeometrieAile, s: number, out: THREE.Vector3) {
  const a = poseLocale(g, s - 0.02, new THREE.Vector3());
  const b = poseLocale(g, s + 0.02, new THREE.Vector3());
  return out.subVectors(b, a).setY(0).normalize();
}

/** Pan de mur percé d'une arche (contour fermé autour de la baie). */
function geoPanPerce(demiLargeur: number, hauteur: number, L: number, pied: number) {
  const s = new THREE.Shape();
  s.moveTo(-demiLargeur, 0);
  s.lineTo(-L, 0);
  s.lineTo(-L, pied);
  s.absarc(0, pied, L, Math.PI, 0, true);
  s.lineTo(L, 0);
  s.lineTo(demiLargeur, 0);
  s.lineTo(demiLargeur, hauteur);
  s.lineTo(-demiLargeur, hauteur);
  s.closePath();
  return new THREE.ShapeGeometry(s, 32);
}

const LUMIERE_PASSE = new THREE.Color(1.0, 0.68, 0.32);
const LUMIERE_FUTUR = new THREE.Color(0.35, 0.85, 1.0);

/** Les arcs de lumière : un tous les 4 m, ambre au-dessus du réel, cyan au-dessus des projections (un seul maillage). */
function Arcs({ longueur, seuil }: { longueur: number; seuil: number }) {
  const n = Math.floor(longueur / 4);
  const geo = useMemo(() => new THREE.TorusGeometry(DEMI_LARGEUR - 0.06, 0.045, 8, 64, Math.PI), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), []);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const ambre = LUMIERE_PASSE.clone().multiplyScalar(1.4);
    const cyan = LUMIERE_FUTUR.clone().multiplyScalar(1.4);
    remplir(
      ref.current,
      Array.from({ length: n }, (_, k) => new THREE.Matrix4().compose(new THREE.Vector3(0, 0, DEBUT - 2 - k * 4), new THREE.Quaternion(), new THREE.Vector3(1, VOUTE_Y, 1))),
      Array.from({ length: n }, (_, k) => (DEBUT - 2 - k * 4 < seuil ? cyan : ambre)),
    );
  }, [n, seuil]);
  return <instancedMesh ref={ref} args={[geo, mat, n]} />;
}

function Salle({ geo, langue }: { geo: GeometrieAile; langue: Langue }) {
  const { longueur, seuil } = geo;
  const mats = useMemo(() => {
    const voute = matMur(seuil);
    voute.side = THREE.BackSide;
    const vouteCouloir = matMur(seuil);
    vouteCouloir.side = THREE.BackSide;
    return {
      sol: matSol(seuil),
      mur: matMur(seuil),
      voute,
      vouteCouloir,
      arc: new THREE.MeshBasicMaterial({ color: LUMIERE_PASSE.clone().multiplyScalar(1.3), toneMapped: false }),
      pierre: new THREE.MeshStandardMaterial({ color: "#2b3035", roughness: 0.3, metalness: 0.2 }),
    };
  }, [seuil]);
  const formes = useMemo(
    () => ({
      murEntree: geoPanPerce(DEMI_LARGEUR, HAUTEUR + 0.4, COULOIR_L, COULOIR_PIED),
      panRotonde: geoPanPerce(COULOIR_L, COULOIR_PIED + COULOIR_L + 0.2, ARCHE_L, ARCHE_PIED),
    }),
    [],
  );
  // le seuil « Aujourd'hui » : un portique, l'inscription sur le linteau
  const inscription = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 256;
    const x = c.getContext("2d")!;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const dessiner = () => {
      x.fillStyle = "#1f2428";
      x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = "#e8f3f7";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = '400 70px "Michroma", sans-serif';
      x.fillText(langue === "fr" ? "Aujourd’hui · au-delà, des projections" : "Today · beyond, projections", 1024, 132);
      t.needsUpdate = true;
    };
    dessiner();
    void document.fonts?.load('400 70px "Michroma"').then(dessiner);
    return t;
  }, [langue]);
  const zc = DEBUT - longueur / 2;
  const L = COULOIR_SALLE + 0.4;
  return (
    <group>
      <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zc]} receiveShadow>
        <planeGeometry args={[DEMI_LARGEUR * 2, longueur]} />
      </mesh>
      {/* la voûte : un demi-cylindre de céramique, d'un seul tenant, et ses arcs de lumière */}
      <mesh material={mats.voute} position={[0, 0, zc]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, VOUTE_Y]} receiveShadow>
        <cylinderGeometry args={[DEMI_LARGEUR, DEMI_LARGEUR, longueur, 96, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
      <Arcs longueur={longueur} seuil={seuil} />
      {/* mur d'entrée percé de la baie du couloir ; mur du fond */}
      <mesh geometry={formes.murEntree} material={mats.mur} position={[0, 0, DEBUT]} rotation={[0, Math.PI, 0]} />
      <mesh material={mats.mur} position={[0, HAUTEUR / 2, DEBUT - longueur]}>
        <planeGeometry args={[DEMI_LARGEUR * 2, HAUTEUR]} />
      </mesh>
      {/* le seuil « Aujourd'hui » */}
      <group position={[0, 0, seuil]}>
        {[-1, 1].map((cote) => (
          <mesh key={cote} material={mats.pierre} position={[cote * 4.6, 2.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 4.4, 0.6]} />
          </mesh>
        ))}
        <mesh material={mats.pierre} position={[0, 4.6, 0]} castShadow>
          <boxGeometry args={[9.8, 0.55, 0.65]} />
        </mesh>
        <mesh position={[0, 4.6, 0.33]}>
          <planeGeometry args={[8.4, 0.5]} />
          <meshBasicMaterial map={inscription} toneMapped={false} />
        </mesh>
      </group>
      {/* le couloir étroit vers la rotonde, arcs de lumière tous les 2 m */}
      <group position={[0, 0, DEBUT - 0.2]}>
        <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, L / 2]} receiveShadow>
          <planeGeometry args={[COULOIR_L * 2, L]} />
        </mesh>
        {[-1, 1].map((c) => (
          <mesh key={c} material={mats.mur} rotation={[0, (-c * Math.PI) / 2, 0]} position={[c * COULOIR_L, COULOIR_PIED / 2, L / 2]}>
            <planeGeometry args={[L, COULOIR_PIED]} />
          </mesh>
        ))}
        <mesh material={mats.vouteCouloir} position={[0, COULOIR_PIED, L / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[COULOIR_L, COULOIR_L, L, 48, 1, true, Math.PI / 2, Math.PI]} />
        </mesh>
        {Array.from({ length: Math.floor(L / 2) }, (_, k) => (
          <mesh key={k} material={mats.arc} position={[0, COULOIR_PIED, 1 + k * 2]}>
            <torusGeometry args={[COULOIR_L - 0.04, 0.03, 6, 40, Math.PI]} />
          </mesh>
        ))}
        <mesh geometry={formes.panRotonde} material={mats.mur} position={[0, 0, L]} rotation={[0, Math.PI, 0]} />
      </group>
    </group>
  );
}

/** Les objets réels des vitrines : un modèle Blender par emblème, partagé par toutes les pièces qui le portent. */
function Objets({ liste, places, cam, onPret }: { liste: { p: Piece; i: number }[]; places: Place[]; cam: { current: THREE.Vector3 }; onPret?: () => void }) {
  const noms = useMemo(() => [...new Set(liste.map(({ p }) => p.model.slice(6)))], [liste]);
  const gltfs = useLoader(GLTFLoader, noms.map((n) => `/musee/objets/${n}.glb`), configurer);
  const copies = useMemo(
    () =>
      liste.map(({ p, i }) => {
        const src = preparer(gltfs[noms.indexOf(p.model.slice(6))]);
        const o = src.clone(true);
        const plateau = new THREE.Group();
        const cadre = new THREE.Group();
        cadre.scale.setScalar(src.userData.k);
        cadre.position.copy(src.userData.decalage);
        cadre.add(o);
        plateau.add(cadre);
        plateau.position.copy(places[i].pos).setY(places[i].pos.y + 1.004);
        plateau.rotation.y = places[i].ry;
        return plateau;
      }),
    [liste, gltfs, noms, places],
  );
  // les objets de cette aile sont arrivés (le Suspense est résolu) : l'écran de chargement avance
  useEffect(() => {
    onPret?.();
  }, [onPret]);
  // plateaux tournants, seulement près du visiteur
  useFrame((_, dt) => {
    for (const c of copies) if (c.position.distanceToSquared(cam.current) < 400) c.rotation.y += dt * 0.3;
  });
  return (
    <>
      {copies.map((c, k) => (
        <primitive key={k} object={c} />
      ))}
    </>
  );
}

function Cristaux({
  pieces,
  places,
  onOuvrir,
  cam,
  onPret,
}: {
  pieces: Piece[];
  places: Place[];
  onOuvrir: (i: number) => void;
  cam: { current: THREE.Vector3 };
  onPret?: () => void;
}) {
  const liste = useMemo(() => pieces.map((p, i) => ({ p, i })).filter(({ p }) => !p.isHero), [pieces]);
  const geo = useMemo(
    () => ({
      socle: new RoundedBoxGeometry(0.72, 1.0, 0.72, 3, 0.02).translate(0, 0.5, 0),
      vitrine: new RoundedBoxGeometry(0.62, 0.62, 0.62, 2, 0.012).translate(0, 1.31, 0),
      lumiere: new THREE.PlaneGeometry(0.58, 0.58).rotateX(-Math.PI / 2).translate(0, 1.003, 0),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      socle: new THREE.MeshStandardMaterial({ color: "#2b3035", roughness: 0.3, metalness: 0.2 }),
      vitrine: verre(),
      lumiere: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
    }),
    [],
  );
  const socles = useRef<THREE.InstancedMesh>(null);
  const lumieres = useRef<THREE.InstancedMesh>(null);
  const vitrines = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = liste.map(({ i }) => mat4(places[i].pos.x, places[i].pos.y, places[i].pos.z, places[i].ry));
    remplir(socles.current, m);
    remplir(
      lumieres.current,
      m,
      liste.map(({ p }) => new THREE.Color(p.isFuture ? "#d6f5ff" : "#fff1dc").multiplyScalar(0.9)),
    );
    remplir(
      vitrines.current,
      m,
      liste.map(({ p }) => new THREE.Color(p.isFuture ? "#e4f7ff" : "#fff6ea")),
    );
  }, [liste, places]);
  const clic = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId !== undefined) onOuvrir(liste[e.instanceId].i);
  };
  const survol = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const sortie = () => (document.body.style.cursor = "");
  return (
    <group>
      <instancedMesh ref={socles} args={[geo.socle, mats.socle, liste.length]} castShadow receiveShadow onClick={clic} onPointerOver={survol} onPointerOut={sortie} />
      <instancedMesh ref={lumieres} args={[geo.lumiere, mats.lumiere, liste.length]} />
      <Suspense fallback={null}>
        <Objets liste={liste} places={places} cam={cam} onPret={onPret} />
      </Suspense>
      <instancedMesh ref={vitrines} args={[geo.vitrine, mats.vitrine, liste.length]} renderOrder={3} onClick={clic} onPointerOver={survol} onPointerOut={sortie} />
    </group>
  );
}

/** Dégradé vertical (alpha) pour les cônes de lumière : vif près de la source, effacé vers le bas. */
function degrade() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "rgba(255,255,255,0.85)");
  g.addColorStop(1, "rgba(255,255,255,0.05)");
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

/** Cartels, bannières au millésime, cônes et flaques de lumière : chaque pièce a sa propre lumière. */
function Signaletique({ pieces, places, langue }: { pieces: Piece[]; places: Place[]; langue: Langue }) {
  const cartels = useMemo(() => atlasCartels(pieces, langue), [pieces, langue]);
  const annees = useMemo(() => atlasAnnees(pieces), [pieces]);
  const flaque = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.45, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  const indices = useMemo(() => pieces.map((_, i) => i), [pieces]);
  const geo = useMemo(
    () => ({
      cartel: attribut(new THREE.PlaneGeometry(0.6, 0.15), indices),
      annee: attribut(new THREE.PlaneGeometry(1.7, 0.85), indices),
      toile: new THREE.PlaneGeometry(2.1, 1.15),
      tringle: new THREE.CylinderGeometry(0.018, 0.018, 2.3, 8).rotateZ(Math.PI / 2),
      cone: new THREE.ConeGeometry(0.62, 3.2, 40, 1, true),
      source: new THREE.CircleGeometry(0.09, 24).rotateX(Math.PI / 2),
      flaque: new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2),
    }),
    [indices],
  );
  const mats = useMemo(
    () => ({
      cartel: avecCase(new THREE.MeshStandardMaterial({ map: cartels.tex, roughness: 0.7, emissive: "#ffffff", emissiveIntensity: 0.15, emissiveMap: cartels.tex }), cartels),
      annee: avecCase(new THREE.MeshBasicMaterial({ alphaMap: annees.tex, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }), annees),
      cone: new THREE.MeshBasicMaterial({ alphaMap: degrade(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.085, side: THREE.DoubleSide }),
      source: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
      toile: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, side: THREE.DoubleSide }),
      tringle: new THREE.MeshStandardMaterial({ color: "#d8dadc", metalness: 1, roughness: 0.2 }),
      flaque: new THREE.MeshBasicMaterial({ map: flaque, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 }),
    }),
    [cartels, annees, flaque],
  );
  const r = {
    cartel: useRef<THREE.InstancedMesh>(null),
    annee: useRef<THREE.InstancedMesh>(null),
    cone: useRef<THREE.InstancedMesh>(null),
    source: useRef<THREE.InstancedMesh>(null),
    toile: useRef<THREE.InstancedMesh>(null),
    tringle: useRef<THREE.InstancedMesh>(null),
    flaque: useRef<THREE.InstancedMesh>(null),
  };
  useLayoutEffect(() => {
    const couleur = (p: Piece, k = 1) => (p.isFuture ? LUMIERE_FUTUR : LUMIERE_PASSE).clone().multiplyScalar(k);
    const devant = (i: number, d: number, y: number, inclinaison = 0) => {
      const pl = places[i];
      return new THREE.Matrix4().compose(
        pl.pos.clone().addScaledVector(pl.front, d).setY(pl.pos.y + y),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(inclinaison, pl.ry, 0, "YXZ")),
        new THREE.Vector3(1, 1, 1),
      );
    };
    remplir(
      r.cartel.current,
      pieces.map((p, i) => (p.isHero ? devant(i, 1.02, 0.32, -0.1) : devant(i, 0.37, 0.8, -0.12))),
    );
    remplir(
      r.annee.current,
      pieces.map((_, i) => banniere(i, 0.02)),
      pieces.map((p) => couleur(p, 1.5)),
    );
    // les bannières : verre fumé sombre, tringle chromée
    remplir(
      r.toile.current,
      pieces.map((_, i) => banniere(i, 0)),
      pieces.map((p) => new THREE.Color(p.isFuture ? "#1d2328" : "#26221e")),
    );
    remplir(
      r.tringle.current,
      pieces.map((_, i) => banniere(i, 0, 0.6)),
    );
    remplir(
      r.cone.current,
      pieces.map((_, i) => mat4(places[i].pos.x, places[i].pos.y + 2.75, places[i].pos.z)),
      pieces.map((p) => couleur(p)),
    );
    remplir(
      r.source.current,
      pieces.map((_, i) => mat4(places[i].pos.x, places[i].pos.y + 4.35, places[i].pos.z)),
      pieces.map((p) => couleur(p, 2)),
    );
    remplir(
      r.flaque.current,
      pieces.map((_, i) => mat4(places[i].pos.x, places[i].pos.y + 0.006, places[i].pos.z)),
      pieces.map((p) => couleur(p)),
    );
  }, [pieces, places, r.cartel, r.annee, r.cone, r.source, r.flaque, r.toile, r.tringle]);
  return (
    <group>
      <instancedMesh ref={r.cartel} args={[geo.cartel, mats.cartel, pieces.length]} />
      <instancedMesh ref={r.toile} args={[geo.toile, mats.toile, pieces.length]} />
      <instancedMesh ref={r.annee} args={[geo.annee, mats.annee, pieces.length]} />
      <instancedMesh ref={r.tringle} args={[geo.tringle, mats.tringle, pieces.length]} />
      <instancedMesh ref={r.cone} args={[geo.cone, mats.cone, pieces.length]} renderOrder={4} />
      <instancedMesh ref={r.source} args={[geo.source, mats.source, pieces.length]} />
      <instancedMesh ref={r.flaque} args={[geo.flaque, mats.flaque, pieces.length]} renderOrder={1} />
    </group>
  );
}

/* ─────────── pièces héros ─────────── */

const tmpBoite = new THREE.Box3();
const tmpV = new THREE.Vector3();

/** Mémoïsée : un changement d'année re-rend la page, jamais les centaines de maillages d'une pièce héros. */
const Heros = memo(function Heros({
  piece,
  i,
  place,
  onOuvrir,
  cam,
}: {
  piece: Piece;
  i: number;
  place: Place;
  onOuvrir: (i: number) => void;
  cam: { current: THREE.Vector3 };
}) {
  const Modele = useMemo<ComponentType>(() => modele(piece.model.slice(5)), [piece.model]);
  const plateau = useRef<THREE.Group>(null);
  const cadre = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ({
      pierre: new THREE.MeshStandardMaterial({ color: "#2b3035", roughness: 0.3, metalness: 0.2 }),
      liseré: new THREE.MeshStandardMaterial({ color: "#000000", emissive: piece.isFuture ? "#4fd3ff" : "#ffad52", emissiveIntensity: 1.8 }),
    }),
    [piece.isFuture],
  );
  // recadrage : le modèle tient dans 1,3 m de large et 1,5 m de haut, posé au centre du plateau
  useLayoutEffect(() => {
    const p = plateau.current;
    const g = cadre.current;
    if (!p || !g) return;
    p.rotation.set(0, 0, 0);
    g.scale.setScalar(1);
    g.position.set(0, 0, 0);
    // matrices à jour depuis la racine de la scène (sans cela, le modèle était décalé de sa place : il « s'enfuyait »)
    p.updateWorldMatrix(true, true);
    tmpBoite.setFromObject(g);
    if (tmpBoite.isEmpty()) return;
    const base = p.getWorldPosition(new THREE.Vector3());
    const echelle = p.getWorldScale(new THREE.Vector3()).x;
    const t = tmpBoite.getSize(tmpV).divideScalar(echelle);
    const k = Math.min(1.5 / Math.max(t.x, t.z, 1e-3), 1.6 / Math.max(t.y, 1e-3));
    const centre = tmpBoite.getCenter(new THREE.Vector3()).sub(base);
    p.worldToLocal(centre.add(base));
    const bas = new THREE.Vector3(0, tmpBoite.min.y, 0);
    g.scale.setScalar(k);
    g.position.set(-centre.x * k, -p.worldToLocal(bas.setX(base.x).setZ(base.z)).y * k, -centre.z * k);
  }, [Modele]);
  useFrame((_, dt) => {
    // seules les pièces proches tournent ; aucune n'est masquée (réapparaître coûtait une pause de 60 ms, mesuré)
    if (plateau.current && place.pos.distanceToSquared(cam.current) < 625) plateau.current.rotation.y += dt * 0.18;
  });
  return (
    <group position={place.pos} rotation={[0, place.ry, 0]}>
      <group
        onClick={(e) => {
          e.stopPropagation();
          onOuvrir(i);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <mesh material={mats.pierre} position={[0, 0.3, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.0, 1.05, 0.6, 64]} />
        </mesh>
        <mesh material={mats.liseré} position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.0, 0.014, 8, 96]} />
        </mesh>
        <group ref={plateau} position={[0, 0.6, 0]}>
          <group ref={cadre}>
            <Modele />
          </group>
        </group>
      </group>
    </group>
  );
});

/* ─────────── une aile, dans son repère ─────────── */

/**
 * Le contenu d'une aile (salle, gradins, vitrines, signalétique, pièces majeures), dans son repère local.
 * Le monde la pose derrière son arche. Mémoïsée : ses propriétés sont stables.
 */
export const AileContenu = memo(function AileContenu({
  pieces,
  langue,
  cam,
  onOuvrir,
  onPret,
}: {
  pieces: Piece[];
  langue: Langue;
  /** Position du visiteur dans le repère de l'aile (mise à jour à chaque image par le monde). */
  cam: { current: THREE.Vector3 };
  onOuvrir: (i: number) => void;
  /** Appelé quand les objets réels de l'aile sont installés. */
  onPret?: () => void;
}) {
  const geo = useMemo(() => geometrieAile(pieces), [pieces]);
  const places = geo.places;
  const heros = useMemo(() => pieces.map((p, i) => ({ p, i })).filter(({ p }) => p.isHero), [pieces]);
  return (
    <>
      <Salle geo={geo} langue={langue} />
      <Cristaux pieces={pieces} places={places} onOuvrir={onOuvrir} cam={cam} onPret={onPret} />
      <Signaletique pieces={pieces} places={places} langue={langue} />
      {heros.map(({ p, i }) => (
        <Heros key={p.id} piece={p} i={i} place={places[i]} onOuvrir={onOuvrir} cam={cam} />
      ))}
    </>
  );
});

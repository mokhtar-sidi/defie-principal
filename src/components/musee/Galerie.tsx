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
const DEMI_LARGEUR = 6;
const HAUTEUR = 5.6;
/** Le visiteur s'arrête à cette distance devant un cristal, et devant une pièce héros (m). */
const RECUL = 3.3;
const RECUL_HEROS = 4.8;
const OEIL = 1.58;
/** Marche dans une aile, en pièces par seconde (1 pièce = 8 m : 0,45 = 3,6 m/s, un pas pressé) et par seconde². */
const VMAX = 0.45;
const ACCEL = 0.9;
/** Au-delà de cet écart (en pièces), on ne marche plus : fondu de FONDU secondes, puis les derniers mètres à pied. */
const SAUT = 2.5;
const FONDU = 0.3;
/** Écart latéral maximal du visiteur quand il longe une pièce (m). */
const ECART = 2.1;

export interface Pilotage {
  /** Progression demandée, en pièces (réel). */
  cible: number;
  reduit: boolean;
  /** Regard libre (glisser à la souris), en radians ; revient à zéro au relâchement. */
  regard: { x: number; y: number };
}

const zDe = (i: number) => -i * PAS;
/** Bannières au millésime : suspendues derrière chaque pièce, d'un côté puis de l'autre, tournées vers l'allée. */
const Y_BANNIERE = 3.1;
const banniere = (i: number, dz: number, dy = 0) => {
  const cote = i % 2 === 0 ? -1 : 1;
  return mat4(cote * 2.9, Y_BANNIERE + dy, zDe(i) - 2.2 + dz, -cote * 0.38);
};
const lisse = (a: number, b: number, x: number) => {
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
diffuseColor.rgb = mix(vec3(0.6, 0.585, 0.56), vec3(0.62, 0.65, 0.67), fu) * ton * (1.0 - 0.35 * dalle);`,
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
diffuseColor.rgb = mix(vec3(0.83, 0.82, 0.8), vec3(0.81, 0.84, 0.86), fu) * grain * (1.0 - 0.4 * max(jointV, jointH));`,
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

/** Les objets réels des vitrines : un modèle Blender par emblème, partagé par toutes les pièces qui le portent. */
function Objets({ liste }: { liste: { p: Piece; i: number }[] }) {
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
        plateau.position.set(0, 1.004, zDe(i));
        plateau.rotation.y = i * 0.7;
        return plateau;
      }),
    [liste, gltfs, noms],
  );
  // plateaux tournants, seulement près du visiteur
  useFrame(({ camera }, dt) => {
    for (const c of copies) if (Math.abs(camera.position.z - c.position.z) < 30) c.rotation.y += dt * 0.3;
  });
  return (
    <>
      {copies.map((c, k) => (
        <primitive key={k} object={c} />
      ))}
    </>
  );
}

function Cristaux({ pieces, onOuvrir }: { pieces: Piece[]; onOuvrir: (i: number) => void }) {
  const liste = useMemo(() => pieces.map((p, i) => ({ p, i })).filter(({ p }) => !p.isHero), [pieces]);
  const geo = useMemo(
    () => ({
      socle: new RoundedBoxGeometry(0.8, 1.0, 0.8, 3, 0.02).translate(0, 0.5, 0),
      vitrine: new RoundedBoxGeometry(0.66, 0.62, 0.66, 2, 0.012).translate(0, 1.31, 0),
      lumiere: new THREE.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2).translate(0, 1.003, 0),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      socle: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35 }),
      vitrine: verre(),
      lumiere: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
    }),
    [],
  );
  const socles = useRef<THREE.InstancedMesh>(null);
  const lumieres = useRef<THREE.InstancedMesh>(null);
  const vitrines = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    remplir(
      socles.current,
      liste.map(({ i }) => mat4(0, 0, zDe(i))),
      liste.map(() => new THREE.Color("#eeeeec")),
    );
    // la plaque lumineuse du socle : l'objet est éclairé par en dessous, comme dans une vitrine
    remplir(
      lumieres.current,
      liste.map(({ i }) => mat4(0, 0, zDe(i))),
      liste.map(({ p }) => new THREE.Color(p.isFuture ? "#d6f5ff" : "#fff1dc").multiplyScalar(0.9)),
    );
    remplir(
      vitrines.current,
      liste.map(({ i }) => mat4(0, 0, zDe(i))),
      liste.map(({ p }) => new THREE.Color(p.isFuture ? "#e4f7ff" : "#fff6ea")),
    );
  }, [liste]);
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
        <Objets liste={liste} />
      </Suspense>
      <instancedMesh ref={vitrines} args={[geo.vitrine, mats.vitrine, liste.length]} renderOrder={3} onClick={clic} onPointerOver={survol} onPointerOut={sortie} />
    </group>
  );
}

/** Cartels (toutes les pièces), bannières suspendues au millésime de chaque pièce et flaques de lumière. */
function Signaletique({ pieces, langue }: { pieces: Piece[]; langue: Langue }) {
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
      cartel: attribut(new THREE.PlaneGeometry(0.64, 0.16), indices),
      annee: attribut(new THREE.PlaneGeometry(1.7, 0.85), indices),
      toile: new THREE.PlaneGeometry(2.1, 1.15),
      tringle: new THREE.CylinderGeometry(0.018, 0.018, 2.3, 8).rotateZ(Math.PI / 2),
      flaque: new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2),
    }),
    [indices],
  );
  const mats = useMemo(
    () => ({
      cartel: avecCase(new THREE.MeshStandardMaterial({ map: cartels.tex, roughness: 0.7 }), cartels),
      annee: avecCase(new THREE.MeshBasicMaterial({ alphaMap: annees.tex, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }), annees),
      toile: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, side: THREE.DoubleSide }),
      tringle: new THREE.MeshStandardMaterial({ color: "#d8dadc", metalness: 1, roughness: 0.2 }),
      flaque: new THREE.MeshBasicMaterial({ map: flaque, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.1 }),
    }),
    [cartels, annees, flaque],
  );
  const r = { cartel: useRef<THREE.InstancedMesh>(null), annee: useRef<THREE.InstancedMesh>(null), toile: useRef<THREE.InstancedMesh>(null), tringle: useRef<THREE.InstancedMesh>(null), flaque: useRef<THREE.InstancedMesh>(null) };
  useLayoutEffect(() => {
    remplir(
      r.cartel.current,
      // cartel incliné sur la face avant du socle (cristal) ou du piédestal (héros)
      pieces.map((p, i) => new THREE.Matrix4().compose(new THREE.Vector3(0, p.isHero ? 0.5 : 0.78, zDe(i) + (p.isHero ? 1.08 : 0.4)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0)), new THREE.Vector3(1, 1, 1))),
    );
    remplir(
      r.annee.current,
      pieces.map((_, i) => banniere(i, 0.02)),
      pieces.map((p) => new THREE.Color(p.isFuture ? "#7fdcff" : "#ffc27a").multiplyScalar(1.4)),
    );
    // la toile : vert de la salle, plus sombre (réel) ; verre fumé (futur)
    remplir(
      r.toile.current,
      pieces.map((_, i) => banniere(i, 0)),
      pieces.map((p) => new THREE.Color(p.isFuture ? "#232a30" : "#2a2622")),
    );
    remplir(
      r.tringle.current,
      pieces.map((_, i) => banniere(i, 0, 0.6)),
    );
    remplir(
      r.flaque.current,
      pieces.map((_, i) => mat4(0, 0.004, zDe(i))),
      pieces.map((p) => new THREE.Color(p.isFuture ? "#bfe9ff" : "#ffe4bd")),
    );
  }, [pieces, r.cartel, r.annee, r.flaque]);
  return (
    <group>
      <instancedMesh ref={r.cartel} args={[geo.cartel, mats.cartel, pieces.length]} receiveShadow />
      <instancedMesh ref={r.toile} args={[geo.toile, mats.toile, pieces.length]} />
      <instancedMesh ref={r.annee} args={[geo.annee, mats.annee, pieces.length]} />
      <instancedMesh ref={r.tringle} args={[geo.tringle, mats.tringle, pieces.length]} />
      <instancedMesh ref={r.flaque} args={[geo.flaque, mats.flaque, pieces.length]} renderOrder={1} />
    </group>
  );
}

/* ─────────── pièces héros ─────────── */

const tmpBoite = new THREE.Box3();
const tmpV = new THREE.Vector3();

/** Mémoïsée : un changement d'année re-rend la page, jamais les centaines de maillages d'une pièce héros. */
const Heros = memo(function Heros({ piece, i, onOuvrir, cam }: { piece: Piece; i: number; onOuvrir: (i: number) => void; cam: { current: THREE.Vector3 } }) {
  const Modele = useMemo<ComponentType>(() => modele(piece.model.slice(5)), [piece.model]);
  const racine = useRef<THREE.Group>(null);
  const plateau = useRef<THREE.Group>(null);
  const cadre = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ({
      pierre: new THREE.MeshStandardMaterial({ color: "#f1f2f2", roughness: 0.35 }),
      liseré: new THREE.MeshStandardMaterial({ color: "#000000", emissive: piece.isFuture ? "#4fd3ff" : "#ffad52", emissiveIntensity: 1.8 }),
    }),
    [piece.isFuture],
  );
  // recadrage : le modèle tient dans 1,5 m de large et 1,6 m de haut, posé au centre du plateau
  useLayoutEffect(() => {
    const p = plateau.current;
    const g = cadre.current;
    if (!p || !g) return;
    p.rotation.set(0, 0, 0);
    g.scale.setScalar(1);
    g.position.set(0, 0, 0);
    p.updateMatrixWorld(true);
    tmpBoite.setFromObject(g);
    if (tmpBoite.isEmpty()) return;
    const base = p.getWorldPosition(new THREE.Vector3());
    const t = tmpBoite.getSize(tmpV);
    const k = Math.min(1.5 / Math.max(t.x, t.z, 1e-3), 1.6 / Math.max(t.y, 1e-3));
    const centre = tmpBoite.getCenter(new THREE.Vector3()).sub(base);
    g.scale.setScalar(k);
    g.position.set(-centre.x * k, -(tmpBoite.min.y - base.y) * k, -centre.z * k);
  }, [Modele]);
  useFrame((_, dt) => {
    // seules les pièces proches tournent ; aucune n'est masquée : le plan lointain de la caméra (95 m) écarte
    // déjà les lointaines, et masquer puis réafficher une pièce coûtait une pause de 60 ms à sa réapparition (mesuré)
    if (plateau.current && Math.abs(cam.current.z - zDe(i)) < 60) plateau.current.rotation.y += dt * 0.18;
  });
  return (
    <group ref={racine} position={[0, 0, zDe(i)]}>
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
          <cylinderGeometry args={[1.05, 1.1, 0.6, 64]} />
        </mesh>
        <mesh material={mats.liseré} position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.05, 0.014, 8, 96]} />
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

/* ─────────── architecture ─────────── */

/** Écrasement vertical de la voûte (rayon 6 m : 5,7 m sous la clé). */
const VOUTE_Y = 0.95;

/**
 * Les arcs de lumière : un tous les 4 m, d'un bout à l'autre de la galerie, ambre au-dessus du réel et cyan
 * au-dessus des projections. Un seul maillage instancié.
 */
function Arcs({ longueur, debut, seuil }: { longueur: number; debut: number; seuil: number }) {
  const n = Math.floor(longueur / 4);
  const geo = useMemo(() => new THREE.TorusGeometry(DEMI_LARGEUR - 0.06, 0.045, 8, 64, Math.PI), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), []);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const ambre = new THREE.Color(1.0, 0.68, 0.32).multiplyScalar(1.6);
    const cyan = new THREE.Color(0.35, 0.85, 1.0).multiplyScalar(1.6);
    remplir(
      ref.current,
      Array.from({ length: n }, (_, k) => new THREE.Matrix4().compose(new THREE.Vector3(0, 0, debut - 2 - k * 4), new THREE.Quaternion(), new THREE.Vector3(1, VOUTE_Y, 1))),
      Array.from({ length: n }, (_, k) => (debut - 2 - k * 4 < seuil ? cyan : ambre)),
    );
  }, [n, debut, seuil]);
  return <instancedMesh ref={ref} args={[geo, mat, n]} />;
}

function Architecture({ longueur, debut, seuil, langue }: { longueur: number; debut: number; seuil: number; langue: Langue }) {
  const mats = useMemo(() => {
    const voute = matMur(seuil);
    voute.side = THREE.BackSide;
    return { sol: matSol(seuil), mur: matMur(seuil), voute };
  }, [seuil]);
  const zc = debut - longueur / 2;
  // le seuil « Aujourd'hui » : un portique de pierre, l'inscription sur le linteau
  const inscription = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 256;
    const x = c.getContext("2d")!;
    x.fillStyle = "#eceeef";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#1b2a33";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = '400 120px "Instrument Serif", Georgia, serif';
    x.fillText(langue === "fr" ? "Aujourd’hui  ·  au-delà, des projections" : "Today  ·  beyond, projections", 1024, 136);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [langue]);
  const pierre = useMemo(() => new THREE.MeshStandardMaterial({ color: "#eceeef", roughness: 0.35 }), []);
  const linteau = useMemo(() => new THREE.MeshStandardMaterial({ map: inscription, roughness: 0.75 }), [inscription]);
  return (
    <group>
      <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zc]} receiveShadow>
        <planeGeometry args={[DEMI_LARGEUR * 2, longueur]} />
      </mesh>
      {/* la voûte : un demi-cylindre de céramique, d'un seul tenant */}
      <mesh material={mats.voute} position={[0, 0, zc]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, VOUTE_Y]} receiveShadow>
        <cylinderGeometry args={[DEMI_LARGEUR, DEMI_LARGEUR, longueur, 96, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
      <Arcs longueur={longueur} debut={debut} seuil={seuil} />
      {[debut, debut - longueur].map((z, k) => (
        <mesh key={k} material={mats.mur} rotation={[0, k === 0 ? Math.PI : 0, 0]} position={[0, HAUTEUR / 2, z]}>
          <planeGeometry args={[DEMI_LARGEUR * 2, HAUTEUR]} />
        </mesh>
      ))}
      <group position={[0, 0, seuil]}>
        {[-1, 1].map((cote) => (
          <mesh key={cote} material={pierre} position={[cote * 4.6, 2.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 4.4, 0.9]} />
          </mesh>
        ))}
        <mesh material={pierre} position={[0, 4.75, 0]} castShadow>
          <boxGeometry args={[10.4, 0.7, 0.95]} />
        </mesh>
        <mesh material={linteau} position={[0, 4.75, 0.476]}>
          <planeGeometry args={[8.4, 0.6]} />
        </mesh>
      </group>
    </group>
  );
}

/* ─────────── la scène ─────────── */

/**
 * Mémoïsée : la page re-rend à chaque changement d'année (légende, frise) ; ses propriétés sont stables, la scène
 * ne se re-rend donc jamais pour autant (sans cela : pause mesurée de 60 à 90 ms à chaque année, pièces héros comprises).
 */
export default memo(function Galerie({
  pieces,
  langue,
  pilotage,
  onIndex,
  onOuvrir,
  onVoile,
}: {
  pieces: Piece[];
  langue: Langue;
  pilotage: { current: Pilotage };
  onIndex: (i: number) => void;
  onOuvrir: (i: number) => void;
  /** Opacité du voile de transition (0 à 1), pour les longs sauts. */
  onVoile: (o: number) => void;
}) {
  const { camera, gl, scene, size } = useThree();
  const n = pieces.length;
  const premierFutur = Math.max(1, pieces.findIndex((p) => p.isFuture));
  const seuil = zDe(premierFutur) + 6.8;
  const debut = RECUL_HEROS + 7;
  const longueur = debut - zDe(n - 1) + 9;

  // environnement de studio, généré localement (aucun fichier HDR à télécharger)
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.3;
    scene.fog = new THREE.Fog("#d9d3c9", 24, 88);
    scene.background = new THREE.Color("#d9d3c9");
    pm.dispose();
    return () => {
      env.dispose();
      scene.environment = null;
      scene.fog = null;
      scene.background = null;
    };
  }, [gl, scene]);
  // tous les shaders compilés en arrière-plan dès le chargement : aucune pause au premier affichage d'une pièce
  useEffect(() => {
    void gl.compileAsync(scene, camera);
  }, [gl, scene, camera]);

  const posCam = useRef(new THREE.Vector3(0, OEIL, RECUL_HEROS));
  const cle = useRef<THREE.DirectionalLight>(null);
  const projecteur = useRef<THREE.SpotLight>(null);
  const cibles = useMemo(() => ({ cle: new THREE.Object3D(), projecteur: new THREE.Object3D() }), []);
  const etat = useRef({ s: pilotage.current.cible, v: 0, saut: 0, tSaut: 0, foulee: 0, indice: -1, regard: { x: 0, y: 0 }, spot: new THREE.Vector3(0, 0, 0), t: 0 });
  const couleurs = useMemo(() => ({ passe: new THREE.Color("#d9d3c9"), futur: new THREE.Color("#dfe7ea"), tmp: new THREE.Color() }), []);
  const tmp = useMemo(() => ({ vise: new THREE.Vector3(), spot: new THREE.Vector3() }), []);
  const hauteur = (i: number) => (pieces[Math.max(0, Math.min(n - 1, i))]?.isHero ? 1.3 : 1.42);

  useFrame((_, dtBrut) => {
    const dt = Math.min(0.1, dtBrut);
    const e = etat.current;
    const P = pilotage.current;
    e.t += dt;
    // Le visiteur marche : vitesse plafonnée (pas pressé), accélération et freinage limités. Un long saut
    // (frise, défilement rapide sur plus de 2,5 pièces) n'est pas une glissade vertigineuse : un fondu,
    // puis les derniers mètres à pied.
    if (P.reduit) {
      e.s = P.cible;
      e.v = 0;
    } else {
      const reste = P.cible - e.s;
      if (e.saut === 0 && Math.abs(reste) > SAUT) {
        e.saut = 1;
        e.tSaut = 0;
      }
      if (e.saut === 1) {
        e.tSaut += dt;
        onVoile(Math.min(1, e.tSaut / FONDU));
        if (e.tSaut >= FONDU) {
          e.s = P.cible - Math.sign(reste) * 0.7;
          e.v = Math.sign(reste) * 0.3;
          e.saut = 2;
          e.tSaut = 0;
        }
      } else {
        if (e.saut === 2) {
          e.tSaut += dt;
          onVoile(Math.max(0, 1 - e.tSaut / FONDU));
          if (e.tSaut >= FONDU) e.saut = 0;
        }
        const d = P.cible - e.s;
        const voulue = Math.sign(d) * Math.min(VMAX, Math.sqrt(2 * ACCEL * Math.abs(d)));
        const dv = voulue - e.v;
        e.v += Math.sign(dv) * Math.min(Math.abs(dv), ACCEL * dt);
        const avant = e.s;
        e.s += e.v * dt;
        if (Math.sign(P.cible - e.s) !== Math.sign(P.cible - avant)) {
          e.s = P.cible;
          e.v = 0;
        }
        e.foulee += Math.abs(e.s - avant) * PAS;
      }
    }
    const s = Math.max(0, Math.min(n - 1, e.s));
    const i0 = Math.floor(s);
    const f = s - i0;

    const i = Math.round(s);
    if (i !== e.indice) {
      e.indice = i;
      onIndex(i);
    }

    // le visiteur : arrêté face à la pièce, il la contourne par un côté puis par l'autre
    const x = ECART * Math.sin(Math.PI * s);
    // balancement du pas : une foulée de 0,75 m, amplitude selon la vitesse
    const pas = P.reduit ? 0 : 0.016 * Math.abs(Math.sin((e.foulee / 0.75) * Math.PI)) * Math.min(1, Math.abs(e.v) / 0.25);
    const recul = (k: number) => (pieces[Math.max(0, Math.min(n - 1, k))]?.isHero ? RECUL_HEROS : RECUL);
    camera.position.set(x, OEIL + pas, zDe(s) + recul(i0) + (recul(i0 + 1) - recul(i0)) * lisse(0, 1, f));
    posCam.current.copy(camera.position);
    const w = lisse(0.32, 0.8, f);
    tmp.vise.set(0, hauteur(i0) + (hauteur(i0 + 1) - hauteur(i0)) * w, zDe(i0) + (zDe(Math.min(n - 1, i0 + 1)) - zDe(i0)) * w);
    camera.lookAt(tmp.vise);
    // regard libre : il suit la souris avec un peu d'inertie et revient seul
    const k = 1 - Math.exp(-dt / 0.12);
    e.regard.x += (P.regard.x - e.regard.x) * k;
    e.regard.y += (P.regard.y - e.regard.y) * k;
    camera.rotateY(e.regard.x);
    camera.rotateX(e.regard.y);
    const cam = camera as THREE.PerspectiveCamera;
    const fov = size.width < size.height ? 68 : 50;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // l'air change au seuil : brouillard et fond chauds, puis froids
    const fu = lisse(seuil + 4, seuil - 4, camera.position.z);
    couleurs.tmp.copy(couleurs.passe).lerp(couleurs.futur, fu);
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(couleurs.tmp);
    if (scene.background instanceof THREE.Color) scene.background.copy(couleurs.tmp);

    // lumière principale : au-dessus et en avant du visiteur, ombres sur ce qu'il regarde
    if (cle.current) {
      cle.current.position.set(camera.position.x + 3, 9, camera.position.z + 2);
      cibles.cle.position.set(0, 0, camera.position.z - 7);
      cibles.cle.updateMatrixWorld();
      cle.current.color.setRGB(1, 0.96 - 0.02 * fu, 0.9 + 0.08 * fu);
    }
    // projecteur : glisse vers la pièce regardée
    e.spot.lerp(tmp.spot.set(0, 0, zDe(i)), 1 - Math.exp(-dt / 0.35));
    if (projecteur.current) {
      projecteur.current.position.set(-1.6, HAUTEUR - 0.2, e.spot.z + 2.2);
      cibles.projecteur.position.set(0, 1.1, e.spot.z);
      cibles.projecteur.updateMatrixWorld();
    }
  });
  const heros = useMemo(() => pieces.map((p, i) => ({ p, i })).filter(({ p }) => p.isHero), [pieces]);

  return (
    <>
      <hemisphereLight args={["#f6f8fa", "#8a8580", 0.45]} />
      <primitive object={cibles.cle} />
      <primitive object={cibles.projecteur} />
      <directionalLight
        ref={cle}
        target={cibles.cle}
        intensity={1.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={30}
      />
      <spotLight ref={projecteur} target={cibles.projecteur} angle={0.36} penumbra={0.75} distance={16} decay={2} intensity={130} color="#fff4e4" />
      <Architecture longueur={longueur} debut={debut} seuil={seuil} langue={langue} />
      <Cristaux pieces={pieces} onOuvrir={onOuvrir} />
      <Signaletique pieces={pieces} langue={langue} />
      {heros.map(({ p, i }) => (
        <Heros key={p.id} piece={p} i={i} onOuvrir={onOuvrir} cam={posCam} />
      ))}
    </>
  );
});

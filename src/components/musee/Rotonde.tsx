"use client";

/**
 * La rotonde : le cœur du musée, ronde (aucun angle droit). Un mur cylindrique percé de sept arches (l'entrée et
 * les six ailes), une coupole à nervures de lumière, un oculus. Les galeries partent directement des arches : il n'y a
 * ni porte ni coupure, on passe du hall à une aile en marchant.
 *
 * Repère : centre de la rotonde en (0, 0, 0), Y en haut. L'arche d'angle a est en (R sin a, ·, R cos a).
 */
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { AILES, NOMS_AILES } from "@/data/musee";
import type { Langue } from "@/i18n/config";
import { matMur, matSol } from "./Galerie";

/** Rayon de la rotonde, hauteur du mur, demi-largeur et hauteur du pied des arches (m). */
export const R = 9;
const H = 6.6;
export const ARCHE_L = 1.75;
export const ARCHE_PIED = 3.0;
/** Distance du centre au mur d'entrée d'une galerie : l'embrasure de l'arche fait le lien (m). */
export const RG = 9.9;
/** Arche d'entrée du musée (angle 0) et position de chaque aile (angles, de gauche à droite face au nom du musée). */
export const ANGLE_ENTREE = 0;
export const ANGLES_AILES = [7, 6, 5, 3, 2, 1].map((k) => (k * Math.PI) / 4);
const ANGLE_TITRE = Math.PI;
const OUVERTURES = [ANGLE_ENTREE, ...ANGLES_AILES];
/** Le couloir d'entrée, au-delà de l'arche d'entrée (m). */
export const COULOIR_ENTREE = 12;
const LUMIERE = new THREE.Color(0.35, 0.85, 1.0);
/** Le hall est en lumière froide (celle du futur) : c'est le musée de 2046 qui reçoit. */
const FUTUR = 1e5;

export const direction = (a: number) => new THREE.Vector3(Math.sin(a), 0, Math.cos(a));

function gravure(lignes: { texte: string; police: string; y: number }[], w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const dessiner = () => {
    const x = c.getContext("2d")!;
    x.clearRect(0, 0, w, h);
    x.textAlign = "center";
    x.textBaseline = "middle";
    for (const l of lignes) {
      x.font = l.police;
      x.fillStyle = "#e8f3f7";
      x.fillText(l.texte, w / 2, l.y);
    }
    t.needsUpdate = true;
  };
  dessiner();
  void document.fonts?.load('400 84px "Michroma"').then(dessiner);
  return t;
}

/** Mur cylindrique de céramique ; les arches y sont découpées au pixel près (rejet dans le shader). */
function matMurRotonde() {
  const m = matMur(FUTUR);
  m.side = THREE.BackSide;
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.uniforms.uOuv = { value: OUVERTURES };
    sh.fragmentShader = sh.fragmentShader.replace("uniform float uSeuil;", `uniform float uSeuil;\nuniform float uOuv[${OUVERTURES.length}];`).replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
float angle = atan(vMonde.x, vMonde.z);
for (int j = 0; j < ${OUVERTURES.length}; j++) {
  float d = abs(atan(sin(angle - uOuv[j]), cos(angle - uOuv[j]))) * ${R.toFixed(1)};
  float dy = vMonde.y - ${ARCHE_PIED.toFixed(2)};
  if (d < ${ARCHE_L.toFixed(3)} && (dy < 0.0 || d * d + dy * dy < ${(ARCHE_L * ARCHE_L).toFixed(4)})) discard;
}`,
    );
  };
  return m;
}

/** Contour d'une arche en plein cintre (repère de l'arche : x latéral, y en haut), du pied gauche au pied droit. */
function contourArche(n = 40) {
  const pts: [number, number][] = [[-ARCHE_L, 0]];
  for (let k = 0; k <= n; k++) {
    const t = Math.PI - (k / n) * Math.PI;
    pts.push([ARCHE_L * Math.cos(t), ARCHE_PIED + ARCHE_L * Math.sin(t)]);
  }
  pts.push([ARCHE_L, 0]);
  return pts;
}

/** Embrasure : la surface intérieure de l'arche, du mur de la rotonde au mur d'entrée de la galerie. */
function geoEmbrasure() {
  const pts = contourArche();
  const pos: number[] = [];
  const idx: number[] = [];
  pts.forEach(([x, y], k) => {
    pos.push(x, y, R - 0.2, x, y, RG + 0.02);
    if (k > 0) {
      const a = (k - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Le couloir d'entrée : murs droits et voûte en plein cintre, d'où l'on arrive. */
function CouloirEntree({ mats }: { mats: { sol: THREE.Material; mur: THREE.Material; voute: THREE.Material; arc: THREE.Material } }) {
  const L = COULOIR_ENTREE;
  const l = ARCHE_L + 0.45;
  const pied = 2.6;
  return (
    <group position={[0, 0, RG]}>
      <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, L / 2]} receiveShadow>
        <planeGeometry args={[l * 2, L]} />
      </mesh>
      {[-1, 1].map((c) => (
        <mesh key={c} material={mats.mur} rotation={[0, (-c * Math.PI) / 2, 0]} position={[c * l, pied / 2, L / 2]}>
          <planeGeometry args={[L, pied]} />
        </mesh>
      ))}
      <mesh material={mats.voute} position={[0, pied, L / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[l, l, L, 48, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
      {Array.from({ length: Math.floor(L / 2) }, (_, k) => (
        <mesh key={k} material={mats.arc} position={[0, pied, 1 + k * 2]}>
          <torusGeometry args={[l - 0.04, 0.03, 6, 40, Math.PI]} />
        </mesh>
      ))}
      <mesh material={mats.mur} rotation={[0, Math.PI, 0]} position={[0, 2.5, L]}>
        <planeGeometry args={[l * 2, 5]} />
      </mesh>
    </group>
  );
}

/** Zone cliquable d'une aile : la baie et le nom gravé au-dessus. */
function Baie({ i, onChoix, onSurvol }: { i: number; onChoix: (i: number) => void; onSurvol: (i: number | null) => void }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }), []);
  return (
    <mesh
      material={mat}
      position={[0, 3.1, R - 0.7]}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onChoix(i);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onSurvol(i);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
        onSurvol(null);
      }}
    >
      <planeGeometry args={[5.6, 6.2]} />
    </mesh>
  );
}

export function Rotonde({
  langue,
  eclat,
  onChoix,
  onSurvol,
}: {
  langue: Langue;
  /** Éclat de chaque baie (0 à 1) : survol, choix. */
  eclat: { current: number[] };
  onChoix: (i: number) => void;
  onSurvol: (i: number | null) => void;
}) {
  const mats = useMemo(() => {
    const voute = matMur(FUTUR);
    voute.side = THREE.BackSide;
    const embrasure = matMur(FUTUR);
    embrasure.side = THREE.DoubleSide;
    return {
      sol: matSol(FUTUR),
      mur: matMur(FUTUR),
      rotonde: matMurRotonde(),
      voute,
      embrasure,
      coupole: new THREE.MeshStandardMaterial({ color: "#5b6166", roughness: 0.5, side: THREE.BackSide }),
      oculus: new THREE.MeshBasicMaterial({ color: new THREE.Color("#f4fbff").multiplyScalar(2.2), toneMapped: false }),
      arc: new THREE.MeshBasicMaterial({ color: LUMIERE.clone().multiplyScalar(1.6), toneMapped: false }),
      baies: AILES.map(() => new THREE.MeshBasicMaterial({ color: LUMIERE.clone(), toneMapped: false })),
    };
  }, []);
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(contourArche().map(([x, y]) => new THREE.Vector3(x * 1.03, y > 0 ? y + 0.05 : 0, 0)));
    return { embrasure: geoEmbrasure(), liseré: new THREE.TubeGeometry(c, 96, 0.045, 8, false) };
  }, []);
  const titre = useMemo(
    () =>
      gravure(
        [
          { texte: langue === "fr" ? "Mémoires de 2046" : "Memories of 2046", police: '400 112px "Michroma", sans-serif', y: 170 },
          { texte: "2006  ·  2026  ·  2046", police: '500 54px "JetBrains Mono", monospace', y: 330 },
        ],
        2048,
        400,
      ),
    [langue],
  );
  const noms = useMemo(
    () =>
      AILES.map((a, i) =>
        gravure(
          [
            { texte: String(i + 1).padStart(2, "0"), police: '500 44px "JetBrains Mono", monospace', y: 60 },
            { texte: NOMS_AILES[a][langue], police: '400 84px "Michroma", sans-serif', y: 160 },
          ],
          2048,
          240,
        ),
      ),
    [langue],
  );
  // le liseré de chaque baie s'avive au survol et au choix
  useFrame(() => {
    mats.baies.forEach((m, i) => m.color.copy(LUMIERE).multiplyScalar(1.1 + 2.4 * eclat.current[i]));
  });
  return (
    <group>
      {/* sol, anneaux de lumière */}
      <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[R + 0.05, 128]} />
      </mesh>
      <mesh material={mats.arc} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[3.0, 3.07, 128]} />
      </mesh>
      <mesh material={mats.arc} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[0.6, 0.66, 64]} />
      </mesh>
      {/* le mur cylindrique, percé des sept arches */}
      <mesh material={mats.rotonde} position={[0, H / 2, 0]} receiveShadow>
        <cylinderGeometry args={[R, R, H, 192, 1, true]} />
      </mesh>
      {/* chaque arche : embrasure, sol de l'embrasure, liseré de lumière ; nom gravé au-dessus des ailes */}
      {OUVERTURES.map((a, k) => (
        <group key={k} rotation={[0, a, 0]}>
          <mesh geometry={geo.embrasure} material={mats.embrasure} />
          <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, (R + RG) / 2]}>
            <planeGeometry args={[ARCHE_L * 2, RG - R + 0.4]} />
          </mesh>
          <mesh geometry={geo.liseré} material={k === 0 ? mats.arc : mats.baies[k - 1]} position={[0, 0, R - 0.22]} />
          {k > 0 && (
            <mesh position={[0, 5.45, R - 0.55]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[6.2, 0.73]} />
              <meshBasicMaterial map={noms[k - 1]} transparent depthWrite={false} toneMapped={false} color={[1.4, 1.6, 1.7]} />
            </mesh>
          )}
          {k > 0 && <Baie i={k - 1} onChoix={onChoix} onSurvol={onSurvol} />}
        </group>
      ))}
      {/* le nom du musée, face à l'entrée */}
      <mesh position={[0, 3.3, -(R - 0.6)]}>
        <planeGeometry args={[5.6, 1.1]} />
        <meshBasicMaterial map={titre} transparent depthWrite={false} toneMapped={false} color={[1.4, 1.6, 1.7]} />
      </mesh>
      {/* corniche de lumière, coupole, nervures, oculus */}
      <mesh material={mats.arc} position={[0, H - 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R - 0.06, 0.04, 6, 192]} />
      </mesh>
      <mesh material={mats.coupole} position={[0, H, 0]} scale={[1, 0.5, 1]}>
        <sphereGeometry args={[R, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {Array.from({ length: 12 }, (_, k) => (
        <mesh key={k} material={mats.arc} position={[0, H, 0]} rotation={[0, (k * Math.PI) / 6, 0]} scale={[1, 0.5, 1]}>
          <torusGeometry args={[R - 0.05, 0.035, 6, 64, Math.PI / 2]} />
        </mesh>
      ))}
      <mesh material={mats.oculus} position={[0, H + R * 0.5 - 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 48]} />
      </mesh>
      <CouloirEntree mats={mats} />
    </group>
  );
}

void ANGLE_TITRE;

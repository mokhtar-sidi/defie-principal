"use client";

/**
 * Relief générique : toute pièce sans modèle sur mesure s'expose sous la forme d'un pictogramme en relief
 * (le dessin simplifié du musée, extrudé), debout sur une petite stèle qui porte l'année en chiffres à segments.
 *  - pièce RÉELLE (documentée) : laiton poli, dessin gravé sombre ;
 *  - pièce IMAGINÉE : porcelaine d'ivoire, avec un liseré pointillé de pastilles de laiton ;
 *  - pictogramme manquant ou illisible : médaillon de laiton gravé de l'emblème de la salle.
 * Contrat du registre (types.ts) : origine = centre de la base, +Y vers le haut, 1 unité = 1 m ; léger (< 8 000 triangles).
 * Les matériaux sont propres à chaque instance (la salle les assombrit pour les pièces hors filtre) ;
 * les géométries sont partagées et mises en cache (voir relief/geometry.ts).
 */
import { useEffect, useMemo, type ComponentType } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { getPiece, getSalle, type Piece } from "@/data/collection";
import { getPicto, type Picto } from "@/data/pictos";
import { yearGeometry } from "./relief/digits";
import { glyphFor, strokeGlyph } from "./relief/glyphs";
import { RELIEF, STUD_R, getReliefGeo } from "./relief/geometry";
import { parseTailleReelleCm } from "./relief/taille";
import type { ExhibitMeta, ExhibitProps } from "./types";

/** Stèle (mètres) : largeur, hauteur, profondeur. */
const SLAB = { w: 0.46, h: 0.075, d: 0.15 } as const;
/** Épaisseur des liserés de laiton du haut et du bas de la stèle. */
const LIP_TOP = 0.006;
const LIP_LOW = 0.007;
/** Le relief s'enfonce de 3 mm dans la stèle (donc dans son liseré du haut). */
const SINK = 0.003;
/** Rayon du médaillon de repli. */
const COIN_R = 0.21;
const COIN_THICK = 0.03;

/** Hauteur totale et rayon d'emprise annoncés au registre. */
export const RELIEF_HEIGHT = SLAB.h + RELIEF.fitH - SINK;
export const RELIEF_RADIUS = Math.hypot(SLAB.w / 2, SLAB.d / 2) * 0.9;

/** Dessin de secours pour les essais de la scène (développement uniquement) : `window.__reliefPictos = { slug: picto }`. */
function pictoDe(slug: string): Picto | undefined {
  const officiel = getPicto(slug);
  if (officiel || process.env.NODE_ENV === "production" || typeof window === "undefined") return officiel;
  return (window as unknown as { __reliefPictos?: Record<string, Picto> }).__reliefPictos?.[slug];
}

/* ─────────── matériaux (propres à l'instance) ─────────── */

function makeMaterials(imagine: boolean) {
  const brass = new THREE.MeshStandardMaterial({ color: "#dcb766", metalness: 0.88, roughness: 0.34, envMapIntensity: 1.5 });
  const body = imagine
    ? new THREE.MeshPhysicalMaterial({ color: "#f1e8d3", roughness: 0.3, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 1.2 })
    : brass;
  const trait = new THREE.MeshStandardMaterial({
    color: imagine ? "#6b6048" : "#3d2a0c",
    roughness: 0.6,
    metalness: 0.2,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stone = new THREE.MeshStandardMaterial({ color: "#23222b", roughness: 0.38, metalness: 0.25, envMapIntensity: 1.2 });
  // pastilles du liseré : un laiton plus profond que le corps, pour se détacher de la porcelaine claire
  const stud = new THREE.MeshStandardMaterial({ color: "#a9782a", metalness: 0.9, roughness: 0.28, envMapIntensity: 1.7 });
  return { brass, body, trait, stone, stud };
}

/* ─────────── médaillon de repli ─────────── */

function makeCoinTexture(icone: string, imagine: boolean): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(S * 0.42, S * 0.36, S * 0.05, S / 2, S / 2, S * 0.62);
  if (imagine) {
    g.addColorStop(0, "#fbf5e6");
    g.addColorStop(1, "#d9cfb6");
  } else {
    g.addColorStop(0, "#efd08a");
    g.addColorStop(1, "#b88f43");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  // anneau gravé et emblème
  ctx.strokeStyle = imagine ? "rgba(107,96,72,0.9)" : "rgba(61,42,12,0.85)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.4, 0, Math.PI * 2);
  ctx.stroke();
  strokeGlyph(ctx, glyphFor(icone), S / 2, S / 2, S * 0.5, 10);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function Coin({ icone, imagine, mats }: { icone: string; imagine: boolean; mats: ReturnType<typeof makeMaterials> }) {
  const tex = useMemo(() => makeCoinTexture(icone, imagine), [icone, imagine]);
  useEffect(() => () => tex.dispose(), [tex]);
  const face = useMemo(
    () => new THREE.MeshStandardMaterial({ map: tex, color: "#ffffff", metalness: imagine ? 0 : 0.7, roughness: 0.42, envMapIntensity: 1.2 }),
    [tex, imagine],
  );
  useEffect(() => () => face.dispose(), [face]);
  const studs = useMemo(() => {
    if (!imagine) return null;
    const n = 40;
    const ring = COIN_R - 0.0185;
    const dome = new THREE.SphereGeometry(STUD_R, 7, 2, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2); // calotte vers +Z
    const parts = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return dome.clone().translate(Math.cos(a) * ring, Math.sin(a) * ring, COIN_THICK / 2 + 0.0008);
    });
    dome.dispose();
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
  }, [imagine]);
  useEffect(() => () => studs?.dispose(), [studs]);
  return (
    <group position={[0, SLAB.h + COIN_R - SINK, 0]}>
      {/* le cylindre est couché : son axe devient z, la face regarde le visiteur */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={[mats.body, mats.body, mats.stone]}>
        <cylinderGeometry args={[COIN_R, COIN_R, COIN_THICK, 56]} />
      </mesh>
      <mesh position={[0, 0, COIN_THICK / 2 + 0.0004]} material={face}>
        <circleGeometry args={[COIN_R * 0.97, 56]} />
      </mesh>
      {studs && <mesh geometry={studs} material={mats.stud} />}
    </group>
  );
}

/* ─────────── composant ─────────── */

/** Pièces sans modèle sur mesure : relief du pictogramme (ou médaillon) sur sa stèle datée. */
export function Relief({ slug }: { slug: string } & ExhibitProps) {
  const piece = getPiece(slug);
  const imagine = piece?.statut === "imagine";
  const icone = (piece && getSalle(piece.salle)?.icone) || "sparkle";
  const year = piece ? String(piece.annee) : "";

  const geo = useMemo(() => getReliefGeo(slug, pictoDe(slug), imagine), [slug, imagine]);
  const mats = useMemo(() => makeMaterials(imagine), [imagine]);
  useEffect(
    () => () => {
      mats.brass.dispose();
      mats.body.dispose();
      mats.trait.dispose();
      mats.stone.dispose();
      mats.stud.dispose();
    },
    [mats],
  );
  const digits = useMemo(() => (year ? yearGeometry(year) : null), [year]);

  return (
    <group>
      {/* stèle : un noyau de pierre pris entre deux liserés de laiton qui débordent de 4 mm
          (les faces ne sont jamais coplanaires entre elles : pas de moiré) */}
      <mesh position={[0, (LIP_LOW + SLAB.h - LIP_TOP) / 2, 0]} material={mats.stone}>
        <boxGeometry args={[SLAB.w, SLAB.h - LIP_TOP - LIP_LOW, SLAB.d]} />
      </mesh>
      <mesh position={[0, SLAB.h - LIP_TOP / 2, 0]} material={mats.brass}>
        <boxGeometry args={[SLAB.w + 0.008, LIP_TOP, SLAB.d + 0.008]} />
      </mesh>
      <mesh position={[0, LIP_LOW / 2, 0]} material={mats.brass}>
        <boxGeometry args={[SLAB.w + 0.008, LIP_LOW, SLAB.d + 0.008]} />
      </mesh>
      {/* année en relief sur la face avant */}
      {digits && <mesh geometry={digits.geometry} position={[0, SLAB.h / 2 + 0.0005, SLAB.d / 2]} material={mats.brass} />}

      {/* le dessin, debout sur la stèle */}
      {geo ? (
        <group position={[0, SLAB.h - SINK, 0]}>
          <mesh geometry={geo.body} material={mats.body} />
          {geo.traits && <mesh geometry={geo.traits} material={mats.trait} />}
          {geo.studs && <mesh geometry={geo.studs} material={mats.stud} />}
        </group>
      ) : (
        <Coin icone={icone} imagine={imagine} mats={mats} />
      )}
    </group>
  );
}

/* ─────────── fabrique de métas ─────────── */

const metas = new Map<string, ExhibitMeta>();

/**
 * Entrée de registre d'une pièce sans modèle sur mesure (mise en cache : composant stable par pièce).
 * `realSizeCm` est tiré de `tailleReelle` ; `display` est toujours « plinth » ; `generic: true` signale un relief.
 */
export function reliefMeta(piece: Piece): ExhibitMeta {
  let meta = metas.get(piece.slug);
  if (!meta) {
    const slug = piece.slug;
    const Component: ComponentType<ExhibitProps> = function ReliefExhibit(props) {
      return <Relief slug={slug} {...props} />;
    };
    Component.displayName = `Relief(${slug})`;
    meta = {
      slug,
      Component,
      realSizeCm: parseTailleReelleCm(piece.tailleReelle),
      height: RELIEF_HEIGHT,
      radius: RELIEF_RADIUS,
      display: "plinth",
      generic: true,
      yaw: -0.2,
    };
    metas.set(slug, meta);
  }
  return meta;
}

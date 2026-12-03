"use client";

/**
 * Maquette 3D du musée « Mémoires de 2046 », dessinée au trait (inspiration d'expérience : saydnaya.amnesty.org —
 * ni code ni modèle repris) : arêtes d'architecte à l'encre, murs d'ivoire translucides, pièces et objets-repères
 * visibles à l'intérieur. Hall circulaire à coupole avec le cadran 2006 → 2046, quatre ailes à 45° (toit et objet-repère propres à chaque
 * salle), porche à porte verte patinée sous un auvent de panneaux dans le creux de l'entrée, socle de maquette, arbres et visiteurs.
 *
 * Aucun éclairage : matériaux sans lumière (ombrage cuit dans les sommets) → rendu identique dans toutes les scènes.
 * Géométries construites une fois (parts.ts) ; survol, sélection et transparence ne touchent que des couleurs et opacités.
 * Règle d'or : le survol et la sélection teintent le lieu à SA couleur ; jamais de vert vif (réservé au focus clavier).
 */
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ANGLE_AILE, MAQUETTE, type LieuSlug } from "@/components/three/museumLayout";
import { SALLES, type SalleSlug } from "@/data/collection";
import { useQuality } from "@/lib/quality";
import { ORDRE } from "../layout";
import { BRASS_LINE, INDIGO_LINE, INK, damp } from "./kit";
import { buildHall, buildPorch, buildSite, buildWing, type PlaceGeo } from "./parts";

export interface MuseumBuildingProps {
  /** Opacité de la coque, 0 (transparente : on voit les salles) à 1 (opaque). Défaut 0,4. */
  shellOpacity?: number;
  /** Lieu survolé (surligné). Absent : la maquette gère elle-même son survol. */
  hovered?: LieuSlug | null;
  /** Lieu actif / sélectionné (surligné plus fort). */
  active?: LieuSlug | null;
  /** Rotation propre de la maquette en rad/s (0 = fixe). Ignorée si le visiteur préfère moins de mouvement : à gérer côté page. */
  autoRotate?: number;
  onHover?: (slug: LieuSlug | null) => void;
  onSelect?: (slug: LieuSlug) => void;
  /** Sol uni + quadrillage léger (défaut oui). */
  ground?: boolean;
  /** Fond ivoire + brume (défaut oui). Mettre false pour laisser voir le DOM derrière le canvas. */
  atmosphere?: boolean;
}

/** Teinte de survol / sélection de chaque lieu : la couleur de sa salle ; hall et entrée restent sobres. */
const TINT: Record<LieuSlug, string> = {
  ...(Object.fromEntries(SALLES.map((s) => [s.slug, s.teinte])) as Record<SalleSlug, string>),
  hall: "#a08a5c",
  entree: MAQUETTE.porte,
};
/** Lavis permanent du dallage (la salle se reconnaît même sans survol). */
const WASH: Record<LieuSlug, number> = { numerique: 0.16, espace: 0.18, sante: 0.2, energie: 0.2, hall: 0.05, entree: 0 };

const WHITE = new THREE.Color(1, 1, 1);
const INK_C = new THREE.Color(INK);
const BRASS_C = new THREE.Color(BRASS_LINE);
const INDIGO_C = new THREE.Color(INDIGO_LINE);
const noRaycast = () => null;

/* ───────────── géométries (construites une fois par palier de qualité) ───────────── */
interface ModelGeo {
  wings: Partial<Record<SalleSlug, PlaceGeo>>;
  hall: PlaceGeo;
  porch: PlaceGeo;
  site: PlaceGeo;
}
function buildModel(low: boolean): ModelGeo {
  return {
    wings: Object.fromEntries(ORDRE.map((slug) => [slug, buildWing(slug, low)])) as Partial<Record<SalleSlug, PlaceGeo>>,
    hall: buildHall(low),
    porch: buildPorch(low),
    site: buildSite(low),
  };
}

type Bind = (slug: LieuSlug) => {
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
};

interface PlaceProps {
  slug: LieuSlug;
  geo: PlaceGeo;
  /** Surbrillance visée (0 repos, 0,65 survol, 1 actif). */
  level: number;
  /** Opacité de la coque réglée par le curseur (0..1). */
  shell: number;
  bind: Bind;
  /** Rotation de l'aile autour de Y (les ailes sont construites dans leur repère local). */
  rotY?: number;
}

/** Un lieu de la maquette : coque translucide, arêtes, dallage, détails en traits, éléments opaques. */
function Place({ slug, geo, level, shell, bind, rotY = 0 }: PlaceProps) {
  const hi = useRef(0);
  const live = useRef({ level, shell });
  useEffect(() => {
    live.current = { level, shell };
  });
  const shellM = useRef<THREE.MeshBasicMaterial>(null);
  const edgeM = useRef<THREE.LineBasicMaterial>(null);
  const floorM = useRef<THREE.MeshBasicMaterial>(null);
  const brassM = useRef<THREE.LineBasicMaterial>(null);
  const indigoM = useRef<THREE.LineBasicMaterial>(null);
  const ringM = useRef<THREE.MeshBasicMaterial>(null);
  const ringO = useRef<THREE.Mesh>(null);
  const tint = useMemo(() => new THREE.Color(TINT[slug]), [slug]);
  const tintDark = useMemo(() => new THREE.Color(TINT[slug]).multiplyScalar(0.5), [slug]);
  const events = bind(slug);

  useFrame((_, dt) => {
    const { level: target, shell: s } = live.current;
    hi.current = damp(hi.current, target, 9, Math.min(dt, 0.05));
    const h = hi.current;
    const faceOp = 0.05 + 0.8 * s;
    const lineOp = 0.42 + 0.2 * s;
    if (shellM.current) {
      shellM.current.color.copy(WHITE).lerp(tint, 0.6 * h);
      shellM.current.opacity = faceOp + (1 - faceOp) * 0.2 * h;
    }
    if (edgeM.current) {
      edgeM.current.color.copy(INK_C).lerp(tintDark, 0.75 * h);
      edgeM.current.opacity = Math.min(1, lineOp + 0.55 * h);
    }
    if (floorM.current) floorM.current.color.copy(WHITE).lerp(tint, (WASH[slug] ?? 0.16) + 0.5 * h);
    const detail = Math.min(1, 0.55 + 0.25 * s + 0.35 * h);
    if (brassM.current) brassM.current.opacity = detail;
    if (indigoM.current) indigoM.current.opacity = detail;
    // ruban vert vif : sélection seulement (niveau 1), jamais au survol (0,65)
    const k = Math.min(1, Math.max(0, (h - 0.7) / 0.3));
    if (ringM.current) ringM.current.opacity = k * k * (3 - 2 * k);
    if (ringO.current) ringO.current.visible = k > 0.01;
  });

  return (
    <group rotation={[0, rotY, 0]}>
      {geo.floor && (
        <mesh geometry={geo.floor} {...events}>
          <meshBasicMaterial ref={floorM} vertexColors toneMapped={false} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
        </mesh>
      )}
      {geo.floorLines && (
        <lineSegments geometry={geo.floorLines} renderOrder={3} raycast={noRaycast}>
          <lineBasicMaterial color={INK} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
        </lineSegments>
      )}
      {geo.solid && (
        <mesh geometry={geo.solid} {...events}>
          <meshBasicMaterial vertexColors toneMapped={false} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
        </mesh>
      )}
      {geo.solidEdges && (
        <lineSegments geometry={geo.solidEdges} renderOrder={3} raycast={noRaycast}>
          <lineBasicMaterial color={INK} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
        </lineSegments>
      )}
      {geo.solidBrass && (
        <lineSegments geometry={geo.solidBrass} renderOrder={3} raycast={noRaycast}>
          <lineBasicMaterial color={BRASS_C} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
        </lineSegments>
      )}
      {geo.ring && (
        <mesh ref={ringO} geometry={geo.ring} renderOrder={1} raycast={noRaycast} visible={false}>
          <meshBasicMaterial ref={ringM} vertexColors transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {geo.faces && (
        <mesh geometry={geo.faces} renderOrder={2} {...events}>
          <meshBasicMaterial ref={shellM} vertexColors transparent opacity={0.05 + 0.8 * shell} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
      {geo.edges && (
        <lineSegments geometry={geo.edges} renderOrder={3} raycast={noRaycast}>
          <lineBasicMaterial ref={edgeM} color={INK} transparent opacity={0.42 + 0.2 * shell} depthWrite={false} toneMapped={false} />
        </lineSegments>
      )}
      {geo.brass && (
        <lineSegments geometry={geo.brass} renderOrder={3} raycast={noRaycast}>
          <lineBasicMaterial ref={brassM} color={BRASS_C} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
        </lineSegments>
      )}
      {geo.indigo && (
        <lineSegments geometry={geo.indigo} renderOrder={3} raycast={noRaycast}>
          <lineBasicMaterial ref={indigoM} color={INDIGO_C} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
        </lineSegments>
      )}
    </group>
  );
}

/** Sol uni clair + quadrillage d'architecte très léger. */
export function MuseumGround({ radius = 90 }: { radius?: number }) {
  const grid = useMemo(() => {
    const g = new THREE.GridHelper(radius * 2, radius, MAQUETTE.arete, MAQUETTE.arete);
    const m = g.material as THREE.LineBasicMaterial;
    m.transparent = true;
    m.opacity = 0.06;
    m.depthWrite = false;
    m.toneMapped = false;
    g.position.y = 0.004;
    return g;
  }, [radius]);
  useEffect(
    () => () => {
      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
    },
    [grid],
  );
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01}>
        <circleGeometry args={[radius, 72]} />
        <meshBasicMaterial color={MAQUETTE.sol} toneMapped={false} />
      </mesh>
      <primitive object={grid} />
    </>
  );
}

/** Fond ivoire et brume lointaine (à placer une fois par scène). */
export function MuseumAtmosphere() {
  return (
    <>
      <color attach="background" args={[MAQUETTE.sol]} />
      <fog attach="fog" args={[MAQUETTE.sol, 72, 150]} />
    </>
  );
}

export function MuseumBuilding({ shellOpacity = 0.4, hovered, active = null, autoRotate = 0, onHover, onSelect, ground = true, atmosphere = true }: MuseumBuildingProps) {
  const { tier } = useQuality();
  const low = tier === "low";
  const model = useMemo(() => buildModel(low), [low]);
  const dom = useThree((s) => s.gl.domElement);
  const root = useRef<THREE.Group>(null);

  const shell = Math.min(1, Math.max(0, shellOpacity));
  const interactive = !!(onHover || onSelect);
  const [local, setLocal] = useState<LieuSlug | null>(null);
  const hov = hovered !== undefined ? hovered : local;
  const level = (slug: LieuSlug) => (active === slug ? 1 : hov === slug ? 0.65 : 0);

  const emitted = useRef<LieuSlug | null>(null);
  const cb = useRef({ onHover, onSelect });
  useEffect(() => {
    cb.current = { onHover, onSelect };
  });
  useEffect(() => () => void (dom.style.cursor = ""), [dom]);

  const over = useCallback(
    (slug: LieuSlug) => {
      if (emitted.current === slug) return;
      emitted.current = slug;
      dom.style.cursor = "pointer";
      setLocal(slug);
      cb.current.onHover?.(slug);
    },
    [dom],
  );
  const out = useCallback(
    (slug: LieuSlug) => {
      if (emitted.current !== slug) return;
      emitted.current = null;
      dom.style.cursor = "";
      setLocal(null);
      cb.current.onHover?.(null);
    },
    [dom],
  );

  const bind: Bind = (slug) =>
    interactive
      ? {
          onPointerOver: (e) => {
            if (e.buttons > 0) return; // en train de tourner la caméra : pas de survol
            e.stopPropagation();
            over(slug);
          },
          onPointerOut: () => out(slug),
          onClick: (e) => {
            if (e.delta > 4) return; // fin d'un glissement, pas un clic
            e.stopPropagation();
            cb.current.onSelect?.(slug);
          },
        }
      : {};

  useFrame((_, dt) => {
    if (autoRotate && root.current) root.current.rotation.y += autoRotate * Math.min(dt, 0.05);
  });

  return (
    <>
      {atmosphere && <MuseumAtmosphere />}
      {ground && <MuseumGround />}
      <group ref={root}>
        <Place slug="entree" geo={model.site} level={0} shell={shell} bind={() => ({})} />
        {ORDRE.map((slug) => {
          const geo = model.wings[slug];
          return geo ? <Place key={slug} slug={slug} geo={geo} level={level(slug)} shell={shell} bind={bind} rotY={-ANGLE_AILE[slug]} /> : null;
        })}
        <Place slug="hall" geo={model.hall} level={level("hall")} shell={shell} bind={bind} />
        <Place slug="entree" geo={model.porch} level={level("entree")} shell={shell} bind={bind} />
      </group>
    </>
  );
}

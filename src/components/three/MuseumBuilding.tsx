"use client";

/**
 * Maquette 3D du musée, dessinée au trait (arêtes encre, faces translucides, pièces visibles à l'intérieur).
 * Inspiration d'expérience : saydnaya.amnesty.org (voir docs/EXPERIENCE-SAYDNAYA.md) — ni code ni modèle repris.
 *
 * ⚠️ STUB FONCTIONNEL — propriétaire final : agent « plan ». Il peut remplacer le contenu de ce fichier
 * par une maquette plus riche à condition de GARDER cette API (accueil et visite l'importent).
 * Les positions viennent de ./museumLayout (source unique) ; ne pas coder de coordonnées ailleurs.
 *
 * Usage (dans un <Canvas>, ex. via SceneCanvas) :
 *   <MuseumBuilding shellOpacity={0.4} hovered={hover} active={active} onHover={setHover} onSelect={(s) => …} />
 *   - accueil : autoRotate={0.08} (rad/s), PAS d'OrbitControls (ils bloquent le défilement tactile)
 *   - plan    : <CameraRig …/> (OrbitControls bornés) + <ModelLabel …/> par lieu
 * Règle d'or : le survol et la sélection surlignent la salle à SA teinte ; le vert vif est réservé au focus clavier
 * et à l'anneau de sélection d'une pièce en salle.
 */
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type DependencyList } from "react";
import * as THREE from "three";
import { SALLES, type SalleSlug } from "@/data/collection";
import { DIM, MAQUETTE, type LieuSlug, type Vec3 } from "./museumLayout";

export interface MuseumBuildingProps {
  /** Opacité de la coque, 0 (transparente : on voit les salles) à 1 (opaque). Défaut 0,4. */
  shellOpacity?: number;
  /** Lieu survolé (surligné). */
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

const TEINTE = Object.fromEntries(SALLES.map((s) => [s.slug, s.teinte])) as Record<SalleSlug, string>;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const FACE = new THREE.Color(MAQUETTE.face);

function useGeo<T extends THREE.BufferGeometry>(make: () => T, deps: DependencyList): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, deps);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

interface SolidProps {
  geometry: THREE.BufferGeometry;
  position?: Vec3;
  rotation?: Vec3;
  color?: string;
  opacity: number;
  edgeOpacity: number;
  edgeColor?: string;
  order?: number;
  threshold?: number;
}

/** Faces translucides + arêtes d'architecte. */
function Solid({ geometry, position, rotation, color = MAQUETTE.face, opacity, edgeOpacity, edgeColor = MAQUETTE.arete, order = 1, threshold = 30 }: SolidProps) {
  const edges = useGeo(() => new THREE.EdgesGeometry(geometry, threshold), [geometry, threshold]);
  return (
    <group position={position} rotation={rotation} renderOrder={order}>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={edges} renderOrder={0.5}>
        <lineBasicMaterial color={edgeColor} transparent opacity={edgeOpacity} depthWrite={false} />
      </lineSegments>
    </group>
  );
}

interface HitProps {
  slug: LieuSlug;
  size: Vec3;
  position: Vec3;
  enabled: boolean;
  onHover?: (slug: LieuSlug | null) => void;
  onSelect?: (slug: LieuSlug) => void;
}

/** Volume invisible qui reçoit survol et clic (un clic précédé d'un glissement est ignoré). */
function Hit({ slug, size, position, enabled, onHover, onSelect }: HitProps) {
  const dom = useThree((s) => s.gl.domElement);
  useEffect(() => () => void (dom.style.cursor = ""), [dom]);
  if (!enabled) return null;
  return (
    <mesh
      position={position}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        dom.style.cursor = "pointer";
        onHover?.(slug);
      }}
      onPointerOut={() => {
        dom.style.cursor = "";
        onHover?.(null);
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        onSelect?.(slug);
      }}
    >
      <boxGeometry args={size} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

interface PartProps {
  hi: number;
  faceOp: number;
  lineOp: number;
}

/** Aile : coque, pièce intérieure à la teinte de la salle, toit propre à la salle, objet-repère posé au bout. */
function Wing({ slug, theta, hi, faceOp, lineOp }: PartProps & { slug: SalleSlug; theta: number }) {
  const { wingL: L, wingW: W, wingH: H, hallR, landmarkX } = DIM;
  const cx = hallR + L / 2 - 0.4;
  const teinte = TEINTE[slug];
  const shellColor = useMemo(() => "#" + FACE.clone().lerp(new THREE.Color(teinte), 0.32 * hi).getHexString(), [teinte, hi]);
  const edge = Math.min(1, lineOp + 0.35 * hi);
  const inner = 0.16 + 0.45 * hi;

  const box = useGeo(() => new THREE.BoxGeometry(L, H, W), [L, H, W]);
  const room = useGeo(() => new THREE.BoxGeometry(L - 1.4, 1.5, W - 1.4), [L, W]);

  // — Énergie : toit en dents de scie + panneaux
  const tooth = useGeo(() => {
    const s = L / 5;
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(s, 0);
    sh.lineTo(0, 1.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false });
    g.translate(0, 0, -W / 2);
    return g;
  }, [L, W]);
  const panel = useGeo(() => new THREE.PlaneGeometry(Math.hypot(L / 5, 1.5) - 0.2, W - 0.8), [L, W]);
  const standPanel = useGeo(() => new THREE.PlaneGeometry(3, 2), []);
  const post = useGeo(() => new THREE.CylinderGeometry(0.07, 0.07, 1.7, 8), []);

  // — Santé : voûte + colis médical
  const vault = useGeo(() => {
    const g = new THREE.CylinderGeometry(W / 2, W / 2, L, 28, 1, true, -Math.PI / 2, Math.PI);
    g.rotateX(-Math.PI / 2);
    g.rotateY(Math.PI / 2);
    return g;
  }, [L, W]);
  const parcel = useGeo(() => new THREE.BoxGeometry(1.5, 1.2, 1.5), []);
  const crossA = useGeo(() => new THREE.BoxGeometry(0.95, 0.05, 0.24), []);

  // — Communication : toit à deux pentes + bobine de câble
  const gable = useGeo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-W / 2, 0);
    sh.lineTo(W / 2, 0);
    sh.lineTo(0, 1.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false });
    g.translate(0, 0, -L / 2);
    g.rotateY(-Math.PI / 2);
    return g;
  }, [L, W]);
  const coil = useGeo(() => new THREE.TorusGeometry(1.1, 0.34, 6, 24), []);

  const s = L / 5;
  const slope = Math.atan2(1.5, s);

  return (
    <group rotation={[0, theta, 0]}>
      {/* pièce visible à l'intérieur (dessinée avant la coque) */}
      <Solid geometry={room} position={[cx, 0.85, 0]} color={teinte} opacity={inner} edgeOpacity={Math.min(1, 0.35 + 0.5 * hi)} edgeColor={teinte} order={0} />
      <Solid geometry={box} position={[cx, H / 2, 0]} color={shellColor} opacity={faceOp} edgeOpacity={edge} />

      {slug === "energie" && (
        <>
          {Array.from({ length: 5 }, (_, i) => (
            <group key={i}>
              <Solid geometry={tooth} position={[cx - L / 2 + i * s, H, 0]} color={shellColor} opacity={faceOp} edgeOpacity={edge} />
              <group position={[cx - L / 2 + i * s + s / 2, H + 0.75 + 0.04, 0]} rotation={[0, 0, -slope]}>
                <mesh rotation-x={-Math.PI / 2} geometry={panel}>
                  <meshBasicMaterial color={MAQUETTE.panneau} transparent opacity={0.55 + 0.3 * hi} depthWrite={false} side={THREE.DoubleSide} />
                </mesh>
              </group>
            </group>
          ))}
          <mesh position={[landmarkX, 0.85, 0]} geometry={post}>
            <meshBasicMaterial color={MAQUETTE.arete} transparent opacity={0.6} />
          </mesh>
          <group position={[landmarkX, 2.1, 0]} rotation={[0, Math.PI / 2, 0]}>
            <group rotation={[-0.9, 0, 0]}>
              <Solid geometry={standPanel} color={MAQUETTE.panneau} opacity={0.7} edgeOpacity={0.9} edgeColor={MAQUETTE.laiton} />
            </group>
          </group>
        </>
      )}

      {slug === "sante" && (
        <>
          <Solid geometry={vault} position={[cx, H, 0]} color={shellColor} opacity={faceOp} edgeOpacity={edge} />
          <Solid geometry={parcel} position={[landmarkX, 0.6, 0]} opacity={0.85} edgeOpacity={0.9} />
          <mesh position={[landmarkX, 1.23, 0]} geometry={crossA}>
            <meshBasicMaterial color={MAQUETTE.porte} />
          </mesh>
          <mesh position={[landmarkX, 1.23, 0]} rotation-y={Math.PI / 2} geometry={crossA}>
            <meshBasicMaterial color={MAQUETTE.porte} />
          </mesh>
        </>
      )}

      {slug === "communication" && (
        <>
          <Solid geometry={gable} position={[cx, H, 0]} color={shellColor} opacity={faceOp} edgeOpacity={edge} />
          <Solid geometry={coil} position={[landmarkX, 0.36, 0]} rotation={[-Math.PI / 2, 0, 0]} color={MAQUETTE.laiton} opacity={0.5} edgeOpacity={0.85} threshold={20} />
        </>
      )}
    </group>
  );
}

/** Hall circulaire : cylindre, toit conique et lanterne. */
function Hall({ hi, faceOp, lineOp }: PartProps) {
  const { hallR, hallH } = DIM;
  const tint = useMemo(() => "#" + FACE.clone().lerp(new THREE.Color(MAQUETTE.laiton), 0.32 * hi).getHexString(), [hi]);
  const edge = Math.min(1, lineOp + 0.35 * hi);
  const body = useGeo(() => new THREE.CylinderGeometry(hallR, hallR, hallH, 32), [hallR, hallH]);
  const roof = useGeo(() => new THREE.ConeGeometry(hallR + 0.35, 1.6, 32), [hallR]);
  const lantern = useGeo(() => new THREE.CylinderGeometry(1.3, 1.3, 1.1, 20), []);
  const cap = useGeo(() => new THREE.ConeGeometry(1.5, 0.7, 20), []);
  return (
    <group>
      <Solid geometry={body} position={[0, hallH / 2, 0]} color={tint} opacity={faceOp} edgeOpacity={edge} />
      <Solid geometry={roof} position={[0, hallH + 0.8, 0]} color={tint} opacity={faceOp} edgeOpacity={edge} />
      <Solid geometry={lantern} position={[0, hallH + 1.6 + 0.55, 0]} color={tint} opacity={faceOp} edgeOpacity={edge} />
      <Solid geometry={cap} position={[0, hallH + 1.6 + 1.1 + 0.35, 0]} color={tint} opacity={faceOp} edgeOpacity={edge} />
    </group>
  );
}

/** Porche d'entrée : porte verte patinée, poignée en laiton, auvent. */
function Porch({ hi, faceOp, lineOp }: PartProps) {
  const { hallR, porchW: PW, porchD: PD, porchH: PH } = DIM;
  const z = hallR + PD / 2 - 0.4;
  const front = z + PD / 2;
  const tint = useMemo(() => "#" + FACE.clone().lerp(new THREE.Color(MAQUETTE.laiton), 0.32 * hi).getHexString(), [hi]);
  const edge = Math.min(1, lineOp + 0.35 * hi);
  const box = useGeo(() => new THREE.BoxGeometry(PW, PH, PD), [PW, PH, PD]);
  const door = useGeo(() => new THREE.PlaneGeometry(1.5, 2.5), []);
  const panelGeo = useGeo(() => new THREE.PlaneGeometry(1.1, 0.8), []);
  const handle = useGeo(() => new THREE.SphereGeometry(0.07, 10, 8), []);
  const canopy = useGeo(() => new THREE.BoxGeometry(PW + 1.2, 0.12, 2.2), [PW]);
  const pole = useGeo(() => new THREE.CylinderGeometry(0.05, 0.05, 3, 8), []);
  return (
    <group>
      <Solid geometry={box} position={[0, PH / 2, z]} color={tint} opacity={faceOp} edgeOpacity={edge} />
      <Solid geometry={door} position={[0, 1.25, front + 0.02]} color={MAQUETTE.porte} opacity={0.95} edgeOpacity={0.9} order={2} />
      <Solid geometry={panelGeo} position={[0, 1.55, front + 0.03]} color={MAQUETTE.porte} opacity={0.5} edgeOpacity={0.55} order={2} />
      <mesh geometry={handle} position={[0.48, 1.2, front + 0.08]}>
        <meshBasicMaterial color={MAQUETTE.laiton} />
      </mesh>
      <Solid geometry={canopy} position={[0, 3.0, front + 1.1]} color={MAQUETTE.auvent} opacity={0.35 + 0.3 * hi} edgeOpacity={0.9} order={2} />
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={pole} position={[sx * (PW / 2 + 0.45), 1.5, front + 2.05]}>
          <meshBasicMaterial color={MAQUETTE.arete} transparent opacity={0.55} />
        </mesh>
      ))}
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
        <meshBasicMaterial color={MAQUETTE.sol} />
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
      <fog attach="fog" args={[MAQUETTE.sol, 58, 125]} />
    </>
  );
}

const THETA: Record<SalleSlug, number> = { energie: 0, sante: Math.PI, communication: Math.PI / 2 };

export function MuseumBuilding({ shellOpacity = 0.4, hovered = null, active = null, autoRotate = 0, onHover, onSelect, ground = true, atmosphere = true }: MuseumBuildingProps) {
  const root = useRef<THREE.Group>(null);
  const s = clamp01(shellOpacity);
  const faceOp = 0.05 + 0.8 * s;
  const lineOp = 0.3 + 0.2 * s;
  const interactive = !!(onHover || onSelect);
  const level = (slug: LieuSlug) => (active === slug ? 1 : hovered === slug ? 0.65 : 0);
  const { hallR, wingL, wingW, wingH, porchW, porchD, porchH, hallH } = DIM;
  const cx = hallR + wingL / 2 - 0.4;

  useFrame((_, dt) => {
    if (autoRotate && root.current) root.current.rotation.y += autoRotate * Math.min(dt, 0.05);
  });

  return (
    <>
      {atmosphere && <MuseumAtmosphere />}
      {ground && <MuseumGround />}
      <group ref={root}>
        {(Object.keys(THETA) as SalleSlug[]).map((slug) => (
          <Wing key={slug} slug={slug} theta={THETA[slug]} hi={level(slug)} faceOp={faceOp} lineOp={lineOp} />
        ))}
        <Hall hi={level("hall")} faceOp={faceOp} lineOp={lineOp} />
        <Porch hi={level("entree")} faceOp={faceOp} lineOp={lineOp} />

        <Hit slug="energie" size={[wingL, wingH + 1.4, wingW]} position={[cx, (wingH + 1.4) / 2, 0]} enabled={interactive} onHover={onHover} onSelect={onSelect} />
        <Hit slug="sante" size={[wingL, wingH + 1.4, wingW]} position={[-cx, (wingH + 1.4) / 2, 0]} enabled={interactive} onHover={onHover} onSelect={onSelect} />
        <Hit slug="communication" size={[wingW, wingH + 1.4, wingL]} position={[0, (wingH + 1.4) / 2, -cx]} enabled={interactive} onHover={onHover} onSelect={onSelect} />
        <Hit slug="hall" size={[hallR * 2, hallH + 3, hallR * 2]} position={[0, (hallH + 3) / 2, 0]} enabled={interactive} onHover={onHover} onSelect={onSelect} />
        <Hit slug="entree" size={[porchW + 1.2, porchH + 0.6, porchD + 2.2]} position={[0, (porchH + 0.6) / 2, hallR + porchD / 2 + 0.7]} enabled={interactive} onHover={onHover} onSelect={onSelect} />
      </group>
    </>
  );
}

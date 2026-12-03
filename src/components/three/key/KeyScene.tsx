"use client";

/**
 * Scène du visualiseur de la clé (à monter dans un <Canvas>, via SceneCanvas) :
 * toile de lin sombre, éclairage de la photographie (grande boîte à lumière au-dessus, légèrement derrière l'objet,
 * projecteur chaud rasant), la clé (KeyObject), l'échelle de main, et la caméra (orbite bornée + vols entre les vues).
 */
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { useQuality } from "@/lib/quality";
import { MM_PER_PX, SIL } from "./data";
import { HAND_PLANE, makeHandTexture } from "./hand";
import KeyObject, { type KeySide } from "./KeyObject";
import { detailPose, FOV, handPose, LIMITS, widePose, type Pose } from "./poses";
import { useKeyTextures } from "./textures";

export type StageView = "wide" | "hand" | "laiton" | "ivoire";

/** Commandes exposées au DOM (angles en degrés). */
export interface StageApi {
  turn: (deg: number) => void;
  tilt: (deg: number) => void;
  zoom: (factor: number) => void;
  /** Revient à la pose de la vue courante. */
  reset: () => void;
  allowWheelZoom: (on: boolean) => void;
}

export interface KeyStageProps {
  side: KeySide;
  view: StageView;
  compact?: boolean;
  apiRef: MutableRefObject<StageApi | null>;
  /** Premier geste du visiteur sur la scène. */
  onInteract: () => void;
  onFlipStart?: () => void;
  onFlipEnd?: (side: KeySide) => void;
}

export const BG = "#0b0b0f";

/* ── Environnement : cousin de GalleryEnvironment, réglé sur l'éclairage de la photographie ── */
function KeyEnvironment() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.9}>
      <color attach="background" args={["#040406"]} />
      {/* grande boîte à lumière au-dessus, un peu côté fond : les faces planes la reflètent vues de dessus */}
      <Lightformer form="rect" intensity={1.7} color="#ffe6c2" position={[0, 5.5, -2.6]} scale={[10, 7, 1]} />
      {/* liseré chaud à gauche : accroche les arêtes et les rayures */}
      <Lightformer form="rect" intensity={1.5} color="#ffd8a2" position={[-4.6, 2.4, 0.4]} scale={[1.3, 4.6, 1]} />
      {/* remplissage froid à droite, très doux */}
      <Lightformer form="rect" intensity={0.4} color="#a9b6ff" position={[4.8, 1.8, 1.2]} scale={[1.6, 4, 1]} />
      {/* face : juste de quoi éviter un noir plat sur les parois qui regardent le spectateur */}
      <Lightformer form="rect" intensity={0.22} color="#ffe9d2" position={[0, 1.8, 5]} scale={[7, 2.4, 1]} />
      {/* point brillant : étincelles dans les rayures du laiton */}
      <Lightformer form="ring" intensity={4} color="#fff1d6" position={[-1.6, 4.4, 2.4]} scale={1.2} />
    </Environment>
  );
}

/* ── Toile de lin ── */
function Linen({ size = 1.1 }: { size?: number }) {
  const tex = useKeyTextures();
  const material = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: tex ? "#ffffff" : "#26262a",
      roughness: 0.95,
      metalness: 0,
      sheen: 0.5,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color("#6d6d76"),
    });
    if (tex) {
      const rep = size / (SIL.textures.linen.size[0] * MM_PER_PX * 0.001);
      for (const t of [tex.linenMap, tex.linenNormal]) t.repeat.set(rep, rep);
      m.map = tex.linenMap;
      m.normalMap = tex.linenNormal;
      m.normalScale.set(0.7, 0.7);
    }
    return m;
  }, [tex, size]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.00012, 0]} receiveShadow material={material} dispose={null}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}

/* ── Échelle de main ── */
function HandScale({ visible, instant }: { visible: boolean; instant: boolean }) {
  const hand = useMemo(() => (typeof document !== "undefined" ? makeHandTexture() : null), []);
  const mesh = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () => (hand ? new THREE.MeshBasicMaterial({ map: hand.texture, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }) : null),
    [hand],
  );
  useEffect(
    () => () => {
      material?.dispose();
      hand?.dispose();
    },
    [hand, material],
  );
  useFrame((_, dt) => {
    if (!material || !mesh.current) return;
    const goal = visible ? 0.95 : 0;
    material.opacity = instant ? goal : THREE.MathUtils.damp(material.opacity, goal, 6, Math.min(dt, 0.05));
    if (Math.abs(material.opacity - goal) < 0.004) material.opacity = goal;
    mesh.current.visible = material.opacity > 0.003;
  });
  if (!material) return null;
  const w = HAND_PLANE.x1 - HAND_PLANE.x0;
  const d = HAND_PLANE.z1 - HAND_PLANE.z0;
  return (
    <mesh ref={mesh} material={material} rotation={[-Math.PI / 2, 0, 0]} position={[(HAND_PLANE.x0 + HAND_PLANE.x1) / 2, 0.0003, (HAND_PLANE.z0 + HAND_PLANE.z1) / 2]} visible={false} dispose={null}>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}

/* ── Caméra ── */
type Controls = ComponentRef<typeof OrbitControls>;

interface Flight {
  t: number;
  dur: number;
  from: Pose;
  to: Pose;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wrapPi = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const clampPose = (p: Pose): Pose => ({
  ...p,
  elevation: THREE.MathUtils.clamp(p.elevation, Math.PI / 2 - LIMITS.maxPolar, Math.PI / 2 - LIMITS.minPolar),
  distance: THREE.MathUtils.clamp(p.distance, LIMITS.minDistance, LIMITS.maxDistance),
});

function KeyRig({ view, compact, apiRef, onInteract }: { view: StageView; compact: boolean; apiRef: MutableRefObject<StageApi | null>; onInteract: () => void }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const { reducedMotion } = useQuality();
  const controls = useRef<Controls>(null);
  const flight = useRef<Flight | null>(null);
  const moved = useRef(false);
  const sway = useRef({ on: true, t: 0, base: 0 });
  const prevView = useRef<StageView | null>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const sph = useMemo(() => new THREE.Spherical(), []);
  const aspect = size.width / Math.max(1, size.height);

  const poseFor = useCallback(
    (v: StageView): Pose => {
      if (v === "hand") return handPose(aspect);
      if (v === "laiton" || v === "ivoire") return detailPose(v, aspect, compact);
      return widePose(aspect, compact);
    },
    [aspect, compact],
  );

  const read = useCallback((): Pose | null => {
    const c = controls.current;
    if (!c) return null;
    tmp.copy(camera.position).sub(c.target);
    sph.setFromVector3(tmp);
    return { target: [c.target.x, c.target.y, c.target.z], azimuth: sph.theta, elevation: Math.PI / 2 - sph.phi, distance: sph.radius };
  }, [camera, sph, tmp]);

  const apply = useCallback(
    (raw: Pose) => {
      const c = controls.current;
      const p = clampPose(raw);
      if (c) c.target.set(...p.target);
      const dir = tmp.set(Math.cos(p.elevation) * Math.sin(p.azimuth), Math.sin(p.elevation), Math.cos(p.elevation) * Math.cos(p.azimuth));
      camera.position.set(p.target[0] + dir.x * p.distance, p.target[1] + dir.y * p.distance, p.target[2] + dir.z * p.distance);
      camera.fov = FOV;
      camera.updateProjectionMatrix();
      if (c) c.update();
      else camera.lookAt(...p.target);
    },
    [camera, tmp],
  );

  const flyTo = useCallback(
    (to: Pose, dur = 1.15) => {
      const from = read();
      const goal = clampPose(to);
      if (!from || reducedMotion || dur <= 0) {
        flight.current = null;
        apply(goal);
        return;
      }
      sway.current.on = false;
      flight.current = { t: 0, dur, from, to: { ...goal, azimuth: from.azimuth + wrapPi(goal.azimuth - from.azimuth) } };
    },
    [apply, read, reducedMotion],
  );

  // pose initiale (celle du cliché), puis vols à chaque changement de vue
  useLayoutEffect(() => {
    if (prevView.current === null) {
      apply(poseFor(view));
      prevView.current = view;
      return;
    }
    if (prevView.current !== view) {
      prevView.current = view;
      moved.current = false;
      flyTo(poseFor(view));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  // redimensionnement : on recadre tant que le visiteur n'a pas pris la main
  useEffect(() => {
    if (prevView.current === null) return;
    if (!moved.current && !flight.current) apply(poseFor(view));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspect, compact]);

  useEffect(() => {
    const nudge = (change: (p: Pose) => Pose) => {
      const cur = read();
      if (!cur) return;
      moved.current = true;
      sway.current.on = false;
      onInteract();
      flyTo(change(cur), 0.4);
    };
    apiRef.current = {
      turn: (deg) => nudge((p) => ({ ...p, azimuth: p.azimuth - THREE.MathUtils.degToRad(deg) })),
      tilt: (deg) => nudge((p) => ({ ...p, elevation: p.elevation + THREE.MathUtils.degToRad(deg) })),
      zoom: (f) => nudge((p) => ({ ...p, distance: p.distance / f })),
      reset: () => {
        moved.current = false;
        flyTo(poseFor(view), 0.9);
      },
      allowWheelZoom: (on) => {
        const c = controls.current;
        if (c) c.enableZoom = on;
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, flyTo, onInteract, poseFor, read, view]);

  // molette : la page défile ; Ctrl/⌘ + molette ou pincement au doigt zooment
  useEffect(() => {
    const c = controls.current;
    if (c) c.enableZoom = window.matchMedia("(pointer: coarse)").matches;
  }, []);

  useFrame((state, dt) => {
    const c = controls.current;
    if (!c) return;
    const d = Math.min(dt, 0.05);
    const f = flight.current;
    if (f) {
      f.t = Math.min(1, f.t + d / f.dur);
      const k = ease(f.t);
      apply({
        target: [0, 1, 2].map((i) => f.from.target[i] + (f.to.target[i] - f.from.target[i]) * k) as [number, number, number],
        azimuth: f.from.azimuth + (f.to.azimuth - f.from.azimuth) * k,
        elevation: f.from.elevation + (f.to.elevation - f.from.elevation) * k,
        distance: Math.exp(Math.log(f.from.distance) + (Math.log(f.to.distance) - Math.log(f.from.distance)) * k),
      });
      if (f.t >= 1) flight.current = null;
      return;
    }
    // léger balancement tant que personne n'a touché la scène (vue d'ensemble, hors « réduire les animations »)
    const s = sway.current;
    if (s.on && !reducedMotion && view === "wide" && !moved.current) {
      if (s.t === 0) {
        const cur = read();
        s.base = cur ? cur.azimuth : 0;
      }
      s.t += d;
      const ramp = Math.min(1, s.t / 3);
      const az = s.base + THREE.MathUtils.degToRad(9) * Math.sin((s.t / 17) * Math.PI * 2) * ramp * ramp;
      const cur = read();
      if (cur) apply({ ...cur, azimuth: az });
    }
    void state;
  });

  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping
      dampingFactor={0.09}
      rotateSpeed={0.7}
      zoomSpeed={0.7}
      minDistance={LIMITS.minDistance}
      maxDistance={LIMITS.maxDistance}
      minPolarAngle={LIMITS.minPolar}
      maxPolarAngle={LIMITS.maxPolar}
      onStart={() => {
        flight.current = null;
        moved.current = true;
        sway.current.on = false;
        onInteract();
      }}
    />
  );
}

export default function KeyStage({ side, view, compact = false, apiRef, onInteract, onFlipStart, onFlipEnd }: KeyStageProps) {
  const { reducedMotion, tier } = useQuality();
  const spot = useRef<THREE.SpotLight>(null);
  const gl = useThree((s) => s.gl);

  // OrbitControls impose touch-action: none : le doigt oriente la clé dans le cadre, la page défile en dehors.
  useEffect(() => {
    gl.domElement.style.touchAction = "none";
  }, [gl]);

  useLayoutEffect(() => {
    const l = spot.current;
    if (!l) return;
    l.target.position.set(0, 0, 0.004);
    l.target.updateMatrixWorld();
    l.shadow.mapSize.set(tier === "high" ? 2048 : 1024, tier === "high" ? 2048 : 1024);
    l.shadow.bias = -0.00004;
    l.shadow.normalBias = 0.00025;
    l.shadow.radius = 5;
    l.shadow.camera.near = 0.25;
    l.shadow.camera.far = 0.9;
    l.shadow.camera.updateProjectionMatrix();
  }, [tier]);

  return (
    <>
      <color attach="background" args={[BG]} />
      <KeyEnvironment />
      <ambientLight intensity={0.05} />
      <spotLight ref={spot} position={[-0.14, 0.4, 0.26]} angle={0.5} penumbra={1} decay={2} intensity={2.4} color="#ffdcab" castShadow />
      <Linen />
      <KeyObject side={side} animate={!reducedMotion} onFlipStart={onFlipStart} onFlipEnd={onFlipEnd} />
      <HandScale visible={view === "hand"} instant={reducedMotion} />
      <KeyRig view={view} compact={compact} apiRef={apiRef} onInteract={onInteract} />
    </>
  );
}

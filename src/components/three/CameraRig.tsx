"use client";

/**
 * Caméra de la maquette : OrbitControls bornés + vol vers une pose + auto-rotation lente (grammaire « Saydnaya »).
 * À monter DANS un <Canvas> (via SceneCanvas).
 *
 *  - mode "orbit" (plan, visite) : glisser = tourner, molette/pincement = zoom, pas de déplacement latéral,
 *    amortissement, angle polaire et distance bornés, auto-rotation très lente qui reprend 4 s après la dernière interaction.
 *  - mode "look" (intérieur d'une salle) : on se tient à un point, glisser = regarder autour (sens inversé, pas de zoom).
 *    La pose doit viser un point proche de la caméra (≈ 0,6 m devant) pour que la rotation se fasse « sur place ».
 *  - vol : `pose` (changer l'objet déclenche un vol) ou l'impulsion impérative `ref.current.flyTo(pose)` (Promise).
 *    Réduction des animations : le vol devient un saut instantané et l'auto-rotation est coupée.
 *
 * ⚠️ OrbitControls pose `touch-action: none` sur le canvas : ne l'utilisez PAS sur l'accueil à défilement (le doigt ne
 * pourrait plus faire défiler la page). Sur l'accueil : caméra libre + `MuseumBuilding autoRotate`.
 *
 * Un clic sur un objet 3D ne doit compter que s'il n'a pas été précédé d'un glissement : voir `e.delta` (R3F) ou `isDrag`.
 */
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, type ElementRef } from "react";
import * as THREE from "three";
import { useQuality } from "@/lib/quality";
import { LIMITES_ORBITE, type CameraPose } from "./museumLayout";

export interface OrbitLimits {
  minPolar: number;
  maxPolar: number;
  minDistance: number;
  maxDistance: number;
}

export interface CameraRigHandle {
  /** Vole vers la pose ; la promesse se résout à l'arrivée (ou tout de suite en réduction des animations). */
  flyTo: (pose: CameraPose, opts?: { duration?: number }) => Promise<void>;
}

export interface CameraRigProps {
  mode?: "orbit" | "look";
  /** Pose de départ (appliquée au montage). */
  initial: CameraPose;
  /** Vole vers cette pose chaque fois que l'objet change. */
  pose?: CameraPose | null;
  /** Durée d'un vol en secondes (défaut 1,6). */
  duration?: number;
  limits?: Partial<OrbitLimits>;
  /** Auto-rotation lente (mode orbit uniquement). */
  autoRotate?: boolean;
  /** Vitesse (unités OrbitControls ; défaut 0,35 ≈ un tour en 3 minutes). */
  autoRotateSpeed?: number;
  /** false : le visiteur ne peut plus manipuler la caméra (vol programmé seulement). */
  enabled?: boolean;
  onFlightStart?: () => void;
  onArrive?: () => void;
  /** L'utilisateur prend la main (début d'un glissement). */
  onInteract?: () => void;
}

/** Vrai si le « clic » est en réalité la fin d'un glissement (distance en pixels ≥ 5). */
export const isDrag = (e: { delta: number }) => e.delta > 4;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Flight {
  t: number;
  dur: number;
  p0: THREE.Vector3;
  p1: THREE.Vector3;
  t0: THREE.Vector3;
  t1: THREE.Vector3;
  f0: number;
  f1: number;
  resolve: () => void;
}

export const CameraRig = forwardRef<CameraRigHandle, CameraRigProps>(function CameraRig(
  { mode = "orbit", initial, pose, duration = 1.6, limits, autoRotate = false, autoRotateSpeed = 0.35, enabled = true, onFlightStart, onArrive, onInteract },
  ref,
) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { reducedMotion } = useQuality();
  const controls = useRef<ElementRef<typeof OrbitControls>>(null);
  const flight = useRef<Flight | null>(null);
  const lastInteract = useRef(-1e9);
  const dragging = useRef(false);
  const cb = useRef({ onFlightStart, onArrive, onInteract, enabled });
  useEffect(() => {
    cb.current = { onFlightStart, onArrive, onInteract, enabled };
  });

  const look = mode === "look";
  const lim: OrbitLimits = look
    ? { minPolar: 0.3, maxPolar: Math.PI - 0.3, minDistance: 0, maxDistance: Infinity, ...limits }
    : { ...LIMITES_ORBITE, ...limits };

  const apply = useCallback(
    (p: CameraPose) => {
      const c = controls.current;
      camera.position.set(...p.position);
      camera.fov = p.fov;
      camera.updateProjectionMatrix();
      if (c) {
        c.target.set(...p.cible);
        c.update();
      } else camera.lookAt(...p.cible);
    },
    [camera],
  );

  // pose initiale
  useEffect(() => {
    apply(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  const flyTo = useCallback(
    (p: CameraPose, opts?: { duration?: number }) =>
      new Promise<void>((resolve) => {
        const c = controls.current;
        flight.current?.resolve();
        flight.current = null;
        const dur = reducedMotion ? 0 : (opts?.duration ?? duration);
        if (!c || dur <= 0) {
          apply(p);
          cb.current.onArrive?.();
          resolve();
          return;
        }
        flight.current = {
          t: 0,
          dur,
          p0: camera.position.clone(),
          p1: new THREE.Vector3(...p.position),
          t0: c.target.clone(),
          t1: new THREE.Vector3(...p.cible),
          f0: camera.fov,
          f1: p.fov,
          resolve,
        };
        c.enabled = false;
        cb.current.onFlightStart?.();
      }),
    [apply, camera, duration, reducedMotion],
  );
  useImperativeHandle(ref, () => ({ flyTo }), [flyTo]);

  // vol déclenché par la prop `pose` (sauf au premier rendu : la pose initiale est déjà appliquée)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (pose) void flyTo(pose);
  }, [pose, flyTo]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const f = flight.current;
    if (f) {
      f.t = Math.min(1, f.t + Math.min(dt, 0.05) / f.dur);
      const k = ease(f.t);
      camera.position.lerpVectors(f.p0, f.p1, k);
      c.target.lerpVectors(f.t0, f.t1, k);
      camera.fov = f.f0 + (f.f1 - f.f0) * k;
      camera.updateProjectionMatrix();
      c.update();
      if (f.t >= 1) {
        flight.current = null;
        c.enabled = cb.current.enabled;
        f.resolve();
        cb.current.onArrive?.();
      }
      return;
    }
    c.enabled = cb.current.enabled;
    c.autoRotate = !look && autoRotate && !reducedMotion && !dragging.current && performance.now() - lastInteract.current > 4000;
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableZoom={!look}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={look ? -0.4 : 0.6}
      zoomSpeed={0.6}
      autoRotateSpeed={autoRotateSpeed}
      minPolarAngle={lim.minPolar}
      maxPolarAngle={lim.maxPolar}
      minDistance={lim.minDistance}
      maxDistance={lim.maxDistance}
      onStart={() => {
        dragging.current = true;
        lastInteract.current = performance.now();
        cb.current.onInteract?.();
      }}
      onEnd={() => {
        dragging.current = false;
        lastInteract.current = performance.now();
      }}
    />
  );
});

"use client";

/**
 * Scène 3D de l'accueil : deux mondes et un seul pilote.
 *   A — la maquette du musée qui tourne (ivoire, au trait) ;  B — la galerie (nuit chaude).
 * La caméra lit la progression amortie écrite par la page (driver.pd) : texte et 3D restent synchronisés.
 * Au franchissement de la porte verte (P_FLASH), la page voile l'écran d'une lumière chaude (DOM) :
 * on y échange les mondes, sans qu'on puisse voir la coupe.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { GalleryEnvironment } from "@/components/three/GalleryEnvironment";
import { MAQUETTE } from "@/components/three/museumLayout";
import type { SceneLayout } from "../layout";
import { P_FLASH, type HomeDriver } from "../timeline";
import { Exterior } from "./Exterior";
import { Interior } from "./Interior";
import { buildPath, newSample, type HomePath } from "./path";

const IVORY = MAQUETTE.sol;
const NIGHT = "#0b0b0f";

interface HomeSceneProps {
  driver: MutableRefObject<HomeDriver>;
  layout: MutableRefObject<SceneLayout>;
  reducedMotion: boolean;
  tier: "high" | "low";
}

export default function HomeScene({ driver, layout, reducedMotion, tier }: HomeSceneProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const groupA = useRef<THREE.Group>(null);
  const groupB = useRef<THREE.Group>(null);
  const world = useRef<"A" | "B" | null>(null);
  const path = useRef<{ key: string; path: HomePath } | null>(null);
  const sample = useRef(newSample());
  const par = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  /* Parallaxe à la souris : discrète, uniquement au pointeur fin et sans « réduire les animations ». */
  useEffect(() => {
    if (reducedMotion || !window.matchMedia("(pointer: fine)").matches) return;
    const on = (e: PointerEvent) => {
      par.current.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      par.current.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [reducedMotion]);

  /* Précompilation des shaders des deux mondes (aucun à-coup au franchissement de la porte). */
  useEffect(() => {
    const a = groupA.current;
    const b = groupB.current;
    if (!a || !b) return;
    const va = a.visible;
    const vb = b.visible;
    a.visible = true;
    b.visible = true;
    try {
      gl.compile(scene, camera);
    } catch {
      /* la compilation sera faite au premier rendu */
    }
    a.visible = va;
    b.visible = vb;
  }, [gl, scene, camera]);

  useFrame((state, dt) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const { width: W, height: H } = state.size;
    if (!W || !H) return;
    const L = layout.current;
    const key = `${W}x${H}:${L.version}`;
    if (!path.current || path.current.key !== key) path.current = { key, path: buildPath(W / H, L) };
    const p = driver.current.pd;
    const s = sample.current;
    path.current.path.sample(p, s);

    // monde actif (la coupe a lieu sous le voile de lumière de la page)
    const w = p < P_FLASH ? "A" : "B";
    if (w !== world.current) {
      world.current = w;
      if (groupA.current) groupA.current.visible = w === "A";
      if (groupB.current) groupB.current.visible = w === "B";
      const bg = scene.background as THREE.Color | null;
      const fog = scene.fog as THREE.Fog | null;
      const c = w === "A" ? IVORY : NIGHT;
      bg?.set(c);
      if (fog) {
        fog.color.set(c);
        fog.near = w === "A" ? 58 : 12;
        fog.far = w === "A" ? 125 : 46;
      }
    }

    // monde A : le brouillard suit l'éloignement de la caméra (sur téléphone la maquette est cadrée de plus loin : elle ne doit pas s'effacer)
    if (w === "A") {
      const fog = scene.fog as THREE.Fog | null;
      if (fog) {
        const k = Math.max(1, Math.hypot(s.x, s.y, s.z) / 70);
        fog.near = 58 * k;
        fog.far = 125 * k;
      }
    }

    // parallaxe amortie
    const k = 1 - Math.exp(-3 * Math.min(dt, 0.1));
    par.current.x += (par.current.tx - par.current.x) * k;
    par.current.y += (par.current.ty - par.current.y) * k;

    cam.position.set(s.x, s.y, s.z);
    cam.rotation.order = "YXZ";
    cam.rotation.set(s.pitch - par.current.y * 0.012, s.yaw - par.current.x * 0.028, 0);
    cam.fov = s.fov;
    cam.setViewOffset(W, H, -s.sx * W, s.sy * H, W, H);
  });

  return (
    <>
      <color attach="background" args={[IVORY]} />
      <fog attach="fog" args={[IVORY, 58, 125]} />
      <GalleryEnvironment intensity={0.75} />
      <group ref={groupA}>
        <Exterior driver={driver} reducedMotion={reducedMotion} />
      </group>
      <group ref={groupB} visible={false}>
        <Interior tier={tier} reducedMotion={reducedMotion} />
      </group>
    </>
  );
}

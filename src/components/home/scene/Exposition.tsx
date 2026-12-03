"use client";

/**
 * Le souvenir de 2046, exposé sur son socle au milieu de la galerie.
 *
 * La pièce vient du registre des pièces exposées (`getExhibit(PIECE_SOUVENIR).Component` : relief générique, puis modèle
 * sur mesure quand il existe). Le registre est chargé à part (import dynamique) : l'ouverture de l'accueil n'attend pas
 * les modèles, et un modèle défaillant ne casse pas la scène (repli : une petite Lune sur le socle).
 * La pièce est mise à l'échelle pour tenir dans le volume d'exposition `EXPO.objH × EXPO.objR`.
 */
import { useFrame } from "@react-three/fiber";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import type { ExhibitMeta } from "@/components/exhibits/types";
import { COLORS } from "@/components/three/palette";
import { Plinth } from "@/components/three/Plinth";
import { SpotCone } from "@/components/three/SpotCone";
import { PIECE_SOUVENIR } from "@/data/collection";
import { Spot } from "./Spot";
import { EXPO } from "./world";

/** Projecteur principal : devant et au-dessus de la pièce, côté est (le visage de la pièce regarde le visiteur, vers +Z). */
const KEY_POS: [number, number, number] = [EXPO.x + 1.3, 4.7, EXPO.z + 3.1];
const KEY_AIM: [number, number, number] = [EXPO.x, EXPO.plinthH + 0.5, EXPO.z];
const KEY_DIR = new THREE.Vector3(...KEY_AIM).sub(new THREE.Vector3(...KEY_POS));
const KEY_LEN = KEY_DIR.length();
const KEY_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), KEY_DIR.clone().normalize());

/** Repli : une petite Lune (avec son dôme) cerclée de laiton. */
function LuneRepli() {
  return (
    <group>
      <mesh position={[0, 0.34, 0]}>
        <sphereGeometry args={[0.3, 40, 28]} />
        <meshStandardMaterial color="#cfcac0" roughness={0.93} metalness={0} envMapIntensity={0.6} />
      </mesh>
      <mesh position={[0, 0.63, 0]}>
        <sphereGeometry args={[0.07, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f4efe2" roughness={0.45} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
        <torusGeometry args={[0.38, 0.012, 10, 80]} />
        <meshStandardMaterial color={COLORS.brass300} roughness={0.28} metalness={1} envMapIntensity={1.6} />
      </mesh>
    </group>
  );
}

/** Garde-fou : si le modèle de la pièce lève une erreur de rendu, on garde la Lune au lieu de perdre toute la scène. */
class Garde extends Component<{ children: ReactNode; repli: ReactNode }, { echec: boolean }> {
  state = { echec: false };
  static getDerivedStateFromError() {
    return { echec: true };
  }
  render() {
    return this.state.echec ? this.props.repli : this.props.children;
  }
}

interface ExpositionProps {
  shadow: THREE.Texture;
  glow: THREE.Texture;
  high: boolean;
  reducedMotion: boolean;
}

export function Exposition({ shadow, glow, high, reducedMotion }: ExpositionProps) {
  const [meta, setMeta] = useState<ExhibitMeta | null>(null);
  const turn = useRef<THREE.Group>(null);

  useEffect(() => {
    let vivant = true;
    const charger = () =>
      import("@/components/exhibits/registry")
        .then((m) => {
          if (vivant) setMeta(m.getExhibit(PIECE_SOUVENIR) ?? null);
        })
        .catch(() => {
          /* le repli reste affiché */
        });
    // au calme (après le premier affichage de la maquette) : l'ouverture n'attend jamais les modèles
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (h: number) => void };
    const idle = w.requestIdleCallback ? w.requestIdleCallback(charger, { timeout: 3000 }) : window.setTimeout(charger, 1200);
    return () => {
      vivant = false;
      if (w.requestIdleCallback) w.cancelIdleCallback?.(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  /* léger balancement (la pièce reste de face) ; immobile si « réduire les animations » */
  useFrame((state) => {
    const g = turn.current;
    if (g) g.rotation.y = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.45) * 0.3;
  });

  const k = meta ? THREE.MathUtils.clamp(Math.min(EXPO.objH / Math.max(0.05, meta.height), EXPO.objR / Math.max(0.05, meta.radius)), 0.4, 3) : 1;
  const Piece = meta?.Component;

  return (
    <group>
      <group position={[EXPO.x, 0, EXPO.z]}>
        {/* ombre au sol, bague de laiton incrustée, flaque de lumière */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} renderOrder={1}>
          <planeGeometry args={[2.8, 2.8]} />
          <meshBasicMaterial map={shadow} transparent opacity={0.62} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]} renderOrder={2}>
          <planeGeometry args={[4.6, 4.6]} />
          <meshBasicMaterial map={glow} color="#ffd9a0" transparent opacity={0.34} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <torusGeometry args={[1.35, 0.014, 8, 96]} />
          <meshStandardMaterial color={COLORS.brass300} roughness={0.3} metalness={1} envMapIntensity={1.4} />
        </mesh>

        <Plinth radius={EXPO.plinthR} height={EXPO.plinthH}>
          <group ref={turn} scale={k}>
            <Garde repli={<LuneRepli />}>
              <Suspense fallback={<LuneRepli />}>{Piece ? <Piece /> : <LuneRepli />}</Suspense>
            </Garde>
          </group>
        </Plinth>
      </group>

      {/* éclairage de la pièce : projecteur de musée + faisceau, et un appoint chaud côté ouest */}
      <Spot position={KEY_POS} target={KEY_AIM} intensity={high ? 85 : 70} angle={0.34} penumbra={0.9} distance={9} color="#ffe9c9" />
      <group position={KEY_POS} quaternion={KEY_Q}>
        <SpotCone height={KEY_LEN + 0.7} radius={0.95} opacity={0.2} color="#ffe2b0" />
      </group>
      <pointLight position={[EXPO.x - 2.2, 2.4, EXPO.z + 2.4]} intensity={high ? 14 : 12} distance={8} decay={2} color="#ffdcb0" />
    </group>
  );
}

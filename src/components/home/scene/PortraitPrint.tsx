"use client";

/**
 * Le portrait de la gardienne, accroché au mur ouest de la galerie : MÊME tirage et mêmes proportions que la carte
 * encadrée de l'ouverture (layout.ts → framing). Cadre de laiton, passe-partout ivoire, applique d'éclairage.
 * La photographie est chargée par texture (aucune ressource réseau : elle est dans /public).
 */
import { useTexture } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { COLORS } from "@/components/three/palette";
import { IMAGES } from "@/data/story";
import { framing } from "../layout";
import { PORTRAIT } from "./world";
import { Spot } from "./Spot";

const FRAME_DEPTH = 0.07;

export function PortraitPrint({ mobile }: { mobile: boolean }) {
  const fr = useMemo(() => framing(mobile), [mobile]);
  const src = useTexture(IMAGES.gardienne.src);
  const map = useMemo(() => {
    const t = src.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(fr.cropW, 1);
    t.offset.set(fr.cropX0, 0);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [src, fr.cropW, fr.cropX0]);
  useEffect(() => () => map.dispose(), [map]);

  const { frameW: fw, frameH: fh, printW: pw, printH: ph, bar } = fr;
  const brass = <meshStandardMaterial color={COLORS.brass200} roughness={0.28} metalness={0.95} envMapIntensity={2} />;

  return (
    <group position={[PORTRAIT.x + 0.004, PORTRAIT.y, PORTRAIT.z]} rotation={[0, Math.PI / 2, 0]}>
      {/* dos sombre, passe-partout, tirage */}
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[fw, fh]} />
        <meshStandardMaterial color="#17130e" roughness={1} />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[fw - 2 * bar, fh - 2 * bar]} />
        <meshStandardMaterial color={COLORS.ivory} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[pw, ph]} />
        <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.34} roughness={0.8} metalness={0} />
      </mesh>

      {/* cadre de laiton */}
      {[-1, 1].map((s) => (
        <mesh key={`h${s}`} position={[0, (s * (fh - bar)) / 2, FRAME_DEPTH / 2]}>
          <boxGeometry args={[fw, bar, FRAME_DEPTH]} />
          {brass}
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`v${s}`} position={[(s * (fw - bar)) / 2, 0, FRAME_DEPTH / 2]}>
          <boxGeometry args={[bar, fh - 2 * bar, FRAME_DEPTH]} />
          {brass}
        </mesh>
      ))}

      {/* applique d'éclairage au-dessus du cadre */}
      <group position={[0, fh / 2 + 0.17, 0]}>
        <mesh position={[0, 0, 0.14]}>
          <boxGeometry args={[0.03, 0.03, 0.28]} />
          {brass}
        </mesh>
        <mesh position={[0, 0, 0.29]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, fw * 0.52, 20]} />
          {brass}
        </mesh>
        <mesh position={[0, -0.03, 0.29]}>
          <boxGeometry args={[fw * 0.46, 0.008, 0.03]} />
          <meshBasicMaterial color="#fff0cf" toneMapped={false} />
        </mesh>
      </group>
      <Spot position={[0, fh / 2 + 0.14, 0.3]} target={[0, -0.05, 0.02]} intensity={46} angle={0.62} penumbra={0.9} distance={9} color="#ffe0ac" />
    </group>
  );
}

"use client";

/**
 * La vitrine de la pièce n° 1 : socle (kit), cloche de verre à arêtes de laiton, clé suspendue devant un velours indigo,
 * faisceau de projecteur. Le modèle de la clé est celui du kit (KeyModel : contrat ExhibitProps, origine = centre de la base).
 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import KeyModel from "@/components/three/KeyModel";
import { Plinth } from "@/components/three/Plinth";
import { COLORS } from "@/components/three/palette";
import { SpotCone } from "@/components/three/SpotCone";
import { Spot } from "./Spot";
import { VITRINE } from "./world";

export function Vitrine({ shadow }: { shadow: THREE.Texture }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(VITRINE.glassHalf * 2, VITRINE.glassH, VITRINE.glassHalf * 2)), []);
  useEffect(() => () => edges.dispose(), [edges]);
  const { plinthH: ph, plinthHalf: pr, glassH: gh, glassHalf: gr, keyY, keyScale } = VITRINE;

  return (
    <group position={[VITRINE.x, 0, VITRINE.z]}>
      {/* ombre douce sur le sol */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]} renderOrder={1}>
        <planeGeometry args={[2.6, 2.6]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>

      <Plinth round={false} radius={pr} height={ph} plate>
        {/* velours indigo, au fond de la cloche */}
        <mesh position={[0, gh / 2, -gr + 0.03]}>
          <boxGeometry args={[gr * 2 - 0.06, gh - 0.06, 0.03]} />
          <meshStandardMaterial color={COLORS.indigo900} roughness={1} metalness={0} />
        </mesh>
        {/* la clé, debout (la face du modèle regarde +Z), suspendue à un crochet de laiton */}
        <group position={[0, keyY, -gr + 0.1]} scale={keyScale}>
          <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
            <KeyModel />
          </group>
        </group>
        <mesh position={[0, keyY + 0.17, -gr + 0.075]}>
          <sphereGeometry args={[0.012, 12, 10]} />
          <meshStandardMaterial color={COLORS.brass300} roughness={0.3} metalness={1} envMapIntensity={1.6} />
        </mesh>

        {/* cloche de verre : reflets d'environnement, arêtes de laiton */}
        <mesh position={[0, gh / 2, 0]} renderOrder={3}>
          <boxGeometry args={[gr * 2, gh, gr * 2]} />
          <meshStandardMaterial color="#e4eeff" transparent opacity={0.1} roughness={0.04} metalness={0} envMapIntensity={2.4} depthWrite={false} />
        </mesh>
        <lineSegments geometry={edges} position={[0, gh / 2, 0]} renderOrder={4}>
          <lineBasicMaterial color={COLORS.brass300} transparent opacity={0.85} />
        </lineSegments>
      </Plinth>

      {/* projecteur au plafond + faisceau */}
      <Spot position={[0, 5.2, 1.5]} target={[0, ph + keyY, -gr + 0.1]} intensity={150} angle={0.3} penumbra={0.8} distance={9} color="#ffe2b0" />
      <SpotCone position={[0, 5.6, 0.05]} height={4.7} radius={0.95} opacity={0.2} color="#ffe2b0" />
    </group>
  );
}

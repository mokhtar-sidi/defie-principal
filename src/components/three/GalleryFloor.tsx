"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useQuality } from "@/lib/quality";

/**
 * Sol de galerie : pierre sombre polie qui reflète socles et projecteurs.
 * Réflexion activée sur le palier « high », sol mat simple sur « low » (mobile).
 * Associe-le à un <fog attach="fog" args={["#0b0b0f", 8, 26]} /> pour fondre le bord dans la nuit.
 */
export function GalleryFloor({
  size = 60,
  color = "#16161d",
  reflective,
  position = [0, 0, 0],
}: {
  size?: number;
  color?: string;
  /** Force ou coupe la réflexion (défaut : selon le palier de performance). */
  reflective?: boolean;
  position?: [number, number, number];
}) {
  const { tier } = useQuality();
  const reflect = reflective ?? tier === "high";
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position} receiveShadow>
      <planeGeometry args={[size, size]} />
      {reflect ? (
        <MeshReflectorMaterial
          blur={[260, 70]}
          resolution={512}
          mixBlur={1}
          mixStrength={22}
          roughness={1}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color={color}
          metalness={0.6}
        />
      ) : (
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.5} />
      )}
    </mesh>
  );
}

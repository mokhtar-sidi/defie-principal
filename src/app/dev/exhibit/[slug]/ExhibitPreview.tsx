"use client";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import SceneCanvas from "@/components/three/SceneCanvas";
import { GalleryEnvironment } from "@/components/three/GalleryEnvironment";
import { GalleryFloor } from "@/components/three/GalleryFloor";
import { Plinth } from "@/components/three/Plinth";
import { SpotCone } from "@/components/three/SpotCone";
import { Dust } from "@/components/three/Dust";
import { getExhibit } from "@/components/exhibits/registry";

export default function ExhibitPreview({ slug, az = 30, el = 16, zoom = 1, bare = false }: { slug: string; az?: number; el?: number; zoom?: number; bare?: boolean }) {
  const ex = getExhibit(slug);
  if (!ex) return <p style={{ padding: 40 }}>Pas de modèle 3D pour « {slug} ».</p>;
  const { Component, height, radius } = ex;
  const plinthH = bare ? 0 : 0.8;
  const size = Math.max(height, radius * 2, 0.08);
  const dist = (size * 2.6 + 0.35) / zoom;
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  const target: [number, number, number] = [0, plinthH + height * 0.5, 0];
  const cam: [number, number, number] = [
    target[0] + dist * Math.sin(a) * Math.cos(e),
    target[1] + dist * Math.sin(e),
    target[2] + dist * Math.cos(a) * Math.cos(e),
  ];
  return (
    <SceneCanvas poster={<p style={{ padding: 40 }}>Aperçu 3D indisponible</p>} camera={{ position: cam, fov: 32, near: 0.01, far: 60 }} shadows>
      <color attach="background" args={["#0b0b0f"]} />
      {!bare && <fog attach="fog" args={["#0b0b0f", 6, 20]} />}
      <GalleryEnvironment />
      <ambientLight intensity={0.1} />
      <spotLight position={[0.6, plinthH + 3.4, 1.4]} angle={0.3} penumbra={0.9} intensity={80} castShadow color="#ffe2b0" target-position={[0, plinthH, 0]} />
      {!bare && <SpotCone position={[0.6, plinthH + 3.4, 1.4]} height={3.3} radius={0.55} rotation={[0.38, 0, -0.17]} />}
      {bare ? (
        <group position={[0, 0, 0]}><Component /></group>
      ) : (
        <Plinth radius={Math.max(0.3, radius * 1.1)} height={plinthH} plate={false}>
          <Component />
        </Plinth>
      )}
      {!bare && <GalleryFloor />}
      {!bare && <Dust count={120} size={[4, 3, 4]} position={[0, plinthH + 1, 0]} />}
      <ContactShadows position={[0, bare ? 0.001 : plinthH + 0.001, 0]} opacity={0.55} blur={2.2} far={Math.max(0.6, height * 2)} scale={Math.max(1, radius * 5)} />
      <OrbitControls target={target} enableDamping makeDefault minDistance={size * 0.8} maxDistance={size * 8} />
    </SceneCanvas>
  );
}

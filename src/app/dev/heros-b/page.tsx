"use client";

/**
 * Page de contrôle de l'agent heros-B : Vikram (chandrayaan-3-2023) et la base lunaire (base-lunaire-2046) côte à côte,
 * sol clair, éclairage doux, OrbitControls. Paramètres : ?explode=0..1  ?view=front|34  ?dark=1 (lumière de la fiche).
 * Affiche le nombre de triangles de chaque maquette (window.__herosB). Désactivée en production.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { GalleryEnvironment } from "@/components/three/GalleryEnvironment";
import Vikram from "@/components/exhibits/sur-mesure/Vikram";
import BaseLunaire from "@/components/exhibits/sur-mesure/BaseLunaire";

interface Stat {
  tris: number;
  size: string;
  top: number;
}

declare global {
  interface Window {
    __herosB?: Record<string, Stat>;
  }
}

function Measured({ name, onStat, children }: { name: string; onStat: (n: string, s: Stat) => void; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    let tris = 0;
    g.updateWorldMatrix(true, true);
    const box = new THREE.Box3();
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const geo = m.geometry;
      tris += (geo.index ? geo.index.count : geo.getAttribute("position").count) / 3;
      box.expandByObject(m);
    });
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    box.applyMatrix4(inv);
    const s = box.getSize(new THREE.Vector3());
    const stat = { tris: Math.round(tris), size: `${s.x.toFixed(3)} × ${s.y.toFixed(3)} × ${s.z.toFixed(3)}`, top: +box.max.y.toFixed(3) };
    window.__herosB = { ...(window.__herosB ?? {}), [name]: stat };
    onStat(name, stat);
  }, [name, onStat]);
  return <group ref={ref}>{children}</group>;
}

export default function Page() {
  const [q, setQ] = useState({ explode: 0, view: "34", dark: false });
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const onStat = useRef((n: string, s: Stat) => setStats((p) => ({ ...p, [n]: s }))).current;

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ({ explode: Number(p.get("explode") ?? 0) || 0, view: p.get("view") ?? "34", dark: p.get("dark") === "1" });
  }, []);

  if (process.env.NODE_ENV === "production") return <p style={{ padding: 40 }}>Page de développement désactivée en production.</p>;

  const yaw = q.view === "front" ? 0 : -0.49;
  const bg = q.dark ? "#0b0b0f" : "#efe9dc";

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: bg }}>
      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 1.32, 2.42], fov: 32, near: 0.05, far: 40 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />
        {q.dark ? (
          <>
            <GalleryEnvironment />
            <ambientLight intensity={0.12} />
            <spotLight position={[0.2, 4.2, 2.2]} angle={0.55} penumbra={0.9} intensity={90} castShadow color="#ffe2b0" shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
          </>
        ) : (
          <>
            <Environment resolution={128} frames={1}>
              <color attach="background" args={["#e9e2d2"]} />
              <Lightformer form="rect" intensity={2.4} color="#fff4e0" position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[10, 6, 1]} />
              <Lightformer form="rect" intensity={1.4} color="#fff4e0" position={[0, 2, 6]} rotation-y={Math.PI} scale={[10, 3, 1]} />
              <Lightformer form="rect" intensity={1} color="#c9cff5" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[5, 3, 1]} />
            </Environment>
            <hemisphereLight args={["#fffaf0", "#d6ccb8", 0.9]} />
            <directionalLight
              position={[-2.2, 4, 3]}
              intensity={2.1}
              castShadow
              shadow-mapSize={[2048, 2048]}
              shadow-bias={-0.0004}
              shadow-normalBias={0.02}
              shadow-camera-left={-1.6}
              shadow-camera-right={1.6}
              shadow-camera-top={1.6}
              shadow-camera-bottom={-1.6}
            />
            <directionalLight position={[3, 2, 1]} intensity={0.55} color="#e8ecff" />
          </>
        )}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[8, 64]} />
          <meshStandardMaterial color={q.dark ? "#16161c" : "#ece5d4"} roughness={1} />
        </mesh>
        <group position={[-0.6, 0, 0]} rotation-y={yaw}>
          <Measured name="vikram" onStat={onStat}>
            <Vikram explode={q.explode} />
          </Measured>
        </group>
        <group position={[0.6, 0, 0]} rotation-y={yaw}>
          <Measured name="base" onStat={onStat}>
            <BaseLunaire explode={q.explode} />
          </Measured>
        </group>
        <ContactShadows position={[0, 0.001, 0]} opacity={0.35} blur={2.4} far={0.8} scale={4} />
        <OrbitControls target={[0, 0.24, 0]} enableDamping makeDefault />
      </Canvas>
      <p style={{ position: "absolute", left: 20, bottom: 14, margin: 0, font: "13px/1.4 system-ui", color: q.dark ? "#cfc8b8" : "#14141b" }}>
        heros-B · Vikram : {stats.vikram ? `${stats.vikram.tris} tris, ${stats.vikram.size} m` : "…"} · Base lunaire (récit imaginé) :{" "}
        {stats.base ? `${stats.base.tris} tris, ${stats.base.size} m` : "…"}
      </p>
    </div>
  );
}

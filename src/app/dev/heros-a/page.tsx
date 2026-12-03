"use client";

/**
 * Page de contrôle de l'agent heros-A (développement) : le rover Curiosity et le premier étage de la Falcon 9, côte à côte,
 * sur un sol clair, sous un éclairage doux, avec orbite. Désactivée en production.
 *   /dev/heros-a                          → les deux modèles
 *   /dev/heros-a?explode=1                → bras déplié / éclaté
 *   /dev/heros-a?only=curiosity | falcon  → un seul modèle, cadré de plus près
 * Statistiques (triangles, segments de trait, hauteur, rayon d'emprise) affichées et exposées dans window.__herosA.
 */
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import Curiosity from "@/components/exhibits/sur-mesure/Curiosity";
import Falcon9 from "@/components/exhibits/sur-mesure/Falcon9";

interface Stats {
  tris: number;
  meshes: number;
  edges: number;
  height: number;
  radius: number;
  size: string;
}
type Only = "curiosity" | "falcon" | null;
type V3 = [number, number, number];

/** Mesure le modèle monté (repère du groupe) : triangles des maillages, segments des traits, hauteur, rayon d'emprise. */
function Measured({ name, position, onStats, children }: { name: string; position: V3; onStats: (n: string, s: Stats) => void; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const g = ref.current;
      if (!g) return;
      g.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
      const rel = new THREE.Matrix4();
      const v = new THREE.Vector3();
      const box = new THREE.Box3();
      let tris = 0;
      let meshes = 0;
      let edges = 0;
      let radius = 0;
      g.traverse((o) => {
        const mesh = o as THREE.Mesh & { isLineSegments2?: boolean; isLine2?: boolean };
        if (!mesh.isMesh) return;
        const geo = mesh.geometry as THREE.BufferGeometry;
        if (mesh.isLineSegments2 || mesh.isLine2) {
          edges += geo.attributes.instanceStart?.count ?? 0;
          return;
        }
        meshes++;
        tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
        rel.multiplyMatrices(inv, mesh.matrixWorld);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(rel);
          box.expandByPoint(v);
          radius = Math.max(radius, Math.hypot(v.x, v.z));
        }
      });
      const s = box.getSize(new THREE.Vector3());
      onStats(name, {
        tris: Math.round(tris),
        meshes,
        edges,
        height: +box.max.y.toFixed(3),
        radius: +radius.toFixed(3),
        size: `${s.x.toFixed(2)} × ${s.y.toFixed(2)} × ${s.z.toFixed(2)} m`,
      });
    }, 1200);
    return () => window.clearTimeout(id);
  }, [name, onStats]);
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

const VIEWS: Record<"both" | "curiosity" | "falcon", { pos: V3; target: V3 }> = {
  both: { pos: [1.0, 1.2, 2.75], target: [0, 0.42, 0] },
  curiosity: { pos: [0.95, 0.85, 1.75], target: [0, 0.27, 0] },
  falcon: { pos: [0.95, 1.0, 2.55], target: [0, 0.52, 0] },
};

function Bench() {
  const [params, setParams] = useState<{ explode: number; only: Only } | null>(null);
  const [explode, setExplode] = useState(0);
  const [stats, setStats] = useState<Record<string, Stats>>({});

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const e = Math.min(1, Math.max(0, Number(q.get("explode") ?? 0) || 0));
    const o = q.get("only");
    setParams({ explode: e, only: o === "curiosity" || o === "falcon" ? o : null });
    setExplode(e);
  }, []);

  const onStats = useCallback((n: string, s: Stats) => {
    setStats((prev) => {
      const next = { ...prev, [n]: s };
      (window as unknown as { __herosA?: Record<string, Stats> }).__herosA = next;
      return next;
    });
  }, []);

  if (!params) return null;
  const view = VIEWS[params.only ?? "both"];
  const both = !params.only;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "#f1ebdd" }}>
      <Canvas shadows dpr={1} frameloop="demand" camera={{ position: view.pos, fov: 32, near: 0.02, far: 40 }} gl={{ antialias: true }}>
        <color attach="background" args={["#f1ebdd"]} />
        <hemisphereLight args={["#fffaf0", "#d6ccb6", 1.15]} />
        <directionalLight position={[2.4, 4.6, 3.1]} intensity={2.3} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.015}>
          <orthographicCamera attach="shadow-camera" args={[-1.8, 1.8, 1.8, -1.8, 0.5, 12]} />
        </directionalLight>
        <Environment resolution={64} frames={1}>
          <color attach="background" args={["#e8e0cd"]} />
          <Lightformer form="rect" intensity={2.2} color="#fff6e6" position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[8, 4, 1]} />
          <Lightformer form="rect" intensity={1.2} color="#fff1dc" position={[4, 2, 4]} rotation-y={-Math.PI / 4} scale={[4, 3, 1]} />
          <Lightformer form="rect" intensity={0.8} color="#dfe4ff" position={[-5, 2, -2]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} />
        </Environment>
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[14, 14]} />
          <meshStandardMaterial color="#ece5d4" roughness={1} />
        </mesh>
        <gridHelper args={[6, 24, "#d2c8b1", "#ddd4bf"]} position={[0, 0.0015, 0]} />
        {(both || params.only === "curiosity") && (
          <Measured name="curiosity" position={both ? [-0.62, 0, 0.08] : [0, 0, 0]} onStats={onStats}>
            <Curiosity explode={explode} />
          </Measured>
        )}
        {(both || params.only === "falcon") && (
          <Measured name="falcon" position={both ? [0.55, 0, -0.12] : [0, 0, 0]} onStats={onStats}>
            <Falcon9 explode={explode} />
          </Measured>
        )}
        <OrbitControls makeDefault enableDamping target={view.target} />
      </Canvas>

      <div style={{ position: "absolute", left: 16, top: 16, background: "#14141b", color: "#f3ebd8", padding: "10px 14px", font: "500 13px/1.5 system-ui", maxWidth: 420 }}>
        <strong style={{ letterSpacing: ".04em" }}>HEROS-A · CURIOSITY · FALCON 9 (dev)</strong>
        {Object.entries(stats).map(([n, s]) => (
          <div key={n}>
            {n} : {s.tris.toLocaleString("fr-FR")} triangles · {s.meshes} maillages · {s.edges} traits · h {s.height} m · r {s.radius} m · {s.size}
          </div>
        ))}
        <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
          Éclaté / bras {Math.round(explode * 100)} %
          <input type="range" min={0} max={1} step={0.05} value={explode} onChange={(e) => setExplode(+e.target.value)} />
        </label>
      </div>
    </div>
  );
}

export default function Page() {
  if (process.env.NODE_ENV === "production") return <p style={{ padding: 40 }}>Page de développement désactivée en production.</p>;
  return <Bench />;
}

"use client";

/** TEMPORAIRE (développement) : compte triangles / meshes d'un groupe, l'écrit en console.error, et permet ?dbg=x,z pour recentrer. */
import { useEffect, useRef } from "react";
import * as THREE from "three";

export function DebugStats({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const dbg = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("dbg") : null;
  const [dx, dy, dz] = dbg ? dbg.split(",").map(Number) : [0, 0, 0];
  useEffect(() => {
    const t = setTimeout(() => {
      const g = ref.current;
      if (!g) return;
      let tris = 0;
      let meshes = 0;
      let inst = 0;
      const list: string[] = [];
      g.position.set(0, 0, 0);
      g.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g);
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        meshes++;
        const geo = m.geometry as THREE.BufferGeometry;
        const n = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
        const im = o as THREE.InstancedMesh;
        const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
        const nn = im.isInstancedMesh ? n * im.count : n;
        list.push(`${Math.round(nn)}:${mat?.color ? "#" + mat.color.getHexString() : "?"}${mat?.map ? "+map" : ""}`);
        if (im.isInstancedMesh) {
          inst++;
          tris += n * im.count;
        } else tris += n;
      });
      g.position.set(-(dx || 0), -(dy || 0), -(dz || 0));
      const s = new THREE.Vector3();
      box.getSize(s);
      list.sort((a, b) => parseInt(b) - parseInt(a));
      console.error(`[top ${label}] ${list.slice(0, 14).join(" ")}`);
      console.error(`[stats ${label}] tris=${Math.round(tris)} meshes=${meshes} instanced=${inst} size=${s.x.toFixed(3)}x${s.y.toFixed(3)}x${s.z.toFixed(3)} min=${box.min.x.toFixed(3)},${box.min.y.toFixed(3)},${box.min.z.toFixed(3)} max=${box.max.x.toFixed(3)},${box.max.y.toFixed(3)},${box.max.z.toFixed(3)}`);
    }, 2500);
    return () => clearTimeout(t);
  }, [label, dx, dy, dz]);
  return (
    <group ref={ref} position={[-(dx || 0), -(dy || 0), -(dz || 0)]}>
      {children}
    </group>
  );
}

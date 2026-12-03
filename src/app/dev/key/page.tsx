"use client";

/** TEMPORAIRE (agent « clé ») — banc d'essai du modèle ; supprimé en fin de mission. */
import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import KeyStage, { type StageApi, type StageView } from "@/components/three/key/KeyScene";
import { FOV } from "@/components/three/key/poses";

export default function DevKey() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  const api = useRef<StageApi | null>(null);
  useEffect(() => setQ(new URLSearchParams(window.location.search)), []);
  if (!q) return null;
  const view = (q.get("view") ?? "wide") as StageView;
  return (
    <div style={{ position: "fixed", inset: 0, background: "#0b0b0f", zIndex: 100 }}>
      <Canvas
        camera={{ fov: FOV, near: 0.004, far: 4, position: [0, 0.2, 0.1] }}
        shadows
        dpr={1}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = q.get("tm") === "aces" ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping;
          gl.toneMappingExposure = parseFloat(q.get("exp") ?? "1");
        }}
      >
        <KeyStage side={q.get("side") === "verso" ? "verso" : "recto"} view={view} apiRef={api} onInteract={() => {}} />
      </Canvas>
    </div>
  );
}

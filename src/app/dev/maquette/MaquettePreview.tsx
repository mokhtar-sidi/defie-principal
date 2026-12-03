"use client";

import { useRef, useState } from "react";
import SceneCanvas from "@/components/three/SceneCanvas";
import { MuseumBuilding } from "@/components/three/MuseumBuilding";
import { CameraRig, type CameraRigHandle } from "@/components/three/CameraRig";
import { LabelsLayer, ModelLabel } from "@/components/three/ModelLabel";
import { LIEUX, ORDRE_LIEUX, POSES, type LieuSlug } from "@/components/three/museumLayout";

export default function MaquettePreview() {
  const labels = useRef<HTMLDivElement>(null);
  const rig = useRef<CameraRigHandle>(null);
  const [hover, setHover] = useState<LieuSlug | null>(null);
  const [active, setActive] = useState<LieuSlug | null>(null);
  const [shell, setShell] = useState(0.4);
  const go = (s: LieuSlug) => {
    setActive(s);
    const pose = s === "hall" || s === "entree" ? POSES[s] : POSES[s];
    void rig.current?.flyTo(pose);
  };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "#ece5d4" }}>
      <div style={{ position: "absolute", inset: 0 }}>
        <SceneCanvas poster={<div style={{ background: "#ece5d4", width: "100%", height: "100%" }} />} camera={{ position: POSES.ensemble.position, fov: POSES.ensemble.fov, near: 0.1, far: 300 }}>
          <MuseumBuilding shellOpacity={shell} hovered={hover} active={active} onHover={setHover} onSelect={go} />
          <CameraRig ref={rig} initial={POSES.ensemble} autoRotate />
          {ORDRE_LIEUX.map((s) => (
            <ModelLabel key={s} portal={labels} position={LIEUX[s].ancre} offset={LIEUX[s].decalage} hovered={hover === s} active={active === s} onHover={(o) => setHover(o ? s : null)} onSelect={() => go(s)}>
              {LIEUX[s].label}
            </ModelLabel>
          ))}
        </SceneCanvas>
        <LabelsLayer ref={labels} />
      </div>
      <label style={{ position: "absolute", top: 12, right: 12, zIndex: 50, background: "#14141b", color: "#f3ebd8", padding: "8px 12px", font: "600 13px system-ui" }}>
        Transparence {Math.round(shell * 100)} %
        <input type="range" min={0} max={1} step={0.05} value={shell} onChange={(e) => setShell(+e.target.value)} style={{ marginLeft: 8 }} />
      </label>
    </div>
  );
}

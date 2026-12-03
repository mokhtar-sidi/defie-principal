"use client";

/**
 * Projecteurs de la salle : trois projecteurs chauds MOBILES, pas un par pièce (une salle compte jusqu'à 16 pièces,
 * et chaque lumière coûte à chaque matériau). Ils éclairent, dans l'ordre : la pièce sélectionnée, la pièce survolée,
 * puis celles qui sont le plus près de la direction du regard. Quand l'attention change, le projecteur glisse vers
 * sa nouvelle pièce (comme un projecteur de musée motorisé) ; un projecteur éteint s'allume directement à sa place.
 * Écrit dans `litRef` le poids d'éclairage de chaque pièce (1 = éclairée) : les faisceaux visibles s'y accordent.
 * Avec la porte, la salle compte 4 lumières dirigées en tout.
 */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { wrapPi, type SlotLayout } from "./layout";

const K = 3;
const SPOT_BASE = 82;
const damp = THREE.MathUtils.damp;

interface Props {
  slots: SlotLayout[];
  shown: boolean[];
  selected: number;
  hovered: number | null;
  litRef: MutableRefObject<Float32Array>;
  reducedMotion: boolean;
}

export function LightPool({ slots, shown, selected, hovered, litRef, reducedMotion }: Props) {
  const spots = useRef<(THREE.SpotLight | null)[]>(Array(K).fill(null));
  const targets = useMemo(() => Array.from({ length: K }, () => new THREE.Object3D()), []);
  const assigned = useRef<number[]>(Array(K).fill(-1));
  const cur = useMemo(
    () => Array.from({ length: K }, () => ({ pos: new THREE.Vector3(0, 4.7, -2), aim: new THREE.Vector3(0, 1, -3) })),
    [],
  );
  const tmp = useMemo(() => ({ dir: new THREE.Vector3(), pos: new THREE.Vector3(), aim: new THREE.Vector3() }), []);

  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.25);
    const n = slots.length;
    if (litRef.current.length !== n) litRef.current = new Float32Array(n);
    litRef.current.fill(0);

    // 1. pièces à éclairer : sélectionnée, survolée, puis les plus proches du regard
    camera.getWorldDirection(tmp.dir);
    const view = Math.atan2(tmp.dir.x, -tmp.dir.z); // même repère que `theta`
    const wanted: number[] = [];
    const want = (i: number | null) => {
      if (i === null || i < 0 || i >= n || !shown[i] || wanted.includes(i) || wanted.length >= K) return;
      wanted.push(i);
    };
    want(selected);
    want(hovered);
    const byAngle = slots
      .map((s, i) => [i, Math.abs(wrapPi(s.theta - view))] as const)
      .filter(([i]) => shown[i])
      .sort((a, b) => a[1] - b[1]);
    for (const [i] of byAngle) want(i);

    // 2. affectation stable : un projecteur garde sa pièce tant qu'elle reste voulue
    const a = assigned.current;
    for (let k = 0; k < K; k++) if (a[k] >= 0 && !wanted.includes(a[k])) a[k] = -1;
    for (const i of wanted) {
      if (a.includes(i)) continue;
      const free = a.indexOf(-1);
      if (free >= 0) a[free] = i;
    }

    // 3. position, cible et intensité de chaque projecteur
    for (let k = 0; k < K; k++) {
      const spot = spots.current[k];
      if (!spot) continue;
      const p = a[k];
      let goal = 0;
      if (p >= 0 && slots[p]) {
        const s = slots[p];
        const kk = s.display === "vitrine" ? 0.5 : 0.68;
        tmp.pos.set(s.x * kk, s.display === "vitrine" ? 3.7 : 4.7, s.z * kk);
        tmp.aim.set(s.x, Math.max(s.topY - 0.2, 0.3), s.z);
        const factor = p === selected ? 1.35 : p === hovered ? 1.2 : 0.9;
        goal = SPOT_BASE * factor;
        litRef.current[p] = 1;
        if (spot.intensity < 3 || reducedMotion) {
          cur[k].pos.copy(tmp.pos);
          cur[k].aim.copy(tmp.aim);
        } else {
          const l = 1 - Math.exp(-7 * dt);
          cur[k].pos.lerp(tmp.pos, l);
          cur[k].aim.lerp(tmp.aim, l);
        }
      }
      spot.intensity = reducedMotion ? goal : damp(spot.intensity, goal, 7, dt);
      if (spot.intensity < 0.05 && goal === 0) spot.intensity = 0;
      spot.position.copy(cur[k].pos);
      targets[k].position.copy(cur[k].aim);
    }
  });

  return (
    <>
      {targets.map((t, k) => (
        <primitive key={`t${k}`} object={t} />
      ))}
      {targets.map((t, k) => (
        <spotLight
          key={`s${k}`}
          ref={(el) => {
            spots.current[k] = el;
          }}
          target={t}
          angle={0.34}
          penumbra={1}
          decay={2}
          color="#ffe2b0"
          intensity={0}
        />
      ))}
    </>
  );
}

"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";

interface DustProps {
  count?: number;
  /** Dimensions de la boîte de poussière [x, y, z], en mètres. */
  size?: [number, number, number];
  position?: [number, number, number];
  color?: string;
  /** Diamètre d'un grain, en mètres de scène (≈ 0.01 = 1 cm). */
  grain?: number;
  /** Vitesse de dérive. Mettre 0 si « réduire les animations » est actif. */
  speed?: number;
}

const vertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime; uniform float uGrain; uniform float uPx;
  varying float vA;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.15 + aSeed * 6.2831) * 0.22;
    p.y += sin(uTime * 0.21 + aSeed * 12.0) * 0.14;
    p.z += cos(uTime * 0.13 + aSeed * 9.0) * 0.22;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = max(1.5, uGrain * uPx / -mv.z);
    vA = 0.3 + 0.7 * fract(aSeed * 7.13);
  }
`;
const fragment = /* glsl */ `
  varying float vA; uniform vec3 uColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.08, d) * vA * 0.7;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

/** Poussière en suspension dans la lumière (Points + shader, animée sur GPU, taille en mètres). */
export function Dust({ count = 220, size = [8, 4, 8], position = [0, 2, 0], color = "#ffe7b8", grain = 0.012, speed = 1 }: DustProps) {
  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * size[0];
      positions[i * 3 + 1] = (Math.random() - 0.5) * size[1];
      positions[i * 3 + 2] = (Math.random() - 0.5) * size[2];
      seeds[i] = Math.random();
    }
    return { positions, seeds };
  }, [count, size]);

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uGrain: { value: grain }, uPx: { value: 1000 }, uColor: { value: new THREE.Color(color) } }),
    [grain, color],
  );

  useFrame((state, dt) => {
    if (speed > 0) uniforms.uTime.value += dt * speed;
    const cam = state.camera as THREE.PerspectiveCamera;
    if (cam.isPerspectiveCamera) {
      uniforms.uPx.value = (state.size.height * state.viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    }
  });

  return (
    <points position={position} frustumCulled={false} renderOrder={6}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

"use client";

import { useMemo } from "react";
import * as THREE from "three";

interface SpotConeProps {
  /** Position de l'apex (le projecteur). Le faisceau descend vers -Y. */
  position?: [number, number, number];
  rotation?: [number, number, number];
  height?: number;
  /** Rayon à la base du faisceau. */
  radius?: number;
  color?: string;
  opacity?: number;
}

const vertex = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying float vAlong;
  uniform float uHeight;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    vAlong = 1.0 + position.y / uHeight; // 1 à l'apex, 0 à la base
    gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying float vAlong;
  uniform vec3 uColor; uniform float uOpacity;
  void main() {
    float fres = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);
    float a = uOpacity * fres * pow(clamp(vAlong, 0.0, 1.0), 1.15);
    gl_FragColor = vec4(uColor * a, a);
  }
`;

/** Faux faisceau volumétrique d'un projecteur de musée (cône additif à bords adoucis). */
export function SpotCone({ position = [0, 4, 0], rotation = [0, 0, 0], height = 4, radius = 0.9, color = "#ffe2b0", opacity = 0.35 }: SpotConeProps) {
  const geometry = useMemo(() => {
    const g = new THREE.ConeGeometry(radius, height, 48, 1, true);
    g.translate(0, -height / 2, 0); // apex à l'origine, base vers -Y
    return g;
  }, [radius, height]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
          uHeight: { value: height },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [color, opacity, height],
  );
  return <mesh position={position} rotation={rotation} geometry={geometry} material={material} renderOrder={5} />;
}

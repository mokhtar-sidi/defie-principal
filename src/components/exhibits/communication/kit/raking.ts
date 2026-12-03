"use client";

/**
 * Lumière rasante « cuite » dans les matériaux (aucune lumière ajoutée à la scène) :
 * un terme diffus supplémentaire, venant d'une direction basse fixée dans le repère de la pièce, ne touche que
 * les matériaux concernés (papier, points braille, reliefs du billet) — le socle et les voisines ne s'éclairent pas.
 * Le relief le plus fin (points, nervures, fibres) accroche ainsi la lumière comme sous un éclairage de conservateur.
 */
import { useFrame } from "@react-three/fiber";
import { useMemo, type RefObject } from "react";
import * as THREE from "three";

export interface RakeUniforms {
  /** Direction VERS la source, repère du monde (mise à jour à chaque image). */
  world: { value: THREE.Vector3 };
  color: { value: THREE.Color };
  k: { value: number };
}

export function useRakingUniforms(
  rootRef: RefObject<THREE.Object3D | null>,
  localDir: [number, number, number],
  color = "#ffd7a3",
  k = 0.5,
): RakeUniforms {
  const u = useMemo<RakeUniforms>(
    () => ({
      world: { value: new THREE.Vector3(localDir[0], localDir[1], localDir[2]).normalize() },
      color: { value: new THREE.Color(color) },
      k: { value: k },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const q = useMemo(() => new THREE.Quaternion(), []);
  useFrame(() => {
    const o = rootRef.current;
    if (!o) return;
    o.getWorldQuaternion(q);
    u.world.value.set(localDir[0], localDir[1], localDir[2]).normalize().applyQuaternion(q);
  });
  return u;
}

/** Ajoute le terme de lumière rasante au fragment shader d'un matériau standard / physique. */
export function applyRaking<M extends THREE.Material>(mat: M, u: RakeUniforms): M {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRakeWorld = u.world;
    shader.uniforms.uRakeColor = u.color;
    shader.uniforms.uRakeK = u.k;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRakeWorld;\nuniform vec3 uRakeColor;\nuniform float uRakeK;")
      .replace(
        "#include <opaque_fragment>",
        `{
          vec3 rakeL = normalize( ( viewMatrix * vec4( uRakeWorld, 0.0 ) ).xyz );
          float rakeNL = dot( normal, rakeL );
          float rakeW = clamp( rakeNL * 0.9 + 0.12, 0.0, 1.0 );
          outgoingLight += diffuseColor.rgb * uRakeColor * ( uRakeK * rakeW * rakeW );
        }
        #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => "rake-v1";
  return mat;
}

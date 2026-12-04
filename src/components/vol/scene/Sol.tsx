"use client";

/**
 * Le sol survolé : une bande de terrain continue de 2006 à 2046.
 * Relief calculé sur le processeur (même formule que pour poser les immeubles) ; couleur calculée dans le shader
 * d'après la texture du monde : sable, sol sec, verdure, asphalte et quadrillage des rues, terre brûlée.
 * Matériau standard de three.js modifié (onBeforeCompile) : éclairage PBR, ombres et brume restent ceux du moteur.
 */
import { useMemo } from "react";
import * as THREE from "three";
import { PAS, mondeEn, type Etape } from "../monde";
import { GLSL_CHEMIN, GLSL_MONDE, reliefSol } from "../trajet";

const LARGEUR = 3000;

export function Sol({ etapes, monde }: { etapes: Etape[]; monde: THREE.DataTexture }) {
  const longueur = etapes.length * PAS + 3000;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(LARGEUR, longueur, 200, Math.round(longueur / 14));
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -longueur / 2 + 1500);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const d = mondeEn(etapes, Math.max(0, -z / PAS)).desert;
      p.setY(i, reliefSol(x, z, d));
    }
    g.computeVertexNormals();
    return g;
  }, [etapes, longueur]);

  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uMonde = { value: monde };
      sh.uniforms.uNbEtapes = { value: etapes.length };
      sh.uniforms.uPas = { value: PAS };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vSol;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvSol = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
varying vec3 vSol;
${GLSL_MONDE}
${GLSL_CHEMIN}
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
{
  vec4 w = mondeEn(vSol.z);
  float desert = w.x, ville = w.y, vert = w.z, ruine = w.w;
  float n1 = bruit(vSol.xz * 0.012);
  float n2 = bruit(vSol.xz * 0.09);
  float n3 = bruit(vSol.xz * 0.6);
  // couleurs linéaires d'après des albédos de terrain réels
  vec3 sable = mix(vec3(0.52, 0.34, 0.17), vec3(0.62, 0.43, 0.23), n1) * (0.9 + 0.2 * n3);
  vec3 sec   = mix(vec3(0.24, 0.21, 0.11), vec3(0.32, 0.27, 0.14), n2);
  vec3 vertc = mix(vec3(0.06, 0.12, 0.035), vec3(0.11, 0.18, 0.05), n2) * (0.85 + 0.3 * n3);
  vec3 asphalte = vec3(0.045, 0.045, 0.044) * (0.9 + 0.2 * n2);
  vec3 trottoir = vec3(0.11, 0.105, 0.095);
  vec3 brule = mix(vec3(0.03, 0.026, 0.022), vec3(0.08, 0.06, 0.045), n2);
  // quadrillage des rues : îlots de 72 m, rues de 10 m, trottoirs
  vec2 q = abs(fract((vSol.xz + vec2(cheminX(vSol.z), 0.0)) / 72.0) - 0.5) * 72.0;
  float rue = 1.0 - smoothstep(4.0, 5.0, min(q.x, q.y));
  float bord = 1.0 - smoothstep(6.0, 6.6, min(q.x, q.y));
  vec3 urbain = mix(mix(trottoir * (0.85 + 0.3 * n3), trottoir, bord), asphalte, rue);
  // centre-ville autour de la trajectoire, campagne au loin
  float loin = smoothstep(380.0, 900.0, abs(vSol.x - cheminX(vSol.z)));
  float urb = clamp(ville * 1.3 * (1.0 - loin), 0.0, 1.0) * (0.75 + 0.25 * n1);
  vec3 c = mix(sec, sable, desert);
  c = mix(c, vertc, clamp(vert * (0.6 + 0.6 * n1), 0.0, 1.0));
  c = mix(c, urbain, urb);
  c = mix(c, brule, ruine * (0.55 + 0.45 * n1));
  diffuseColor.rgb = c;
}`,
        );
    };
    return m;
  }, [monde, etapes.length]);

  return <mesh geometry={geo} material={mat} receiveShadow />;
}

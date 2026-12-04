"use client";

/**
 * La voiture du récit : on traverse 2006 → 2046 au volant. Repère local : avant vers −Z, Y en haut, mètres.
 * Un modèle par époque (le changement de véhicule montre le temps qui passe) :
 *  - essence (2006-2009) : berline rouge, pot d'échappement ;
 *  - électrique (2010-2028) : berline blanche, calandre fermée ;
 *  - autonome (2030-2036) : capsule arrondie, capteur rotatif sur le toit ;
 *  - volante (2037-2039, 2042-2046) : roues repliées à plat, quatre propulseurs lumineux ;
 *  - blindé (2040-2041) : le véhicule du jeu Harrb, chargé seulement quand il apparaît.
 */
import { useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/* le blindé (3,2 Mo) est chargé et décodé dès le départ : son apparition en 2040 ne fige plus l'image */
if (typeof window !== "undefined") useLoader.preload(GLTFLoader, "/vol/blinde.glb");

export type Modele = "essence" | "electrique" | "autonome" | "volante" | "blinde";

export function modeleDeAnnee(annee: number): Modele {
  if (annee < 2010) return "essence";
  if (annee < 2030) return "electrique";
  if (annee < 2037) return "autonome";
  if (annee === 2040 || annee === 2041) return "blinde";
  return "volante";
}

/**
 * Silhouette latérale extrudée sur la largeur, arrondie par un chanfrein. `resserre` rétrécit la largeur avec
 * la hauteur au-dessus de `base` (l'habitacle d'une vraie voiture est plus étroit que sa caisse).
 */
function caisse(profil: [number, number][], largeur: number, chanfrein = 0.09, resserre = 0, base = 0) {
  const s = new THREE.Shape(profil.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: largeur - 2 * chanfrein, bevelEnabled: true, bevelSize: chanfrein, bevelThickness: chanfrein, bevelSegments: 4, curveSegments: 12, steps: 2 });
  g.translate(0, 0, -(largeur - 2 * chanfrein) / 2);
  g.rotateY(Math.PI / 2); // profil dans (z, y), largeur selon x
  if (resserre) {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - resserre * Math.max(0, p.getY(i) - base)));
  }
  g.computeVertexNormals();
  return g;
}

/** Coupe un profil latéral à la hauteur de ceinture : la partie basse (caisse) et la partie haute (habitacle). */
function couper(profil: [number, number][], ceinture: number): { bas: [number, number][]; haut: [number, number][] } {
  const bas: [number, number][] = [];
  const haut: [number, number][] = [];
  for (let i = 0; i < profil.length; i++) {
    const a = profil[i];
    const b = profil[(i + 1) % profil.length];
    (a[1] <= ceinture ? bas : haut).push(a);
    if ((a[1] - ceinture) * (b[1] - ceinture) < 0) {
      const t = (ceinture - a[1]) / (b[1] - a[1]);
      const p: [number, number] = [a[0] + t * (b[0] - a[0]), ceinture];
      bas.push(p);
      haut.push(p);
    }
  }
  return { bas, haut };
}

const PROFILS: Record<"essence" | "electrique" | "autonome" | "volante", { corps: [number, number][]; vitres: [number, number][] }> = {
  essence: {
    corps: [[-2.3, 0.35], [2.3, 0.35], [2.35, 0.75], [1.9, 0.92], [0.95, 0.98], [0.45, 1.42], [-0.9, 1.45], [-1.5, 1.0], [-2.25, 0.92], [-2.38, 0.6]],
    vitres: [[0.82, 1.0], [0.4, 1.37], [-0.85, 1.4], [-1.35, 1.02]],
  },
  electrique: {
    corps: [[-2.35, 0.33], [2.35, 0.33], [2.42, 0.7], [2.0, 0.86], [0.9, 0.95], [0.2, 1.42], [-1.1, 1.43], [-2.0, 1.0], [-2.4, 0.85]],
    vitres: [[0.78, 0.98], [0.18, 1.36], [-1.05, 1.37], [-1.85, 1.02]],
  },
  autonome: {
    corps: [[-2.1, 0.32], [2.1, 0.32], [2.25, 0.9], [1.7, 1.55], [-1.7, 1.6], [-2.25, 0.9]],
    vitres: [[1.65, 1.0], [1.35, 1.48], [-1.35, 1.52], [-1.75, 1.0]],
  },
  volante: {
    corps: [[-2.4, 0.45], [2.2, 0.45], [2.55, 0.75], [1.6, 1.05], [0.6, 1.38], [-1.2, 1.4], [-2.4, 1.05]],
    vitres: [[1.45, 1.06], [0.55, 1.32], [-1.1, 1.34], [-1.6, 1.1]],
  },
};

const COULEURS: Record<"essence" | "electrique" | "autonome" | "volante", { corps: string; accent: string }> = {
  essence: { corps: "#9e1b1b", accent: "#1c1c1c" },
  electrique: { corps: "#eef0f2", accent: "#1c1c1c" },
  autonome: { corps: "#f4f6f8", accent: "#0aa3c7" },
  volante: { corps: "#f6f3ec", accent: "#29d3ff" },
};

function Classique({ type, nuit, vitesse }: { type: "essence" | "electrique" | "autonome" | "volante"; nuit: number; vitesse: number }) {
  const geo = useMemo(() => {
    const ceinture = type === "autonome" ? 0.95 : 0.93;
    const { bas, haut } = couper(PROFILS[type].corps, ceinture);
    return {
      corps: caisse(bas, 1.86, 0.1),
      // habitacle : plus étroit, se resserre vers le toit ; vitré, toit peint par-dessus
      habitacle: caisse(haut, 1.62, 0.07, 0.42, ceinture),
      toit: caisse(haut.map(([z, y]) => [z * 0.82, y + 0.012] as [number, number]).filter(([, y]) => y > ceinture + 0.38), 1.3, 0.05),
    };
  }, [type]);
  const c = COULEURS[type];
  const mats = useMemo(
    () => ({
      corps: new THREE.MeshPhysicalMaterial({ color: c.corps, roughness: 0.28, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06 }),
      vitre: new THREE.MeshPhysicalMaterial({ color: "#0d141c", roughness: 0.04, clearcoat: 1, envMapIntensity: 1.8 }),
      pneu: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.9 }),
      jante: new THREE.MeshStandardMaterial({ color: "#b9bec4", metalness: 1, roughness: 0.3 }),
      phare: new THREE.MeshBasicMaterial({ color: "#fff6dc", toneMapped: false }),
      feu: new THREE.MeshBasicMaterial({ color: "#ff2a1a", toneMapped: false }),
      accent: new THREE.MeshBasicMaterial({ color: c.accent, toneMapped: false }),
    }),
    [c.corps, c.accent],
  );
  const roues = useRef<THREE.Group>(null);
  const capteur = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    roues.current?.children.forEach((r) => {
      if (type !== "volante") r.rotation.x -= dt * vitesse * 2.6;
    });
    if (capteur.current) capteur.current.rotation.y += dt * 8;
  });
  const volante = type === "volante";
  return (
    <group>
      <mesh geometry={geo.corps} material={mats.corps} castShadow receiveShadow />
      <mesh geometry={geo.habitacle} material={mats.vitre} castShadow />
      {geo.toit.attributes.position.count > 0 && <mesh geometry={geo.toit} material={mats.corps} castShadow />}
      {/* bouclier arrière et feux sur toute la largeur */}
      <mesh position={[0, 0.42, 2.33]} material={mats.pneu}>
        <boxGeometry args={[1.82, 0.16, 0.12]} />
      </mesh>
      {/* phares avant, feux arrière (plus vifs la nuit) */}
      {[-0.65, 0.65].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.72, -2.38]} material={mats.phare} scale={[1, 1, 1 + nuit]}>
            <boxGeometry args={[0.42, 0.1, 0.05]} />
          </mesh>
          <mesh position={[x, 0.78, 2.37]} material={mats.feu}>
            <boxGeometry args={[0.5, 0.12, 0.05]} />
          </mesh>
        </group>
      ))}
      {type !== "essence" && (
        <mesh position={[0, volante ? 0.75 : 0.62, 0]} material={mats.accent}>
          <boxGeometry args={[1.9, 0.025, 4.2]} />
        </mesh>
      )}
      {type === "essence" && (
        <mesh position={[0.6, 0.38, 2.35]} rotation={[Math.PI / 2, 0, 0]} material={mats.jante}>
          <cylinderGeometry args={[0.04, 0.04, 0.2, 10]} />
        </mesh>
      )}
      {type === "autonome" && (
        <mesh ref={capteur} position={[0, 1.7, 0.2]} material={mats.accent}>
          <cylinderGeometry args={[0.16, 0.18, 0.16, 16]} />
        </mesh>
      )}
      {/* roues : debout et roulantes, ou repliées à plat sous la voiture volante */}
      <group ref={roues}>
        {[
          [-0.86, 1.45],
          [0.86, 1.45],
          [-0.86, -1.45],
          [0.86, -1.45],
        ].map(([x, z]) => (
          <group key={`${x}${z}`} position={[x * (volante ? 1.05 : 1), volante ? 0.35 : 0.34, z]} rotation={[0, 0, volante ? 0 : Math.PI / 2]}>
            <mesh material={mats.pneu} castShadow>
              <cylinderGeometry args={[0.34, 0.34, 0.24, 24]} />
            </mesh>
            <mesh material={volante ? mats.accent : mats.jante} position={[0, volante ? -0.13 : 0, 0]}>
              <cylinderGeometry args={[volante ? 0.28 : 0.2, volante ? 0.28 : 0.2, 0.25, 20]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Blinde() {
  const g = useLoader(GLTFLoader, "/vol/blinde.glb");
  const objet = useMemo(() => {
    const o = g.scene.clone(true);
    // recadrage : longueur réelle d'un blindé léger, environ 6 m, avant vers −Z
    const b = new THREE.Box3().setFromObject(o);
    const t = b.getSize(new THREE.Vector3());
    const k = 6 / Math.max(t.x, t.z);
    o.scale.setScalar(k);
    o.position.y = -b.min.y * k;
    if (t.x > t.z) o.rotation.y = Math.PI / 2;
    o.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) (m as THREE.Mesh).castShadow = true;
    });
    return o;
  }, [g]);
  return <primitive object={objet} />;
}

export function Voiture({ modele, nuit, vitesse }: { modele: Modele; nuit: number; vitesse: number }) {
  if (modele === "blinde")
    return (
      <Suspense fallback={<Classique type="electrique" nuit={nuit} vitesse={vitesse} />}>
        <Blinde />
      </Suspense>
    );
  return <Classique type={modele} nuit={nuit} vitesse={vitesse} />;
}

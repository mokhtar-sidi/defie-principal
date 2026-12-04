"use client";

/**
 * Les repères au sol : ce qui montre l'invention de l'année, vu d'avion.
 * Placés à droite de la trajectoire (côté que la caméra regarde), un peu en avant de l'année.
 * Les modèles du musée sont réutilisés à leur échelle réelle (recadrés par leur boîte englobante) ;
 * les structures propres au survol sont modélisées ici.
 */
import { useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { modele } from "@/components/theatre/registre";
import { PAS, mondeEn, type Etape } from "../monde";
import { cheminX, reliefSol } from "../trajet";

/** Pose un modèle existant au sol, à une hauteur réelle donnée (m). */
function AEchelle({ id, hauteur }: { id: string; hauteur: number }) {
  const ref = useRef<THREE.Group>(null);
  const Composant = useMemo(() => modele(id), [id]);
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.scale.setScalar(1);
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g);
    const t = b.getSize(new THREE.Vector3());
    const k = hauteur / Math.max(t.y, 1e-3);
    g.scale.setScalar(k);
    g.position.y = -b.min.y * k;
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  }, [Composant, hauteur]);
  return (
    <group ref={ref}>
      <Composant />
    </group>
  );
}

const beton = new THREE.MeshStandardMaterial({ color: "#a8a49b", roughness: 0.92 });
const blanc = new THREE.MeshStandardMaterial({ color: "#e9e7e1", roughness: 0.7 });
const metal = new THREE.MeshStandardMaterial({ color: "#8f959b", metalness: 0.9, roughness: 0.4 });
const sombre = new THREE.MeshStandardMaterial({ color: "#2a2d31", roughness: 0.6 });

function B({ p, s, m = blanc, r = 0 }: { p: [number, number, number]; s: [number, number, number]; m?: THREE.Material; r?: number }) {
  return (
    <mesh position={p} rotation={[0, r, 0]} material={m} castShadow receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

/** Centre de données : halls bas, climatiseurs en toiture, groupes électrogènes. */
function Datacenter() {
  return (
    <group>
      {[-45, 0, 45].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <B p={[0, 6, 0]} s={[38, 12, 90]} />
          {Array.from({ length: 12 }, (_, i) => (
            <B key={i} p={[(i % 2 ? 8 : -8), 13.2, -38 + Math.floor(i / 2) * 15]} s={[9, 2.4, 9]} m={metal} />
          ))}
        </group>
      ))}
      {[-60, -40, -20].map((z) => (
        <B key={z} p={[82, 2.2, z]} s={[6, 4.4, 14]} m={sombre} />
      ))}
      <B p={[0, 0.15, 0]} s={[180, 0.3, 120]} m={beton} />
    </group>
  );
}

/** Écran géant sur une place : l'écran tactile entre dans la ville. */
function EcranGeant() {
  const ecran = useMemo(() => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#5fb3ff", emissiveIntensity: 1.4 }), []);
  return (
    <group>
      <B p={[0, 0.15, 0]} s={[90, 0.3, 90]} m={beton} />
      <B p={[0, 18, 0]} s={[1.5, 36, 1.5]} m={metal} />
      <B p={[0, 38, 0]} s={[24, 46, 2.4]} m={sombre} />
      <mesh position={[0, 38, 1.25]} material={ecran}>
        <planeGeometry args={[21, 42]} />
      </mesh>
    </group>
  );
}

/** Mât d'antennes en treillis, panneaux de secteur. */
function Antenne() {
  const montants = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    montants.push(
      <mesh key={i} position={[Math.cos(a) * 1.8, 22, Math.sin(a) * 1.8]} rotation={[Math.sin(a) * 0.06, 0, -Math.cos(a) * 0.06]} material={metal} castShadow>
        <cylinderGeometry args={[0.18, 0.3, 44, 6]} />
      </mesh>,
    );
  }
  return (
    <group>
      {montants}
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[0, 2 + i * 4.3, 0]} rotation={[0, Math.PI / 4, 0]} material={metal}>
          <torusGeometry args={[1.9 - i * 0.07, 0.08, 4, 4]} />
        </mesh>
      ))}
      {[0, 1, 2].map((k) => (
        <B key={k} p={[Math.cos(k * 2.09) * 1.8, 42, Math.sin(k * 2.09) * 1.8]} s={[0.5, 3.2, 1.2]} r={-k * 2.09} />
      ))}
      <B p={[4, 1.4, 3]} s={[3, 2.8, 2.2]} m={beton} />
    </group>
  );
}

/** Station de recharge : auvent solaire, bornes. */
function Bornes() {
  return (
    <group>
      <B p={[0, 0.15, 0]} s={[60, 0.3, 30]} m={beton} />
      <B p={[0, 5.5, 0]} s={[56, 0.5, 18]} m={new THREE.MeshPhysicalMaterial({ color: "#16213a", metalness: 0.4, roughness: 0.2, clearcoat: 1 })} />
      {[-24, -8, 8, 24].map((x) => (
        <group key={x}>
          <B p={[x, 2.75, 0]} s={[0.4, 5.5, 0.4]} m={metal} />
          <B p={[x, 0.9, 5]} s={[0.7, 1.8, 0.5]} />
        </group>
      ))}
    </group>
  );
}

/** Réseau de radiotélescopes : paraboles orientées vers le même point du ciel. */
function Radiotelescopes() {
  const parabole = useMemo(() => {
    const pts = Array.from({ length: 16 }, (_, i) => new THREE.Vector2((i / 15) * 12, ((i / 15) * 12) ** 2 / 28));
    return new THREE.LatheGeometry(pts, 40);
  }, []);
  return (
    <group>
      {[[0, 0], [60, -30], [-55, -25], [25, 55], [-35, 50], [80, 40]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <B p={[0, 4, 0]} s={[3, 8, 3]} m={beton} />
          <group position={[0, 12, 0]} rotation={[-0.6, 0.4, 0]}>
            <mesh geometry={parabole} material={blanc} castShadow>
              <meshStandardMaterial color="#ebe9e3" roughness={0.5} side={THREE.DoubleSide} />
            </mesh>
            <B p={[0, 9, 0]} s={[0.6, 0.6, 0.6]} m={metal} />
          </group>
        </group>
      ))}
    </group>
  );
}

/** Hôpital : bâtiment en peigne, croix rouge et héliport sur le toit. */
function Hopital() {
  const croix = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d32f2f", roughness: 0.6 }), []);
  return (
    <group>
      <B p={[0, 10, 0]} s={[90, 20, 26]} />
      {[-30, 0, 30].map((x) => (
        <B key={x} p={[x, 8, 30]} s={[14, 16, 36]} />
      ))}
      <mesh position={[0, 20.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={sombre}>
        <circleGeometry args={[10, 40]} />
      </mesh>
      <B p={[0, 20.4, 0]} s={[12, 0.2, 3]} m={croix} />
      <B p={[0, 20.4, 0]} s={[3, 0.2, 12]} m={croix} />
    </group>
  );
}

/** La fusée sur son pas de tir ; au départ (2037), panache et fumée. */
function Fusee({ depart }: { depart: boolean }) {
  const flamme = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flamme.current) flamme.current.scale.set(1, 1 + 0.12 * Math.sin(clock.elapsedTime * 40), 1);
  });
  return (
    <group>
      <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={beton} receiveShadow>
        <circleGeometry args={[45, 48]} />
      </mesh>
      <B p={[0, 0.45, 0]} s={[60, 0.2, 2]} m={new THREE.MeshStandardMaterial({ color: "#f0c419" })} r={0.785} />
      <B p={[0, 0.45, 0]} s={[60, 0.2, 2]} m={new THREE.MeshStandardMaterial({ color: "#f0c419" })} r={-0.785} />
      <group position={[0, depart ? 30 : 0, 0]}>
        <AEchelle id="fusees-reutilisables-2015" hauteur={70} />
        {depart && (
          <mesh ref={flamme} position={[0, -14, 0]}>
            <coneGeometry args={[3.2, 28, 20, 1, true]} />
            <meshBasicMaterial color="#ffd27a" toneMapped={false} transparent opacity={0.9} />
          </mesh>
        )}
      </group>
      {depart &&
        Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 1.7) * (12 + i * 3), 6 + (i % 3) * 3, Math.sin(i * 1.7) * (12 + i * 3)]}>
            <sphereGeometry args={[8 + (i % 4) * 3, 14, 10]} />
            <meshStandardMaterial color="#d9d6d0" roughness={1} transparent opacity={0.85} />
          </mesh>
        ))}
    </group>
  );
}

/** Essaim de drones (modèle du jeu Harrb), en orbite lente au-dessus de la ville éteinte. */
function Drones() {
  const gltf = useLoader(GLTFLoader, "/vol/drone.glb");
  const g = useRef<THREE.Group>(null);
  const clones = useMemo(() => Array.from({ length: 14 }, () => gltf.scene.clone(true)), [gltf]);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = clock.elapsedTime * 0.25 + i * 0.45;
      const R = 90 + (i % 4) * 25;
      c.position.set(Math.cos(t) * R, 60 + (i % 5) * 9 + Math.sin(t * 3) * 3, Math.sin(t) * R);
      c.rotation.y = -t;
    });
  });
  return (
    <group ref={g}>
      {clones.map((s, i) => (
        <primitive key={i} object={s} scale={4} />
      ))}
    </group>
  );
}

/** Les ondes bleu-blanc-rouge de la tour en 2041. */
function Ondes() {
  const g = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ["#2f6bff", "#ffffff", "#ff3b2f"].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false, depthWrite: false, fog: false })),
    [],
  );
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.3 + i / 3) % 1;
      c.scale.setScalar(20 + t * 900);
      mats[i].opacity = (1 - t) * 0.7;
    });
  });
  return (
    <group ref={g} position={[0, 310, 0]}>
      {mats.map((m, i) => (
        <mesh key={i} material={m} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1, 0.004, 6, 128]} />
        </mesh>
      ))}
    </group>
  );
}

/** Centrale à fusion : hall de turbines, bâtiment du réacteur à dôme, poste électrique, lignes à haute tension. */
function Centrale() {
  const plasma = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffcf8a", toneMapped: false }), []);
  return (
    <group>
      <B p={[0, 0.15, 0]} s={[260, 0.3, 160]} m={beton} />
      {/* bâtiment du réacteur : cylindre et dôme */}
      <mesh position={[-40, 22, 0]} material={blanc} castShadow receiveShadow>
        <cylinderGeometry args={[34, 34, 44, 48]} />
      </mesh>
      <mesh position={[-40, 44, 0]} material={blanc} castShadow>
        <sphereGeometry args={[34, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* hublot d'observation : la lueur du plasma */}
      <mesh position={[-40, 30, 34.2]} material={plasma}>
        <boxGeometry args={[14, 4, 0.5]} />
      </mesh>
      {/* hall des turbines */}
      <B p={[45, 14, 0]} s={[80, 28, 46]} />
      <B p={[45, 28.6, 0]} s={[80, 1.2, 46]} m={sombre} />
      {/* poste électrique */}
      {Array.from({ length: 6 }, (_, i) => (
        <B key={i} p={[105, 4, -40 + i * 16]} s={[6, 8, 10]} m={metal} />
      ))}
      {/* pylônes vers la ville */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[150 + i * 120, 0, -30 - i * 40]}>
          <B p={[0, 22, 0]} s={[2, 44, 2]} m={metal} />
          <B p={[0, 40, 0]} s={[22, 1.2, 1.2]} m={metal} />
        </group>
      ))}
    </group>
  );
}

/** La tour Eiffel de 2041 : silhouette du musée à 330 m, illuminée en or comme la vraie la nuit. */
function TourEiffel() {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      const m = o as THREE.Mesh;
      const mat = m.material as THREE.MeshStandardMaterial | undefined;
      if (m.isMesh && mat && "emissive" in mat && !mat.userData.or) {
        const or = mat.clone();
        or.emissive = new THREE.Color("#ffb347");
        or.emissiveIntensity = 1.6;
        or.userData.or = true;
        m.material = or;
      }
    });
  });
  return (
    <group ref={ref}>
      <AEchelle id="tour-eiffel" hauteur={330} />
    </group>
  );
}

const REPERES: Record<string, () => ReactNode> = {
  datacenter: () => <Datacenter />,
  "ecran-geant": () => <EcranGeant />,
  antenne: () => <Antenne />,
  bornes: () => <Bornes />,
  radiotelescopes: () => <Radiotelescopes />,
  hopital: () => <Hopital />,
  "fusee-pas-de-tir": () => <Fusee depart={false} />,
  "fusee-depart": () => <Fusee depart />,
  reacteur: () => <Centrale />,
  egide: () => <AEchelle id="egide" hauteur={150} />,
  drones: () => <Drones />,
  "tour-eiffel": () => (
    <>
      <TourEiffel />
      <Ondes />
    </>
  ),
  "machine-temps": () => <AEchelle id="machine-temps" hauteur={60} />,
  cadran: () => <AEchelle id="cadran" hauteur={90} />,
};

export function Reperes({ etapes }: { etapes: Etape[] }) {
  return (
    <>
      {etapes.map((e, i) => {
        if (!e.repere || !REPERES[e.repere]) return null;
        // la caméra suit la voiture et regarde la route devant : les repères se dressent devant, au bord de la route,
        // d'un côté puis de l'autre ; la tour Eiffel se découpe au loin, presque dans l'axe
        const loin = e.repere === "tour-eiffel";
        const z = -i * PAS - (loin ? 1300 : 330);
        const cote = i % 2 ? -1 : 1;
        const x = cheminX(z) + (loin ? 160 : e.repere === "drones" ? 0 : cote * 95);
        const y = e.repere === "drones" ? 0 : reliefSol(x, z, mondeEn(etapes, i).desert);
        return (
          <group key={`${e.annee}-${e.repere}`} position={[x, y, z]} rotation={[0, -0.6, 0]}>
            <Suspense fallback={null}>{REPERES[e.repere]()}</Suspense>
          </group>
        );
      })}
    </>
  );
}

"use client";

/**
 * Objets du futur imaginé (2028 → 2046). Une même famille formelle : céramique blanche, verre, lumière cyan ;
 * pendant la guerre des machines, graphite et rouge. Machines, personnages et lieux sont des créations originales
 * (les films qui inspirent le récit sont seulement cités dans le texte).
 */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ComponentType } from "react";
import * as THREE from "three";
import { Boite, Couronne, Cyl, G, M, Plaque, Sphere, Tore, Tour, Tube } from "../kit";

const CYAN = "#29d3ff";
const ROUGE = "#ff3b2f";

/** Socle de présentation commun aux objets du futur : disque de céramique, liseré lumineux. */
function Socle({ r = 0.5, lum = CYAN }: { r?: number; lum?: string }) {
  return (
    <G>
      <Cyl r={r} r2={r * 0.97} h={0.08} m={M.ceramique()} position={[0, 0.04, 0]} s={64} />
      <Tore R={r * 0.97} r={0.006} m={M.lumiere(lum, 2)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.081, 0]} s={96} />
    </G>
  );
}

/* 2028 — l'oreillette qui traduit */
function Oreillette() {
  const ondes = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ondes.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.6 + i / 3) % 1;
      c.scale.setScalar(0.6 + t * 1.2);
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 1 - t;
    });
  });
  const anneau = useMemo(() => new THREE.MeshStandardMaterial({ color: "#000", emissive: CYAN, emissiveIntensity: 2, transparent: true }), []);
  return (
    <G>
      <Socle r={0.42} />
      <G position={[0, 0.5, 0]} rotation={[0.2, 0.4, 0]}>
        <Sphere r={0.17} s={40} m={M.ceramique()} scale={[1, 1.15, 0.85]} />
        <Cyl r={0.055} h={0.32} m={M.ceramique()} position={[0.02, -0.26, 0]} rotation={[0, 0, 0.15]} />
        <Sphere r={0.1} s={24} m={M.peint("#cfd8dc", 0.3)} position={[0, 0, 0.12]} scale={[1, 1, 0.6]} />
        <Tore R={0.1} r={0.008} m={M.lumiere(CYAN, 2.2)} position={[0, 0, 0.15]} />
        <group ref={ondes} position={[-0.05, 0, -0.1]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[0, Math.PI / 2, 0]} material={anneau.clone()}>
              <torusGeometry args={[0.25, 0.004, 8, 48, Math.PI * 0.6]} />
            </mesh>
          ))}
        </group>
      </G>
    </G>
  );
}

/* 2030 — le cachet contre le cancer, et sa boîte de pharmacie */
function Pilule() {
  const gelule = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (gelule.current) {
      gelule.current.position.y = 0.85 + Math.sin(clock.elapsedTime * 1.4) * 0.05;
      gelule.current.rotation.z = 0.6 + Math.sin(clock.elapsedTime * 0.7) * 0.1;
    }
  });
  return (
    <G>
      {/* boîte */}
      <Boite w={0.7} h={0.36} d={0.22} r={0.02} m={M.blanc()} position={[0, 0.18, 0]} />
      <Boite w={0.7} h={0.08} d={0.222} m={M.peint("#00a6a6", 0.45)} position={[0, 0.28, 0]} />
      <Plaque contour={[[-0.03, -0.09], [0.03, -0.09], [0.03, -0.03], [0.09, -0.03], [0.09, 0.03], [0.03, 0.03], [0.03, 0.09], [-0.03, 0.09], [-0.03, 0.03], [-0.09, 0.03], [-0.09, -0.03], [-0.03, -0.03]]} ep={0.01} m={M.peint("#2e7d32", 0.4)} position={[-0.22, 0.14, 0.112]} />
      {/* plaquette */}
      <G position={[0.15, 0.01, 0.35]}>
        <Boite w={0.5} h={0.012} d={0.26} r={0.004} m={M.alu()} />
        {Array.from({ length: 8 }, (_, i) => (
          <Sphere key={i} r={0.04} s={16} m={M.verre()} scale={[1.4, 0.45, 0.7]} position={[-0.18 + (i % 4) * 0.12, 0.012, i < 4 ? -0.06 : 0.06]} />
        ))}
      </G>
      {/* la gélule */}
      <group ref={gelule} position={[0.05, 0.85, 0]}>
        <Cyl r={0.08} h={0.18} m={M.peint("#ffffff", 0.25)} position={[0, 0.09, 0]} />
        <Sphere r={0.08} s={24} m={M.peint("#ffffff", 0.25)} position={[0, 0.18, 0]} />
        <Cyl r={0.081} h={0.18} m={M.peint("#00a6a6", 0.25)} position={[0, -0.09, 0]} />
        <Sphere r={0.081} s={24} m={M.peint("#00a6a6", 0.25)} position={[0, -0.18, 0]} />
      </group>
    </G>
  );
}

/* 2032 — le robot domestique */
function RobotMaison() {
  const tete = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (tete.current) tete.current.rotation.y = Math.sin(clock.elapsedTime * 0.6) * 0.4;
  });
  return (
    <G>
      <Socle r={0.42} />
      <Tour profil={[[0, 0.08], [0.22, 0.08], [0.24, 0.2], [0.2, 0.6], [0.16, 0.85], [0, 0.88]]} m={M.ceramique()} />
      <Cyl r={0.05} h={0.12} m={M.graphite()} position={[0, 0.92, 0]} />
      <group ref={tete} position={[0, 1.08, 0]}>
        <Boite w={0.34} h={0.24} d={0.26} r={0.1} m={M.ceramique()} />
        <Boite w={0.26} h={0.09} d={0.02} r={0.04} m={M.ecran()} position={[0, 0.01, 0.128]} />
        {[-0.06, 0.06].map((x) => (
          <Sphere key={x} r={0.018} s={12} m={M.lumiere(CYAN, 2.2)} position={[x, 0.01, 0.14]} />
        ))}
      </group>
      {[-1, 1].map((k) => (
        <G key={k} position={[k * 0.22, 0.72, 0]} rotation={[0.5, 0, k * 0.25]}>
          <Cyl r={0.035} h={0.36} m={M.graphite()} position={[0, -0.18, 0]} />
          <Sphere r={0.045} m={M.ceramique()} position={[0, -0.38, 0]} />
        </G>
      ))}
      {/* le plateau qu'il porte, une tasse */}
      <Boite w={0.3} h={0.02} d={0.2} r={0.01} m={M.alu()} position={[0, 0.55, 0.32]} />
      <Tour profil={[[0, 0], [0.04, 0], [0.045, 0.07], [0.04, 0.07]]} m={M.ceramique()} position={[0.05, 0.56, 0.32]} />
    </G>
  );
}

/* 2034 — l'étoile dans une boîte : réacteur à fusion compact */
function Reacteur() {
  const coeur = useRef<THREE.Mesh>(null);
  const anneaux = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (coeur.current) coeur.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.06);
    if (anneaux.current) {
      anneaux.current.children[0].rotation.y += dt * 0.8;
      anneaux.current.children[1].rotation.x += dt * 0.6;
    }
  });
  return (
    <G>
      <Socle r={0.55} />
      {/* cage de verre */}
      <Cyl r={0.42} h={0.9} m={M.verre()} position={[0, 0.55, 0]} s={64} />
      <Cyl r={0.45} h={0.05} m={M.alu()} position={[0, 0.12, 0]} s={64} />
      <Cyl r={0.45} h={0.05} m={M.alu()} position={[0, 1.02, 0]} s={64} />
      <Couronne n={6} R={0.44} y={0.57}>
        {() => <Cyl r={0.012} h={0.9} m={M.alu()} />}
      </Couronne>
      <mesh ref={coeur} position={[0, 0.57, 0]}>
        <sphereGeometry args={[0.16, 32, 24]} />
        <meshBasicMaterial color="#ffb347" toneMapped={false} />
      </mesh>
      <group ref={anneaux} position={[0, 0.57, 0]}>
        <Tore R={0.25} r={0.01} m={M.lumiere(CYAN, 2)} />
        <Tore R={0.3} r={0.008} m={M.lumiere("#ff9de2", 2)} rotation={[0, Math.PI / 2, 0]} />
      </group>
    </G>
  );
}

/* 2036 — ÉGIDE : un monolithe de verre noir, un œil, des milliers de liens */
function Egide() {
  const oeil = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (oeil.current) {
      const m = oeil.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 2 + Math.sin(clock.elapsedTime * 1.3) * 0.8;
    }
  });
  const fils = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return [
          [Math.cos(a) * 0.7, 0.02, Math.sin(a) * 0.7],
          [Math.cos(a) * 0.45, 0.25, Math.sin(a) * 0.45],
          [Math.cos(a) * 0.18, 0.6, Math.sin(a) * 0.18],
        ] as [number, number, number][];
      }),
    [],
  );
  return (
    <G>
      <Cyl r={0.75} h={0.04} m={M.graphite()} position={[0, 0.02, 0]} s={64} />
      {fils.map((p, i) => (
        <Tube key={i} points={p} r={0.006} s={24} m={M.lumiere(ROUGE, 1.3)} />
      ))}
      <Boite w={0.36} h={1.4} d={0.36} r={0.03} m={M.metal("#121418", 0.15)} position={[0, 0.72, 0]} />
      <mesh ref={oeil} position={[0, 1.05, 0.182]}>
        <circleGeometry args={[0.07, 40]} />
        <meshStandardMaterial color="#000" emissive={ROUGE} emissiveIntensity={2} />
      </mesh>
      <Tore R={0.1} r={0.006} m={M.lumiere(ROUGE, 2)} position={[0, 1.05, 0.183]} />
    </G>
  );
}

/* 2037 — l'abri sur Mars */
function HabitatMars() {
  return (
    <G>
      <Cyl r={0.85} h={0.06} m={M.peint("#b5532e", 0.95)} position={[0, 0.03, 0]} s={64} />
      {[[-0.5, 0.3], [0.55, -0.35], [0.3, 0.55]].map(([x, z], i) => (
        <Sphere key={i} r={0.07} s={12} m={M.peint("#8a3b22", 0.95)} position={[x, 0.05, z]} scale={[1, 0.5, 1]} />
      ))}
      <Sphere r={0.42} s={48} m={M.ceramique()} scale={[1, 0.75, 1]} position={[-0.1, 0.06, -0.05]} />
      <Cyl r={0.12} h={0.22} m={M.ceramique()} position={[0.35, 0.17, 0.12]} rotation={[0, 0, Math.PI / 2]} />
      <Cyl r={0.08} h={0.02} m={M.verre()} position={[0.47, 0.17, 0.12]} rotation={[0, 0, Math.PI / 2]} />
      {/* panneaux solaires */}
      {[-1, 1].map((k) => (
        <G key={k} position={[0.45 * k - 0.1, 0.25, -0.55]} rotation={[-0.6, 0, 0]}>
          <Boite w={0.36} h={0.01} d={0.22} m={M.metal("#1a2a6c", 0.25)} />
          <Cyl r={0.01} h={0.25} m={M.alu()} position={[0, -0.12, 0.05]} />
        </G>
      ))}
      {/* le premier explorateur */}
      <G position={[0.35, 0.06, 0.45]}>
        <Cyl r={0.045} h={0.16} m={M.blanc()} position={[0, 0.16, 0]} />
        <Sphere r={0.05} m={M.blanc()} position={[0, 0.3, 0]} />
        <Sphere r={0.035} m={M.metal("#d4a017", 0.1)} position={[0, 0.3, 0.025]} />
        <Boite w={0.07} h={0.09} d={0.04} m={M.gris()} position={[0, 0.18, -0.05]} />
        <Cyl r={0.018} h={0.08} m={M.blanc()} position={[-0.02, 0.04, 0]} />
        <Cyl r={0.018} h={0.08} m={M.blanc()} position={[0.02, 0.04, 0]} />
      </G>
    </G>
  );
}

/* 2039 — la montre qui téléporte */
function Montre() {
  const anneau = useRef<THREE.Mesh>(null);
  const particules = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (anneau.current) anneau.current.rotation.z -= dt * 1.2;
    particules.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.5 + i * 0.13) % 1;
      c.position.y = 0.25 + t * 0.9;
      c.scale.setScalar(1 - t);
    });
  });
  return (
    <G>
      <Socle r={0.45} />
      {/* présentoir en C, bracelet replié */}
      <G position={[0, 0.55, 0]} rotation={[0, 0, 0]}>
        <Tore R={0.21} r={0.045} s={64} m={M.ceramique()} scale={[1, 1.2, 1]} />
        <G position={[0, 0.26, 0.03]} rotation={[0.25, 0, 0]}>
          <Cyl r={0.16} h={0.07} m={M.alu()} rotation={[Math.PI / 2, 0, 0]} s={64} />
          <Cyl r={0.14} h={0.02} m={M.ecran()} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.036]} s={64} />
          <mesh ref={anneau} position={[0, 0, 0.048]}>
            <torusGeometry args={[0.1, 0.01, 12, 64, Math.PI * 1.6]} />
            <meshStandardMaterial color="#000" emissive={CYAN} emissiveIntensity={2.4} />
          </mesh>
          <Sphere r={0.025} m={M.lumiere("#ffffff", 3)} position={[0, 0, 0.05]} />
          <Cyl r={0.02} h={0.05} m={M.alu()} position={[0.17, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
        </G>
      </G>
      <group ref={particules}>
        {Array.from({ length: 8 }, (_, i) => (
          <Sphere key={i} r={0.012} s={8} m={M.lumiere(CYAN, 2.5)} position={[Math.cos(i * 0.8) * 0.32, 0.25, Math.sin(i * 0.8) * 0.32]} />
        ))}
      </group>
    </G>
  );
}

/* 2040 — la machine du Soulèvement : sentinelle originale, graphite et rouge */
function Machine() {
  const yeux = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    yeux.current?.children.forEach((c) => {
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2 + Math.sin(clock.elapsedTime * 5) * 0.6;
    });
  });
  const oeil = useMemo(() => new THREE.MeshStandardMaterial({ color: "#000", emissive: ROUGE, emissiveIntensity: 2.4 }), []);
  const membre = (x: number, y: number, h: number, r: number, rz = 0) => (
    <G position={[x, y, 0]} rotation={[0, 0, rz]}>
      <Cyl r={r} h={h} m={M.aluSombre()} position={[0, -h / 2, 0]} />
      <Sphere r={r * 1.35} m={M.graphite()} />
    </G>
  );
  return (
    <G>
      <Cyl r={0.5} h={0.04} m={M.graphite()} position={[0, 0.02, 0]} s={48} />
      {/* jambes */}
      {membre(-0.11, 0.75, 0.36, 0.045)}
      {membre(0.11, 0.75, 0.36, 0.045)}
      {membre(-0.11, 0.4, 0.34, 0.04)}
      {membre(0.11, 0.4, 0.34, 0.04)}
      {[-0.11, 0.11].map((x) => (
        <Boite key={x} w={0.1} h={0.05} d={0.2} r={0.015} m={M.graphite()} position={[x, 0.065, 0.03]} />
      ))}
      {/* torse */}
      <Boite w={0.42} h={0.45} d={0.24} r={0.05} m={M.graphite()} position={[0, 1.02, 0]} />
      <Boite w={0.3} h={0.06} d={0.02} r={0.01} m={M.lumiere(ROUGE, 1.6)} position={[0, 1.08, 0.122]} />
      {/* bras */}
      {membre(-0.27, 1.18, 0.34, 0.035, -0.15)}
      {membre(0.27, 1.18, 0.34, 0.035, 0.15)}
      {membre(-0.32, 0.86, 0.3, 0.03, -0.05)}
      {membre(0.32, 0.86, 0.3, 0.03, 0.05)}
      {/* tête */}
      <Cyl r={0.04} h={0.08} m={M.aluSombre()} position={[0, 1.28, 0]} />
      <Boite w={0.22} h={0.17} d={0.2} r={0.05} m={M.graphite()} position={[0, 1.4, 0]} />
      <Boite w={0.18} h={0.045} d={0.02} r={0.015} m={M.noir()} position={[0, 1.42, 0.1]} />
      <group ref={yeux}>
        {[-0.045, 0.045].map((x) => (
          <mesh key={x} position={[x, 1.42, 0.112]} material={oeil}>
            <sphereGeometry args={[0.016, 12, 10]} />
          </mesh>
        ))}
      </group>
    </G>
  );
}

/* 2041 — la tour Eiffel devenue antenne de brouillage ; ses ondes bleu-blanc-rouge */
function TourEiffel() {
  const ondes = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ["#2f6bff", "#ffffff", ROUGE].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, toneMapped: false })),
    [],
  );
  useFrame(({ clock }) => {
    ondes.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.45 + i / 3) % 1;
      c.scale.setScalar(0.15 + t * 2.4);
      mats[i].opacity = (1 - t) * 0.95;
    });
  });
  /* une arête de la tour : courbe du pied au sommet */
  const pied = (sx: number, sz: number): [number, number, number][] => [
    [sx * 0.5, 0, sz * 0.5],
    [sx * 0.33, 0.35, sz * 0.33],
    [sx * 0.2, 0.7, sz * 0.2],
    [sx * 0.1, 1.15, sz * 0.1],
    [sx * 0.04, 1.6, sz * 0.04],
    [0, 1.95, 0],
  ];
  return (
    <G>
      <Boite w={1.4} h={0.03} d={1.4} r={0.01} m={M.peint("#3a3530", 0.9)} position={[0, 0.015, 0]} />
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z], i) => (
        <Tube key={i} points={pied(x, z)} r={0.025} s={48} m={M.metal("#6b5a46", 0.45)} />
      ))}
      {/* arches et plateformes */}
      {[[0.35, 0.32], [0.7, 0.2], [1.15, 0.1]].map(([y, r], i) => (
        <Boite key={i} w={r * 2 + 0.08} h={0.05} d={r * 2 + 0.08} r={0.01} m={M.metal("#6b5a46", 0.45)} position={[0, y, 0]} />
      ))}
      {[0, Math.PI / 2].map((rot) => (
        <G key={rot} rotation={[0, rot, 0]}>
          <Tore R={0.3} r={0.015} arc={Math.PI} m={M.metal("#6b5a46", 0.45)} position={[0, 0.04, 0.33]} />
          <Tore R={0.3} r={0.015} arc={Math.PI} m={M.metal("#6b5a46", 0.45)} position={[0, 0.04, -0.33]} />
        </G>
      ))}
      <Cyl r={0.012} h={0.3} m={M.alu()} position={[0, 2.1, 0]} />
      <Sphere r={0.035} m={M.lumiere("#ffffff", 3)} position={[0, 2.25, 0]} />
      <group ref={ondes} position={[0, 2.25, 0]}>
        {mats.map((m, i) => (
          <mesh key={i} material={m} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.5, 0.012, 8, 96]} />
          </mesh>
        ))}
      </group>
    </G>
  );
}

/* 2042 — la machine à remonter le temps : un anneau, un siège, un tunnel de lumière */
function MachineTemps() {
  const anneaux = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    anneaux.current?.children.forEach((c, i) => {
      c.rotation.z += dt * (i % 2 ? -1 : 1) * (0.6 + i * 0.3);
    });
  });
  return (
    <G>
      <Cyl r={0.7} h={0.06} m={M.aluSombre()} position={[0, 0.03, 0]} s={64} />
      <group ref={anneaux} position={[0, 0.85, 0]}>
        <Tore R={0.7} r={0.05} s={96} m={M.laiton()} />
        <Tore R={0.6} r={0.02} s={96} m={M.lumiere("#b388ff", 2.2)} />
        <Tore R={0.52} r={0.012} s={96} arc={Math.PI * 1.4} m={M.lumiere(CYAN, 2)} />
      </group>
      <mesh position={[0, 0.85, -0.02]}>
        <circleGeometry args={[0.5, 64]} />
        <meshBasicMaterial color="#efe7ff" transparent opacity={0.55} toneMapped={false} />
      </mesh>
      {[-1, 1].map((k) => (
        <Boite key={k} w={0.1} h={0.25} d={0.2} r={0.02} m={M.aluSombre()} position={[k * 0.7, 0.15, 0]} />
      ))}
      {/* cadran des années, sur le côté */}
      <G position={[0.95, 0.35, 0.2]}>
        <Boite w={0.25} h={0.5} d={0.18} r={0.03} m={M.aluSombre()} />
        <Boite w={0.18} h={0.08} d={0.01} m={M.lumiere("#ff9800", 1.8)} position={[0, 0.12, 0.092]} />
        <Boite w={0.18} h={0.08} d={0.01} m={M.lumiere("#ff9800", 1.8)} position={[0, 0, 0.092]} />
      </G>
    </G>
  );
}

/* 2042 — la voiture décapotable de Dallas, 1963 */
function Cabriolet() {
  return (
    <G>
      <Plaque
        contour={[[-1, 0.12], [1, 0.12], [1.04, 0.28], [0.95, 0.36], [0.4, 0.38], [0.3, 0.44], [-0.5, 0.44], [-0.6, 0.38], [-1.02, 0.36], [-1.05, 0.24]]}
        ep={0.7}
        m={M.laque("#0d1b2a", 0.25)}
      />
      <Boite w={0.02} h={0.16} d={0.66} m={M.verre()} position={[0.28, 0.52, 0]} rotation={[0, 0, -0.3]} />
      {[-0.15, -0.55].map((x) => (
        <Boite key={x} w={0.2} h={0.16} d={0.6} r={0.04} m={M.peint("#3e2723", 0.6)} position={[x, 0.48, 0]} />
      ))}
      {[-0.68, 0.68].map((x) =>
        [-0.33, 0.33].map((z) => (
          <G key={`${x}${z}`} position={[x, 0.15, z]} rotation={[Math.PI / 2, 0, 0]}>
            <Cyl r={0.15} h={0.1} m={M.caoutchouc()} />
            <Cyl r={0.09} h={0.11} m={M.peint("#f5f5f5", 0.3)} />
            <Cyl r={0.06} h={0.12} m={M.alu()} />
          </G>
        )),
      )}
      <Boite w={0.04} h={0.06} d={0.72} m={M.alu()} position={[1.03, 0.2, 0]} />
      {[-0.22, 0.22].map((z) => (
        <Cyl key={z} r={0.04} h={0.03} m={M.lumiere("#fff3c4", 1.4)} position={[1.03, 0.3, z]} rotation={[0, 0, Math.PI / 2]} />
      ))}
      {/* petits fanions */}
      {[-0.3, 0.3].map((z) => (
        <G key={z} position={[0.92, 0.36, z]}>
          <Cyl r={0.004} h={0.2} m={M.alu()} position={[0, 0.1, 0]} />
          <Boite w={0.08} h={0.05} d={0.004} m={M.peint("#1565c0", 0.6)} position={[0.04, 0.17, 0]} />
        </G>
      ))}
    </G>
  );
}

/* 2043 — le paradoxe : un fil du temps qui se ramifie */
function Paradoxe() {
  const branches: [number, number, number][][] = [
    [[0, 0.05, 0], [0, 0.35, 0], [0, 0.6, 0]],
    [[0, 0.6, 0], [-0.2, 0.85, 0.1], [-0.45, 1.2, 0.15]],
    [[0, 0.6, 0], [0.05, 0.9, -0.05], [0.05, 1.35, -0.1]],
    [[0, 0.6, 0], [0.25, 0.8, 0], [0.5, 1.05, 0.05]],
    [[-0.2, 0.85, 0.1], [-0.35, 0.95, -0.15], [-0.55, 0.95, -0.3]],
    [[0.25, 0.8, 0], [0.45, 0.75, 0.25], [0.65, 0.8, 0.35]],
  ];
  return (
    <G>
      <Socle r={0.5} lum="#b388ff" />
      {branches.map((p, i) => (
        <Tube key={i} points={p} r={i === 0 ? 0.03 : 0.018} s={24} m={i === 2 ? M.lumiere("#b388ff", 1.8) : M.laiton()} />
      ))}
      {[[-0.45, 1.2, 0.15], [0.05, 1.35, -0.1], [0.5, 1.05, 0.05], [-0.55, 0.95, -0.3], [0.65, 0.8, 0.35]].map((p, i) => (
        <Sphere key={i} r={0.05} m={i === 1 ? M.lumiere("#b388ff", 2.2) : M.verre()} position={p as [number, number, number]} />
      ))}
    </G>
  );
}

/* 2044 — la paix : main humaine et main de métal se serrent */
function Poignee() {
  const peau = M.peint("#c98e6b", 0.6);
  const incl = Math.PI / 2 - 0.28;
  return (
    <G>
      <Socle r={0.55} />
      <G position={[0, 0.78, 0]}>
        {/* avant-bras humain, qui monte de la gauche vers le centre */}
        <Cyl r={0.085} h={0.7} m={peau} position={[-0.42, -0.1, 0]} rotation={[0, 0, -incl]} />
        {/* avant-bras de métal, segmenté, qui monte de la droite */}
        <Cyl r={0.08} h={0.7} m={M.alu()} position={[0.42, -0.1, 0]} rotation={[0, 0, incl]} />
        {[0.3, 0.45, 0.6].map((x) => (
          <Cyl key={x} r={0.088} h={0.025} m={M.aluSombre()} position={[x, -0.1 - (x - 0.42) * 0.29, 0]} rotation={[0, 0, incl]} />
        ))}
        {/* les deux mains jointes au centre */}
        <Boite w={0.2} h={0.13} d={0.14} r={0.05} m={peau} position={[-0.06, 0, 0.035]} rotation={[0, 0, -0.28]} />
        <Boite w={0.2} h={0.13} d={0.13} r={0.025} m={M.ceramique()} position={[0.06, 0, -0.035]} rotation={[0, 0, 0.28]} />
        {[0, 1, 2, 3].map((i) => (
          <G key={i}>
            <Cyl r={0.021} h={0.14} m={peau} position={[0.07, 0.04 - i * 0.033, 0.08]} rotation={[0, 0, Math.PI / 2]} />
            <Cyl r={0.019} h={0.14} m={M.alu()} position={[-0.07, 0.04 - i * 0.033, -0.08]} rotation={[0, 0, Math.PI / 2]} />
          </G>
        ))}
        <Cyl r={0.02} h={0.1} m={peau} position={[-0.02, 0.08, 0.06]} rotation={[0.3, 0, 0.9]} />
      </G>
      {/* traité */}
      <Boite w={0.4} h={0.005} d={0.28} m={M.peint("#f3ead7", 0.9)} position={[0.15, 0.085, 0.3]} rotation={[0, 0.3, 0]} />
    </G>
  );
}

export const MODELES_FUTUR: Record<string, ComponentType> = {
  oreillette: Oreillette,
  pilule: Pilule,
  "robot-maison": RobotMaison,
  reacteur: Reacteur,
  egide: Egide,
  "habitat-mars": HabitatMars,
  montre: Montre,
  machine: Machine,
  "tour-eiffel": TourEiffel,
  "machine-temps": MachineTemps,
  cabriolet: Cabriolet,
  paradoxe: Paradoxe,
  poignee: Poignee,
};

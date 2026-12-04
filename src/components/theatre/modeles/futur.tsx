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







export const MODELES_FUTUR: Record<string, ComponentType> = {
  pilule: Pilule,
  "robot-maison": RobotMaison,
  reacteur: Reacteur,
  egide: Egide,
  "habitat-mars": HabitatMars,
  montre: Montre,
};

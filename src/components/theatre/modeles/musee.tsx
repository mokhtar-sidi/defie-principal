"use client";

/**
 * Objets du musée (2006 → 2041) modélisés en code : main bionique, cœur bio-imprimé, éolienne flottante,
 * batterie réseau, cellule tandem, bouée de tsunami, sismographe, clé de sécurité, cadenas post-quantique.
 * Matériaux partagés uniquement, aucune ressource externe, aucune marque. Origine au centre de la base.
 */
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ComponentType } from "react";
import * as THREE from "three";
import { Boite, Cyl, G, M, Plaque, Sphere, Tore, Tour, Tube, type Mat } from "../kit";

type V3 = [number, number, number];

/** Instances d'une même géométrie (grilles denses : pyramides de texture, nœuds du réseau). */
function Inst({ g, m, pts }: { g: THREE.BufferGeometry; m: Mat; pts: V3[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    pts.forEach((p, i) => {
      o.position.set(...p);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [pts]);
  return <instancedMesh ref={ref} args={[g, m, pts.length]} castShadow receiveShadow />;
}

/* ─────────── 2014 : main bionique ─────────── */

function Segments({ lens, r, curl, i = 0 }: { lens: number[]; r: number; curl: number[]; i?: number }) {
  const L = lens[i];
  const rr = r * (1 - i * 0.07);
  const dernier = i === lens.length - 1;
  return (
    <G rotation={[curl[i], 0, 0]}>
      <Cyl r={rr} h={L} s={20} m={M.blanc()} position={[0, L / 2, 0]} />
      <Sphere r={rr * 1.06} s={18} m={M.aluSombre()} />
      {/* fente de jointure */}
      <Cyl r={rr * 1.02} h={0.006} s={20} m={M.graphite()} position={[0, L * 0.5, 0]} />
      {dernier ? (
        <>
          <Sphere r={rr} s={18} m={M.blanc()} position={[0, L, 0]} />
          {/* coussinet tactile en caoutchouc + capteur de retour haptique */}
          <Boite w={rr * 1.35} h={L * 0.55} d={0.012} r={0.005} m={M.caoutchouc()} position={[0, L * 0.62, rr * 0.93]} />
          <Sphere r={rr * 0.28} s={12} m={M.lumiere("#35e6ff", 1.3)} position={[0, L * 0.78, rr * 1.0]} />
          <Sphere r={rr * 0.16} s={10} m={M.or()} position={[0, L * 0.42, rr * 0.98]} />
        </>
      ) : (
        <G position={[0, L, 0]}>
          <Segments lens={lens} r={r} curl={curl} i={i + 1} />
        </G>
      )}
    </G>
  );
}

const DOIGTS: { x: number; lens: number[]; curl: number[]; r: number }[] = [
  { x: -0.118, lens: [0.12, 0.085, 0.07], curl: [0.12, 0.3, 0.28], r: 0.03 },
  { x: -0.04, lens: [0.17, 0.11, 0.085], curl: [0.1, 0.3, 0.28], r: 0.033 },
  { x: 0.04, lens: [0.18, 0.115, 0.09], curl: [0.1, 0.3, 0.28], r: 0.034 },
  { x: 0.118, lens: [0.16, 0.105, 0.08], curl: [0.14, 0.3, 0.28], r: 0.031 },
];

function MainBionique() {
  return (
    <G>
      {/* support */}
      <Cyl r={0.34} h={0.04} s={48} m={M.aluSombre()} position={[0, 0.02, 0]} />
      <Cyl r={0.3} h={0.012} s={48} m={M.graphite()} position={[0, 0.046, 0]} />
      <Cyl r={0.045} h={0.28} m={M.alu()} position={[0, 0.19, 0]} />
      <Cyl r={0.1} r2={0.07} h={0.05} m={M.alu()} position={[0, 0.065, 0]} />
      <Cyl r={0.09} h={0.03} m={M.alu()} position={[0, 0.34, 0]} />
      {/* emboîture : avant-bras */}
      <Cyl r={0.085} r2={0.125} h={0.32} s={40} m={M.graphite()} position={[0, 0.5, 0]} />
      <Cyl r={0.13} h={0.03} s={40} m={M.aluSombre()} position={[0, 0.355, 0]} />
      <Tore R={0.105} r={0.008} m={M.alu()} position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* électrodes dorées sur la couronne de l'emboîture */}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <Sphere key={i} r={0.014} s={10} m={M.or()} position={[Math.cos(a) * 0.112, 0.5, Math.sin(a) * 0.112]} />;
      })}
      <Cyl r={0.128} h={0.03} s={40} m={M.aluSombre()} position={[0, 0.665, 0]} />
      {/* poignet */}
      <Sphere r={0.085} m={M.aluSombre()} position={[0, 0.7, 0]} />
      <Cyl r={0.095} r2={0.11} h={0.05} m={M.alu()} position={[0, 0.71, 0]} />
      {/* paume */}
      <Boite w={0.32} h={0.34} d={0.13} r={0.04} m={M.blanc()} position={[0, 0.9, 0]} />
      <Boite w={0.22} h={0.2} d={0.012} r={0.01} m={M.graphite()} position={[0, 0.88, 0.068]} />
      <Boite w={0.28} h={0.05} d={0.14} r={0.02} m={M.aluSombre()} position={[0, 1.06, 0]} />
      {[-0.07, 0, 0.07].map((x) => (
        <Boite key={x} w={0.045} h={0.012} d={0.014} r={0.004} m={M.lumiere("#35e6ff", 1.2)} position={[x, 0.95, 0.07]} />
      ))}
      <Cyl r={0.012} h={0.01} m={M.laiton()} position={[0.12, 0.78, 0.068]} rotation={[Math.PI / 2, 0, 0]} />
      <Cyl r={0.012} h={0.01} m={M.laiton()} position={[-0.12, 0.78, 0.068]} rotation={[Math.PI / 2, 0, 0]} />
      {/* doigts */}
      {DOIGTS.map((d, i) => (
        <G key={i} position={[d.x, 1.075, 0.0]}>
          <Segments lens={d.lens} r={d.r} curl={d.curl} />
        </G>
      ))}
      {/* pouce opposable */}
      <G position={[0.185, 0.8, 0.02]} rotation={[0.15, -0.2, -0.85]}>
        <Boite w={0.07} h={0.07} d={0.09} r={0.02} m={M.aluSombre()} position={[0, -0.01, 0]} />
        <Segments lens={[0.12, 0.1]} r={0.038} curl={[0.15, 0.4]} />
      </G>
      {/* fils d'électrodes : de l'emboîture aux phalanges, dans le dos de la main */}
      {DOIGTS.map((d, i) => (
        <Tube
          key={i}
          r={0.005}
          s={40}
          m={M.cuivre()}
          points={[
            [i * 0.03 - 0.05, 0.62, -0.1],
            [i * 0.02 - 0.03, 0.78, -0.085],
            [d.x * 0.8, 0.98, -0.078],
            [d.x, 1.08, -0.05],
            [d.x, 1.12 + d.lens[0] * 0.5, -d.r * 0.9],
          ]}
        />
      ))}
      <Tube r={0.007} s={32} m={M.caoutchouc()} points={[[0.02, 0.36, 0], [0.05, 0.3, -0.12], [0.2, 0.06, -0.2], [0.3, 0.05, -0.2]]} />
    </G>
  );
}

/* ─────────── 2041 : cœur bio-imprimé ─────────── */

const CHAIR = () => M.laque("#c4505a", 0.42);
const VASE = () => M.laque("#a3303c", 0.38);

function Coeur() {
  return (
    <G>
      {/* ventricule gauche (pointe en bas à droite), ventricule droit, oreillettes */}
      <Sphere r={0.5} s={40} m={CHAIR()} scale={[0.95, 1.4, 0.88]} position={[0.1, -0.1, 0]} rotation={[0, 0, 0.35]} />
      <Sphere r={0.42} s={32} m={CHAIR()} scale={[1, 1.1, 0.8]} position={[-0.3, -0.02, 0.2]} rotation={[0, 0, 0.2]} />
      <Sphere r={0.27} s={28} m={CHAIR()} scale={[1, 1, 0.9]} position={[-0.42, 0.42, 0.02]} />
      <Sphere r={0.2} s={24} m={CHAIR()} scale={[1.2, 0.9, 0.8]} position={[0.34, 0.55, 0.12]} />
      <Sphere r={0.24} s={24} m={CHAIR()} scale={[1, 0.9, 0.9]} position={[0.28, 0.45, -0.22]} />
      {/* graisse épicardique au sillon */}
      <Sphere r={0.07} s={12} m={M.peint("#e6bd8f", 0.5)} position={[-0.08, 0.38, 0.38]} scale={[1.6, 0.8, 0.7]} />
      <Sphere r={0.06} s={12} m={M.peint("#e6bd8f", 0.5)} position={[0.12, -0.2, 0.43]} scale={[0.8, 1.6, 0.6]} />
      {/* aorte (crosse) */}
      <Tube r={0.1} s={40} m={VASE()} points={[[0, 0.5, 0], [0.02, 0.85, -0.05], [-0.1, 1.15, -0.1], [-0.32, 1.1, -0.14], [-0.4, 0.85, -0.18]]} />
      {[[-0.12, 1.15], [-0.2, 1.17], [-0.28, 1.12]].map(([x, y], i) => (
        <Tube key={i} r={0.032} s={12} m={VASE()} points={[[x, y, -0.1], [x - 0.03, y + 0.16, -0.1]]} />
      ))}
      {/* artère pulmonaire et branches */}
      <Tube r={0.085} s={24} m={M.laque("#8d5f9a", 0.4)} points={[[0.0, 0.45, 0.3], [0.1, 0.75, 0.25], [0.26, 0.95, 0.12]]} />
      <Tube r={0.06} s={12} m={M.laque("#8d5f9a", 0.4)} points={[[0.26, 0.95, 0.12], [0.5, 1.0, 0.05]]} />
      {/* veines caves */}
      <Tube r={0.085} s={24} m={M.laque("#6f6aa8", 0.4)} points={[[-0.45, 0.55, 0], [-0.46, 0.95, -0.02], [-0.46, 1.28, -0.04]]} />
      <Tube r={0.095} s={24} m={M.laque("#6f6aa8", 0.4)} points={[[-0.42, 0.2, -0.02], [-0.44, -0.2, -0.04], [-0.46, -0.45, -0.04]]} />
      {/* veines pulmonaires */}
      <Tube r={0.04} s={12} m={VASE()} points={[[0.3, 0.55, -0.25], [0.55, 0.62, -0.3]]} />
      <Tube r={0.04} s={12} m={VASE()} points={[[0.32, 0.45, -0.1], [0.58, 0.45, -0.12]]} />
      {/* coronaires : réseau fin à la surface */}
      <Tube r={0.016} s={30} m={M.laque("#8a1f2e", 0.35)} points={[[0.0, 0.42, 0.34], [0.1, 0.1, 0.46], [0.2, -0.3, 0.42], [0.22, -0.62, 0.25]]} />
      <Tube r={0.012} s={24} m={M.laque("#8a1f2e", 0.35)} points={[[-0.12, 0.3, 0.4], [-0.35, 0.0, 0.45], [-0.5, -0.3, 0.3]]} />
      <Tube r={0.01} s={24} m={M.laque("#8a1f2e", 0.35)} points={[[0.12, 0.1, 0.46], [0.3, 0.2, 0.36], [0.42, 0.05, 0.25]]} />
    </G>
  );
}

function CoeurImprime() {
  const tete = useRef<THREE.Group>(null);
  const pompe = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (tete.current) tete.current.position.x = Math.sin(t * 0.5) * 0.14;
    if (pompe.current) pompe.current.children.forEach((c, i) => (c.visible = Math.sin(t * 4 + i * 2) > -0.3));
  });
  return (
    <G>
      {/* embase du bioréacteur */}
      <Cyl r={0.56} h={0.12} s={56} m={M.aluSombre()} position={[0, 0.06, 0]} />
      <Cyl r={0.5} h={0.04} s={56} m={M.alu()} position={[0, 0.14, 0]} />
      {/* enceinte en verre */}
      <Cyl r={0.42} h={0.92} s={56} ouvert m={M.verre()} position={[0, 0.62, 0]} />
      <Cyl r={0.405} h={0.84} s={56} ouvert m={M.verre()} position={[0, 0.6, 0]} />
      {/* support du cœur : tige et pince */}
      <Cyl r={0.018} h={0.3} m={M.acier()} position={[-0.14, 0.31, 0]} />
      <Tore R={0.04} r={0.008} m={M.acier()} position={[-0.14, 0.47, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* le cœur, une fois et demie plus petit que son enceinte */}
      <G position={[0, 0.5, 0]} scale={0.38} rotation={[0, 0.5, 0]}>
        <Coeur />
      </G>
      {/* tubes de perfusion dans l'aorte et la veine cave */}
      <Tube r={0.011} s={40} m={M.peint("#e8b4bc", 0.3)} points={[[-0.16, 0.9, -0.06], [-0.2, 1.0, -0.1], [-0.3, 1.04, -0.2]]} />
      <Tube r={0.011} s={40} m={M.peint("#e8b4bc", 0.3)} points={[[-0.12, 0.9, -0.1], [-0.05, 1.0, -0.14], [0.1, 1.04, -0.22]]} />
      {/* couvercle */}
      <Cyl r={0.5} h={0.07} s={56} m={M.aluSombre()} position={[0, 1.12, 0]} />
      <Cyl r={0.45} h={0.02} s={56} m={M.alu()} position={[0, 1.165, 0]} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        return <Cyl key={i} r={0.016} h={0.02} s={12} m={M.acier()} position={[Math.cos(a) * 0.38, 1.185, Math.sin(a) * 0.38]} />;
      })}
      {/* tubes de nutriments : de la pompe aux ports du couvercle et de l'embase */}
      <Tube r={0.016} s={50} m={M.peint("#e9a6b0", 0.3)} points={[[0.62, 0.36, 0.1], [0.55, 0.9, 0.1], [0.44, 1.16, 0.1], [0.3, 1.2, 0.1], [0.2, 1.14, 0.1]]} />
      <Tube r={0.016} s={50} m={M.peint("#8fb8d6", 0.3)} points={[[0.62, 0.3, -0.1], [0.62, 0.1, -0.15], [0.56, 0.09, -0.12], [0.5, 0.1, -0.1]]} />
      <Tube r={0.016} s={50} m={M.peint("#8fb8d6", 0.3)} points={[[0.5, 0.1, 0.2], [0.58, 0.1, 0.22], [0.62, 0.16, 0.14]]} />
      {/* pompe péristaltique */}
      <Boite w={0.22} h={0.34} d={0.28} r={0.025} m={M.blanc()} position={[0.68, 0.17, 0.0]} />
      <Boite w={0.18} h={0.12} d={0.012} r={0.006} m={M.ecran()} position={[0.68, 0.24, 0.146]} />
      <group ref={pompe}>
        {[0, 1, 2].map((i) => (
          <Sphere key={i} r={0.01} s={8} m={M.lumiere(i === 1 ? "#ffb347" : "#5dff9a", 1.4)} position={[0.62 + i * 0.06, 0.1, 0.146]} />
        ))}
      </group>
      {/* tête d'impression : portique, chariot, seringue, buse */}
      <Boite w={0.06} h={0.34} d={0.06} r={0.012} m={M.aluSombre()} position={[-0.46, 1.34, 0]} />
      <Boite w={0.06} h={0.34} d={0.06} r={0.012} m={M.aluSombre()} position={[0.46, 1.34, 0]} />
      <Boite w={1.0} h={0.045} d={0.06} r={0.01} m={M.alu()} position={[0, 1.48, 0]} />
      <group ref={tete}>
        <Boite w={0.14} h={0.1} d={0.11} r={0.02} m={M.blanc()} position={[0, 1.4, 0]} />
        <Cyl r={0.032} h={0.2} m={M.verre()} position={[0, 1.27, 0]} />
        <Cyl r={0.022} h={0.12} m={M.laque("#d96a7c", 0.3)} position={[0, 1.24, 0]} />
        <Cyl r={0.036} h={0.025} m={M.aluSombre()} position={[0, 1.38, 0]} />
        <Cyl r={0.032} r2={0.006} h={0.08} s={20} m={M.acier()} position={[0, 1.13, 0]} />
        <Sphere r={0.008} s={8} m={M.laque("#d96a7c", 0.3)} position={[0, 1.082, 0]} />
        <Boite w={0.012} h={0.012} d={0.012} m={M.lumiere("#5dff9a", 1.6)} position={[0.055, 1.44, 0.06]} />
      </group>
    </G>
  );
}

/* ─────────── 2009 : éolienne flottante ─────────── */

const PALE: [number, number][] = [
  [0, 0],
  [0.022, 0.01],
  [0.03, 0.07],
  [0.026, 0.18],
  [0.018, 0.3],
  [0.008, 0.42],
  [-0.002, 0.42],
  [-0.008, 0.3],
  [-0.012, 0.15],
  [-0.016, 0.06],
  [-0.014, 0.01],
];

function EolienneFlottante() {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotor.current) rotor.current.rotation.z -= dt * 0.45;
  });
  const ancres = [Math.PI / 2, Math.PI / 2 + (Math.PI * 2) / 3, Math.PI / 2 + (Math.PI * 4) / 3];
  return (
    <G>
      {/* socle de présentation */}
      <Cyl r={0.7} h={0.05} s={64} m={M.aluSombre()} position={[0, 0.025, 0]} />
      <Cyl r={0.66} h={0.012} s={64} m={M.graphite()} position={[0, 0.056, 0]} />
      {/* flotteur spar : lest, partie immergée jaune, tronçon émergé */}
      <Cyl r={0.12} r2={0.095} h={0.34} s={40} m={M.laque("#f2c200", 0.4)} position={[0, 0.23, 0]} />
      <Cyl r={0.135} h={0.05} s={40} m={M.aluSombre()} position={[0, 0.095, 0]} />
      <Cyl r={0.092} h={0.2} s={40} m={M.laque("#f2c200", 0.4)} position={[0, 0.5, 0]} />
      <Cyl r={0.095} h={0.03} s={40} m={M.blanc()} position={[0, 0.43, 0]} />
      {/* ancrage des lignes de mouillage et plateforme */}
      <Cyl r={0.11} h={0.012} s={40} m={M.acier()} position={[0, 0.605, 0]} />
      <Tore R={0.11} r={0.004} m={M.acier()} position={[0, 0.64, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* mât blanc effilé */}
      <Cyl r={0.088} r2={0.045} h={0.55} s={40} m={M.blanc()} position={[0, 0.88, 0]} />
      <Boite w={0.025} h={0.09} d={0.012} r={0.004} m={M.graphite()} position={[0, 0.7, 0.078]} />
      {[0.8, 0.98].map((y) => (
        <Cyl key={y} r={0.07} r2={0.07} h={0.004} s={40} m={M.gris()} position={[0, y, 0]} />
      ))}
      {/* nacelle */}
      <Boite w={0.1} h={0.1} d={0.24} r={0.03} m={M.blanc()} position={[0, 1.18, 0.0]} />
      <Cyl r={0.03} r2={0.04} h={0.04} s={24} m={M.aluSombre()} position={[0, 1.12, 0]} />
      <Sphere r={0.012} s={10} m={M.lumiere("#ff2a2a", 1.8)} position={[0, 1.24, -0.08]} />
      {/* rotor */}
      <G position={[0, 1.18, 0.14]}>
        <group ref={rotor}>
          <Sphere r={0.05} s={24} m={M.blanc()} scale={[1, 1, 1.25]} position={[0, 0, 0.02]} />
          {[0, 1, 2].map((i) => (
            <G key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
              <G rotation={[0, 0.22 - i * 0, 0]}>
                <Plaque contour={PALE} ep={0.008} m={M.blanc()} position={[0, 0.04, 0.02]} />
              </G>
              <Cyl r={0.022} h={0.04} s={16} m={M.aluSombre()} position={[0, 0.04, 0.01]} />
            </G>
          ))}
        </group>
      </G>
      {/* eau : bloc transparent et surface */}
      <Cyl r={0.65} h={0.35} s={64} m={M.verre()} position={[0, 0.225, 0]} />
      <Cyl r={0.652} h={0.004} s={64} m={M.verre()} position={[0, 0.401, 0]} />
      {[0.18, 0.3, 0.45].map((R) => (
        <Tore key={R} R={R} r={0.003} s={96} m={M.verre()} position={[0, 0.403, 0]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {/* lignes de mouillage et ancres */}
      {ancres.map((a, i) => {
        const c = Math.cos(a);
        const s = Math.sin(a);
        return (
          <G key={i}>
            <Tube r={0.005} s={40} m={M.acier()} points={[[0.12 * c, 0.24, 0.12 * s], [0.3 * c, 0.16, 0.3 * s], [0.5 * c, 0.09, 0.5 * s], [0.58 * c, 0.07, 0.58 * s]]} />
            <Boite w={0.07} h={0.025} d={0.07} r={0.008} m={M.acier()} position={[0.6 * c, 0.068, 0.6 * s]} rotation={[0, -a, 0]} />
          </G>
        );
      })}
    </G>
  );
}

/* ─────────── 2017 : batterie réseau ─────────── */

function Armoire({ x, etat }: { x: number; etat: number }) {
  return (
    <G position={[x, 0, 0]}>
      <Boite w={0.35} h={0.04} d={0.4} m={M.graphite()} position={[0, 0.05, 0]} />
      <Boite w={0.34} h={0.6} d={0.38} r={0.012} m={M.blanc()} position={[0, 0.38, 0]} />
      {/* toit débordant */}
      <Boite w={0.355} h={0.02} d={0.4} r={0.008} m={M.gris()} position={[0, 0.69, 0]} />
      {/* portes jumelles et joint */}
      <Boite w={0.003} h={0.5} d={0.004} m={M.graphite()} position={[0, 0.38, 0.19]} />
      <Boite w={0.325} h={0.003} d={0.004} m={M.graphite()} position={[0, 0.13, 0.19]} />
      <Boite w={0.325} h={0.003} d={0.004} m={M.graphite()} position={[0, 0.64, 0.19]} />
      {[-0.014, 0.014].map((dx) => (
        <Boite key={dx} w={0.01} h={0.08} d={0.014} r={0.004} m={M.alu()} position={[dx, 0.38, 0.196]} />
      ))}
      {/* grilles de ventilation basse et haute */}
      {[0.19, 0.55].map((y) => (
        <G key={y} position={[0, y, 0.19]}>
          <Boite w={0.26} h={0.08} d={0.006} m={M.noir()} />
          {Array.from({ length: 6 }, (_, i) => (
            <Boite key={i} w={0.26} h={0.006} d={0.012} m={M.gris()} position={[0, -0.032 + i * 0.0128, 0.004]} rotation={[0.4, 0, 0]} />
          ))}
        </G>
      ))}
      {/* étiquette (plaque sans texte) et voyants */}
      <Boite w={0.1} h={0.05} d={0.004} m={M.gris()} position={[-0.085, 0.38, 0.192]} />
      <Boite w={0.1} h={0.05} d={0.004} m={M.noir()} position={[0.085, 0.38, 0.192]} />
      {[0, 1, 2].map((i) => (
        <Cyl key={i} r={0.006} h={0.004} s={10} m={M.lumiere(i === etat ? "#ffb347" : "#5dff9a", 1.6)} position={[0.055 + i * 0.03, 0.38, 0.196]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {/* charnières et vis de la face */}
      {[0.28, 0.48].map((y) => [-0.165, 0.165].map((dx) => <Cyl key={`${y}${dx}`} r={0.005} h={0.012} s={8} m={M.acier()} position={[dx, y, 0.19]} rotation={[Math.PI / 2, 0, 0]} />))}
      {/* nervures latérales */}
      {[0.17, 0.38, 0.59].map((y) => (
        <Boite key={y} w={0.35} h={0.01} d={0.004} m={M.gris()} position={[0, y, -0.19]} />
      ))}
    </G>
  );
}

function BatterieMegapack() {
  const voyants = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    voyants.current?.children.forEach((c, i) => (c.visible = Math.sin(clock.elapsedTime * 2.2 + i * 2.1) > -0.7));
  });
  const xs = [-0.5, -0.14, 0.22];
  return (
    <G>
      {/* dalle béton */}
      <Boite w={1.46} h={0.03} d={0.78} r={0.006} m={M.peint("#a7a9a8", 0.9)} position={[0.02, 0.015, 0]} />
      {xs.map((x, i) => (
        <Armoire key={x} x={x} etat={i === 1 ? 1 : -1} />
      ))}
      {/* chemin de câbles au sol et presse-étoupes */}
      {xs.map((x, i) => (
        <G key={x}>
          <Boite w={0.08} h={0.02} d={0.02} r={0.005} m={M.graphite()} position={[x, 0.07, 0.2]} />
          <Tube r={0.012} s={40} m={M.caoutchouc()} points={[[x, 0.07, 0.22], [x, 0.045, 0.3 - i * 0.02], [x + 0.1, 0.045, 0.33 - i * 0.03], [0.58, 0.045, 0.33 - i * 0.03], [0.58, 0.12, 0.2]]} />
        </G>
      ))}
      {/* jeu de barres sur le toit vers le transformateur */}
      <Boite w={0.9} h={0.014} d={0.03} m={M.cuivre()} position={[-0.14, 0.72, -0.05]} />
      {xs.map((x) => (
        <Boite key={x} w={0.03} h={0.04} d={0.03} m={M.cuivre()} position={[x, 0.7, -0.05]} />
      ))}
      <Tube r={0.012} s={30} m={M.caoutchouc()} points={[[0.31, 0.72, -0.05], [0.45, 0.8, -0.05], [0.58, 0.85, -0.05]]} />
      {/* transformateur */}
      <G position={[0.58, 0, 0]}>
        <Boite w={0.26} h={0.04} d={0.4} m={M.graphite()} position={[0, 0.05, 0]} />
        <Boite w={0.24} h={0.46} d={0.34} r={0.012} m={M.peint("#8a9a90", 0.5)} position={[0, 0.3, 0]} />
        <Boite w={0.26} h={0.02} d={0.36} r={0.008} m={M.peint("#6f7f76", 0.5)} position={[0, 0.54, 0]} />
        {Array.from({ length: 7 }, (_, i) => (
          <Boite key={i} w={0.05} h={0.4} d={0.012} m={M.peint("#8a9a90", 0.5)} position={[0.14, 0.3, -0.14 + i * 0.047]} />
        ))}
        {[-0.08, 0, 0.08].map((z) => (
          <G key={z} position={[0, 0.55, z]}>
            <Cyl r={0.018} h={0.2} s={16} m={M.peint("#5f4a3c", 0.3)} position={[0, 0.1, 0]} />
            {[0.04, 0.08, 0.12, 0.16].map((y) => (
              <Cyl key={y} r={0.03} h={0.008} s={20} m={M.peint("#5f4a3c", 0.3)} position={[0, y, 0]} />
            ))}
            <Sphere r={0.014} s={10} m={M.laiton()} position={[0, 0.215, 0]} />
          </G>
        ))}
        <Boite w={0.1} h={0.08} d={0.006} m={M.gris()} position={[-0.04, 0.34, 0.173]} />
        <Boite w={0.04} h={0.04} d={0.006} m={M.noir()} position={[0.06, 0.34, 0.173]} />
      </G>
      {/* signalisation du site : voyants d'état communs sur mât */}
      <Cyl r={0.008} h={0.28} s={10} m={M.acier()} position={[-0.7, 0.17, 0.3]} />
      <group ref={voyants} position={[-0.7, 0.33, 0.3]}>
        <Sphere r={0.014} s={10} m={M.lumiere("#5dff9a", 1.8)} position={[0, 0, 0]} />
        <Sphere r={0.014} s={10} m={M.lumiere("#ffb347", 1.8)} position={[0, 0.035, 0]} />
        <Sphere r={0.014} s={10} m={M.lumiere("#35e6ff", 1.8)} position={[0, 0.07, 0]} />
      </group>
    </G>
  );
}

/* ─────────── 2024 : cellule tandem ─────────── */

const PYRAMIDE = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (!g) {
      g = new THREE.ConeGeometry(0.032, 0.035, 4, 1);
      g.rotateY(Math.PI / 4);
      g.translate(0, 0.0175, 0);
    }
    return g;
  };
})();

function CelluleTandem() {
  const lum = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (lum.current) lum.current.position.y = 1.55 + Math.sin(clock.elapsedTime * 1.5) * 0.02;
  });
  const pyr = useMemo(() => {
    const p: V3[] = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) p.push([-0.4 + i * 0.0615, 0, -0.4 + j * 0.0615]);
    return p;
  }, []);
  const doigts = useMemo(() => Array.from({ length: 21 }, (_, i) => -0.4 + i * 0.04), []);
  return (
    <G>
      {/* base et guides */}
      <Cyl r={0.68} h={0.06} s={64} m={M.aluSombre()} position={[0, 0.03, 0]} />
      <Cyl r={0.62} h={0.012} s={64} m={M.graphite()} position={[0, 0.066, 0]} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => (
        <Cyl key={i} r={0.008} h={1.3} s={12} m={M.acier()} position={[a * 0.52, 0.72, b * 0.52]} />
      ))}
      {/* 1. contact arrière métallique */}
      <Boite w={0.96} h={0.02} d={0.96} r={0.004} m={M.alu()} position={[0, 0.2, 0]} />
      {/* 2. silicium : substrat bleu-noir texturé de pyramides */}
      <Boite w={0.94} h={0.05} d={0.94} r={0.004} m={M.laque("#0b1a3a", 0.3)} position={[0, 0.5, 0]} />
      <G position={[0, 0.525, 0]}>
        <Inst g={PYRAMIDE()} m={M.laque("#102a63", 0.25)} pts={pyr} />
      </G>
      {/* 3. couche d'interconnexion (oxyde transparent conducteur, reflet doré) */}
      <Boite w={0.94} h={0.012} d={0.94} r={0.003} m={M.metal("#b99a6a", 0.25)} position={[0, 0.78, 0]} />
      {/* 4. pérovskite sombre */}
      <Boite w={0.94} h={0.03} d={0.94} r={0.004} m={M.laque("#1c1012", 0.22)} position={[0, 1.0, 0]} />
      {/* 5. verre de couverture et grille d'argent */}
      <Boite w={0.98} h={0.03} d={0.98} r={0.006} m={M.verre()} position={[0, 1.25, 0]} />
      <G position={[0, 1.27, 0]}>
        {doigts.map((x) => (
          <Boite key={x} w={0.004} h={0.004} d={0.88} m={M.alu()} position={[x, 0, 0]} />
        ))}
        {[-0.3, 0.3].map((z) => (
          <Boite key={z} w={0.88} h={0.006} d={0.035} m={M.alu()} position={[0, 0.001, z]} />
        ))}
        <Boite w={0.1} h={0.005} d={0.05} m={M.alu()} position={[0.49, 0, 0.3]} />
        <Boite w={0.1} h={0.005} d={0.05} m={M.alu()} position={[0.49, 0, -0.3]} />
      </G>
      {/* rubans de sortie */}
      <Tube r={0.008} s={20} m={M.cuivre()} points={[[0.52, 0.2, 0], [0.62, 0.12, 0], [0.66, 0.08, 0.1]]} />
      {/* photon incident (repère de lecture) */}
      <group ref={lum} position={[0, 1.55, 0]}>
        <Sphere r={0.035} s={16} m={M.lumiere("#ffd166", 1.6)} />
        <Cyl r={0.004} h={0.12} s={8} m={M.lumiere("#ffd166", 1.2)} position={[0, -0.09, 0]} />
      </group>
    </G>
  );
}

/* ─────────── 2006 : bouée de tsunami ─────────── */

const FLOTTEUR: [number, number][] = [
  [0, 0],
  [0.3, 0.005],
  [0.46, 0.05],
  [0.52, 0.11],
  [0.5, 0.17],
  [0.4, 0.2],
  [0.15, 0.215],
  [0, 0.215],
];

function BoueeTsunami() {
  const feu = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (feu.current) feu.current.visible = Math.sin(clock.elapsedTime * 3.2) > -0.2;
  });
  const bleu = () => M.peint("#12244a", 0.25);
  return (
    <G>
      {/* fond marin et capteur de pression */}
      <Cyl r={0.7} h={0.12} s={64} m={M.peint("#7d705a", 0.95)} position={[0, 0.06, 0]} />
      <Boite w={0.34} h={0.04} d={0.3} r={0.01} m={M.acier()} position={[0, 0.14, 0]} />
      <Sphere r={0.1} s={32} m={M.laque("#f2a900", 0.4)} position={[0, 0.25, 0]} />
      <Cyl r={0.045} h={0.05} s={20} m={M.aluSombre()} position={[0, 0.34, 0]} />
      {[-0.14, 0.14].map((x) => (
        <Cyl key={x} r={0.01} h={0.2} s={10} m={M.acier()} position={[x, 0.25, 0.1]} />
      ))}
      <Tore R={0.1} r={0.008} m={M.aluSombre()} position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* amarre : câble détendu entre le fond et la bouée */}
      <Tube r={0.008} s={60} m={M.peint("#e6dfca", 0.8)} points={[[0, 0.36, 0], [0.1, 0.46, 0.04], [-0.08, 0.56, -0.04], [0.06, 0.66, 0.02], [0, 0.76, 0]]} />
      {/* eau */}
      <Cyl r={0.7} h={0.73} s={64} m={M.verre()} position={[0, 0.485, 0]} />
      <Cyl r={0.702} h={0.004} s={64} m={M.verre()} position={[0, 0.852, 0]} />
      {/* flotteur jaune en disque, partiellement immergé */}
      <G position={[0, 0.72, 0]}>
        <FlotteurCorps />
        <Tore R={0.5} r={0.03} s={80} m={M.caoutchouc()} position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} />
      </G>
      <Cyl r={0.12} h={0.05} s={32} m={M.aluSombre()} position={[0, 0.96, 0]} />
      {/* mât, bandes, boîtier électronique */}
      <Cyl r={0.04} r2={0.028} h={0.6} s={24} m={M.blanc()} position={[0, 1.25, 0]} />
      <Cyl r={0.043} r2={0.04} h={0.12} s={24} m={M.laque("#f2a900", 0.4)} position={[0, 1.04, 0]} />
      <Cyl r={0.04} h={0.12} s={24} m={M.laque("#f2a900", 0.4)} position={[0, 1.3, 0]} />
      <Boite w={0.16} h={0.14} d={0.1} r={0.012} m={M.blanc()} position={[0, 1.12, 0.07]} />
      {/* panneaux solaires inclinés (avant et arrière) */}
      {[1, -1].map((k) => (
        <G key={k} position={[0, 1.0, k * 0.3]} rotation={[k * -0.35, 0, 0]}>
          <Boite w={0.34} h={0.016} d={0.24} r={0.004} m={M.aluSombre()} />
          <Boite w={0.32} h={0.006} d={0.22} m={bleu()} position={[0, 0.01, 0]} />
          {[-0.08, 0, 0.08].map((x) => (
            <Boite key={x} w={0.003} h={0.002} d={0.22} m={M.alu()} position={[x, 0.014, 0]} />
          ))}
          {[-0.055, 0.055].map((z) => (
            <Boite key={z} w={0.32} h={0.002} d={0.003} m={M.alu()} position={[0, 0.014, z]} />
          ))}
          <Boite w={0.03} h={0.1} d={0.012} m={M.aluSombre()} position={[0, -0.05, -k * 0.09]} rotation={[k * 0.6, 0, 0]} />
        </G>
      ))}
      {/* antennes : GPS, satellite, fouet UHF */}
      <Cyl r={0.04} r2={0.032} h={0.035} s={24} m={M.blanc()} position={[0.1, 1.04, -0.06]} />
      <Sphere r={0.032} s={20} m={M.blanc()} position={[0.1, 1.06, -0.06]} scale={[1, 0.6, 1]} />
      <Cyl r={0.005} h={0.34} s={8} m={M.noir()} position={[-0.13, 1.19, -0.06]} />
      <Cyl r={0.012} h={0.04} s={10} m={M.noir()} position={[-0.13, 1.03, -0.06]} />
      <Cyl r={0.003} h={0.22} s={6} m={M.acier()} position={[0.07, 1.14, 0.1]} />
      {/* feu de signalisation */}
      <Cyl r={0.032} h={0.025} s={20} m={M.aluSombre()} position={[0, 1.565, 0]} />
      <Cyl r={0.026} h={0.045} s={20} m={M.verre()} position={[0, 1.6, 0]} />
      <group ref={feu} position={[0, 1.6, 0]}>
        <Sphere r={0.018} s={12} m={M.lumiere("#ffb000", 2)} />
      </group>
    </G>
  );
}

function FlotteurCorps() {
  // disque jaune orange : profil en révolution, dessus bombé
  return (
    <>
      <FlotteurLathe />
      <Cyl r={0.5} h={0.02} s={64} m={M.blanc()} position={[0, 0.2, 0]} />
      {[0, 1, 2, 3].map((i) => (
        <Boite key={i} w={0.05} h={0.04} d={0.03} r={0.008} m={M.acier()} position={[Math.cos((i * Math.PI) / 2 + 0.78) * 0.5, 0.12, Math.sin((i * Math.PI) / 2 + 0.78) * 0.5]} />
      ))}
    </>
  );
}

function FlotteurLathe() {
  return <Tour profil={FLOTTEUR} s={72} m={M.laque("#f08a00", 0.38)} />;
}

/* ─────────── 2007 : sismographe ─────────── */

const TRACE: V3[] = (() => {
  const pts: V3[] = [];
  const n = 70;
  const R = 0.1475;
  const cy = 0.74;
  const cz = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const env = Math.exp(-Math.pow((u - 0.45) / 0.18, 2)) * 0.9 + 0.06;
    const a = env * 0.05 * (i % 2 ? 1 : -1) * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7)));
    const phi = a / R;
    pts.push([-0.28 + u * 0.56 - 0.08, cy + R * Math.sin(phi), cz + R * Math.cos(phi)]);
  }
  return pts;
})();

function Sismographe() {
  const pendule = useRef<THREE.Group>(null);
  const balise = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (pendule.current) pendule.current.rotation.x = Math.sin(t * 1.8) * 0.05;
    if (balise.current) balise.current.visible = Math.sin(t * 4) > -0.1;
  });
  const spirale = useMemo<V3[]>(() => Array.from({ length: 80 }, (_, i) => {
    const a = i * 0.7;
    return [0.4 + Math.cos(a) * 0.022, 0.62 + i * 0.0045, -0.12 + Math.sin(a) * 0.022] as V3;
  }), []);
  return (
    <G>
      {/* pieds et coffret sombre */}
      {[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].map(([x, z], i) => (
        <Cyl key={i} r={0.035} r2={0.03} h={0.05} s={16} m={M.caoutchouc()} position={[x, 0.025, z]} />
      ))}
      <Boite w={1.12} h={0.46} d={0.6} r={0.025} m={M.graphite()} position={[0, 0.28, 0]} />
      <Boite w={1.14} h={0.03} d={0.62} r={0.012} m={M.aluSombre()} position={[0, 0.515, 0]} />
      <Boite w={1.14} h={0.03} d={0.62} r={0.012} m={M.aluSombre()} position={[0, 0.06, 0]} />
      {/* face avant : écran, cadrans, boutons */}
      <Boite w={0.5} h={0.26} d={0.01} r={0.004} m={M.noir()} position={[-0.25, 0.3, 0.303]} />
      <Boite w={0.46} h={0.22} d={0.004} m={M.ecran()} position={[-0.25, 0.3, 0.309]} />
      <Tube r={0.003} s={60} m={M.lumiere("#5dff9a", 1.4)} points={Array.from({ length: 24 }, (_, i) => [-0.45 + i * 0.016, 0.3 + Math.sin(i * 1.9) * 0.06 * Math.exp(-Math.pow((i - 11) / 5, 2)), 0.312] as V3)} />
      {[0.12, 0.3].map((x) => (
        <G key={x} position={[x, 0.3, 0.303]} rotation={[Math.PI / 2, 0, 0]}>
          <Cyl r={0.065} h={0.012} s={32} m={M.aluSombre()} />
          <Cyl r={0.056} h={0.014} s={32} m={M.blanc()} />
          <Boite w={0.004} h={0.016} d={0.05} m={M.noir()} position={[0, 0, -0.02]} rotation={[0, 0.5, 0]} />
        </G>
      ))}
      {[0.4, 0.47].map((x) => (
        <Cyl key={x} r={0.018} h={0.02} s={20} m={M.alu()} position={[x, 0.22, 0.31]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      <Boite w={0.18} h={0.03} d={0.006} m={M.noir()} position={[0.4, 0.38, 0.303]} />
      {[0, 1, 2].map((i) => (
        <Sphere key={i} r={0.008} s={8} m={M.lumiere(i === 2 ? "#ffb347" : "#5dff9a", 1.5)} position={[0.34 + i * 0.05, 0.14, 0.305]} />
      ))}
      {/* tambour enregistreur : supports, flasques, papier, graduations */}
      {[-0.4, 0.24].map((x) => (
        <Boite key={x} w={0.03} h={0.22} d={0.2} r={0.008} m={M.aluSombre()} position={[x, 0.64, 0]} />
      ))}
      <Cyl r={0.012} h={0.66} s={12} m={M.acier()} position={[-0.08, 0.74, 0]} rotation={[0, 0, Math.PI / 2]} />
      <G position={[-0.08, 0.74, 0]} rotation={[0, 0, Math.PI / 2]}>
        <Cyl r={0.145} h={0.58} s={48} m={M.blanc()} />
        <Cyl r={0.155} h={0.02} s={48} m={M.alu()} position={[0, 0.3, 0]} />
        <Cyl r={0.155} h={0.02} s={48} m={M.alu()} position={[0, -0.3, 0]} />
      </G>
      {[-0.22, -0.12, -0.02, 0.08, 0.18].map((x) => (
        <Tore key={x} R={0.1462} r={0.0012} s={64} m={M.gris()} position={[x - 0.08 + 0.08, 0.74, 0]} rotation={[0, Math.PI / 2, 0]} />
      ))}
      <Tube r={0.0032} s={200} m={M.noir()} points={TRACE} />
      {/* bras de stylet */}
      <Boite w={0.02} h={0.02} d={0.18} r={0.005} m={M.aluSombre()} position={[0.2, 0.74, 0.25]} />
      <Cyl r={0.012} r2={0.002} h={0.06} s={10} m={M.acier()} position={[0.2, 0.74, 0.14]} rotation={[Math.PI / 2, 0, 0]} />
      <Boite w={0.07} h={0.05} d={0.04} r={0.008} m={M.alu()} position={[0.2, 0.74, 0.36]} />
      {/* masse pendulaire : colonne, potence, fils, spirale de rappel */}
      <Boite w={0.05} h={0.74} d={0.05} r={0.008} m={M.aluSombre()} position={[0.4, 0.88, -0.2]} />
      <Boite w={0.05} h={0.04} d={0.26} r={0.008} m={M.aluSombre()} position={[0.4, 1.23, -0.09]} />
      <group ref={pendule} position={[0.4, 1.21, 0.03]}>
        <Cyl r={0.003} h={0.4} s={6} m={M.acier()} position={[0.015, -0.2, 0]} />
        <Cyl r={0.003} h={0.4} s={6} m={M.acier()} position={[-0.015, -0.2, 0]} />
        <Cyl r={0.08} h={0.1} s={32} m={M.laiton()} position={[0, -0.45, 0]} />
        <Cyl r={0.085} h={0.012} s={32} m={M.alu()} position={[0, -0.4, 0]} />
        <Cyl r={0.085} h={0.012} s={32} m={M.alu()} position={[0, -0.5, 0]} />
        <Cyl r={0.012} h={0.04} s={12} m={M.acier()} position={[0, -0.52, 0]} />
      </group>
      <Tube r={0.003} s={160} m={M.acier()} points={spirale.map(([x, y, z]) => [x - 0.07, y + 0.08, z + 0.2] as V3)} />
      {/* balise d'alerte */}
      <Cyl r={0.02} h={0.22} s={12} m={M.aluSombre()} position={[-0.46, 0.64, -0.2]} />
      <Cyl r={0.06} h={0.04} s={24} m={M.graphite()} position={[-0.46, 0.76, -0.2]} />
      <Cyl r={0.05} h={0.08} s={24} m={M.verre()} position={[-0.46, 0.82, -0.2]} />
      <group ref={balise} position={[-0.46, 0.82, -0.2]}>
        <Cyl r={0.04} h={0.07} s={20} m={M.lumiere("#ff3b2f", 2)} />
      </group>
      <Sphere r={0.05} s={20} m={M.laque("#d7261e", 0.3)} position={[-0.46, 0.86, -0.2]} scale={[1, 0.5, 1]} />
      {/* câbles vers la balise et le pendule */}
      <Tube r={0.008} s={30} m={M.caoutchouc()} points={[[0.4, 0.52, -0.26], [0.45, 0.52, -0.3], [0.2, 0.52, -0.3], [-0.46, 0.52, -0.22]]} />
    </G>
  );
}

/* ─────────── 2022 : clé de sécurité ─────────── */

function CleSecurite() {
  const rangs = useMemo(() => Array.from({ length: 8 }, (_, i) => 0.035 + i * 0.03), []);
  return (
    <G>
      {/* socle : plaque et cale inclinée (les objets reposent sur la pente) */}
      <Boite w={1.4} h={0.05} d={1.0} r={0.015} m={M.aluSombre()} position={[0, 0.025, 0]} />
      <Plaque contour={[[-0.5, 0], [0.5, 0], [0.5, 0.32], [-0.5, 0.06]]} ep={1.3} m={M.graphite()} position={[0, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} />
      <G position={[0, 0.24, 0]} rotation={[0.254, 0, 0]}>
        {/* plaque d'empreinte */}
        <G position={[-0.37, 0, 0]}>
          <Boite w={0.56} h={0.016} d={0.8} r={0.006} m={M.alu()} position={[0, 0.003, 0]} />
          <Boite w={0.5} h={0.012} d={0.74} r={0.005} m={M.noir()} position={[0, 0.013, 0]} />
          <G position={[0, 0.02, 0.0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1.35, 1]}>
            {rangs.map((R, i) => (
              <Tore key={i} R={R} r={0.004} s={72} arc={5.3 - (i % 3) * 0.5} m={i % 2 ? M.or() : M.lumiere("#35e6ff", 1.0)} rotation={[0, 0, i * 1.1]} />
            ))}
          </G>
          {[[-0.23, 0.33], [0.23, 0.33], [-0.23, -0.33], [0.23, -0.33]].map(([x, z], i) => (
            <Cyl key={i} r={0.013} h={0.006} s={12} m={M.acier()} position={[x, 0.02, z]} />
          ))}
        </G>
        {/* la clé */}
        <G position={[0.3, 0, 0.08]}>
          <Boite w={0.36} h={0.07} d={0.62} r={0.03} m={M.laque("#1b2230", 0.35)} position={[0, 0.045, -0.06]} />
          <Boite w={0.32} h={0.01} d={0.5} r={0.004} m={M.aluSombre()} position={[0, 0.082, -0.04]} />
          {/* languette de l'attache */}
          <Boite w={0.2} h={0.07} d={0.16} r={0.03} m={M.laque("#1b2230", 0.35)} position={[0, 0.045, -0.4]} />
          <Tore R={0.04} r={0.014} m={M.aluSombre()} position={[0, 0.082, -0.42]} rotation={[Math.PI / 2, 0, 0]} />
          {/* bouton tactile doré */}
          <Cyl r={0.095} h={0.014} s={40} m={M.or()} position={[0, 0.093, 0.04]} />
          <Tore R={0.105} r={0.009} m={M.aluSombre()} position={[0, 0.09, 0.04]} rotation={[Math.PI / 2, 0, 0]} />
          <Cyl r={0.052} h={0.004} s={32} m={M.laiton()} position={[0, 0.101, 0.04]} />
          <Sphere r={0.013} s={10} m={M.lumiere("#5dff9a", 1.8)} position={[0, 0.09, -0.2]} />
          {/* connecteur USB-C : coque métal, languette noire */}
          <Boite w={0.22} h={0.05} d={0.26} r={0.022} m={M.alu()} position={[0, 0.04, 0.4]} />
          <Boite w={0.17} h={0.025} d={0.04} r={0.01} m={M.noir()} position={[0, 0.04, 0.525]} />
          <Boite w={0.13} h={0.012} d={0.1} r={0.003} m={M.laiton()} position={[0, 0.04, 0.5]} />
          <Boite w={0.38} h={0.012} d={0.03} m={M.aluSombre()} position={[0, 0.06, 0.26]} />
          {/* anneau porte-clés */}
          <Tore R={0.13} r={0.011} m={M.acier()} position={[0, 0.082, -0.56]} rotation={[Math.PI / 2, 0, 0]} s={64} />
          <Tore R={0.13} r={0.011} m={M.acier()} position={[0.002, 0.1, -0.56]} rotation={[Math.PI / 2, 0, 0]} s={64} />
        </G>
      </G>
    </G>
  );
}

/* ─────────── 2024 : cadenas à réseau ─────────── */

function CadenasQuantique() {
  const noeuds = useMemo(() => {
    const p: V3[] = [];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) p.push([-0.3 + i * 0.075, 0.26 + j * 0.07, 0]);
    return p;
  }, []);
  const g = useMemo(() => new THREE.BoxGeometry(0.048, 0.048, 0.016), []);
  const anse = useMemo<V3[]>(() => {
    const p: V3[] = [[-0.26, 0.58, 0], [-0.26, 0.82, 0]];
    for (let a = 165; a >= 15; a -= 15) p.push([0.26 * Math.cos((a * Math.PI) / 180), 0.92 + 0.28 * Math.sin((a * Math.PI) / 180), 0]);
    p.push([0.26, 0.82, 0], [0.26, 0.58, 0]);
    return p;
  }, []);
  const cyan = () => M.lumiere("#22e6ff", 1.7);
  return (
    <G>
      <Boite w={1.0} h={0.06} d={0.5} r={0.02} m={M.aluSombre()} position={[0, 0.03, 0]} />
      <Boite w={0.9} h={0.01} d={0.4} m={M.graphite()} position={[0, 0.065, 0]} />
      {/* corps brossé */}
      <Boite w={0.84} h={0.6} d={0.28} r={0.045} m={M.alu()} position={[0, 0.36, 0]} />
      <Boite w={0.86} h={0.04} d={0.3} r={0.015} m={M.aluSombre()} position={[0, 0.08, 0]} />
      <Boite w={0.86} h={0.04} d={0.3} r={0.015} m={M.aluSombre()} position={[0, 0.64, 0]} />
      {/* anse fermée, collets */}
      <Tube r={0.05} s={96} m={M.acier()} points={anse} />
      {[-0.26, 0.26].map((x) => (
        <Cyl key={x} r={0.075} r2={0.065} h={0.05} s={28} m={M.aluSombre()} position={[x, 0.675, 0]} />
      ))}
      {/* cadre lumineux fin et réseau : nœuds en relief reliés par des lignes cyan */}
      <Boite w={0.7} h={0.004} d={0.004} m={cyan()} position={[0, 0.58, 0.141]} />
      <Boite w={0.7} h={0.004} d={0.004} m={cyan()} position={[0, 0.2, 0.141]} />
      <Boite w={0.004} h={0.38} d={0.004} m={cyan()} position={[-0.35, 0.39, 0.141]} />
      <Boite w={0.004} h={0.38} d={0.004} m={cyan()} position={[0.35, 0.39, 0.141]} />
      <G position={[0, 0, 0.148]}>
        {[0, 1, 2, 3, 4].map((j) => (
          <Boite key={j} w={0.6} h={0.0035} d={0.003} m={cyan()} position={[0, 0.26 + j * 0.07, -0.002]} />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <Boite key={i} w={0.0035} h={0.28} d={0.003} m={cyan()} position={[-0.3 + i * 0.075, 0.4, -0.002]} />
        ))}
        <Inst g={g} m={M.acier()} pts={noeuds} />
      </G>
      {/* serrure et vis */}
      <Cyl r={0.032} h={0.012} s={24} m={M.noir()} position={[0, 0.145, 0.141]} rotation={[Math.PI / 2, 0, 0]} />
      <Boite w={0.014} h={0.04} d={0.014} m={M.noir()} position={[0, 0.125, 0.145]} />
      {[[-0.38, 0.12], [0.38, 0.12], [-0.38, 0.6], [0.38, 0.6]].map(([x, y], i) => (
        <Cyl key={i} r={0.012} h={0.012} s={10} m={M.acier()} position={[x, y, 0.142]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
    </G>
  );
}

export const MODELES_MUSEE: Record<string, ComponentType> = {
  "main-bionique": MainBionique,
  "coeur-imprime": CoeurImprime,
  "eolienne-flottante": EolienneFlottante,
  "batterie-megapack": BatterieMegapack,
  "cellule-tandem": CelluleTandem,
  "bouee-tsunami": BoueeTsunami,
  sismographe: Sismographe,
  "cle-securite": CleSecurite,
  "cadenas-quantique": CadenasQuantique,
};

"use client";

/**
 * Objets du passé (2006 → 2024), modélisés en code d'après les objets réels : proportions, matériaux,
 * détails reconnaissables. Aucun logo ni marque reproduits. Origine au sol, hauteur ≈ 1 à 1,6.
 * Curiosity, Falcon 9 et Vikram viennent des modèles détaillés du musée (voir registre.ts).
 */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ComponentType } from "react";
import * as THREE from "three";
import { Boite, Couronne, Cyl, G, M, Plaque, Sphere, Tore, Tour, Tube } from "../kit";

/* petite aide : un pied incliné pour poser debout un objet plat */
function Chevalet({ h = 0.5, ecart = 0.3 }: { h?: number; ecart?: number }) {
  return (
    <G>
      <Boite w={ecart + 0.12} h={0.03} d={0.26} r={0.012} m={M.aluSombre()} position={[0, 0.015, 0.02]} />
      <Boite w={0.05} h={h} d={0.03} r={0.01} m={M.aluSombre()} position={[0, h / 2, -0.09]} rotation={[0.28, 0, 0]} />
    </G>
  );
}

/* écran allumé : grille d'icônes colorées */
function Icones({ w, h, cols, rows, z }: { w: number; h: number; cols: number; rows: number; z: number }) {
  const teintes = ["#4fc3f7", "#81c784", "#ffb74d", "#e57373", "#ba68c8", "#4db6ac", "#fff176", "#90a4ae"];
  const s = Math.min(w / cols, h / rows) * 0.62;
  return (
    <>
      {Array.from({ length: cols * rows }, (_, i) => (
        <Boite
          key={i}
          w={s}
          h={s}
          d={0.006}
          r={s * 0.22}
          m={M.lumiere(teintes[i % teintes.length], 1.1)}
          position={[-w / 2 + (w / cols) * ((i % cols) + 0.5), h / 2 - (h / rows) * (Math.floor(i / cols) + 0.5), z]}
        />
      ))}
    </>
  );
}

/* ─────────── 2006 ─────────── */

/** Baie de serveurs : façades perforées, voyants qui clignotent. */
function Serveurs() {
  const leds = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    leds.current?.children.forEach((c, i) => {
      c.visible = Math.sin(clock.elapsedTime * (3 + (i % 5)) + i * 1.7) > -0.2;
    });
  });
  return (
    <G>
      {[-0.36, 0.36].map((x) => (
        <G key={x} position={[x, 0, 0]}>
          <Boite w={0.62} h={1.5} d={0.7} r={0.02} m={M.graphite()} position={[0, 0.75, 0]} />
          {Array.from({ length: 9 }, (_, i) => (
            <G key={i} position={[0, 0.16 + i * 0.145, 0.352]}>
              <Boite w={0.54} h={0.11} d={0.012} r={0.005} m={M.aluSombre()} />
              {Array.from({ length: 10 }, (_, k) => (
                <Boite key={k} w={0.03} h={0.07} d={0.004} m={M.noir()} position={[-0.2 + k * 0.035, 0, 0.007]} />
              ))}
            </G>
          ))}
        </G>
      ))}
      <group ref={leds}>
        {Array.from({ length: 36 }, (_, i) => {
          const x = (i % 2 ? 0.36 : -0.36) + 0.22;
          const y = 0.16 + (Math.floor(i / 2) % 9) * 0.145 + (i > 17 ? 0.025 : -0.025);
          return <Sphere key={i} r={0.008} s={8} m={M.lumiere(i % 7 === 0 ? "#ffb300" : "#3ddc84", 2.4)} position={[x, y, 0.362]} />;
        })}
      </group>
    </G>
  );
}

/** Bulles de messages qui montent d'un téléphone (le réseau social, sans logo). */
function Bulles() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      c.position.y = 0.95 + i * 0.26 + Math.sin(clock.elapsedTime * 1.2 + i) * 0.03;
    });
  });
  return (
    <G>
      <G rotation={[-0.18, 0, 0]}>
        <Boite w={0.4} h={0.8} d={0.06} r={0.05} m={M.noir()} position={[0, 0.42, 0]} />
        <Boite w={0.35} h={0.7} d={0.005} r={0.02} m={M.lumiere("#e8f1f8", 0.9)} position={[0, 0.43, 0.032]} />
        {[0, 1, 2, 3].map((i) => (
          <Boite key={i} w={0.26} h={0.08} d={0.006} r={0.02} m={M.lumiere(i % 2 ? "#1d9bf0" : "#cfd9e1", 1)} position={[i % 2 ? 0.03 : -0.03, 0.66 - i * 0.14, 0.036]} />
        ))}
      </G>
      <group ref={g}>
        {[-0.28, 0.22, -0.12].map((x, i) => (
          <G key={i} position={[x, 0.95 + i * 0.26, 0.05]}>
            <Boite w={0.36} h={0.18} d={0.05} r={0.07} m={M.peint(i === 1 ? "#1d9bf0" : "#ffffff", 0.35)} />
            <Plaque contour={[[0, 0], [0.06, 0], [0, -0.07]]} ep={0.04} m={M.peint(i === 1 ? "#1d9bf0" : "#ffffff", 0.35)} position={[-0.1, -0.08, 0]} />
          </G>
        ))}
      </group>
    </G>
  );
}

/* ─────────── 2007 ─────────── */

function Telephone2007() {
  return (
    <G>
      <Chevalet h={0.55} />
      <G position={[0, 0.06, 0.04]} rotation={[-0.2, 0, 0]}>
        <Boite w={0.62} h={1.16} d={0.115} r={0.06} m={M.alu()} position={[0, 0.58, 0]} />
        <Boite w={0.6} h={1.13} d={0.01} r={0.05} m={M.noir()} position={[0, 0.58, 0.058]} />
        <Boite w={0.52} h={0.8} d={0.004} r={0.01} m={M.ecran()} position={[0, 0.6, 0.064]} />
        <G position={[0, 0.6, 0]}>
          <Icones w={0.48} h={0.72} cols={4} rows={5} z={0.068} />
        </G>
        <Cyl r={0.045} h={0.008} m={M.graphite()} position={[0, 0.1, 0.064]} rotation={[Math.PI / 2, 0, 0]} />
        <Boite w={0.1} h={0.012} d={0.006} r={0.004} m={M.graphite()} position={[0, 1.07, 0.064]} />
      </G>
    </G>
  );
}

function Liseuse() {
  return (
    <G>
      <Chevalet h={0.45} />
      <G position={[0, 0.06, 0.04]} rotation={[-0.2, 0, 0]}>
        <Boite w={0.72} h={1.05} d={0.05} r={0.03} m={M.blanc()} position={[0, 0.52, 0]} />
        <Boite w={0.54} h={0.7} d={0.005} r={0.005} m={M.peint("#e4e2da", 0.9)} position={[0, 0.62, 0.027]} />
        {Array.from({ length: 11 }, (_, i) => (
          <Boite key={i} w={i % 4 === 3 ? 0.3 : 0.44} h={0.012} d={0.004} m={M.peint("#3a3a3a", 0.9)} position={[i % 4 === 3 ? -0.07 : 0, 0.9 - i * 0.055, 0.031]} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <Boite key={i} w={0.04} h={0.025} d={0.01} r={0.006} m={M.gris()} position={[-0.25 + (i % 6) * 0.1, 0.16 - Math.floor(i / 6) * 0.05, 0.03]} />
        ))}
      </G>
    </G>
  );
}

/* ─────────── 2008 ─────────── */

/** Trois téléphones en éventail : le même système, chez tous les fabricants. */
function Android() {
  const teintes = ["#2e7d32", "#263238", "#c62828"];
  return (
    <G>
      <Boite w={1.2} h={0.05} d={0.5} r={0.02} m={M.peint("#ded8cc", 0.8)} position={[0, 0.025, 0]} />
      {[-1, 0, 1].map((k, i) => (
        <G key={k} position={[k * 0.34, 0.05, k === 0 ? 0.06 : 0]} rotation={[-0.12, -k * 0.35, k * -0.06]}>
          <Boite w={0.42} h={0.84} d={0.07} r={0.05} m={M.peint(teintes[i], 0.35)} position={[0, 0.44, 0]} />
          <Boite w={0.37} h={0.7} d={0.005} r={0.02} m={M.ecran()} position={[0, 0.46, 0.036]} />
          <G position={[0, 0.48, 0]}>
            <Icones w={0.32} h={0.5} cols={4} rows={5} z={0.04} />
          </G>
        </G>
      ))}
    </G>
  );
}

/** Une section de l'anneau du LHC : aimant dipolaire bleu, deux tubes de faisceau. */
function Lhc() {
  return (
    <G>
      <G position={[0, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
        <Cyl r={0.36} h={1.6} m={M.metal("#2f6fb3", 0.35)} />
        <Cyl r={0.37} h={0.06} m={M.alu()} position={[0, 0.8, 0]} />
        <Cyl r={0.37} h={0.06} m={M.alu()} position={[0, -0.8, 0]} />
        {[-0.08, 0.08].map((z) => (
          <Cyl key={z} r={0.03} h={1.9} m={M.cuivre()} position={[0, 0, z]} />
        ))}
      </G>
      {[-0.5, 0.5].map((x) => (
        <Boite key={x} w={0.12} h={0.12} d={0.5} r={0.01} m={M.peint("#f2c230", 0.5)} position={[x, 0.06, 0]} />
      ))}
    </G>
  );
}

/* ─────────── 2009 ─────────── */

/** Face gravée de la pièce : le symbole ₿, dessiné une fois sur un canevas. */
let face: THREE.MeshStandardMaterial | null = null;
function faceBitcoin() {
  if (face) return face;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#e2b54f";
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = "#b8892c";
  x.lineWidth = 8;
  x.beginPath();
  x.arc(128, 128, 112, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = "#9c7226";
  x.font = "700 170px system-ui, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("\u20BF", 128, 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  face = new THREE.MeshStandardMaterial({ map: t, metalness: 1, roughness: 0.3 });
  return face;
}

function Bitcoin() {
  const pile = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (pile.current) pile.current.rotation.y = clock.elapsedTime * 0.6;
  });
  return (
    <G>
      {/* chaîne de blocs */}
      {[0, 1, 2].map((i) => (
        <G key={i} position={[-0.55 + i * 0.55, 0.13, -0.25]}>
          <Boite w={0.36} h={0.26} d={0.36} r={0.03} m={M.peint("#e9e4da", 0.4)} />
          {i < 2 && <Cyl r={0.025} h={0.2} m={M.acier()} position={[0.27, 0, 0]} rotation={[0, 0, Math.PI / 2]} />}
        </G>
      ))}
      {/* la pièce */}
      <group ref={pile} position={[0, 0.72, 0.25]}>
        <Cyl r={0.4} h={0.07} m={M.or()} rotation={[Math.PI / 2, 0, 0]} s={64} />
        <Tore R={0.36} r={0.012} m={M.or()} position={[0, 0, 0.036]} />
        <Tore R={0.36} r={0.012} m={M.or()} position={[0, 0, -0.036]} />
        {[1, -1].map((k) => (
          <mesh key={k} position={[0, 0, k * 0.0365]} rotation={[0, k > 0 ? 0 : Math.PI, 0]}>
            <circleGeometry args={[0.34, 64]} />
            <primitive object={faceBitcoin()} attach="material" />
          </mesh>
        ))}
      </group>
    </G>
  );
}

/* ─────────── 2010 ─────────── */

function Voiture() {
  return (
    <G>
      {/* caisse */}
      <Plaque
        contour={[[-0.95, 0.12], [0.95, 0.12], [0.98, 0.3], [0.9, 0.4], [0.45, 0.46], [0.22, 0.72], [-0.35, 0.74], [-0.72, 0.48], [-0.98, 0.42], [-1, 0.22]]}
        ep={0.72}
        m={M.laque("#d8dde3", 0.3)}
      />
      {/* vitrage */}
      <Plaque contour={[[0.38, 0.47], [0.2, 0.69], [-0.33, 0.71], [-0.64, 0.49]]} ep={0.74} m={M.ecran()} />
      {[-0.62, 0.62].map((x) =>
        [-0.33, 0.33].map((z) => (
          <G key={`${x}${z}`} position={[x, 0.17, z]} rotation={[Math.PI / 2, 0, 0]}>
            <Cyl r={0.17} h={0.12} m={M.caoutchouc()} />
            <Cyl r={0.1} h={0.13} m={M.alu()} />
          </G>
        )),
      )}
      {/* câble et borne */}
      <Tube points={[[-0.98, 0.32, 0.2], [-1.15, 0.2, 0.3], [-1.3, 0.35, 0.3], [-1.35, 0.6, 0.3]]} r={0.022} m={M.noir()} />
      <Boite w={0.22} h={0.95} d={0.2} r={0.03} m={M.blanc()} position={[-1.4, 0.475, 0.3]} />
      <Boite w={0.12} h={0.18} d={0.01} r={0.01} m={M.lumiere("#3ddc84", 1.2)} position={[-1.4, 0.75, 0.405]} />
    </G>
  );
}

function Tablette() {
  return (
    <G>
      <Chevalet h={0.5} ecart={0.6} />
      <G position={[0, 0.06, 0.04]} rotation={[-0.25, 0, 0]}>
        <Boite w={1.25} h={0.95} d={0.05} r={0.04} m={M.alu()} position={[0, 0.48, 0]} />
        <Boite w={1.22} h={0.92} d={0.006} r={0.035} m={M.noir()} position={[0, 0.48, 0.026]} />
        <Boite w={1.05} h={0.78} d={0.004} r={0.01} m={M.ecran()} position={[0, 0.48, 0.03]} />
        <G position={[0, 0.48, 0]}>
          <Icones w={0.96} h={0.7} cols={6} rows={4} z={0.034} />
        </G>
      </G>
    </G>
  );
}

/* ─────────── 2012 ─────────── */

/** Réseau de neurones en couches de verre : les nœuds s'allument couche après couche. */
function Reseau() {
  const couches = [6, 5, 4, 2];
  const noeuds = useRef<THREE.Group>(null);
  const liens = useMemo(() => {
    const pos: number[] = [];
    couches.forEach((n, c) => {
      if (c === couches.length - 1) return;
      const n2 = couches[c + 1];
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n2; j++) {
          pos.push(-0.75 + c * 0.5, 0.35 + (i - (n - 1) / 2) * 0.2 + 0.4, 0, -0.75 + (c + 1) * 0.5, 0.35 + (j - (n2 - 1) / 2) * 0.2 + 0.4, 0);
        }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime * 0.9) % (couches.length + 1);
    noeuds.current?.children.forEach((c) => {
      const m = c as THREE.Mesh;
      const couche = m.userData.c as number;
      m.scale.setScalar(Math.abs(t - couche - 0.5) < 0.5 ? 1.35 : 1);
    });
  });
  return (
    <G>
      <Boite w={1.9} h={0.06} d={0.6} r={0.02} m={M.peint("#ded8cc", 0.8)} position={[0, 0.03, 0]} />
      <lineSegments geometry={liens}>
        <lineBasicMaterial color="#8a9bb0" transparent opacity={0.55} />
      </lineSegments>
      <group ref={noeuds}>
        {couches.flatMap((n, c) =>
          Array.from({ length: n }, (_, i) => (
            <mesh key={`${c}-${i}`} userData={{ c }} position={[-0.75 + c * 0.5, 0.75 + (i - (n - 1) / 2) * 0.2, 0]} castShadow>
              <sphereGeometry args={[0.05, 20, 14]} />
              <primitive object={c === couches.length - 1 && i === 0 ? M.lumiere("#ffb300", 1.8) : M.peint("#1e88e5", 0.3)} attach="material" />
            </mesh>
          )),
        )}
      </group>
      {[0, 1, 2, 3].map((c) => (
        <Boite key={c} w={0.02} h={0.06} d={0.02} m={M.aluSombre()} position={[-0.75 + c * 0.5, 0.09, 0]} />
      ))}
    </G>
  );
}

/** Double hélice d'ADN, avec un barreau « corrigé » en or (CRISPR). */
function Adn() {
  const n = 22;
  return (
    <G>
      <Cyl r={0.32} h={0.06} m={M.peint("#ded8cc", 0.8)} position={[0, 0.03, 0]} s={48} />
      {Array.from({ length: n }, (_, i) => {
        const a = i * 0.55;
        const y = 0.15 + i * 0.065;
        const x = Math.cos(a) * 0.22;
        const z = Math.sin(a) * 0.22;
        return (
          <G key={i} position={[0, y, 0]}>
            <Sphere r={0.035} s={14} m={M.peint("#1e88e5", 0.3)} position={[x, 0, z]} />
            <Sphere r={0.035} s={14} m={M.peint("#e53935", 0.3)} position={[-x, 0, -z]} />
            <Cyl r={0.012} h={0.44} s={8} m={i === 12 ? M.or() : M.peint("#cfd8dc", 0.4)} rotation={[0, -a, Math.PI / 2]} />
          </G>
        );
      })}
    </G>
  );
}

/** Le détecteur et la gerbe d'une collision (boson de Higgs). */
function Higgs() {
  const traces = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.2;
        const l = 0.45 + (i % 4) * 0.12;
        return { a, l };
      }),
    [],
  );
  return (
    <G position={[0, 0.7, 0]}>
      <G rotation={[Math.PI / 2, 0, 0]}>
        <Tore R={0.62} r={0.06} m={M.metal("#c62828", 0.4)} />
        <Tore R={0.5} r={0.03} m={M.alu()} />
      </G>
      {Array.from({ length: 8 }, (_, i) => (
        <Boite key={i} w={0.08} h={0.25} d={0.4} m={M.aluSombre()} position={[Math.cos((i / 8) * Math.PI * 2) * 0.72, Math.sin((i / 8) * Math.PI * 2) * 0.72, 0]} rotation={[0, 0, (i / 8) * Math.PI * 2]} />
      ))}
      {traces.map(({ a, l }, i) => (
        <Cyl key={i} r={0.008} h={l} s={6} m={M.lumiere(i % 4 === 0 ? "#ffd54f" : "#4fc3f7", 2)} position={[(Math.cos(a) * l) / 2, (Math.sin(a) * l) / 2, 0]} rotation={[0, 0, a - Math.PI / 2]} />
      ))}
      <Sphere r={0.05} m={M.lumiere("#ffffff", 3)} />
      <Boite w={1.8} h={0.08} d={0.5} r={0.02} m={M.peint("#ded8cc", 0.8)} position={[0, -0.82, 0]} />
    </G>
  );
}

/* ─────────── 2014 ─────────── */

function Rosetta() {
  return (
    <G>
      {/* comète 67P : deux lobes rocheux */}
      <G position={[0.35, 0.35, 0]}>
        <Sphere r={0.34} s={24} m={M.peint("#4a4743", 0.95)} scale={[1.1, 0.85, 0.9]} />
        <Sphere r={0.24} s={24} m={M.peint("#55524d", 0.95)} position={[-0.32, 0.28, 0.05]} scale={[1, 0.85, 0.9]} />
        {/* Philae posé */}
        <G position={[0.05, 0.3, 0.14]} rotation={[0.3, 0, -0.2]}>
          <Boite w={0.1} h={0.08} d={0.1} r={0.01} m={M.or()} />
          {[-1, 1].map((k) => (
            <Cyl key={k} r={0.005} h={0.12} s={6} m={M.alu()} position={[k * 0.06, -0.06, 0]} rotation={[0, 0, k * 0.5]} />
          ))}
        </G>
      </G>
      {/* la sonde */}
      <G position={[-0.55, 1.15, -0.1]} rotation={[0.2, 0.4, 0.1]}>
        <Boite w={0.22} h={0.2} d={0.2} r={0.01} m={M.or()} />
        <Cyl r={0.1} r2={0.02} h={0.05} m={M.blanc()} position={[0, 0.13, 0]} />
        {[-1, 1].map((k) => (
          <G key={k} position={[k * 0.62, 0, 0]}>
            <Boite w={0.95} h={0.005} d={0.2} m={M.metal("#1a2a6c", 0.25)} />
            {Array.from({ length: 6 }, (_, i) => (
              <Boite key={i} w={0.004} h={0.007} d={0.2} m={M.alu()} position={[-0.47 + i * 0.19, 0, 0]} />
            ))}
          </G>
        ))}
      </G>
    </G>
  );
}

/* ─────────── 2015 ─────────── */

/** Ondes gravitationnelles : deux masses en orbite creusent une toile qui ondule. */
function Ondes() {
  const toile = useRef<THREE.Mesh>(null);
  const masses = useRef<THREE.Group>(null);
  const geom = useMemo(() => new THREE.PlaneGeometry(2.2, 2.2, 90, 90).rotateX(-Math.PI / 2), []);
  const base = useMemo(() => Float32Array.from(geom.attributes.position.array as Float32Array), [geom]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = geom.attributes.position.array as Float32Array;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i];
      const z = base[i + 2];
      const r = Math.hypot(x, z);
      p[i + 1] = -0.28 / (1 + r * r * 14) + Math.sin(r * 14 - t * 3) * 0.025 * Math.exp(-r * 1.2);
    }
    geom.attributes.position.needsUpdate = true;
    if (masses.current) masses.current.rotation.y = t * 2.4;
  });
  return (
    <G position={[0, 0.4, 0]}>
      <mesh ref={toile} geometry={geom}>
        <meshStandardMaterial color="#3f6fd8" wireframe transparent opacity={0.6} />
      </mesh>
      <group ref={masses} position={[0, -0.12, 0]}>
        <Sphere r={0.07} m={M.noir()} position={[0.14, 0, 0]} />
        <Sphere r={0.06} m={M.noir()} position={[-0.14, 0, 0]} />
      </group>
    </G>
  );
}

/* ─────────── 2016 ─────────── */

function Go() {
  const pierres: [number, number, boolean][] = [
    [3, 3, true], [15, 15, false], [3, 15, true], [15, 3, false], [9, 9, true], [10, 8, false], [8, 10, true], [4, 5, false], [16, 9, true], [13, 14, false], [6, 13, true], [12, 4, false],
  ];
  const pas = 0.072;
  return (
    <G>
      <Boite w={1.45} h={0.22} d={1.45} r={0.015} m={M.peint("#d9a45a", 0.55)} position={[0, 0.11, 0]} />
      {Array.from({ length: 19 }, (_, i) => (
        <G key={i}>
          <Boite w={18 * pas} h={0.002} d={0.004} m={M.noir()} position={[0, 0.221, -9 * pas + i * pas]} />
          <Boite w={0.004} h={0.002} d={18 * pas} m={M.noir()} position={[-9 * pas + i * pas, 0.221, 0]} />
        </G>
      ))}
      {pierres.map(([x, z, noir], i) => (
        <Sphere key={i} r={0.032} s={16} m={noir ? M.noir() : M.ceramique()} scale={[1, 0.42, 1]} position={[-9 * pas + x * pas, 0.232, -9 * pas + z * pas]} />
      ))}
      {/* le coup inattendu, à la cinquième ligne */}
      <Sphere r={0.032} s={16} m={M.noir()} scale={[1, 0.42, 1]} position={[-9 * pas + 14 * pas, 0.232, -9 * pas + 4 * pas]} />
      <Tore R={0.05} r={0.006} m={M.lumiere("#ffb300", 2)} rotation={[Math.PI / 2, 0, 0]} position={[-9 * pas + 14 * pas, 0.24, -9 * pas + 4 * pas]} />
      {/* bols à pierres */}
      {[-1, 1].map((k) => (
        <Tour key={k} profil={[[0, 0], [0.16, 0.01], [0.19, 0.08], [0.15, 0.15], [0.14, 0.15]]} m={M.peint("#8d5a2b", 0.5)} position={[k * 0.95, 0, 0.5]} />
      ))}
    </G>
  );
}

/* ─────────── 2017 ─────────── */

/** Transformer : une rangée de mots (tuiles) reliés par des arcs d'attention plus ou moins épais. */
function Transformer() {
  const n = 7;
  const x = (i: number) => -0.9 + i * 0.3;
  const arcs: [number, number, number][] = [[2, 1, 1], [2, 5, 0.8], [6, 5, 1], [1, 0, 0.5], [5, 4, 0.5], [3, 5, 0.6], [2, 6, 0.4]];
  return (
    <G>
      {Array.from({ length: n }, (_, i) => (
        <Boite key={i} w={0.24} h={0.12} d={0.12} r={0.03} m={i === 2 ? M.peint("#f9a825", 0.35) : M.peint("#eceff1", 0.4)} position={[x(i), 0.06, 0]} />
      ))}
      {arcs.map(([a, b, w], k) => {
        const h = 0.2 + Math.abs(x(b) - x(a)) * 0.55;
        return (
          <Tube
            key={k}
            points={[[x(a), 0.12, 0], [x(a), 0.12 + h * 0.75, 0], [(x(a) + x(b)) / 2, 0.12 + h, 0], [x(b), 0.12 + h * 0.75, 0], [x(b), 0.12, 0]]}
            r={0.006 + w * 0.012}
            m={M.metal("#1e88e5", 0.3)}
          />
        );
      })}
    </G>
  );
}

/* ─────────── 2019 ─────────── */

/** Trou noir : disque d'accrétion incandescent, ombre noire, anneau de lumière (image EHT). */
function TrouNoir() {
  const disque = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (disque.current) disque.current.rotation.z += dt * 0.5;
  });
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(128, 128, 40, 128, 128, 128);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.32, "rgba(255,220,150,1)");
    g.addColorStop(0.55, "rgba(255,120,40,0.85)");
    g.addColorStop(1, "rgba(120,20,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      x.strokeStyle = `rgba(255,${150 + (i % 5) * 20},80,0.25)`;
      x.beginPath();
      x.arc(128, 128, 50 + Math.random() * 70, Math.random() * 6, Math.random() * 6 + 1.2);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <G position={[0, 0.8, 0]}>
      <mesh ref={disque} rotation={[-1.25, 0, 0]}>
        <ringGeometry args={[0.24, 0.85, 96]} />
        <meshBasicMaterial map={tex} transparent side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <Sphere r={0.23} s={48} m={M.peint("#000000", 1)} />
      <Tore R={0.25} r={0.008} m={M.lumiere("#ffd8a0", 3)} />
    </G>
  );
}

/** Mât d'antennes 5G : trois panneaux, un mât, un coffret. */
function Antenne5g() {
  return (
    <G>
      <Cyl r={0.05} h={1.5} m={M.acier()} position={[0, 0.75, 0]} />
      <Couronne n={3} R={0.12} y={1.2}>
        {() => <Boite w={0.04} h={0.42} d={0.14} r={0.015} m={M.blanc()} position={[0.04, 0, 0]} />}
      </Couronne>
      <Couronne n={3} R={0.12} y={0.75} decalage={0.5}>
        {() => <Boite w={0.035} h={0.22} d={0.1} r={0.01} m={M.gris()} position={[0.03, 0, 0]} />}
      </Couronne>
      <Boite w={0.3} h={0.4} d={0.22} r={0.02} m={M.gris()} position={[0, 0.2, 0.15]} />
      <Cyl r={0.25} h={0.04} m={M.peint("#ded8cc", 0.8)} position={[0, 0.02, 0]} />
      {[0, 1, 2].map((i) => (
        <Tore key={i} R={0.3 + i * 0.18} r={0.006} arc={1.4} m={M.lumiere("#1e88e5", 1.4)} position={[0, 1.2, 0]} rotation={[0, Math.PI / 2, -0.7]} />
      ))}
    </G>
  );
}

/** Ordinateur quantique : le « lustre » doré du cryostat, étages de plus en plus froids. */
function Quantique() {
  const etages = [0.42, 0.34, 0.27, 0.2, 0.14];
  return (
    <G>
      <Boite w={1} h={0.06} d={1} r={0.02} m={M.aluSombre()} position={[0, 1.55, 0]} />
      {etages.map((r, i) => (
        <G key={i} position={[0, 1.42 - i * 0.26, 0]}>
          <Cyl r={r} h={0.04} m={M.or()} s={48} />
          <Couronne n={6} R={r * 0.75} y={-0.13}>
            {() => <Cyl r={0.012} h={0.26} m={M.cuivre()} s={8} />}
          </Couronne>
          {i < etages.length - 1 && (
            <Couronne n={10} R={r * 0.45} y={-0.13} decalage={0.3}>
              {(k) => <Tube points={[[0, 0.11, 0], [0.03 * Math.sin(k), 0, 0.02], [0, -0.11, 0]]} r={0.004} s={12} m={M.cuivre()} />}
            </Couronne>
          )}
        </G>
      ))}
      <Boite w={0.12} h={0.06} d={0.12} r={0.01} m={M.noir()} position={[0, 0.3, 0]} />
    </G>
  );
}

/* ─────────── 2020 ─────────── */

function FlaconArn() {
  return (
    <G>
      {/* flacon */}
      <G position={[-0.3, 0, 0]}>
        <Tour profil={[[0, 0], [0.16, 0], [0.17, 0.02], [0.17, 0.42], [0.1, 0.5], [0.07, 0.52], [0.07, 0.56], [0, 0.56]]} m={M.verre()} />
        <Cyl r={0.15} h={0.25} m={M.peint("#f8bbd0", 0.4)} position={[0, 0.14, 0]} />
        <Cyl r={0.09} h={0.08} m={M.peint("#e53935", 0.4)} position={[0, 0.6, 0]} />
        <Cyl r={0.172} h={0.16} m={M.blanc()} position={[0, 0.3, 0]} ouvert />
      </G>
      {/* seringue */}
      <G position={[0.35, 0.08, 0.1]} rotation={[0, 0.3, Math.PI / 2 - 0.25]}>
        <Cyl r={0.05} h={0.6} m={M.verre()} />
        <Cyl r={0.045} h={0.3} m={M.peint("#f8bbd0", 0.4)} position={[0, 0.1, 0]} />
        <Cyl r={0.012} h={0.2} m={M.blanc()} position={[0, 0.39, 0]} />
        <Cyl r={0.06} h={0.02} m={M.blanc()} position={[0, 0.49, 0]} />
        <Cyl r={0.004} h={0.22} m={M.acier()} position={[0, -0.41, 0]} />
      </G>
      {/* le virus et ses protéines « spike » */}
      <G position={[0.1, 0.95, -0.2]}>
        <Sphere r={0.18} m={M.peint("#b0bec5", 0.6)} />
        {Array.from({ length: 26 }, (_, i) => {
          const y = 1 - (i / 25) * 2;
          const r = Math.sqrt(1 - y * y);
          const a = i * 2.4;
          const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
          const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
          return (
            <G key={i} position={[n.x * 0.2, n.y * 0.2, n.z * 0.2]} rotation={[q.x, q.y, q.z]}>
              <Cyl r={0.008} h={0.06} s={6} m={M.peint("#e53935", 0.5)} />
              <Sphere r={0.022} s={10} m={M.peint("#e53935", 0.5)} position={[0, 0.04, 0]} />
            </G>
          );
        })}
      </G>
    </G>
  );
}

/** Protéine repliée (AlphaFold) : un ruban qui serpente en hélices et feuillets. */
function Proteine() {
  const pts = useMemo(() => {
    const p: [number, number, number][] = [];
    for (let i = 0; i < 70; i++) {
      const t = i / 69;
      const helice = i > 12 && i < 34;
      const a = helice ? i * 0.9 : i * 0.35;
      const r = helice ? 0.12 : 0.35;
      p.push([Math.cos(a) * r + Math.sin(t * 7) * 0.12, 0.2 + t * 1.1, Math.sin(a) * r * 0.8]);
    }
    return p;
  }, []);
  return (
    <G>
      <Cyl r={0.3} h={0.05} m={M.peint("#ded8cc", 0.8)} position={[0, 0.025, 0]} />
      <Cyl r={0.01} h={0.2} m={M.aluSombre()} position={[0, 0.12, 0]} />
      <Tube points={pts} r={0.03} s={260} m={M.peint("#7e57c2", 0.35)} />
    </G>
  );
}

/* ─────────── 2021 ─────────── */

function Webb() {
  const R = 0.13;
  const hex = useMemo(() => {
    const s = new THREE.Shape();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k + Math.PI / 6;
      const v = new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R);
      if (k) s.lineTo(v.x, v.y);
      else s.moveTo(v.x, v.y);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
    return g;
  }, []);
  const dx = R * Math.sqrt(3) * 1.02;
  const centres: [number, number][] = [];
  [[0, 0], [1, 0], [-1, 0], [0.5, 1], [-0.5, 1], [0.5, -1], [-0.5, -1], [1.5, 1], [-1.5, 1], [1.5, -1], [-1.5, -1], [2, 0], [-2, 0], [1, 2], [-1, 2], [0, 2], [1, -2], [-1, -2]].forEach(([q, r]) =>
    centres.push([q * dx, r * dx * 0.87]),
  );
  return (
    <G>
      {/* pare-soleil : cinq feuilles en losange */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0, 0.12 + i * 0.035, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
          <planeGeometry args={[1.5 - i * 0.05, 1.0 - i * 0.04]} />
          <meshStandardMaterial color="#d8b4e2" metalness={0.9} roughness={0.25} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* miroir */}
      <G position={[0, 0.95, -0.05]} rotation={[-0.25, 0, 0]}>
        {centres.map(([x, y], i) => (
          <mesh key={i} geometry={hex} position={[x, y, 0]} castShadow>
            <primitive object={M.or()} attach="material" />
          </mesh>
        ))}
        {/* miroir secondaire sur son trépied */}
        <Sphere r={0.05} m={M.or()} position={[0, 0, 0.75]} />
        {[0, 1, 2].map((k) => (
          <Cyl key={k} r={0.006} h={0.8} s={6} m={M.alu()} position={[Math.cos(k * 2.1) * 0.2, Math.sin(k * 2.1) * 0.2, 0.38]} rotation={[Math.PI / 2 - 0.25, 0, k * 2.1]} />
        ))}
      </G>
      <Boite w={0.25} h={0.4} d={0.25} m={M.noir()} position={[0, 0.4, -0.1]} />
    </G>
  );
}

function Ingenuity() {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotor.current) rotor.current.rotation.y += dt * 14;
  });
  return (
    <G>
      {/* sol martien */}
      <Cyl r={0.7} h={0.04} m={M.peint("#b5532e", 0.95)} position={[0, 0.02, 0]} s={48} />
      <G position={[0, 0.45, 0]}>
        <Boite w={0.18} h={0.16} d={0.18} r={0.02} m={M.peint("#e0e0e0", 0.6)} />
        {[0, 1, 2, 3].map((k) => (
          <Cyl key={k} r={0.008} h={0.48} s={6} m={M.metal("#b0b0b0", 0.4)} position={[Math.cos(k * 1.57 + 0.78) * 0.16, -0.22, Math.sin(k * 1.57 + 0.78) * 0.16]} rotation={[Math.sin(k * 1.57 + 0.78) * 0.45, 0, -Math.cos(k * 1.57 + 0.78) * 0.45]} />
        ))}
        <Cyl r={0.012} h={0.5} m={M.alu()} position={[0, 0.3, 0]} />
        <Boite w={0.2} h={0.01} d={0.14} m={M.metal("#1a2a6c", 0.25)} position={[0, 0.58, 0]} />
        <group ref={rotor} position={[0, 0.3, 0]}>
          {[0.18, 0.4].map((y) => (
            <G key={y} position={[0, y - 0.3, 0]}>
              <Boite w={1.2} h={0.01} d={0.07} r={0.004} m={M.peint("#3a3a3a", 0.5)} />
            </G>
          ))}
        </group>
      </G>
    </G>
  );
}

/* ─────────── 2022 ─────────── */

/** Un écran de conversation : la question, la réponse qui s'écrit. */
function ChatIa() {
  const lignes = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime * 0.7) % 5;
    lignes.current?.children.forEach((c, i) => {
      c.scale.x = THREE.MathUtils.clamp(t - i, 0.001, 1);
    });
  });
  return (
    <G>
      <Boite w={0.5} h={0.03} d={0.32} r={0.01} m={M.alu()} position={[0, 0.015, 0]} />
      <Boite w={0.08} h={0.38} d={0.05} r={0.01} m={M.alu()} position={[0, 0.2, -0.05]} />
      <G position={[0, 0.82, 0]}>
        <Boite w={1.5} h={0.92} d={0.05} r={0.03} m={M.noir()} />
        <Boite w={1.42} h={0.84} d={0.004} r={0.01} m={M.lumiere("#f7f7f8", 0.95)} position={[0, 0, 0.027]} />
        <Boite w={0.6} h={0.1} d={0.006} r={0.04} m={M.lumiere("#d1e7dd", 1)} position={[0.3, 0.28, 0.03]} />
        <group ref={lignes}>
          {[0.95, 0.85, 1.0, 0.55].map((w, i) => (
            <group key={i} position={[-0.58, 0.1 - i * 0.1, 0.03]}>
              <Boite w={w} h={0.035} d={0.006} r={0.015} m={M.lumiere("#3a3f44", 0.6)} position={[w / 2, 0, 0]} />
            </group>
          ))}
        </group>
      </G>
    </G>
  );
}

/** Tokamak : chambre torique, bobines de cuivre, plasma qui tourne. */
function Tokamak() {
  const plasma = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (plasma.current) plasma.current.rotation.z += dt * 1.8;
  });
  return (
    <G position={[0, 0.55, 0]}>
      <G rotation={[Math.PI / 2, 0, 0]}>
        <Tore R={0.5} r={0.2} s={64} m={M.alu()} arc={Math.PI * 1.5} />
        <mesh ref={plasma}>
          <torusGeometry args={[0.5, 0.11, 24, 96]} />
          <meshStandardMaterial color="#000000" emissive="#ff6ad5" emissiveIntensity={2.2} transparent opacity={0.85} />
        </mesh>
      </G>
      <Couronne n={16} R={0.5}>
        {() => <Tore R={0.26} r={0.03} s={32} m={M.cuivre()} />}
      </Couronne>
      <Cyl r={0.12} h={0.9} m={M.aluSombre()} />
      {[0, 1, 2, 3].map((k) => (
        <Cyl key={k} r={0.03} h={0.35} m={M.aluSombre()} position={[Math.cos(k * 1.57) * 0.5, -0.38, Math.sin(k * 1.57) * 0.5]} />
      ))}
    </G>
  );
}

/** DART : l'impacteur file vers Dimorphos, petite lune d'un astéroïde. */
function Dart() {
  return (
    <G>
      <Sphere r={0.45} s={32} m={M.peint("#6d6a66", 0.95)} position={[0.35, 0.45, -0.2]} scale={[1, 0.9, 1]} />
      <Sphere r={0.17} s={24} m={M.peint("#5a5753", 0.95)} position={[-0.25, 0.95, 0.2]} scale={[1.2, 0.85, 1]} />
      <G position={[-0.75, 1.35, 0.4]} rotation={[0.4, 0.6, -0.5]}>
        <Boite w={0.12} h={0.12} d={0.12} r={0.01} m={M.or()} />
        {[-1, 1].map((k) => (
          <Boite key={k} w={0.42} h={0.004} d={0.1} m={M.metal("#1a2a6c", 0.25)} position={[k * 0.28, 0, 0]} />
        ))}
        <Cyl r={0.05} r2={0.01} h={0.04} m={M.blanc()} position={[0, 0.08, 0]} />
      </G>
      <Tube points={[[-0.75, 1.35, 0.4], [-0.5, 1.15, 0.3], [-0.3, 0.98, 0.22]]} r={0.004} m={M.lumiere("#ffb300", 1.6)} />
    </G>
  );
}

/** Le chevalet de l'IA qui peint : une toile, un bras de pinceau. */
function ChevaletIa() {
  return (
    <G>
      {[-1, 1].map((k) => (
        <Cyl key={k} r={0.02} h={1.5} m={M.peint("#8d5a2b", 0.6)} position={[k * 0.35, 0.72, 0.1]} rotation={[0.12, 0, -k * 0.12]} />
      ))}
      <Cyl r={0.02} h={1.4} m={M.peint("#8d5a2b", 0.6)} position={[0, 0.66, -0.22]} rotation={[-0.3, 0, 0]} />
      <Boite w={0.85} h={0.03} d={0.08} m={M.peint("#8d5a2b", 0.6)} position={[0, 0.5, 0.15]} />
      <G position={[0, 0.98, 0.12]} rotation={[-0.12, 0, 0]}>
        <Boite w={0.8} h={0.62} d={0.03} m={M.blanc()} />
        {/* le tableau : un ciel et un soleil */}
        <Boite w={0.74} h={0.32} d={0.004} m={M.lumiere("#5c6bc0", 0.8)} position={[0, 0.14, 0.017]} />
        <Boite w={0.74} h={0.24} d={0.004} m={M.lumiere("#ff8a65", 0.8)} position={[0, -0.14, 0.017]} />
        <Cyl r={0.08} h={0.004} m={M.lumiere("#ffee58", 1.4)} rotation={[Math.PI / 2, 0, 0]} position={[0.15, 0.04, 0.02]} />
      </G>
    </G>
  );
}

/* ─────────── 2023 ─────────── */

/** Globules rouges : un en faucille (malade), les autres redevenus ronds (soignés). */
function Globules() {
  const disque = (k: string) => (
    <Tour
      key={k}
      profil={[[0, 0.02], [0.08, 0.035], [0.16, 0.05], [0.2, 0.02], [0.2, -0.02], [0.16, -0.05], [0.08, -0.035], [0, -0.02]]}
      s={40}
      m={M.peint("#c62828", 0.45)}
    />
  );
  return (
    <G>
      {[[0, 0.5, 0, 0.4], [0.45, 0.9, -0.2, 1.1], [-0.4, 0.95, 0.1, -0.5], [0.2, 1.3, 0.2, 0.8]].map(([x, y, z, r], i) => (
        <G key={i} position={[x, y, z]} rotation={[r, r * 0.6, 0]}>
          {disque(String(i))}
        </G>
      ))}
      <G position={[-0.45, 0.45, -0.1]} rotation={[0.3, 0.2, 0.4]}>
        <Tore R={0.18} r={0.04} arc={Math.PI} m={M.peint("#8e2424", 0.55)} />
      </G>
    </G>
  );
}

function VaccinR21() {
  return (
    <G>
      {[-0.22, 0, 0.22].map((x, i) => (
        <G key={x} position={[x, 0, i === 1 ? 0.12 : 0]}>
          <Tour profil={[[0, 0], [0.08, 0], [0.085, 0.02], [0.085, 0.32], [0.05, 0.36], [0.04, 0.38], [0, 0.38]]} m={M.verre()} />
          <Cyl r={0.075} h={0.18} m={M.peint("#fff8e1", 0.4)} position={[0, 0.1, 0]} />
          <Cyl r={0.05} h={0.06} m={M.peint("#ef6c00", 0.4)} position={[0, 0.41, 0]} />
        </G>
      ))}
      {/* le moustique, tenu à distance */}
      <G position={[0.25, 0.85, -0.1]} rotation={[0, 0.6, 0.2]}>
        <Cyl r={0.02} h={0.28} m={M.noir()} rotation={[0, 0, Math.PI / 2]} />
        <Sphere r={0.03} m={M.noir()} position={[0.16, 0.01, 0]} />
        <Cyl r={0.003} h={0.12} m={M.noir()} position={[0.25, -0.01, 0]} rotation={[0, 0, Math.PI / 2 + 0.2]} />
        {[-1, 1].map((k) => (
          <Boite key={k} w={0.18} h={0.003} d={0.06} r={0.002} m={M.verre()} position={[0.02, 0.03, k * 0.07]} rotation={[k * 0.3, 0, 0]} />
        ))}
        {[-1, 0, 1].map((k) =>
          [-1, 1].map((s) => (
            <Cyl key={`${k}${s}`} r={0.002} h={0.18} s={4} m={M.noir()} position={[k * 0.05, -0.06, s * 0.05]} rotation={[s * 0.6, 0, 0]} />
          )),
        )}
      </G>
    </G>
  );
}

/* ─────────── 2024 ─────────── */

/** Implant cérébral : le cerveau, la puce et ses fils, le curseur qui obéit. */
function Implant() {
  const curseur = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (curseur.current) curseur.current.position.x = 0.5 + Math.sin(clock.elapsedTime * 0.9) * 0.25;
  });
  return (
    <G>
      <G position={[-0.35, 0.75, 0]}>
        {/* deux hémisphères, le cervelet, le tronc */}
        {[-1, 1].map((k) => (
          <Sphere key={k} r={0.3} s={40} m={M.peint("#efb3ad", 0.6)} scale={[1.25, 0.9, 0.72]} position={[0, 0, k * 0.15]} />
        ))}
        <Sphere r={0.16} s={28} m={M.peint("#e59f99", 0.6)} scale={[1.2, 0.7, 1.4]} position={[-0.25, -0.2, 0]} />
        <Cyl r={0.06} h={0.25} m={M.peint("#e59f99", 0.6)} position={[-0.1, -0.33, 0]} rotation={[0, 0, 0.3]} />
        {/* la puce, posée sur le crâne */}
        <Cyl r={0.06} h={0.02} m={M.alu()} position={[0.05, 0.27, 0.15]} rotation={[0.25, 0, -0.1]} />
        <Sphere r={0.012} s={8} m={M.lumiere("#29b6f6", 2.5)} position={[0.05, 0.285, 0.16]} />
      </G>
      <Tube points={[[-0.3, 1.1, 0], [0, 1.3, 0], [0.3, 1.0, 0.05]]} r={0.005} m={M.lumiere("#29b6f6", 1.5)} />
      {/* l'écran */}
      <G position={[0.55, 0.75, 0.05]}>
        <Boite w={0.62} h={0.42} d={0.03} r={0.02} m={M.noir()} />
        <Boite w={0.56} h={0.36} d={0.004} r={0.01} m={M.lumiere("#e3f2fd", 0.9)} position={[0, 0, 0.017]} />
      </G>
      <group ref={curseur} position={[0.5, 0.78, 0.075]}>
        <Plaque contour={[[0, 0], [0, -0.07], [0.018, -0.052], [0.03, -0.08], [0.04, -0.075], [0.028, -0.048], [0.05, -0.048]]} ep={0.005} m={M.noir()} />
      </group>
      <Boite w={0.08} h={0.42} d={0.04} m={M.alu()} position={[0.55, 0.32, 0]} />
      <Boite w={0.36} h={0.03} d={0.22} r={0.01} m={M.alu()} position={[0.55, 0.11, 0]} />
    </G>
  );
}

export const MODELES_PASSE: Record<string, ComponentType> = {
  serveurs: Serveurs,
  bulles: Bulles,
  telephone: Telephone2007,
  liseuse: Liseuse,
  android: Android,
  lhc: Lhc,
  bitcoin: Bitcoin,
  voiture: Voiture,
  tablette: Tablette,
  reseau: Reseau,
  adn: Adn,
  higgs: Higgs,
  rosetta: Rosetta,
  ondes: Ondes,
  go: Go,
  transformer: Transformer,
  "trou-noir": TrouNoir,
  antenne: Antenne5g,
  quantique: Quantique,
  "flacon-arn": FlaconArn,
  proteine: Proteine,
  webb: Webb,
  ingenuity: Ingenuity,
  "chat-ia": ChatIa,
  tokamak: Tokamak,
  dart: Dart,
  "chevalet-ia": ChevaletIa,
  globules: Globules,
  "vaccin-r21": VaccinR21,
  implant: Implant,
};

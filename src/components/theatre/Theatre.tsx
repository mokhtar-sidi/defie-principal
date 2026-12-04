"use client";

/**
 * Le théâtre : UN seul canevas WebGL, une vitrine de studio photo fixée à droite de la frise.
 *
 * Rendu (pratiques du rendu produit temps réel) :
 *  - éclairage par environnement : studio de boîtes à lumière (softbox zénithale, bandes latérales, contre-jour),
 *    préfiltré une fois, local (aucun HDR téléchargé) ; c'est ce que reflètent métaux et verres ;
 *  - lumière principale à ombres douces (PCSS) reçues par un sol « attrape-ombre » + ombre de contact ;
 *  - occlusion ambiante en espace écran (N8AO), anticrénelage SMAA, vignettage léger de studio ;
 *  - tonalisation neutre Khronos : les couleurs des matériaux restent proches de leur teinte réelle ;
 *  - palier « léger » (pointeur grossier, petit écran, peu de cœurs) : sans N8AO ni PCSS, densité 1,25.
 * Mise en scène : recadrage de chaque modèle par sa boîte englobante ; entrée/sortie amorties ;
 * rotation lente de vitrine ; glisser pour tourner (pointeur fin seulement). Réduction des animations : immobile.
 */
import { ContactShadows, Environment, Lightformer, PresentationControls, SoftShadows } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from "react";
import * as THREE from "three";
import { useEnScene, type Ciel } from "./enScene";
import { modele } from "./registre";
import s from "./Theatre.module.css";

/** Fond de la vitrine selon le ciel : un ton plus profond que la page, comme un fond de studio. */
const STUDIO: Record<Ciel, string> = {
  passe: "#e6dac5",
  futur: "#d6e5ea",
  alerte: "#e6d4cf",
  guerre: "#140d0c",
  temps: "#dbd4ea",
  paix: "#ecdcc2",
};
/** Teinte de l'ombre au sol (une ombre prend la couleur de la lumière ambiante). */
const OMBRE: Record<Ciel, string> = {
  passe: "#3b2a17",
  futur: "#0d2a36",
  alerte: "#3a1512",
  guerre: "#000000",
  temps: "#2a2140",
  paix: "#3b2a17",
};
/** Intensité de l'environnement : la guerre éteint le studio, ne laissant qu'une lumière rasante. */
const AMBIANCE: Record<Ciel, number> = { passe: 0.85, futur: 0.9, alerte: 0.8, guerre: 0.42, temps: 0.85, paix: 0.85 };

const HAUTEUR = 1.5;
const LARGEUR = 2.1;

/** Studio de photographe, généré une fois (Environment frames=1) : boîtes à lumière = reflets réalistes. */
function Studio({ ciel }: { ciel: Ciel }) {
  const { scene } = useThree();
  const fond = useMemo(() => new THREE.Color(STUDIO.passe), []);
  const cible = useMemo(() => new THREE.Color(), []);
  useEffect(() => {
    scene.background = fond;
  }, [scene, fond]);
  useFrame((_, dtBrut) => {
    const dt = Math.min(dtBrut, 0.1);
    cible.set(STUDIO[ciel]);
    fond.lerp(cible, 1 - Math.exp(-3.5 * dt));
    scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity ?? 1, AMBIANCE[ciel], 3.5, dt);
  });
  return (
    <>
      <Environment resolution={256} frames={1}>
        {/* murs du studio : clairs, comme un fond de prise de vue ; c'est ce que reflètent les métaux */}
        <color attach="background" args={["#cfc9bf"]} />
        {/* softbox zénithale, large et douce */}
        <Lightformer form="rect" intensity={2.6} color="#fff8ee" position={[0, 5, 0.5]} rotation-x={Math.PI / 2} scale={[6, 4, 1]} />
        {/* bandes latérales : les longs reflets verticaux des objets photographiés */}
        <Lightformer form="rect" intensity={3.2} color="#ffffff" position={[-4, 1.6, 1]} rotation-y={Math.PI / 2} scale={[1.2, 5, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#f2f6ff" position={[4, 1.6, -0.5]} rotation-y={-Math.PI / 2} scale={[1.2, 5, 1]} />
        {/* contre-jour : détache la silhouette du fond */}
        <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[0, 2.5, -5]} scale={[6, 2, 1]} />
        {/* réflecteur au sol, chaud */}
        <Lightformer form="rect" intensity={0.5} color="#f3e3c8" position={[0, -2, 0]} rotation-x={-Math.PI / 2} scale={[8, 8, 1]} />
      </Environment>
      {/* contre-jour rouge pendant la guerre : découpe la silhouette des machines dans la nuit */}
      <directionalLight position={[-2.5, 2.2, -3]} intensity={ciel === "guerre" ? 3.2 : 0} color="#ff4a32" />
      <directionalLight
        position={[2.4, 4.2, 2.8]}
        intensity={ciel === "guerre" ? 1.6 : 2.4}
        color={ciel === "guerre" ? "#ff8a74" : "#fff4e6"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-camera-left={-1.8}
        shadow-camera-right={1.8}
        shadow-camera-top={1.8}
        shadow-camera-bottom={-1.8}
      />
    </>
  );
}

/** Pose le modèle sur le sol, centré, à une taille apparente constante. */
function Cadre({ Composant }: { Composant: ComponentType }) {
  const ref = useRef<THREE.Group>(null);
  const [pret, setPret] = useState(false);
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.scale.setScalar(1);
    g.position.set(0, 0, 0);
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g);
    if (box.isEmpty()) return;
    const t = box.getSize(new THREE.Vector3());
    const k = Math.min(HAUTEUR / Math.max(t.y, 1e-3), LARGEUR / Math.max(t.x, t.z, 1e-3));
    const c = box.getCenter(new THREE.Vector3());
    g.scale.setScalar(k);
    g.position.set(-c.x * k, -box.min.y * k, -c.z * k);
    setPret(true);
  }, [Composant]);
  return (
    <group ref={ref} visible={pret}>
      <Composant />
    </group>
  );
}

interface Entree {
  cle: number;
  id: string;
  sortie: boolean;
}

/** Une place sur le plateau : monte à l'entrée, descend et rétrécit à la sortie. */
function Place({ entree, reduit, onFini }: { entree: Entree; reduit: boolean; onFini: (cle: number) => void }) {
  const ref = useRef<THREE.Group>(null);
  const k = useRef(reduit ? 1 : 0);
  const Composant = useMemo(() => modele(entree.id), [entree.id]);
  useFrame((_, dtBrut) => {
    const g = ref.current;
    if (!g) return;
    const dt = Math.min(dtBrut, 0.1);
    const cible = entree.sortie ? 0 : 1;
    k.current = reduit ? cible : THREE.MathUtils.damp(k.current, cible, 7, dt);
    const v = k.current;
    g.scale.setScalar(0.82 + 0.18 * v);
    g.position.y = (v - 1) * 0.5;
    g.visible = v > 0.02;
    if (!reduit) g.rotation.y += dt * 0.18;
    if (entree.sortie && v < 0.02) onFini(entree.cle);
  });
  return (
    <group ref={ref} rotation={[0, -0.55, 0]}>
      <Suspense fallback={null}>
        <Cadre Composant={Composant} />
      </Suspense>
    </group>
  );
}

function Plateau({ reduit }: { reduit: boolean }) {
  const { modele: id } = useEnScene();
  const [places, setPlaces] = useState<Entree[]>([{ cle: 0, id, sortie: false }]);
  const compteur = useRef(1);
  useEffect(() => {
    setPlaces((p) => {
      if (p.some((e) => !e.sortie && e.id === id)) return p;
      return [...p.map((e) => ({ ...e, sortie: true })), { cle: compteur.current++, id, sortie: false }];
    });
  }, [id]);
  const fini = (cle: number) => setPlaces((p) => p.filter((e) => e.cle !== cle));
  return (
    <>
      {places.map((e) => (
        <Place key={e.cle} entree={e} reduit={reduit} onFini={fini} />
      ))}
    </>
  );
}

interface Env {
  reduit: boolean;
  fin: boolean;
  leger: boolean;
  actif: boolean;
}

export default function Theatre() {
  const { ciel } = useEnScene();
  const [env, setEnv] = useState<Env | null>(null);
  useEffect(() => {
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fin = window.matchMedia("(pointer: fine)").matches;
    const leger = !fin || window.innerWidth < 860 || (navigator.hardwareConcurrency ?? 8) <= 4;
    setEnv({ reduit, fin, leger, actif: !document.hidden });
    const vis = () => setEnv((e) => (e ? { ...e, actif: !document.hidden } : e));
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);
  if (!env) return null;

  return (
    <div className={s.theatre} aria-hidden="true">
      <Canvas
        shadows
        dpr={env.leger ? [1, 1.25] : [1, 1.75]}
        frameloop={env.actif ? "always" : "never"}
        camera={{ position: [0, 1.25, 4.6], fov: 30, near: 0.1, far: 40 }}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance", stencil: false }}
        onCreated={({ camera }) => camera.lookAt(0, 0.72, 0)}
      >
        {!env.leger && <SoftShadows size={20} samples={16} focus={0.5} />}
        <Studio ciel={ciel} />
        <PresentationControls enabled={env.fin} global={false} cursor snap speed={1.4} polar={[-0.15, 0.25]} azimuth={[-Math.PI, Math.PI]}>
          <Plateau reduit={env.reduit} />
        </PresentationControls>
        {/* sol attrape-ombre : reçoit l'ombre douce de la lumière principale, invisible ailleurs */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 12]} />
          <shadowMaterial transparent opacity={ciel === "guerre" ? 0.5 : 0.18} />
        </mesh>
        <ContactShadows position={[0, 0.002, 0]} scale={5} blur={2.2} far={1.6} opacity={ciel === "guerre" ? 0.75 : 0.5} resolution={512} color={OMBRE[ciel]} />
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <N8AO enabled={!env.leger} quality="performance" halfRes aoRadius={0.45} distanceFalloff={0.6} intensity={2.2} color="#20160c" />
          <SMAA />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <Vignette offset={0.32} darkness={ciel === "guerre" ? 0.55 : 0.28} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}

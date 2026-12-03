"use client";

/**
 * Étape 3 : la maquette de la centrale solaire de 2013 (modèle du registre) sur un socle de galerie,
 * dans une petite scène sombre : projecteur chaud, faisceau, poussière, OrbitControls bornés (pas de déplacement latéral).
 * Les commandes (tourner, zoomer, réinitialiser) vivent dans le DOM et pilotent la caméra via `apiRef`.
 * Importé dynamiquement (ssr:false) depuis Panel : le poids de three n'est chargé qu'à la première visite de l'étape.
 */
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { getExhibit } from "@/components/exhibits/registry";
import { Dust } from "@/components/three/Dust";
import { GalleryEnvironment } from "@/components/three/GalleryEnvironment";
import { GalleryFloor } from "@/components/three/GalleryFloor";
import { Plinth } from "@/components/three/Plinth";
import SceneCanvas from "@/components/three/SceneCanvas";
import { SpotCone } from "@/components/three/SpotCone";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { useQuality } from "@/lib/quality";
import styles from "./Panel.module.css";
import { SLUG_CENTRALE, type VueApi } from "./vue";

interface Props {
  apiRef: MutableRefObject<VueApi | null>;
  onReady?: () => void;
}

const HAUTEUR_SOCLE = 0.8;
const VISEE: [number, number, number] = [0, HAUTEUR_SOCLE + 0.1, 0];
const HOME = { az: 0.56, pol: Math.PI / 2 - 0.4, dist: 1.95 };
const INTRO = { az: HOME.az + 0.55, pol: HOME.pol - 0.12, dist: HOME.dist * 1.45 };
const BORNES = { minDist: HOME.dist * 0.55, maxDist: HOME.dist * 1.55, minPolar: 0.7, maxPolar: 1.5 };

function position(az: number, pol: number, dist: number): [number, number, number] {
  const s = new THREE.Spherical(dist, pol, az);
  const v = new THREE.Vector3().setFromSpherical(s);
  return [VISEE[0] + v.x, VISEE[1] + v.y, VISEE[2] + v.z];
}

type Cible = { az: number; pol: number; dist: number };
interface ControlesMinimaux {
  update: () => void;
  addEventListener: (type: string, fn: () => void) => void;
  removeEventListener: (type: string, fn: () => void) => void;
}

/** Fait glisser la caméra vers un objectif (vol d'arrivée, boutons DOM) ; saute directement si on réduit les animations. */
function Realisateur({ apiRef, reduit }: { apiRef: MutableRefObject<VueApi | null>; reduit: boolean }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as ControlesMinimaux | null;
  const but = useRef<Cible | null>(null);
  const cible = useMemo(() => new THREE.Vector3(...VISEE), []);
  const outils = useMemo(() => ({ s: new THREE.Spherical(), v: new THREE.Vector3() }), []);

  const lire = (): Cible => {
    outils.v.copy(camera.position).sub(cible);
    outils.s.setFromVector3(outils.v);
    return { az: outils.s.theta, pol: outils.s.phi, dist: outils.s.radius };
  };
  const ecrire = (c: Cible) => {
    outils.s.set(c.dist, c.pol, c.az);
    camera.position.setFromSpherical(outils.s).add(cible);
    camera.lookAt(cible);
    controls?.update();
  };
  const viser = (c: Cible) => {
    const borne = { ...c, dist: THREE.MathUtils.clamp(c.dist, BORNES.minDist, BORNES.maxDist), pol: THREE.MathUtils.clamp(c.pol, BORNES.minPolar, BORNES.maxPolar) };
    if (reduit) {
      ecrire(borne);
      but.current = null;
    } else but.current = borne;
  };
  const viserRef = useRef(viser);
  useEffect(() => {
    viserRef.current = viser;
  });

  useEffect(() => {
    apiRef.current = {
      rotate: (deg) => {
        const c = lire();
        viserRef.current({ ...c, az: c.az + THREE.MathUtils.degToRad(deg) });
      },
      zoom: (f) => {
        const c = lire();
        viserRef.current({ ...c, dist: c.dist * f });
      },
      reset: () => {
        const c = lire();
        // retour par le chemin le plus court, même après plusieurs tours
        const tours = Math.round((c.az - HOME.az) / (2 * Math.PI));
        viserRef.current({ az: HOME.az + 2 * Math.PI * tours, pol: HOME.pol, dist: HOME.dist });
      },
    };
    return () => {
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiRef, camera]);

  // arrivée : la caméra part de plus loin et se pose sur la vue de référence
  useEffect(() => {
    if (!reduit) viserRef.current({ ...HOME });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // le visiteur prend la main : on abandonne le mouvement programmé
  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      but.current = null;
    };
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls]);

  useFrame((_, dt) => {
    const g = but.current;
    if (!g) return;
    const c = lire();
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 5);
    const suivant = {
      az: c.az + (g.az - c.az) * k,
      pol: c.pol + (g.pol - c.pol) * k,
      dist: c.dist + (g.dist - c.dist) * k,
    };
    ecrire(suivant);
    if (Math.abs(g.az - suivant.az) < 0.002 && Math.abs(g.pol - suivant.pol) < 0.002 && Math.abs(g.dist - suivant.dist) < 0.003) {
      ecrire(g);
      but.current = null;
    }
  });

  return null;
}

function Poster() {
  return <PieceThumb slug={SLUG_CENTRALE} className={styles.poster} />;
}

export default function CentraleScene({ apiRef, onReady }: Props) {
  const { tier, reducedMotion } = useQuality();
  const exposition = getExhibit(SLUG_CENTRALE);
  const Maquette = exposition?.Component;
  const rayon = Math.max(0.6, (exposition?.radius ?? 0.5) * 1.22);
  const cibleLumiere = useMemo(() => new THREE.Object3D(), []);
  const depart = position(...(reducedMotion ? ([HOME.az, HOME.pol, HOME.dist] as const) : ([INTRO.az, INTRO.pol, INTRO.dist] as const)));

  return (
    <SceneCanvas
      poster={<Poster />}
      className={styles.scene}
      label="Maquette en 3D de la centrale solaire Cheikh Zayed, que l’on peut faire tourner"
      shadows
      camera={{ position: depart, fov: 30, near: 0.05, far: 80 }}
      onReady={onReady}
    >
      <color attach="background" args={["#0b0b0f"]} />
      <fog attach="fog" args={["#0b0b0f", 5, 15]} />
      <GalleryEnvironment />
      <ambientLight intensity={0.12} />
      <primitive object={cibleLumiere} position={[0, HAUTEUR_SOCLE, 0]} />
      <spotLight position={[0.7, HAUTEUR_SOCLE + 3.3, 1.5]} angle={0.32} penumbra={0.9} intensity={85} castShadow color="#ffe2b0" target={cibleLumiere} shadow-mapSize={[1024, 1024]} />
      <SpotCone position={[0.7, HAUTEUR_SOCLE + 3.3, 1.5]} height={3.2} radius={0.6} rotation={[0.42, 0, -0.2]} opacity={0.3} />
      {Maquette && (
        <Plinth radius={rayon} height={HAUTEUR_SOCLE} plate={false}>
          <Maquette />
        </Plinth>
      )}
      <GalleryFloor />
      <Dust count={tier === "low" ? 50 : 110} size={[3.5, 2.6, 3.5]} position={[0, HAUTEUR_SOCLE + 0.8, 0]} speed={reducedMotion ? 0 : 1} />
      <ContactShadows position={[0, HAUTEUR_SOCLE + 0.002, 0]} opacity={0.5} blur={2.2} far={0.8} scale={2.4} frames={1} />
      <Realisateur apiRef={apiRef} reduit={reducedMotion} />
      <OrbitControls
        makeDefault
        target={VISEE}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minDistance={BORNES.minDist}
        maxDistance={BORNES.maxDist}
        minPolarAngle={BORNES.minPolar}
        maxPolarAngle={BORNES.maxPolar}
        rotateSpeed={0.7}
        zoomSpeed={0.6}
      />
    </SceneCanvas>
  );
}

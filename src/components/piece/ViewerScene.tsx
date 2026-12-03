"use client";

/**
 * Scène 3D de la fiche d'une pièce : le modèle du registre posé sur un socle rond, sous un projecteur chaud,
 * avec sol de galerie, poussière dans le faisceau et ombre de contact.
 * La caméra (OrbitControls bornés, sans déplacement latéral) est cadrée d'après ExhibitMeta.height / radius.
 * Les commandes (boutons, clavier) vivent dans le DOM (GenericViewer) et pilotent la scène via `apiRef`.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type MutableRefObject, type ReactNode } from "react";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Dust } from "@/components/three/Dust";
import { GalleryEnvironment } from "@/components/three/GalleryEnvironment";
import { GalleryFloor } from "@/components/three/GalleryFloor";
import { COLORS } from "@/components/three/palette";
import { SpotCone } from "@/components/three/SpotCone";
import type { ExhibitMeta } from "@/components/exhibits/types";

type Controls = ComponentRef<typeof OrbitControls>;

/** Commandes exposées au DOM. Angles en degrés. */
export interface ViewerApi {
  /** Fait tourner l'objet : positif = vers la droite. */
  turn: (deg: number) => void;
  /** Change la hauteur de vue : positif = vue plus haute. */
  tilt: (deg: number) => void;
  /** Rapproche (> 1) ou éloigne (< 1). */
  zoom: (factor: number) => void;
  /** Revient à la vue d'origine (saut si « réduire les animations »). */
  reset: () => void;
  /** Autorise le zoom à la molette (Ctrl/⌘ + molette) : sans cela, la molette fait défiler la page. */
  allowWheelZoom: (on: boolean) => void;
}

interface ViewerSceneProps {
  meta: ExhibitMeta;
  apiRef: MutableRefObject<ViewerApi | null>;
  autoRotate: boolean;
  /**
   * Reliefs plats (pictogrammes) : la « rotation automatique » est un lent balancement, pour garder le dessin de face.
   * Par défaut : vrai pour un relief générique (`meta.generic`), faux pour un modèle sur mesure (qui tourne).
   */
  sway?: boolean;
  reducedMotion: boolean;
  tier: "high" | "low";
  /** Appelé au premier geste de l'utilisateur (masque l'aide). */
  onInteract: () => void;
}

export const VIEWER_FOV = 32;
const PLINTH_H = 0.8;
const MIN_POLAR = Math.PI * 0.12;
const MAX_POLAR = Math.PI * 0.47;
/** Les commandes occupent le bas du cadre : on remonte l'objet d'autant (px). */
const LIFT_PX = 30;
const BG = "#0b0b0f";
/** Balancement des reliefs autour de la vue d'origine (≈ de −20 ° à +48 ° de la face) : amplitude (rad) et période (s). Vitesse de pointe ≈ 7 °/s. */
const SWAY_AMP = THREE.MathUtils.degToRad(34);
const SWAY_PERIOD = 26;

/* ── Projecteur : position fixe, faisceau orienté vers le dessus du socle ── */
const SPOT_POS: [number, number, number] = [0.7, PLINTH_H + 3.5, 1.5];
const SPOT_AIM = new THREE.Vector3(0, PLINTH_H, 0);
const SPOT_DIR = SPOT_AIM.clone().sub(new THREE.Vector3(...SPOT_POS));
const CONE_HEIGHT = SPOT_DIR.length();
const CONE_ROT: [number, number, number] = (() => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), SPOT_DIR.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
})();

interface Home {
  target: THREE.Vector3;
  theta: number;
  phi: number;
  radius: number;
  minDistance: number;
  maxDistance: number;
}

/** Rayon du socle d'après l'emprise de l'objet. */
const plinthRadiusFor = (meta: ExhibitMeta) => Math.min(0.9, Math.max(0.17, meta.radius * 1.18));

/**
 * Cadrage d'origine : on cadre la plus grande des deux sphères (objet, dessus du socle),
 * contrainte par la plus petite des deux ouvertures de la caméra. Un tout petit objet (flacon, puce…) ne doit pas
 * être noyé dans son socle : l'influence du socle est plafonnée à ~2 fois celle de l'objet.
 */
function computeHome(meta: ExhibitMeta, aspect: number, heightPx: number): Home {
  const { height, radius } = meta;
  const objet = Math.hypot(radius, height / 2);
  const bound = Math.max(objet, Math.min(plinthRadiusFor(meta) * 0.95, objet * 2.1));
  const vHalf = THREE.MathUtils.degToRad(VIEWER_FOV / 2);
  const hHalf = Math.atan(Math.tan(vHalf) * Math.max(0.35, aspect));
  const dist = Math.max(bound / Math.sin(vHalf), bound / Math.sin(hHalf)) * 1.4;
  // Objet plat (relief, tablette, écran) : on le regarde de plus haut ; objet haut : vue plus rasante.
  const flat = THREE.MathUtils.clamp(height / (2 * radius), 0, 1);
  const elevation = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(38, 19, flat));
  const worldPerPx = (2 * dist * Math.tan(vHalf)) / Math.max(heightPx, 1);
  const lift = (LIFT_PX * worldPerPx) / Math.cos(elevation);
  return {
    target: new THREE.Vector3(0, PLINTH_H + height / 2 - lift, 0),
    // Un relief plat se lit de face (à peine de trois quarts) ; un objet en volume se découvre de trois quarts
    theta: THREE.MathUtils.degToRad(meta.generic ? 14 : 28),
    phi: Math.PI / 2 - elevation,
    radius: dist,
    minDistance: dist * 0.55,
    maxDistance: dist * 1.7,
  };
}

/**
 * Socle de musée : pierre sombre, liseré et pied de laiton. Même aspect que components/three/Plinth, mais le dessus
 * du liseré est 4 mm SOUS celui de la pierre : deux faces au même niveau « se battent » (z-fighting) et zèbrent le socle.
 */
function ViewerPlinth({ radius, height, children }: { radius: number; height: number; children?: ReactNode }) {
  const brass = <meshStandardMaterial color={COLORS.brass300} roughness={0.26} metalness={1} envMapIntensity={1.6} />;
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.04, height, 64]} />
        <meshStandardMaterial color="#262632" roughness={0.3} metalness={0.3} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[0, height - 0.016, 0]}>
        <cylinderGeometry args={[radius * 1.015, radius * 1.015, 0.024, 64]} />
        {brass}
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[radius * 1.06, radius * 1.06, 0.04, 64]} />
        {brass}
      </mesh>
      <group position={[0, height, 0]}>{children}</group>
    </group>
  );
}

const wrapPi = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const rad = THREE.MathUtils.degToRad;

interface Goal {
  theta: number;
  phi: number;
  radius: number;
}

export default function ViewerScene({ meta, apiRef, autoRotate, sway: swayProp, reducedMotion, tier, onInteract }: ViewerSceneProps) {
  const { Component, height, radius } = meta;
  const sway = swayProp ?? meta.generic === true;
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);

  const controlsRef = useRef<Controls>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const dustRef = useRef<THREE.Group>(null);
  const goal = useRef<Goal | null>(null);
  const moved = useRef(false);
  const prevHome = useRef<Home | null>(null);
  const ramp = useRef({ t: 0, done: false });
  const scrollT = useRef(0);
  const swayRef = useRef({ on: false, t: 0, from: 0 });
  const swaying = sway && autoRotate && !reducedMotion;

  // Objets réutilisés (jamais d'allocation dans useFrame)
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const sph = useMemo(() => new THREE.Spherical(), []);

  const home = useMemo(() => computeHome(meta, size.width / size.height, size.height), [meta, size.width, size.height]);

  const plinthR = plinthRadiusFor(meta);
  const spotIntensity = tier === "high" ? 95 : 80;

  /** Place la caméra sur la sphère autour de la cible. */
  const place = useCallback(
    (theta: number, phi: number, dist: number) => {
      const c = controlsRef.current;
      if (!c) return;
      sph.set(dist, phi, theta);
      tmp.setFromSpherical(sph).add(c.target);
      camera.position.copy(tmp);
      camera.lookAt(c.target);
      c.update();
    },
    [camera, sph, tmp],
  );

  const read = useCallback((): Goal | null => {
    const c = controlsRef.current;
    if (!c) return null;
    tmp.copy(camera.position).sub(c.target);
    sph.setFromVector3(tmp);
    return { theta: sph.theta, phi: sph.phi, radius: sph.radius };
  }, [camera, sph, tmp]);

  // Cadrage initial (et à chaque redimensionnement : on garde les angles choisis par le visiteur)
  useLayoutEffect(() => {
    const c = controlsRef.current;
    if (!c) return;
    c.target.copy(home.target);
    const prev = prevHome.current;
    prevHome.current = home;
    if (!moved.current || !prev) {
      place(home.theta, home.phi, home.radius);
      return;
    }
    const cur = read();
    if (cur) place(cur.theta, cur.phi, THREE.MathUtils.clamp(cur.radius * (home.radius / prev.radius), home.minDistance, home.maxDistance));
  }, [home, place, read]);

  const handleStart = useCallback(() => {
    goal.current = null;
    moved.current = true;
    onInteract();
  }, [onInteract]);

  // Commandes pour le DOM
  useEffect(() => {
    const go = (g: Goal) => {
      g.phi = THREE.MathUtils.clamp(g.phi, MIN_POLAR, MAX_POLAR);
      g.radius = THREE.MathUtils.clamp(g.radius, home.minDistance, home.maxDistance);
      if (reducedMotion) {
        goal.current = null;
        place(g.theta, g.phi, g.radius);
      } else {
        goal.current = g;
      }
    };
    const base = () => goal.current ?? read();
    apiRef.current = {
      turn: (deg) => {
        const b = base();
        if (!b) return;
        moved.current = true;
        onInteract();
        go({ ...b, theta: b.theta - rad(deg) });
      },
      tilt: (deg) => {
        const b = base();
        if (!b) return;
        moved.current = true;
        onInteract();
        go({ ...b, phi: b.phi - rad(deg) });
      },
      zoom: (factor) => {
        const b = base();
        if (!b) return;
        moved.current = true;
        onInteract();
        go({ ...b, radius: b.radius / factor });
      },
      reset: () => {
        const cur = read();
        if (!cur) return;
        moved.current = false;
        go({ theta: cur.theta + wrapPi(home.theta - cur.theta), phi: home.phi, radius: home.radius });
      },
      allowWheelZoom: (on) => {
        const c = controlsRef.current;
        if (c) c.enableZoom = on;
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, home, onInteract, place, read, reducedMotion]);

  // Zoom : au doigt (pincement) sur écran tactile ; à la souris, seulement Ctrl/⌘ + molette (voir GenericViewer)
  useEffect(() => {
    const c = controlsRef.current;
    if (c) c.enableZoom = window.matchMedia("(pointer: coarse)").matches;
  }, []);

  // OrbitControls impose touch-action: none ; on rétablit le défilement vertical au doigt (la rotation reste horizontale).
  useEffect(() => {
    const el = gl.domElement;
    el.style.touchAction = "pan-y";
    return () => {
      el.style.touchAction = "";
    };
  }, [gl]);

  // Défilement de la page → léger parallaxe de la poussière (le fond bouge, l'objet reste stable)
  useEffect(() => {
    if (reducedMotion) {
      scrollT.current = 0;
      return;
    }
    const onScroll = () => {
      scrollT.current = THREE.MathUtils.clamp(window.scrollY / 700, 0, 1);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reducedMotion]);

  // Le projecteur doit viser le dessus du socle (la cible d'une lumière hors graphe n'est pas mise à jour seule),
  // et son ombre doit être propre : biais et plans de coupe réglés ici (évite le moiré sur le dessus du socle).
  useLayoutEffect(() => {
    const l = spotRef.current;
    if (!l) return;
    l.target.position.copy(SPOT_AIM);
    l.target.updateMatrixWorld();
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0012;
    l.shadow.normalBias = 0.04;
    l.shadow.radius = 4;
    l.shadow.camera.near = 2;
    l.shadow.camera.far = 6.5;
    l.shadow.camera.updateProjectionMatrix();
  }, [tier]);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);

    // Le projecteur s'allume doucement (instantané si « réduire les animations »)
    const r = ramp.current;
    const spot = spotRef.current;
    if (spot && !r.done) {
      r.t += d;
      const k = reducedMotion ? 1 : THREE.MathUtils.clamp((r.t - 0.35) / 1.4, 0, 1);
      spot.intensity = spotIntensity * (1 - Math.pow(1 - k, 3));
      if (k >= 1) r.done = true;
    }

    // Déplacement amorti de la caméra (boutons, clavier, réinitialisation)
    const g = goal.current;
    const c = controlsRef.current;
    if (g && c) {
      tmp.copy(camera.position).sub(c.target);
      sph.setFromVector3(tmp);
      const dTheta = wrapPi(g.theta - sph.theta);
      const dPhi = g.phi - sph.phi;
      const dR = g.radius - sph.radius;
      if (Math.abs(dTheta) < 0.0015 && Math.abs(dPhi) < 0.0015 && Math.abs(dR) < 0.0005) {
        goal.current = null;
        place(g.theta, g.phi, g.radius);
      } else {
        const k = 1 - Math.exp(-d * 7);
        place(sph.theta + dTheta * k, sph.phi + dPhi * k, sph.radius + dR * k);
      }
    }

    // Balancement lent des reliefs plats (la caméra part de l'angle courant, démarre en douceur)
    const sw = swayRef.current;
    if (swaying && c && !g) {
      tmp.copy(camera.position).sub(c.target);
      sph.setFromVector3(tmp);
      if (!sw.on) {
        sw.on = true;
        sw.t = 0;
        sw.from = sph.theta;
      }
      sw.t += d;
      const k = Math.min(1, sw.t / 2.5);
      const amp = SWAY_AMP * k * k * (3 - 2 * k);
      place(sw.from + amp * Math.sin((sw.t / SWAY_PERIOD) * Math.PI * 2), sph.phi, sph.radius);
    } else if (!swaying) {
      sw.on = false;
    }

    // Parallaxe douce du fond
    const dust = dustRef.current;
    if (dust) {
      const t = scrollT.current;
      dust.position.y = -t * 0.35;
      dust.rotation.y = t * 0.4;
    }
  });

  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, home.radius * 1.15, home.radius * 5 + 3]} />
      <GalleryEnvironment />
      <ambientLight intensity={0.1} />
      <spotLight
        ref={spotRef}
        position={SPOT_POS}
        angle={0.34}
        penumbra={0.95}
        intensity={reducedMotion ? spotIntensity : 0}
        color="#ffe2b0"
        castShadow={tier === "high"}
      />
      <SpotCone position={SPOT_POS} rotation={CONE_ROT} height={CONE_HEIGHT * 1.02} radius={Math.max(0.5, plinthR * 1.2)} opacity={0.3} />

      <ViewerPlinth radius={plinthR} height={PLINTH_H}>
        <Component />
      </ViewerPlinth>
      <GalleryFloor />

      <group ref={dustRef}>
        <Dust count={tier === "high" ? 140 : 60} size={[4, 3, 4]} position={[0, PLINTH_H + 1.1, 0]} grain={0.01} speed={reducedMotion ? 0 : 1} />
      </group>

      <ContactShadows
        position={[0, PLINTH_H + 0.001, 0]}
        opacity={0.6}
        blur={height < 0.15 ? 1.4 : 2.2}
        far={Math.max(0.4, height * 2)}
        scale={Math.max(0.45, radius * 4.2)}
        resolution={512}
        frames={1}
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping={!reducedMotion}
        dampingFactor={0.09}
        rotateSpeed={0.75}
        zoomSpeed={0.7}
        minDistance={home.minDistance}
        maxDistance={home.maxDistance}
        minPolarAngle={MIN_POLAR}
        maxPolarAngle={MAX_POLAR}
        autoRotate={autoRotate && !sway && !reducedMotion}
        autoRotateSpeed={0.9}
        onStart={handleStart}
      />
    </>
  );
}

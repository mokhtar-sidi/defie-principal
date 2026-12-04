"use client";

/**
 * Le ciel et la lumière : la lumière raconte les époques.
 *  - ciel physique (Sky de three.js : diffusion de Rayleigh et de Mie), soleil placé d'après le monde de l'année ;
 *  - perspective aérienne : brume exponentielle dont la couleur suit l'horizon (dorée à l'aube, bleutée le jour,
 *    noire la nuit) : c'est elle qui donne la profondeur d'une vue d'avion ;
 *  - soleil directionnel à ombres, dont la zone d'ombre suit l'avion ; lune froide la nuit ;
 *  - carte d'environnement régénérée depuis le ciel quand le soleil a bougé de plus d'un degré (réflexions justes) ;
 *  - étoiles la nuit.
 * Les valeurs suivent le monde avec un amortissement : aucune coupure d'une année à l'autre.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import type { Monde } from "../monde";

const RAD = Math.PI / 180;

/** Couleur d'horizon (brume) d'après la hauteur du soleil : mesure à l'œil sur des photographies aériennes. */
function couleurHorizon(soleil: number, trouble: number, out: THREE.Color) {
  const jour = new THREE.Color("#c6d3dc").lerp(new THREE.Color("#d8d2c6"), Math.min(1, (trouble - 2) / 5));
  const aube = new THREE.Color("#e8b38a");
  const nuit = new THREE.Color("#0b0e16");
  if (soleil > 12) return out.copy(jour);
  if (soleil > 0) return out.copy(aube).lerp(jour, soleil / 12);
  return out.copy(aube).lerp(nuit, Math.min(1, -soleil / 6));
}

export function Ciel({ monde, cible }: { monde: { current: Monde }; cible: { current: THREE.Vector3 } }) {
  const { scene, gl } = useThree();
  const ciel = useMemo(() => {
    const s = new Sky();
    s.scale.setScalar(4000); // dans la portée de la caméra (4,5 km) ; le ciel ne dépend que de la direction
    return s;
  }, []);
  const soleil = useRef<THREE.DirectionalLight>(null);
  const lune = useRef<THREE.DirectionalLight>(null);
  const etat = useRef({ el: 30, az: 40, trouble: 4 });
  const dir = useMemo(() => new THREE.Vector3(), []);
  const brume = useMemo(() => new THREE.FogExp2("#c6d3dc", 0.00028), []);
  const horizon = useMemo(() => new THREE.Color(), []);

  /* environnement : préfiltré depuis une scène qui ne contient que le ciel */
  const envScene = useMemo(() => {
    const sc = new THREE.Scene();
    const copie = new Sky();
    copie.scale.setScalar(1000);
    sc.add(copie);
    return { sc, copie };
  }, []);
  const pmrem = useMemo(() => new THREE.PMREMGenerator(gl), [gl]);
  const dernier = useRef<{ el: number; tex: THREE.WebGLRenderTarget | null }>({ el: 999, tex: null });

  useEffect(() => {
    scene.fog = brume;
    return () => {
      scene.fog = null;
      dernier.current.tex?.dispose();
      pmrem.dispose();
    };
  }, [scene, brume, pmrem]);

  /* étoiles */
  const etoiles = useMemo(() => {
    const n = 2500;
    const p = new Float32Array(n * 3);
    let g = 7;
    const r = () => ((g = (g * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2;
      const ph = Math.acos(r() * 0.95);
      p.set([Math.sin(ph) * Math.cos(th) * 3800, Math.cos(ph) * 3800, Math.sin(ph) * Math.sin(th) * 3800], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const mat = new THREE.PointsMaterial({ color: "#ffffff", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
    return new THREE.Points(geo, mat);
  }, []);

  useFrame((_, dtBrut) => {
    const dt = Math.min(dtBrut, 0.5);
    const m = monde.current;
    const e = etat.current;
    const k = 1 - Math.exp(-dt / 0.9);
    e.el += (m.soleil - e.el) * k;
    e.az += (m.azimut - e.az) * k;
    e.trouble += (m.trouble - e.trouble) * k;

    // soleil : azimut compté depuis l'avant (−Z), vers la droite (+X)
    const el = e.el * RAD;
    const az = e.az * RAD;
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    for (const s of [ciel, envScene.copie]) {
      const u = s.material.uniforms;
      u.sunPosition.value.copy(dir);
      u.turbidity.value = e.trouble;
      u.rayleigh.value = 1.2 + 1.4 * Math.max(0, 1 - e.el / 20);
      u.mieCoefficient.value = 0.004;
      u.mieDirectionalG.value = 0.85;
    }

    // brume = horizon
    couleurHorizon(e.el, e.trouble, horizon);
    brume.color.copy(horizon);
    brume.density = 0.00008 + 0.00002 * (e.trouble - 2) + (e.el < 0 ? 0.00008 : 0);

    // lumière directe : chaude et faible au ras de l'horizon, blanche en plein jour, éteinte la nuit
    const jour = THREE.MathUtils.smoothstep(e.el, -4, 10);
    if (soleil.current) {
      const L = soleil.current;
      L.intensity = 4.2 * jour;
      L.color.setHSL(0.09, 0.75 * (1 - Math.min(1, e.el / 40)), 0.6 + 0.35 * Math.min(1, e.el / 40));
      L.position.copy(cible.current).addScaledVector(dir, 600);
      L.target.position.copy(cible.current);
      L.target.updateMatrixWorld();
    }
    if (lune.current) {
      lune.current.intensity = 0.35 * (1 - jour);
      lune.current.position.copy(cible.current).add(new THREE.Vector3(-300, 500, 200));
      lune.current.target.position.copy(cible.current);
      lune.current.target.updateMatrixWorld();
    }
    (etoiles.material as THREE.PointsMaterial).opacity = Math.max(0, Math.min(1, -e.el / 8));
    etoiles.position.copy(cible.current);
    ciel.position.copy(cible.current);

    // exposition : la nuit, l'œil s'adapte (sans transformer la nuit en jour)
    gl.toneMappingExposure = THREE.MathUtils.lerp(1.15, 0.6, jour);

    // environnement : régénéré quand le soleil a bougé de plus d'un degré
    if (Math.abs(e.el - dernier.current.el) > 1) {
      dernier.current.tex?.dispose();
      dernier.current.tex = pmrem.fromScene(envScene.sc, 0, 0.1, 2000);
      scene.environment = dernier.current.tex.texture;
      scene.environmentIntensity = 0.18 + 0.32 * jour;
      dernier.current.el = e.el;
    }
  });

  return (
    <>
      <primitive object={ciel} />
      <primitive object={etoiles} />
      <directionalLight
        ref={soleil}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
        shadow-camera-near={50}
        shadow-camera-far={1800}
        shadow-camera-left={-420}
        shadow-camera-right={420}
        shadow-camera-top={420}
        shadow-camera-bottom={-420}
      />
      <directionalLight ref={lune} color="#8ea6d8" />
      <hemisphereLight args={["#9fb6d6", "#3a3226", 0.12]} />
    </>
  );
}

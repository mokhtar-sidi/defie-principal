"use client";

/**
 * La scène : ciel, sol, ville, habitants, portiques, repères, et la voiture du récit avec sa caméra.
 *
 * Mouvement (méthode de la traversée d'Aman) :
 *  - la progression suit le défilement par un amortissement critique indexé sur le temps (τ = 0,16 s) :
 *    aucun saut, même à la molette crantée, même ressenti à 60 et à 120 Hz ; pas de temps plafonné à 0,5 s ;
 *  - la voiture roule sur sa voie de l'autoroute, suit les virages ; devenue volante (2037), elle s'élève ;
 *  - caméra de poursuite posée par un ressort critique (sous-pas de 1/120 s), derrière et un peu au-dessus :
 *    on voit la route devant, les portiques qui arrivent, la ville qui défile. Plus large en portrait.
 * Les lumières de la voiture sont toujours présentes (seule l'intensité varie) : ajouter une lumière en cours
 * de route ferait recompiler tous les matériaux (pause mesurée de 490 ms).
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { PAS, mondeEn, type Etape, type Monde } from "../monde";
import { cheminX, reliefSol, textureMonde } from "../trajet";
import { Ciel } from "./Ciel";
import { Foule } from "./Foule";
import { Portiques } from "./Portiques";
import { Reperes } from "./Reperes";
import { Sol } from "./Sol";
import { Ville } from "./Ville";
import { Voiture, modeleDeAnnee } from "./Voiture";

export interface Pilotage {
  /** Progression demandée par le défilement, en étapes (réel ; −1 avant le départ). */
  cible: number;
  /** Mouvements réduits : la progression suit sans amortissement, rien ne tangue. */
  reduit: boolean;
}

/** Voie de la voiture du récit (m, à gauche de l'axe, sens −Z). */
const VOIE = -5;
/** Altitude de la voiture volante au-dessus de la route (m). */
const VOL = 14;

export default function Scene({ etapes, pilotage, onEtape }: { etapes: Etape[]; pilotage: { current: Pilotage }; onEtape: (i: number) => void }) {
  const { camera, size, gl, scene } = useThree();
  // tous les shaders compilés en arrière-plan dès le chargement : aucune pause au premier affichage d'un objet
  useEffect(() => {
    void gl.compileAsync(scene, camera);
  }, [gl, scene, camera]);

  const { tex: monde } = useMemo(() => textureMonde(etapes), [etapes]);
  const nuit = useMemo(() => ({ value: 0 }), []);
  const ruine = useMemo(() => ({ value: 0 }), []);
  const mondeCourant = useRef<Monde>(mondeEn(etapes, 0));
  const cibleOmbre = useRef(new THREE.Vector3());
  const posCam = useRef(new THREE.Vector3());
  const voiture = useRef<THREE.Group>(null);
  const phares = useRef<THREE.SpotLight>(null);
  const propulseurs = useRef<THREE.PointLight>(null);
  const [indice, setIndice] = useState(0);

  const etat = useRef({ s: pilotage.current.cible, t: 0, cam: new THREE.Vector3(), vit: new THREE.Vector3(), init: false, haut: 0, vitesse: 0, zPrec: 0 });
  const tmp = useMemo(
    () => ({ p: new THREE.Vector3(), d: new THREE.Vector3(), droite: new THREE.Vector3(), voulu: new THREE.Vector3(), vise: new THREE.Vector3(), e: new THREE.Euler(0, 0, 0, "YXZ") }),
    [],
  );
  const cibleSpot = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, dtBrut) => {
    const dt = Math.min(0.5, dtBrut);
    const e = etat.current;
    const P = pilotage.current;
    e.t += dt;
    e.s = P.reduit ? P.cible : e.s + (P.cible - e.s) * (1 - Math.exp(-dt / 0.16));
    const s = Math.max(-0.6, Math.min(etapes.length - 1, e.s));

    const w = mondeEn(etapes, Math.max(0, s));
    mondeCourant.current = w;
    nuit.value = 1 - THREE.MathUtils.smoothstep(w.soleil, -4, 10);
    ruine.value = THREE.MathUtils.smoothstep(w.ruine, 0.3, 0.8);

    const i = Math.max(0, Math.min(etapes.length - 1, Math.round(s)));
    if (i !== indice) {
      setIndice(i);
      onEtape(i);
    }

    // la voiture sur sa voie ; elle s'élève quand elle devient volante
    const z = -s * PAS;
    const pente = (cheminX(z - 1) - cheminX(z + 1)) / 2;
    tmp.d.set(pente, 0, -1).normalize();
    tmp.droite.set(-tmp.d.z, 0, tmp.d.x);
    const cx = cheminX(z);
    const sol = reliefSol(cx, z, w.desert) + 0.25;
    const volante = modeleDeAnnee(etapes[i].annee) === "volante";
    e.haut += ((volante ? VOL : 0) - e.haut) * (1 - Math.exp(-dt / 0.9));
    const calme = P.reduit ? 0 : 1;
    tmp.p.set(cx, sol + e.haut + (volante ? calme * 0.35 * Math.sin(e.t * 1.3) : 0), z).addScaledVector(tmp.droite, VOIE);
    const cap = Math.atan2(-tmp.d.x, -tmp.d.z);
    e.vitesse = Math.abs(z - e.zPrec) / Math.max(dt, 1e-3);
    e.zPrec = z;
    if (voiture.current) {
      voiture.current.position.copy(tmp.p);
      tmp.e.set(volante ? -0.04 : 0, cap, volante ? calme * 0.03 * Math.sin(e.t * 0.8) : 0);
      voiture.current.quaternion.setFromEuler(tmp.e);
    }
    // lumières de la voiture : phares la nuit, propulseurs quand elle vole
    if (phares.current) {
      phares.current.intensity = 400 * nuit.value;
      phares.current.position.copy(tmp.p).addScaledVector(tmp.d, 2.2).setY(tmp.p.y + 0.8);
      cibleSpot.position.copy(tmp.p).addScaledVector(tmp.d, 40).setY(sol);
      cibleSpot.updateMatrixWorld();
    }
    if (propulseurs.current) {
      propulseurs.current.intensity = volante ? 60 : 0;
      propulseurs.current.position.copy(tmp.p).setY(tmp.p.y - 0.5);
    }

    // caméra de poursuite : derrière, un peu au-dessus et à droite ; plus loin et plus large en portrait
    const portrait = size.width < size.height;
    const recul = portrait ? 1.35 : 1;
    tmp.voulu
      .copy(tmp.p)
      .addScaledVector(tmp.d, -13 * recul)
      .addScaledVector(tmp.droite, 2.2)
      .add(new THREE.Vector3(0, 3.6 * recul + calme * 0.25 * Math.sin(e.t * 0.37), 0));
    if (!e.init) {
      e.cam.copy(tmp.voulu);
      e.init = true;
    }
    const k = 40;
    const amort = 2 * Math.sqrt(k);
    const n = Math.max(1, Math.ceil(dt * 120));
    const h = dt / n;
    for (let j = 0; j < n; j++) {
      e.vit.x += (k * (tmp.voulu.x - e.cam.x) - amort * e.vit.x) * h;
      e.vit.y += (k * (tmp.voulu.y - e.cam.y) - amort * e.vit.y) * h;
      e.vit.z += (k * (tmp.voulu.z - e.cam.z) - amort * e.vit.z) * h;
      e.cam.addScaledVector(e.vit, h);
    }
    camera.position.copy(e.cam);
    posCam.current.copy(e.cam);
    tmp.vise.copy(tmp.p).addScaledVector(tmp.d, 22).add(new THREE.Vector3(0, 2.4, 0));
    camera.lookAt(tmp.vise);
    const cam = camera as THREE.PerspectiveCamera;
    const fov = portrait ? 72 : 55;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    // la zone d'ombre du soleil couvre ce que l'on regarde : devant la voiture
    cibleOmbre.current.copy(tmp.p).addScaledVector(tmp.d, 160).setY(0);
  });

  const annee = etapes[indice].annee;

  return (
    <>
      <Ciel monde={mondeCourant} cible={cibleOmbre} />
      <Sol etapes={etapes} monde={monde} />
      <Ville etapes={etapes} nuit={nuit} />
      <Foule etapes={etapes} cam={posCam} ruine={ruine} />
      <Portiques etapes={etapes} />
      <Reperes etapes={etapes} />
      <group ref={voiture}>
        <Voiture modele={modeleDeAnnee(annee)} nuit={nuit.value} vitesse={etat.current.vitesse} />
      </group>
      <primitive object={cibleSpot} />
      <spotLight ref={phares} target={cibleSpot} angle={0.45} penumbra={0.6} distance={90} decay={1.5} color="#fff1d6" intensity={0} />
      <pointLight ref={propulseurs} color="#29d3ff" distance={16} decay={1.5} intensity={0} />
    </>
  );
}

"use client";

/**
 * Le monde du musée : la rotonde et ses six galeries dans UNE seule scène, montée une fois dans la mise en page et
 * jamais démontée. Les pages (hall, aile) ne changent que l'interface ; la caméra, elle, marche d'un lieu à l'autre :
 * aucune coupure, aucun fondu.
 *
 * Déplacements :
 *  - dans une aile : le défilement dit jusqu'où aller ; le visiteur marche (vitesse selon la distance, accélération
 *    limitée), regarde la pièce à l'arrêt, regarde la route quand il recule ;
 *  - d'un lieu à l'autre (entrée, hall → aile, aile → hall, aile → aile) : un chemin courbe (spline centripète) par les
 *    arches, parcouru à vitesse de marche, le regard porté le long du chemin : on tourne en marchant, en arc de
 *    cercle, jamais sur place à angle droit.
 * Toutes les orientations sont amorties (0,4 s) : la tête tourne, elle ne saute pas.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { usePathname, useRouter } from "next/navigation";
import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AILES, piecesDeAile } from "@/data/musee";
import { accueil, adresseAile, type Langue } from "@/i18n/config";
import { ACCEL, AileContenu, ENTREE_Z, OEIL, PAS, VLOIN, VMIN, geometrieAile, lisse, poseLocale, tangenteLocale } from "./Galerie";
import { ANGLES_AILES, R, RG, Rotonde, direction } from "./Rotonde";
import { chargement, objetsInstalles } from "./chargement";
import { visite } from "./visite";
import styles from "./Monde.module.css";

type Zone = { type: "hall" } | { type: "aile"; i: number };
const memeZone = (a: Zone | null, b: Zone) => a !== null && a.type === b.type && (a.type === "hall" || (b.type === "aile" && a.i === b.i));

/** Glisser : regard libre (aile, revient seul) ou rotation du regard (hall, cumulée). */
const glisse = { actif: false, dx: 0, dy: 0, dxVu: 0 };

/** Chemin entre deux lieux, parcouru à vitesse de marche. */
interface Trajet {
  courbe: THREE.CatmullRomCurve3;
  longueur: number;
  t: number;
  fin: Zone;
  /** Adresse à ouvrir au passage de l'arche (le hall ou l'aile), ou null. */
  adresse: string | null;
  vers: "dedans" | "dehors" | null;
}

function Scene({ langue }: { langue: Langue }) {
  const { camera, gl, scene, size } = useThree();
  const router = useRouter();
  const pathname = usePathname();
  const chemin = useRef(pathname);
  chemin.current = pathname;

  const ailes = useMemo(
    () =>
      AILES.map((a, i) => {
        const pieces = piecesDeAile(a);
        const geo = geometrieAile(pieces);
        const repere = new THREE.Object3D();
        repere.position.copy(direction(ANGLES_AILES[i]).multiplyScalar(RG + ENTREE_Z));
        repere.rotation.y = ANGLES_AILES[i] + Math.PI;
        repere.updateMatrixWorld(true);
        return {
          i,
          ...geo,
          repere,
          cam: { current: new THREE.Vector3() },
          ouvrir: (k: number) => visite.surOuvrir?.(i, k),
          pret: () => objetsInstalles(i, AILES.length),
        };
      }),
    [],
  );

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.22;
    scene.fog = new THREE.Fog("#5d666b", 30, 95);
    scene.background = new THREE.Color("#5d666b");
    pm.dispose();
    void gl.compileAsync(scene, camera);
    // le moteur 3D est là : les objets réels commencent à arriver (fichiers comptés par three.js)
    chargement.maj({ etape: "objets", progres: 0.25 });
    const gestionnaire = THREE.DefaultLoadingManager;
    gestionnaire.onProgress = (_url, charges, total) => {
      if (!chargement.pret()) chargement.maj({ progres: 0.25 + 0.6 * (charges / Math.max(1, total)) });
    };
    // filet de sécurité : un objet introuvable ne doit pas bloquer la visite
    const secours = window.setTimeout(() => chargement.maj({ etape: "pret" }), 25000);
    return () => {
      window.clearTimeout(secours);
      gestionnaire.onProgress = () => {};
      env.dispose();
      scene.environment = null;
      scene.fog = null;
      scene.background = null;
    };
  }, [gl, scene, camera]);

  const eclat = useRef<number[]>(AILES.map(() => 0));
  const e = useRef({
    zone: null as Zone | null,
    trajet: null as Trajet | null,
    v: 0,
    s: 0,
    vs: 0,
    q: new THREE.Quaternion(),
    qPret: false,
    lacet: 0,
    inactif: 0,
    foulee: 0,
    indice: -1,
    sortie: false,
    regard: { x: 0, y: 0 },
    spot: new THREE.Vector3(),
    air: 0.5,
  }).current;
  const tmp = useMemo(
    () => ({
      oeil: new THREE.PerspectiveCamera(),
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      c: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      q2: new THREE.Quaternion(),
      e: new THREE.Euler(0, 0, 0, "YXZ"),
      couleur: new THREE.Color(),
      passe: new THREE.Color("#5e5a55"),
      futur: new THREE.Color("#56626a"),
    }),
    [],
  );
  const cle = useRef<THREE.DirectionalLight>(null);
  const projecteur = useRef<THREE.SpotLight>(null);
  const cibles = useMemo(() => ({ cle: new THREE.Object3D(), projecteur: new THREE.Object3D() }), []);

  /** Position et point visé du visiteur dans l'aile i, à la progression s (repère du monde). */
  const poseAile = (i: number, s: number, pos: THREE.Vector3, vise?: THREE.Vector3) => {
    const A = ailes[i];
    poseLocale(A, s, pos, vise);
    A.repere.localToWorld(pos);
    if (vise) A.repere.localToWorld(vise);
    return pos;
  };
  const porte = (i: number, r: number) => direction(ANGLES_AILES[i]).multiplyScalar(r).setY(OEIL);

  /** Construit le chemin courbe d'ici jusqu'à la zone voulue, par les arches. */
  const construire = (de: Zone | null, vers: Zone): Trajet => {
    const pts: THREE.Vector3[] = [camera.position.clone().setY(OEIL)];
    // départ dans le sens du regard : le chemin s'infléchit en arc, il ne pivote pas sur place
    const devant = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize();
    if (de?.type === "aile") {
      if (e.s > -1.9) pts.push(poseAile(de.i, -1, new THREE.Vector3()), poseAile(de.i, -2, new THREE.Vector3()));
      pts.push(porte(de.i, RG + 0.4), porte(de.i, R - 1.6));
    } else {
      pts.push(pts[0].clone().addScaledVector(devant, 1.6));
    }
    if (vers.type === "aile") {
      if (de?.type === "aile") pts.push(direction(ANGLES_AILES[de.i]).add(direction(ANGLES_AILES[vers.i])).multiplyScalar(1.6).setY(OEIL));
      pts.push(porte(vers.i, R - 1.6), porte(vers.i, RG + 0.6), poseAile(vers.i, -2, new THREE.Vector3()), poseAile(vers.i, -1, new THREE.Vector3()));
    } else if (de?.type === "aile") {
      pts.push(direction(ANGLES_AILES[de.i]).multiplyScalar(3.4).setY(OEIL));
    }
    const nets = pts.filter((p, k) => k === 0 || p.distanceTo(pts[k - 1]) > 0.35);
    const courbe = new THREE.CatmullRomCurve3(nets, false, "centripetal");
    const adresse = vers.type === "aile" ? adresseAile(langue, AILES[vers.i]) : accueil(langue);
    return { courbe, longueur: courbe.getLength(), t: 0, fin: vers, adresse, vers: vers.type === "aile" ? "dedans" : "dehors" };
  };

  // tous les objets installés : compilation des shaders en arrière-plan, puis deux images, puis la visite commence
  const lumiere = useRef<"attente" | "compile" | number>("attente");
  useFrame(() => {
    const l = lumiere.current;
    if (l === "attente" && chargement.lire().etape === "lumiere") {
      lumiere.current = "compile";
      void gl.compileAsync(scene, camera).then(() => (lumiere.current = 2));
    } else if (typeof l === "number") {
      if (l <= 0) {
        chargement.maj({ etape: "pret" });
        lumiere.current = "attente";
      } else lumiere.current = l - 1;
    }
  });

  useFrame((_, dtBrut) => {
    const dt = Math.min(0.05, dtBrut);
    const V = visite;
    // la visite (et la marche d'entrée) ne commence qu'une fois le musée prêt
    if (!V.lieu || !chargement.pret()) return;
    const lieu = V.lieu;

    // 1. Où le visiteur veut-il être ?
    if (lieu.type === "hall") e.sortie = false;
    if (lieu.type === "aile") V.choix = null;
    const voulue: Zone =
      lieu.type === "hall"
        ? V.choix !== null
          ? { type: "aile", i: V.choix }
          : { type: "hall" }
        : e.sortie
          ? { type: "hall" }
          : { type: "aile", i: lieu.aile };

    // 2. Première image : on apparaît là où la page le dit (une aile : à sa progression ; le hall : au bout du couloir d'entrée)
    if (e.zone === null) {
      if (lieu.type === "aile") {
        e.zone = { type: "aile", i: lieu.aile };
        e.s = V.cible;
      } else {
        e.zone = { type: "hall" };
        camera.position.set(0, OEIL, RG + 8);
        camera.lookAt(0, OEIL, 0);
        if (!(V.reduit || V.passer)) {
          const courbe = new THREE.CatmullRomCurve3([new THREE.Vector3(0, OEIL, RG + 8), new THREE.Vector3(0, OEIL, R), new THREE.Vector3(0, OEIL, 3.2)], false, "centripetal");
          e.trajet = { courbe, longueur: courbe.getLength(), t: 0, fin: { type: "hall" }, adresse: null, vers: null };
        } else camera.position.set(0, OEIL, 3.2);
      }
    }

    // 3. Un nouveau chemin si l'on n'est pas là où l'on veut être
    if (!e.trajet && !memeZone(e.zone, voulue)) {
      e.trajet = construire(e.zone, voulue);
      e.v = 0;
    }
    if (e.trajet && V.passer && e.trajet.vers === null) e.trajet.t = e.trajet.longueur;

    const pos = camera.position;
    const vise = tmp.a;
    let versRoute = 0;
    let regardLibre = false;

    if (e.trajet) {
      // 4a. Sur un chemin : marche (vitesse selon la distance restante, accélération 1,8 m/s²), regard le long du chemin
      const T = e.trajet;
      const reste = T.longueur - T.t;
      const vmax = Math.min(22, 2.6 + 0.12 * reste);
      e.v = V.reduit ? 1e4 : Math.min(vmax, Math.sqrt(2 * 1.8 * reste) + 0.15, e.v + 1.8 * dt);
      T.t = Math.min(T.longueur, T.t + e.v * dt);
      e.foulee += e.v * dt;
      T.courbe.getPointAt(T.t / T.longueur, pos);
      T.courbe.getPointAt(Math.min(1, (T.t + 4) / T.longueur), vise);
      if (vise.distanceTo(pos) < 0.5) vise.copy(pos).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(e.q), 4);
      vise.y = OEIL - 0.1;
      // l'adresse change au passage de l'arche : la page suit le visiteur
      const r = Math.hypot(pos.x, pos.z);
      if (T.adresse && chemin.current !== T.adresse && ((T.vers === "dedans" && r > R) || (T.vers === "dehors" && r < R))) {
        router.push(T.adresse, { scroll: false });
        T.adresse = null;
      }
      if (T.t >= T.longueur) {
        e.zone = T.fin;
        e.trajet = null;
        if (T.fin.type === "aile") {
          e.s = -1;
          e.vs = 0;
        } else {
          const devant = new THREE.Vector3(0, 0, -1).applyQuaternion(e.q);
          e.lacet = Math.atan2(-devant.x, -devant.z);
          e.inactif = 0;
        }
      }
      versRoute = 1;
    } else if (e.zone?.type === "aile") {
      // 4b. Dans une aile : la progression suit le défilement, en marchant
      const i = e.zone.i;
      const cible = lieu.type === "aile" && lieu.aile === i ? V.cible : e.s;
      if (V.reduit) {
        e.s = cible;
        e.vs = 0;
      } else {
        const d = cible - e.s;
        const vmax = Math.min(VLOIN, VMIN + 0.3 * Math.abs(d));
        const voulueV = Math.sign(d) * Math.min(vmax, Math.sqrt(2 * ACCEL * Math.abs(d)));
        const dv = voulueV - e.vs;
        e.vs += Math.sign(dv) * Math.min(Math.abs(dv), ACCEL * dt);
        const avant = e.s;
        e.s += e.vs * dt;
        if (Math.sign(cible - e.s) !== Math.sign(cible - avant)) {
          e.s = cible;
          e.vs = 0;
        }
        e.foulee += Math.abs(e.s - avant) * PAS;
      }
      // reculer au-delà du seuil : on ressort vers le hall, en marchant
      if (e.s < -1.85 && cible < -1.5) e.sortie = true;
      poseAile(i, e.s, pos, vise);
      const k = Math.max(0, Math.min(ailes[i].n - 1, Math.round(e.s)));
      if (k !== e.indice) {
        e.indice = k;
        V.surIndice?.(i, k);
      }
      // regard : la pièce à l'arrêt ou en avançant ; la route quand on recule (on se retourne, en douceur)
      const vitesse = Math.abs(e.vs);
      versRoute = V.reduit ? 0 : e.vs < 0 ? lisse(0.05, 0.22, vitesse) : 0.3 * lisse(0.15, 0.6, vitesse);
      if (versRoute > 0) {
        const sens = Math.sign(e.vs) || 1;
        const A = ailes[i];
        tangenteLocale(A, e.s, tmp.b).multiplyScalar(sens);
        tmp.b.transformDirection(A.repere.matrixWorld);
        tmp.c.copy(pos).addScaledVector(tmp.b, 10);
        tmp.c.y = pos.y - 0.2;
      }
      regardLibre = true;
    } else {
      // 4c. Dans le hall : on regarde autour de soi (glisser) ; sans geste, une lente promenade du regard
      const delta = glisse.dx - glisse.dxVu;
      glisse.dxVu = glisse.dx;
      e.lacet -= delta * 2.4;
      e.inactif = delta !== 0 ? 0 : e.inactif + dt;
      if (e.inactif > 8 && !V.reduit) e.lacet += THREE.MathUtils.degToRad(4) * dt;
      vise.copy(pos).add(tmp.b.set(-Math.sin(e.lacet), -0.04, -Math.cos(e.lacet)));
    }

    // 5. Orientation : la pièce, la route ou le chemin ; rejointe par un amortissement (la tête tourne, sans à-coup)
    tmp.oeil.position.copy(pos);
    tmp.oeil.lookAt(vise);
    tmp.q.copy(tmp.oeil.quaternion);
    if (!e.trajet && versRoute > 0) {
      tmp.oeil.lookAt(tmp.c);
      tmp.q.slerp(tmp.oeil.quaternion, versRoute);
    }
    if (!e.qPret) {
      e.q.copy(tmp.q);
      e.qPret = true;
    }
    e.q.slerp(tmp.q, V.reduit ? 1 : 1 - Math.exp(-dt / (e.zone?.type === "hall" && !e.trajet ? 0.12 : 0.4)));
    camera.quaternion.copy(e.q);
    // balancement du pas : une foulée de 0,75 m
    const vitesseM = e.trajet ? e.v : Math.abs(e.vs) * PAS;
    const pas = V.reduit ? 0 : 0.016 * Math.abs(Math.sin((e.foulee / 0.75) * Math.PI)) * Math.min(1, vitesseM / 2);
    pos.y += pas;
    // regard libre à la souris dans une aile : suit le geste, revient seul
    const kx = 1 - Math.exp(-dt / 0.12);
    e.regard.x += ((regardLibre && glisse.actif ? -glisse.dx * 2.2 : 0) - e.regard.x) * kx;
    e.regard.y += ((regardLibre && glisse.actif ? -glisse.dy * 1.6 : 0) - e.regard.y) * kx;
    camera.rotateY(Math.max(-0.9, Math.min(0.9, e.regard.x)));
    camera.rotateX(Math.max(-0.35, Math.min(0.35, e.regard.y)));
    const cam = camera as THREE.PerspectiveCamera;
    // champ : large pour la vue d'ensemble, resserré tout près d'une pièce (on voit l'objet en détail)
    const pres = e.zone?.type === "aile" && !e.trajet ? lisse(-1, -0.2, e.s) : 0;
    const fov = (size.width < size.height ? 72 : 58) - pres * 12;
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt / 0.4));
      cam.updateProjectionMatrix();
    }

    // 6. Position du visiteur dans le repère de chaque aile (plateaux tournants proches)
    for (const A of ailes) A.repere.worldToLocal(A.cam.current.copy(pos));

    // 7. Éclat des baies du hall
    AILES.forEach((_, i) => {
      const but = V.choix === i || (e.trajet?.fin.type === "aile" && e.trajet.fin.i === i) ? 1 : V.survol === i ? 0.7 : 0;
      eclat.current[i] += (but - eclat.current[i]) * (1 - Math.exp(-dt / 0.25));
    });

    // 8. L'air : froid dans le hall et au-dessus des projections, chaud au-dessus du réel
    let fu = 1;
    if (e.zone?.type === "aile" && !e.trajet) {
      const A = ailes[e.zone.i];
      e.air += ((A.pieces[Math.max(0, Math.min(A.n - 1, Math.round(e.s)))].isFuture ? 1 : 0) - e.air) * (1 - Math.exp(-dt / 0.8));
      fu = e.s < -0.5 ? 0.5 : e.air;
    }
    tmp.couleur.copy(tmp.passe).lerp(tmp.futur, fu);
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(tmp.couleur);
    if (scene.background instanceof THREE.Color) scene.background.copy(tmp.couleur);

    // 9. Lumières : la principale suit le visiteur ; le projecteur glisse vers la pièce regardée (dans une aile)
    if (cle.current) {
      tmp.b.set(0, 0, -1).applyQuaternion(e.q).setY(0).normalize();
      cle.current.position.copy(pos).add(tmp.c.set(3, 9, 2));
      cibles.cle.position.copy(pos).addScaledVector(tmp.b, 7).setY(0);
      cibles.cle.updateMatrixWorld();
    }
    if (projecteur.current) {
      const dansAile = e.zone?.type === "aile" && !e.trajet && e.s > -0.6;
      if (dansAile && e.zone?.type === "aile") {
        const A = ailes[e.zone.i];
        const pl = A.places[Math.max(0, Math.min(A.n - 1, Math.round(e.s)))];
        A.repere.localToWorld(tmp.b.copy(pl.pos).setY(pl.pos.y + 1.1));
        e.spot.lerp(tmp.b, 1 - Math.exp(-dt / 0.35));
        A.repere.localToWorld(tmp.c.copy(pl.pos).addScaledVector(pl.front, 1.6).setY(pl.pos.y + 4.6));
        projecteur.current.position.lerp(tmp.c, 1 - Math.exp(-dt / 0.35));
      }
      projecteur.current.intensity += ((dansAile ? 90 : 0) - projecteur.current.intensity) * (1 - Math.exp(-dt / 0.4));
      cibles.projecteur.position.copy(e.spot);
      cibles.projecteur.updateMatrixWorld();
    }

    // pas de changement de définition en cours de visite : redimensionner le tampon figeait l'image 65 à 240 ms (mesuré)
  });

  const choisir = (i: number) => {
    if (visite.lieu?.type === "hall" && visite.choix === null) visite.choix = i;
  };
  const survoler = (i: number | null) => {
    visite.survol = i;
  };

  return (
    <>
      <hemisphereLight args={["#f6f8fa", "#4a4845", 0.22]} />
      <primitive object={cibles.cle} />
      <primitive object={cibles.projecteur} />
      <directionalLight
        ref={cle}
        target={cibles.cle}
        intensity={0.9}
        // sans ombres portées : leur premier rendu figeait l'image 225 à 263 ms à l'approche des pièces (mesuré, 3 passages) ;
        // le sol garde une flaque de lumière sous chaque pièce
        castShadow={false}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={32}
      />
      <spotLight ref={projecteur} target={cibles.projecteur} angle={0.36} penumbra={0.75} distance={16} decay={2} intensity={0} color="#fff4e4" />
      <Rotonde langue={langue} eclat={eclat} onChoix={choisir} onSurvol={survoler} />
      {ailes.map((A) => (
        <group key={A.i} position={A.repere.position} rotation={A.repere.rotation}>
          <AileContenu pieces={A.pieces} langue={langue} cam={A.cam} onOuvrir={A.ouvrir} onPret={A.pret} />
        </group>
      ))}
    </>
  );
}

const SceneMemo = memo(Scene);

export default function Monde({ langue }: { langue: Langue }) {
  const chemin = usePathname();
  const hall = chemin === accueil(langue);
  // le monde n'existe que sur les pages du musée (pas dans l'atelier de développement)
  const musee = hall || AILES.some((a) => chemin === adresseAile(langue, a));
  useEffect(() => {
    visite.reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
  const debut = useRef<{ x: number; y: number; id: number } | null>(null);
  if (!musee) return null;
  return (
    <div
      className={styles.monde}
      data-hall={hall || undefined}
      aria-hidden="true"
      onPointerDown={(ev) => {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        if (!hall && ev.pointerType !== "mouse") return; // dans une aile, le doigt fait défiler
        debut.current = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
        glisse.actif = true;
        glisse.dx = glisse.dxVu = 0;
        glisse.dy = 0;
      }}
      onPointerMove={(ev) => {
        const d = debut.current;
        if (!d || d.id !== ev.pointerId) return;
        glisse.dx = (ev.clientX - d.x) / window.innerWidth;
        glisse.dy = (ev.clientY - d.y) / window.innerWidth;
      }}
      onPointerUp={() => {
        debut.current = null;
        glisse.actif = false;
      }}
      onPointerCancel={() => {
        debut.current = null;
        glisse.actif = false;
      }}
      onPointerLeave={() => {
        debut.current = null;
        glisse.actif = false;
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 54, near: 0.1, far: 95, position: [0, OEIL, RG + 8] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        <SceneMemo langue={langue} />
      </Canvas>
    </div>
  );
}

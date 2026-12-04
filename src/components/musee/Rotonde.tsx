"use client";

/**
 * L'entrée du musée : une rotonde octogonale éclairée par un oculus.
 *  - face 0 (derrière le visiteur) : le couloir d'entrée, d'où il arrive ;
 *  - face 4 (en face) : le nom du musée gravé ;
 *  - les six autres faces : une arche par aile, son nom gravé au-dessus, et au fond du passage la première pièce
 *    majeure de l'aile, éclairée : on voit où l'on va avant d'y aller.
 *
 * Scénario, à vitesse de marche (1,9 m/s, puis pas pressé de 2,6 m/s vers l'aile choisie ; accélération et freinage
 * limités à 1,6 m/s², balancement du pas lié à la distance parcourue, rotation limitée à 90°/s) :
 *  1. entrée : le visiteur traverse le couloir et s'arrête au centre ;
 *  2. il regarde autour de lui (glisser) ; survoler une arche l'éclaire ;
 *  3. il choisit une aile : il se tourne vers l'arche, s'y engage, et la page de l'aile prend le relais.
 * Mouvements réduits : pas de marche, on arrive directement au centre, le choix ouvre l'aile.
 */
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, type ComponentType } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { modele } from "@/components/theatre/registre";
import { AILES, NOMS_AILES } from "@/data/musee";
import type { Langue } from "@/i18n/config";
import { matMur, matPlafond, matSol } from "./Galerie";

/** Apothème de l'octogone (m), hauteur des murs, demi-largeur et hauteur des arches. */
const R = 8;
const H = 6.6;
const ARCHE_L = 1.75;
const ARCHE_PIED = 3.0;
const EPAISSEUR = 0.8;
const COULOIR = 13;
/** Hauteur des murs droits du passage, sous la voûte en plein cintre (m). */
const PIED_PASSAGE = 2.6;
const OEIL = 1.6;
/** Marche d'entrée (m/s), marche vers une aile (pas pressé), accélération (m/s²). */
const MARCHE = 1.9;
const MARCHE_DEPART = 2.6;
const ACCEL = 1.6;
/** Le hall est en lumière froide (celle du futur) : c'est le musée de 2046 qui nous reçoit. */
const PASSE = 1e5;

/** Face de chaque aile, de gauche à droite pour qui regarde le nom du musée (face 4). */
export const FACES = [7, 6, 5, 3, 2, 1] as const;
const angleFace = (k: number) => (k * Math.PI) / 4;
/** Pièce majeure aperçue au fond de chaque passage. */
const APERCU = ["adn", "telephone", "fusees-reutilisables-2015", "go", "eolienne-flottante", "cadenas-quantique"];

export interface Visite {
  /** Regard libre (glisser), en radians, cumulé. */
  lacet: number;
  /** Aile choisie (indice dans AILES) ou null. */
  choix: number | null;
  /** Passer l'entrée. */
  passer: boolean;
  reduit: boolean;
  /** Aile survolée (dans la page ou dans la scène), pour l'éclairer. */
  survol: number | null;
}

const lisse = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

function gravure(lignes: { texte: string; police: string; y: number }[], w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const dessiner = () => {
    const x = c.getContext("2d")!;
    x.clearRect(0, 0, w, h);
    x.textAlign = "center";
    x.textBaseline = "middle";
    for (const l of lignes) {
      x.font = l.police;
      // lettres gravées : ombre claire en dessous, encre sombre dessus
      x.fillStyle = "rgba(255,248,235,0.5)";
      x.fillText(l.texte, w / 2, l.y + 3);
      x.fillStyle = "#1b2a33";
      x.fillText(l.texte, w / 2, l.y);
    }
    t.needsUpdate = true;
  };
  dessiner();
  void document.fonts?.ready.then(dessiner);
  return t;
}

/** Mur d'une face : plein, ou percé d'une arche en plein cintre (extrudé : l'épaisseur donne l'embrasure). */
function geoFace(arche: boolean) {
  const W = 2 * R * Math.tan(Math.PI / 8);
  const s = new THREE.Shape();
  s.moveTo(-W / 2, 0);
  if (arche) {
    s.lineTo(-ARCHE_L, 0);
    s.lineTo(-ARCHE_L, ARCHE_PIED);
    s.absarc(0, ARCHE_PIED, ARCHE_L, Math.PI, 0, true);
    s.lineTo(ARCHE_L, 0);
  }
  s.lineTo(W / 2, 0);
  s.lineTo(W / 2, H);
  s.lineTo(-W / 2, H);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: EPAISSEUR, bevelEnabled: false, curveSegments: 32 });
}

/** Une pièce posée sur un piédestal, recadrée dans 1,4 m de large et 1,5 m de haut. */
function Piece({ id }: { id: string }) {
  const Modele = useMemo<ComponentType>(() => modele(id), [id]);
  const cadre = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const g = cadre.current;
    if (!g) return;
    g.scale.setScalar(1);
    g.position.set(0, 0, 0);
    const parent = g.parent!;
    parent.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g);
    if (b.isEmpty()) return;
    const base = parent.getWorldPosition(new THREE.Vector3());
    const t = b.getSize(new THREE.Vector3());
    const k = Math.min(1.4 / Math.max(t.x, t.z), 1.5 / t.y);
    const c = b.getCenter(new THREE.Vector3()).sub(base);
    g.scale.setScalar(k);
    g.position.set(-c.x * k, -(b.min.y - base.y) * k, -c.z * k);
  }, [Modele]);
  return (
    <group ref={cadre}>
      <Modele />
    </group>
  );
}

/** Le passage d'une aile (repère local : l'arche en z = 0, le passage s'enfonce vers +z). */
function Passage({ i, langue, eclat }: { i: number; langue: Langue; eclat: { current: number[] } }) {
  const mats = useMemo(
    () => ({
      sol: matSol(PASSE),
      mur: matMur(PASSE),
      voute: (() => {
        const v = matMur(PASSE);
        v.side = THREE.BackSide;
        return v;
      })(),
      arc: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.85, 1.0).multiplyScalar(1.5), toneMapped: false }),
      portail: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.85, 1.0), toneMapped: false }),
      pierre: new THREE.MeshStandardMaterial({ color: "#f1f2f2", roughness: 0.35 }),
      laiton: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.85, 1.0).multiplyScalar(1.8), toneMapped: false }),
    }),
    [],
  );
  const nom = useMemo(
    () =>
      gravure(
        [
          { texte: String(i + 1).padStart(2, "0"), police: '500 44px "JetBrains Mono", monospace', y: 60 },
          { texte: NOMS_AILES[AILES[i]][langue], police: '400 150px "Instrument Serif", Georgia, serif', y: 165 },
        ],
        2048,
        240,
      ),
    [i, langue],
  );
  // le portail s'avive quand l'aile est survolée ou choisie
  const base = useMemo(() => new THREE.Color(0.35, 0.85, 1.0), []);
  useFrame(() => {
    mats.portail.color.copy(base).multiplyScalar(1.2 + 2.2 * eclat.current[i]);
  });
  const L = COULOIR;
  const l = 2.2;
  return (
    <group>
      {/* le nom gravé au-dessus de l'arche (côté rotonde, z < 0) */}
      <mesh position={[0, 5.45, -0.02]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[6.2, 0.73]} />
        <meshStandardMaterial map={nom} transparent roughness={0.9} depthWrite={false} />
      </mesh>
      {/* le portail : l'arche cernée de lumière (plus vive quand l'aile est survolée ou choisie) */}
      <mesh material={mats.portail} position={[0, ARCHE_PIED, -0.03]}>
        <torusGeometry args={[ARCHE_L + 0.06, 0.05, 8, 64, Math.PI]} />
      </mesh>
      {[-1, 1].map((c) => (
        <mesh key={c} material={mats.portail} position={[c * (ARCHE_L + 0.06), ARCHE_PIED / 2, -0.03]}>
          <boxGeometry args={[0.1, ARCHE_PIED, 0.1]} />
        </mesh>
      ))}
      <group position={[0, 0, EPAISSEUR]}>
        <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, L / 2]} receiveShadow>
          <planeGeometry args={[l * 2, L]} />
        </mesh>
        {/* le passage : murs droits puis voûte en plein cintre, arcs de lumière tous les 2 m */}
        {[-1, 1].map((c) => (
          <mesh key={c} material={mats.mur} rotation={[0, (-c * Math.PI) / 2, 0]} position={[c * l, PIED_PASSAGE / 2, L / 2]} receiveShadow>
            <planeGeometry args={[L, PIED_PASSAGE]} />
          </mesh>
        ))}
        <mesh material={mats.voute} position={[0, PIED_PASSAGE, L / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[l, l, L, 48, 1, true, Math.PI / 2, Math.PI]} />
        </mesh>
        {Array.from({ length: Math.floor(L / 2) }, (_, k) => (
          <mesh key={k} material={mats.arc} position={[0, PIED_PASSAGE, 1 + k * 2]}>
            <torusGeometry args={[l - 0.04, 0.03, 6, 40, Math.PI]} />
          </mesh>
        ))}
        <mesh material={mats.mur} rotation={[0, Math.PI, 0]} position={[0, 2.45, L]}>
          <planeGeometry args={[l * 2, 4.9]} />
        </mesh>
        {/* la première pièce majeure de l'aile, sur son piédestal, au fond du passage */}
        <group position={[0, 0, L - 3.2]} rotation={[0, Math.PI, 0]}>
          <mesh material={mats.pierre} position={[0, 0.3, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.95, 1.0, 0.6, 48]} />
          </mesh>
          <mesh material={mats.laiton} position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.95, 0.013, 8, 72]} />
          </mesh>
          <group position={[0, 0.6, 0]}>
            <Piece id={APERCU[i]} />
          </group>
        </group>
      </group>
    </group>
  );
}

function Architecture({ langue, eclat }: { langue: Langue; eclat: { current: number[] } }) {
  const geo = useMemo(() => ({ arche: geoFace(true), plein: geoFace(false) }), []);
  const mats = useMemo(
    () => ({
      sol: matSol(PASSE),
      mur: matMur(PASSE),
      plafond: matPlafond(PASSE),
      coupole: new THREE.MeshStandardMaterial({ color: "#e6e9eb", roughness: 0.5, side: THREE.BackSide }),
      oculus: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff6e6").multiplyScalar(2.2), toneMapped: false }),
      laiton: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.85, 1.0).multiplyScalar(1.8), toneMapped: false }),
      pierre: new THREE.MeshStandardMaterial({ color: "#eceeef", roughness: 0.35 }),
    }),
    [],
  );
  const titre = useMemo(
    () =>
      gravure(
        [
          { texte: langue === "fr" ? "Mémoires de 2046" : "Memories of 2046", police: '400 190px "Instrument Serif", Georgia, serif', y: 170 },
          { texte: "2006  ·  2026  ·  2046", police: '500 54px "JetBrains Mono", monospace', y: 330 },
        ],
        2048,
        400,
      ),
    [langue],
  );
  const Rc = R / Math.cos(Math.PI / 8);
  return (
    <group>
      {/* sol : parquet, anneau et rayons de laiton qui mènent à chaque aile */}
      <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[Rc + 0.5, 8]} />
      </mesh>
      <mesh material={mats.laiton} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[2.6, 2.68, 96]} />
      </mesh>
      <mesh material={mats.laiton} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[0.55, 0.62, 64]} />
      </mesh>
      {FACES.map((k) => (
        <mesh key={k} material={mats.laiton} position={[Math.sin(angleFace(k)) * 4.9, 0.004, Math.cos(angleFace(k)) * 4.9]} rotation={[-Math.PI / 2, 0, -angleFace(k)]}>
          <planeGeometry args={[0.05, 4.4]} />
        </mesh>
      ))}
      {/* les huit faces */}
      {Array.from({ length: 8 }, (_, k) => {
        const a = angleFace(k);
        const aile = FACES.indexOf(k as (typeof FACES)[number]);
        return (
          <group key={k} position={[Math.sin(a) * R, 0, Math.cos(a) * R]} rotation={[0, a, 0]}>
            <mesh geometry={k === 4 ? geo.plein : geo.arche} material={mats.mur} receiveShadow castShadow />
            {/* corniche */}
            <mesh material={mats.pierre} position={[0, H - 0.12, -0.12]}>
              <boxGeometry args={[2 * R * Math.tan(Math.PI / 8) + 0.02, 0.24, 0.3]} />
            </mesh>
            {k === 4 && (
              <mesh position={[0, 3.3, -0.02]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[5.6, 1.1]} />
                <meshStandardMaterial map={titre} transparent roughness={0.9} depthWrite={false} />
              </mesh>
            )}
            {aile >= 0 && <Passage i={aile} langue={langue} eclat={eclat} />}
            {k === 0 && <Entree />}
          </group>
        );
      })}
      {/* coupole et oculus */}
      <mesh material={mats.coupole} position={[0, H, 0]} scale={[1, 0.5, 1]}>
        <sphereGeometry args={[Rc, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh material={mats.oculus} position={[0, H + Rc * 0.5 - 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 48]} />
      </mesh>
      <mesh material={mats.laiton} position={[0, H + Rc * 0.5 - 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.06, 8, 64]} />
      </mesh>
      {/* nervures de lumière : de la corniche à l'oculus */}
      {Array.from({ length: 8 }, (_, k) => (
        <mesh key={k} material={mats.laiton} position={[0, H, 0]} rotation={[0, (k * Math.PI) / 4 + Math.PI / 8, 0]} scale={[1, 0.5, 1]}>
          <torusGeometry args={[Rc - 0.05, 0.035, 6, 48, Math.PI / 2]} />
        </mesh>
      ))}
      <mesh material={mats.laiton} position={[0, H + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[Rc - 0.05, 0.04, 6, 128]} />
      </mesh>
    </group>
  );
}

/** Le couloir d'entrée (face 0) : on en vient. */
function Entree() {
  const mats = useMemo(() => ({ sol: matSol(PASSE), mur: matMur(PASSE), plafond: new THREE.MeshStandardMaterial({ color: "#b8b1a4", roughness: 0.9 }) }), []);
  const L = 12;
  const l = 2.2;
  return (
    <group position={[0, 0, EPAISSEUR]}>
      <mesh material={mats.sol} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, L / 2]} receiveShadow>
        <planeGeometry args={[l * 2, L]} />
      </mesh>
      <mesh material={mats.plafond} rotation={[Math.PI / 2, 0, 0]} position={[0, 4.9, L / 2]}>
        <planeGeometry args={[l * 2, L]} />
      </mesh>
      {[-1, 1].map((c) => (
        <mesh key={c} material={mats.mur} rotation={[0, (-c * Math.PI) / 2, 0]} position={[c * l, 2.45, L / 2]}>
          <planeGeometry args={[L, 4.9]} />
        </mesh>
      ))}
      <mesh material={mats.mur} rotation={[0, Math.PI, 0]} position={[0, 2.45, L]}>
        <planeGeometry args={[l * 2, 4.9]} />
      </mesh>
    </group>
  );
}

/** Zones cliquables : un plan invisible dans chaque arche. */
function Arches({ onChoix, onSurvol }: { onChoix: (i: number) => void; onSurvol: (i: number | null) => void }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), []);
  return (
    <>
      {FACES.map((k, i) => {
        const a = angleFace(k);
        return (
          <mesh
            key={k}
            material={mat}
            position={[Math.sin(a) * (R + 0.4), 2.3, Math.cos(a) * (R + 0.4)]}
            rotation={[0, a, 0]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              onChoix(i);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
              onSurvol(i);
            }}
            onPointerOut={() => {
              document.body.style.cursor = "";
              onSurvol(null);
            }}
          >
            <planeGeometry args={[ARCHE_L * 2, 4.6]} />
          </mesh>
        );
      })}
    </>
  );
}

/** Écart d'angle le plus court (radians). */
const ecart = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export default memo(function Rotonde({
  langue,
  visite,
  onChoix,
  onSurvol,
  onArrivee,
  onVoile,
}: {
  langue: Langue;
  visite: { current: Visite };
  onChoix: (i: number) => void;
  onSurvol: (i: number | null) => void;
  /** La marche vers l'aile choisie est assez avancée : la page de l'aile peut prendre le relais. */
  onArrivee: (i: number) => void;
  /** Opacité du voile de transition (0 à 1). */
  onVoile: (o: number) => void;
}) {
  const { camera, gl, scene, size } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.24;
    scene.background = new THREE.Color("#dfe7ea");
    pm.dispose();
    void gl.compileAsync(scene, camera);
    return () => {
      env.dispose();
      scene.environment = null;
      scene.background = null;
    };
  }, [gl, scene, camera]);

  const eclat = useRef<number[]>(AILES.map(() => 0));
  const etat = useRef({
    phase: "entree" as "entree" | "hall" | "depart",
    t: 0,
    pos: new THREE.Vector3(0, OEIL, R + 3),
    lacet: 0,
    tangage: 0,
    vitesse: 0,
    foulee: 0,
    inactif: 0,
    arrive: false,
    lacetDrag: 0,
  });
  const cibleCle = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, dtBrut) => {
    const dt = Math.min(0.05, dtBrut);
    const e = etat.current;
    const V = visite.current;
    e.t += dt;
    const avance = (cible: THREE.Vector3, vmax: number) => {
      // marche : accélération et freinage limités, vitesse plafonnée
      const d = cible.clone().sub(e.pos);
      d.y = 0;
      const dist = d.length();
      const vFrein = Math.sqrt(2 * ACCEL * dist);
      const v = Math.min(vmax, vFrein, e.vitesse + ACCEL * dt);
      e.vitesse = v;
      if (dist > 1e-3) e.pos.addScaledVector(d.normalize(), Math.min(dist, v * dt));
      e.foulee += v * dt;
      return dist;
    };
    const tourne = (cap: number, vmax = THREE.MathUtils.degToRad(90)) => {
      const d = ecart(e.lacet, cap);
      const pas = Math.sign(d) * Math.min(Math.abs(d), vmax * dt, Math.abs(d) * dt * 4 + 0.002);
      e.lacet += pas;
      return Math.abs(d);
    };

    if (e.phase === "entree") {
      if (V.passer || V.reduit) {
        e.pos.set(0, OEIL, 2.6);
        e.phase = "hall";
        e.vitesse = 0;
      } else if (avance(new THREE.Vector3(0, OEIL, 2.6), MARCHE) < 0.02) {
        e.phase = "hall";
        e.vitesse = 0;
      }
      e.lacet = 0;
      onVoile(Math.max(0, 1 - e.t / 1.2));
    } else if (e.phase === "hall") {
      if (V.choix !== null) {
        e.phase = "depart";
        e.vitesse = 0;
      } else {
        // regard : celui que donne la souris ; sans geste depuis 6 s, une lente promenade du regard
        e.inactif = V.lacet !== e.lacetDrag ? 0 : e.inactif + dt;
        const delta = V.lacet - e.lacetDrag;
        e.lacetDrag = V.lacet;
        e.lacet += delta;
        if (e.inactif > 6 && !V.reduit) e.lacet += THREE.MathUtils.degToRad(5) * dt;
      }
    } else {
      // départ : se tourner vers l'arche, puis s'engager dans le passage
      const i = V.choix ?? 0;
      const a = angleFace(FACES[i]);
      const cap = a + Math.PI; // la caméra regarde vers -z local : cap = direction de l'arche
      if (V.reduit) {
        if (!e.arrive) {
          e.arrive = true;
          onArrivee(i);
        }
      } else {
        const reste = tourne(cap);
        // il se met en marche avant d'avoir fini de se tourner, comme on le fait
        if (reste < 0.9) {
          const but = new THREE.Vector3(Math.sin(a) * (R + 9), OEIL, Math.cos(a) * (R + 9));
          const dist = avance(but, MARCHE_DEPART);
          const parcours = e.pos.length();
          const v = THREE.MathUtils.smoothstep(parcours, R - 1.5, R + 2);
          onVoile(v);
          if ((v >= 1 || dist < 0.1) && !e.arrive) {
            e.arrive = true;
            onArrivee(i);
          }
        }
      }
    }

    // éclat des arches : survol ou choix
    AILES.forEach((_, i) => {
      const but = V.choix === i ? 1 : V.survol === i ? 0.7 : 0;
      eclat.current[i] += (but - eclat.current[i]) * (1 - Math.exp(-dt / 0.25));
    });

    // caméra : hauteur d'œil, balancement du pas (une foulée = 0,75 m), regard vers le cap
    const pas = V.reduit ? 0 : Math.sin((e.foulee / 0.75) * Math.PI) * 0.018 * Math.min(1, e.vitesse / 0.8);
    camera.position.set(e.pos.x, OEIL + Math.abs(pas), e.pos.z);
    camera.rotation.set(0, 0, 0);
    camera.rotation.order = "YXZ";
    camera.rotation.y = e.lacet;
    camera.rotation.x = 0.04 + pas * 0.15;
    camera.rotation.z = pas * 0.25;
    const cam = camera as THREE.PerspectiveCamera;
    const fov = size.width < size.height ? 72 : 58;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cibleCle.updateMatrixWorld();
  });

  return (
    <>
      <hemisphereLight args={["#f2f7fa", "#7d8388", 0.35]} />
      <primitive object={cibleCle} />
      {/* la lumière de l'oculus : un soleil haut, qui dessine les arches au sol */}
      <directionalLight
        target={cibleCle}
        position={[3, 20, 4]}
        intensity={1.5}
        color="#f4f9ff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />
      <Architecture langue={langue} eclat={eclat} />
      <Arches onChoix={onChoix} onSurvol={onSurvol} />
    </>
  );
});

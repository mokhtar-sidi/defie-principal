"use client";

/**
 * Regard à 360° (état « Pièce » de l'expérience) : le visiteur est debout au centre de la salle.
 *  - OrbitControls dont la cible est collée à la caméra (≈ 12 cm) : on pivote sur place ;
 *    zoom et déplacement coupés, regard borné (on baisse les yeux vers les socles, on lève peu la tête), inertie.
 *  - « Tourner vers la pièce » (Précédent / Suivant, liste, étiquette, clic) = vol temporel de la caméra ;
 *    interrompu dès que le visiteur reprend la main. Avec « réduire les animations » : la caméra saute.
 *  - Quand on fixe un très petit objet (médaille, bague, composant), le champ se resserre doucement (on s'approche du regard).
 *  - Décalage du cadrage (`composeX`) pour laisser la place au panneau de gauche, sans tourner la caméra.
 *  - Les étiquettes DOM sont ancrées sur la 3D : positions projetées à chaque image, écrites directement
 *    dans le DOM (aucun rendu React par image).
 */
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { BASE_FOV, EYE_Y, LOOK_DOWN, LOOK_UP, type SlotLayout } from "./layout";
import { DOOR_ANCHOR } from "./RoomWall";

/** Distance entre la caméra et la cible : le « pivot de la tête ». */
const RC = 0.12;
const TARGET: [number, number, number] = [0, EYE_Y, 0];
/** Demi-largeurs d'étiquettes (px), mesurées à la première apparition. */
const halfWidths = new WeakMap<HTMLElement, number>();

export interface Aim {
  index: number;
  /** Change à chaque demande, même vers la même pièce (le regard revient alors vers elle). */
  nonce: number;
}

interface Props {
  slots: SlotLayout[];
  aim: Aim;
  reducedMotion: boolean;
  /** Fraction de la largeur dont on décale le sujet vers la droite (panneau à gauche). */
  composeX: number;
  labelRefs: MutableRefObject<(HTMLElement | null)[]>;
  doorLabelRef: MutableRefObject<HTMLElement | null>;
  /** Étiquettes à afficher (pièces dans le filtre). */
  shown: boolean[];
  exiting: boolean;
  onDragStart: () => void;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Tween {
  t: number;
  dur: number;
  a0: number;
  a1: number;
  p0: number;
  p1: number;
}

export function LookRig({ slots, aim, reducedMotion, composeX, labelRefs, doorLabelRef, shown, exiting, onDragStart }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const getState = useThree((s) => s.get);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const gl = useThree((s) => s.gl);
  // Tactile : un glissement vertical fait défiler la page (la scène n'occupe qu'une partie de l'écran sur mobile),
  // un glissement horizontal fait tourner le regard. OrbitControls pose `touch-action: none` : on l'assouplit ici.
  useEffect(() => {
    const el = gl.domElement;
    const coarse = window.matchMedia("(pointer: coarse)");
    const apply = () => {
      el.style.touchAction = coarse.matches ? "pan-y" : "none";
    };
    apply();
    coarse.addEventListener("change", apply);
    return () => coarse.removeEventListener("change", apply);
  }, [gl]);
  // DEBUG-SALLE (à retirer) : accès aux internes de la scène depuis les scripts de capture
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __salle?: unknown }).__salle = { get: getState };
    return () => {
      delete (window as unknown as { __salle?: unknown }).__salle;
    };
  }, [getState]);
  const tween = useRef<Tween | null>(null);
  const viewKey = useRef("");
  /** Bord droit du panneau de gauche dans le repère du canevas (px) : les étiquettes s'effacent avant de passer dessous. */
  const insetLeft = useRef(0);
  const exit = useRef<{ t: number; base: THREE.Vector3; dir: THREE.Vector3 } | null>(null);
  const tmp = useMemo(
    () => ({ v: new THREE.Vector3(), d: new THREE.Vector3(), w: new THREE.Vector3(), cam: new THREE.Vector3() }),
    [],
  );

  /** Angles OrbitControls (azimut, polaire) qui regardent vers la pièce `i`. */
  const anglesFor = useMemo(
    () => (i: number) => {
      const s = slots[Math.max(0, Math.min(slots.length - 1, i))];
      if (!s) return { a: 0, p: Math.PI / 2 }; // salle sans pièce : on regarde droit devant
      const pitch = clamp(s.aimPitch, -LOOK_DOWN + 0.03, LOOK_UP - 0.03);
      return { a: -s.theta, p: Math.PI / 2 + pitch };
    },
    [slots],
  );

  // directions (depuis les yeux) vers chaque pièce : sert au resserrement du champ
  const dirs = useMemo(() => slots.map((s) => new THREE.Vector3(s.x, s.focusY - EYE_Y, s.z).normalize()), [slots]);
  const anchors = useMemo(() => slots.map((s) => new THREE.Vector3(s.x, s.labelY, s.z)), [slots]);
  const doorAnchor = useMemo(() => new THREE.Vector3(...DOOR_ANCHOR), []);

  const place = (a: number, p: number) => {
    const sp = Math.sin(p);
    camera.position.set(TARGET[0] + RC * sp * Math.sin(a), TARGET[1] + RC * Math.cos(p), TARGET[2] + RC * sp * Math.cos(a));
    camera.lookAt(TARGET[0], TARGET[1], TARGET[2]);
  };

  // pose initiale : le regard est déjà posé sur la première pièce (aucun vol à l'arrivée)
  useLayoutEffect(() => {
    const { a, p } = anglesFor(aim.index);
    camera.fov = BASE_FOV;
    place(a, p);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // vol vers la pièce demandée
  const lastNonce = useRef(aim.nonce);
  useEffect(() => {
    if (aim.nonce === lastNonce.current) return;
    lastNonce.current = aim.nonce;
    const c = controlsRef.current;
    const goal = anglesFor(aim.index);
    const a0 = c ? c.getAzimuthalAngle() : goal.a;
    const p0 = c ? c.getPolarAngle() : goal.p;
    // plus court chemin autour du cercle
    let da = goal.a - a0;
    da = ((((da + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const a1 = a0 + da;
    if (reducedMotion) {
      tween.current = null;
      place(a1, goal.p);
      return;
    }
    const dist = Math.hypot(da, goal.p - p0);
    tween.current = { t: 0, dur: clamp(0.6 + dist * 0.5, 0.65, 1.35), a0, a1, p0, p1: goal.p };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aim.nonce]);

  // sortie : la caméra recule
  useEffect(() => {
    if (!exiting) return;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    exit.current = { t: 0, base: camera.position.clone(), dir };
    tween.current = null;
    if (controlsRef.current) controlsRef.current.enabled = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exiting]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.25);

    /* 1. vol programmé */
    const tw = tween.current;
    if (tw) {
      tw.t += dt;
      const k = easeInOut(clamp(tw.t / tw.dur, 0, 1));
      place(tw.a0 + (tw.a1 - tw.a0) * k, tw.p0 + (tw.p1 - tw.p0) * k);
      if (tw.t >= tw.dur) tween.current = null;
    }

    /* 2. sortie : recul + champ qui s'élargit */
    const ex = exit.current;
    if (ex) {
      ex.t = Math.min(1, ex.t + dt / 0.75);
      const k = ex.t * ex.t * ex.t;
      camera.position.copy(ex.base).addScaledVector(ex.dir, -2.2 * k);
    }

    /* 3. champ de vision : resserré sur les petits objets qu'on fixe, élargi à la sortie */
    camera.getWorldDirection(tmp.d);
    let reduction = 0;
    for (let i = 0; i < slots.length; i++) {
      if (!shown[i]) continue;
      const ang = Math.acos(clamp(tmp.d.dot(dirs[i]), -1, 1));
      reduction = Math.max(reduction, (1 - slots[i].zoomK) * smooth(0.42, 0.1, ang));
    }
    const fovGoal = exit.current ? BASE_FOV + 16 * exit.current.t : BASE_FOV * (1 - reduction);
    const prevFov = camera.fov;
    camera.fov = reducedMotion ? fovGoal : THREE.MathUtils.damp(camera.fov, fovGoal, 4, dt);

    /* 4. cadrage décalé (panneau à gauche) */
    const key = `${size.width}x${size.height}:${composeX}`;
    let projDirty = Math.abs(camera.fov - prevFov) > 0.005;
    if (key !== viewKey.current) {
      viewKey.current = key;
      if (composeX > 0.001) camera.setViewOffset(size.width, size.height, -composeX * size.width, 0, size.width, size.height);
      else camera.clearViewOffset();
      projDirty = true;
      // le panneau ne recouvre la scène que lorsque le cadrage est décalé (bureau) ; sinon la scène a toute la place
      const panel = composeX > 0.001 ? document.querySelector<HTMLElement>("[data-salle-panel]") : null;
      insetLeft.current = panel ? Math.max(0, panel.getBoundingClientRect().right - gl.domElement.getBoundingClientRect().left) : 0;
    }
    if (projDirty) camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    /* 5. étiquettes ancrées sur la 3D */
    const W = size.width;
    const H = size.height;
    const cam = camera.position;
    const place2 = (el: HTMLElement | null, anchor: THREE.Vector3, on: boolean, near: number) => {
      if (!el) return;
      const hide = () => {
        if (el.dataset.on !== "0") {
          el.dataset.on = "0";
          el.style.visibility = "hidden"; // hors de l'ordre de tabulation et des clics
          el.style.opacity = "0";
        }
      };
      tmp.w.copy(anchor).sub(cam);
      const dist = tmp.w.length();
      if (!on || tmp.d.dot(tmp.w) <= 0.2) return hide();
      tmp.v.copy(anchor).project(camera);
      const x = (tmp.v.x * 0.5 + 0.5) * W;
      const y = (-tmp.v.y * 0.5 + 0.5) * H;
      // largeur de l'étiquette (mesurée une seule fois) : elle s'efface avant de déborder du cadre
      let half = halfWidths.get(el);
      if (half === undefined) {
        half = el.offsetWidth / 2 || 70;
        halfWidths.set(el, half);
      }
      if (y < -60 || y > H + 160) return hide();
      const room = Math.min(x - half - insetLeft.current, W - x - half); // marge visible de chaque côté de l'étiquette
      // opacité selon la profondeur (plus loin = plus discret) et selon la proximité des bords
      const depth = clamp(1.12 - (dist - near) * 0.11, 0.55, 1);
      const opacity = depth * smooth(-6, 30, room);
      if (opacity < 0.04) return hide();
      if (el.dataset.on !== "1") {
        el.dataset.on = "1";
        el.style.visibility = "visible";
      }
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,calc(-100% - var(--leader, 54px)))`;
      el.style.zIndex = String(2000 - Math.round(dist * 100));
    };
    for (let i = 0; i < anchors.length; i++) place2(labelRefs.current[i] ?? null, anchors[i], Boolean(shown[i]), 1.7);
    place2(doorLabelRef.current, doorAnchor, true, 6);

  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={TARGET}
      enablePan={false}
      enableZoom={false}
      enableDamping={!reducedMotion}
      dampingFactor={0.085}
      rotateSpeed={-0.34}
      minPolarAngle={Math.PI / 2 - LOOK_DOWN}
      maxPolarAngle={Math.PI / 2 + LOOK_UP}
      onStart={() => {
        tween.current = null; // le visiteur reprend la main : le vol s'interrompt
        onDragStart();
      }}
    />
  );
}

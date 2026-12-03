"use client";

/**
 * Fond 3D de la visite : la maquette du musée (dessinée au trait) sur laquelle la caméra VOLE à chaque étape.
 * Les poses viennent de `POSES` (museumLayout.ts) ; la maquette peut être explorée (glisser = tourner, molette = zoom,
 * OrbitControls bornés), elle tourne très lentement, et la caméra reprend son vol à la prochaine étape.
 * La maquette est recadrée dans la zone libre (entre la liste des étapes et le panneau) avec `setViewOffset`.
 * Importé dynamiquement (ssr:false) : three n'est téléchargé qu'avec la 3D.
 */
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type * as THREE from "three";
import { CameraRig } from "@/components/three/CameraRig";
import { LabelsLayer, ModelLabel } from "@/components/three/ModelLabel";
import { MuseumBuilding } from "@/components/three/MuseumBuilding";
import SceneCanvas from "@/components/three/SceneCanvas";
import { LIEUX, fitPoseToAspect, type LieuSlug } from "@/components/three/museumLayout";
import type { NumeroEtape } from "@/data/visite";
import { ETAPE_DU_LIEU, LIEU_DE_L_ETAPE, LIEUX_RACONTES, poseDeLEtape } from "./lieux";
import styles from "./VisiteBackdrop.module.css";

interface Props {
  etape: NumeroEtape;
  /** Zone libre de la page : la maquette y est centrée. */
  libreRef: RefObject<HTMLElement | null>;
  /** La photographie de la cour recouvre tout : on suspend le rendu. */
  couvert: boolean;
  /** Opacité des murs de la maquette, de 0 (invisibles) à 1 (pleins). */
  coque: number;
  onReady: () => void;
  onGo: (n: number) => void;
}

/** Bornes plus larges que celles du plan : les poses de la visite (façade à hauteur d'yeux…) doivent rester intactes. */
const LIMITES = { minPolar: 0.3, maxPolar: 1.52, minDistance: 4, maxDistance: 95 };

/**
 * Proportions de la zone libre (arrondies au dixième : on ne relance pas un vol à chaque pixel de redimensionnement).
 * `null` tant qu'elle n'est pas mesurée : le canvas n'est monté qu'ensuite, pour que la pose de départ soit la bonne.
 */
function useAspectLibre(libreRef: RefObject<HTMLElement | null>) {
  const [aspect, setAspect] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = libreRef.current;
    if (!el) {
      setAspect(1.4);
      return;
    }
    const lire = () => {
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1 ? Math.round((r.width / r.height) * 10) / 10 : 1.4;
    };
    setAspect(lire());
    const ro = new ResizeObserver(() => setAspect(lire()));
    ro.observe(el);
    return () => ro.disconnect();
  }, [libreRef]);
  return aspect;
}

/** Centre la maquette dans la zone libre plutôt que dans tout le canvas (le panneau et la liste des étapes la recouvrent). */
function Recadrage({ libreRef }: { libreRef: RefObject<HTMLElement | null> }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const libre = libreRef.current;
    if (!libre) return;
    const canvas = gl.domElement;
    const appliquer = () => {
      const c = canvas.getBoundingClientRect();
      const f = libre.getBoundingClientRect();
      if (c.width < 2 || c.height < 2 || f.width < 2 || f.height < 2) {
        camera.clearViewOffset();
      } else {
        const dx = (f.left + f.right) / 2 - (c.left + c.right) / 2;
        const dy = (f.top + f.bottom) / 2 - (c.top + c.bottom) / 2;
        camera.setViewOffset(c.width, c.height, -dx, -dy, c.width, c.height);
      }
      invalidate();
    };
    appliquer();
    const ro = new ResizeObserver(appliquer);
    ro.observe(libre);
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      camera.clearViewOffset();
    };
  }, [camera, gl, libreRef, size.width, size.height, invalidate]);

  return null;
}

export default function Backdrop3D(props: Props) {
  const aspect = useAspectLibre(props.libreRef);
  return aspect === null ? null : <Scene3D {...props} aspect={aspect} />;
}

function Scene3D({ etape, libreRef, couvert, coque, onReady, onGo, aspect }: Props & { aspect: number }) {
  const calque = useRef<HTMLDivElement>(null);
  const [survol, setSurvol] = useState<LieuSlug | null>(null);
  const [enVol, setEnVol] = useState(false);
  const lieu = LIEU_DE_L_ETAPE[etape];
  const pose = useMemo(() => fitPoseToAspect(poseDeLEtape(etape), aspect), [etape, aspect]);
  const depart = useRef(pose).current;
  // Une étiquette pour le lieu de l'étape (posée à l'arrivée de la caméra) et pour le lieu survolé : les autres sortiraient du cadre.
  const etiquettes = enVol ? [] : LIEUX_RACONTES.filter((s) => s === lieu || s === survol);

  const aller = (slug: LieuSlug) => {
    const n = ETAPE_DU_LIEU[slug];
    if (n) onGo(n);
  };

  return (
    <div className={styles.scene3d}>
      <SceneCanvas
        className={styles.canvas}
        poster={null}
        frameloop={couvert ? "never" : "always"}
        camera={{ position: depart.position, fov: depart.fov, near: 0.1, far: 400 }}
        onReady={onReady}
      >
        <MuseumBuilding
          shellOpacity={coque}
          active={lieu}
          hovered={survol}
          onHover={(s) => setSurvol(s && ETAPE_DU_LIEU[s] ? s : null)}
          onSelect={aller}
        />
        <CameraRig
          initial={depart}
          pose={pose}
          duration={1.9}
          limits={LIMITES}
          autoRotate
          autoRotateSpeed={0.1}
          onFlightStart={() => setEnVol(true)}
          onArrive={() => setEnVol(false)}
        />
        <Recadrage libreRef={libreRef} />
        {etiquettes.map((slug) => (
          <ModelLabel
            key={slug}
            portal={calque}
            position={LIEUX[slug].centre}
            offset={LIEUX[slug].decalage}
            active={lieu === slug}
            hovered={survol === slug}
            onHover={(sur) => setSurvol(sur ? slug : null)}
            onSelect={() => aller(slug)}
            fade={[34, 100]}
          >
            {LIEUX[slug].label}
          </ModelLabel>
        ))}
      </SceneCanvas>
      <LabelsLayer ref={calque} className={styles.etiquettes} />
    </div>
  );
}

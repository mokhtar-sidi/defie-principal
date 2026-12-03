"use client";

/**
 * Étiquette DOM ancrée sur un point de la scène 3D, avec trait de rappel (grammaire « Saydnaya » :
 * petit bloc encre à capitales relié à la pièce). À monter DANS un <Canvas>.
 *
 * Les étiquettes sont rendues dans un calque DOM à part (<LabelsLayer/>), HORS de l'élément aria-hidden du canvas :
 *
 *   const labels = useRef<HTMLDivElement>(null);
 *   <div className="stage">                       // parent positionné (position: relative)
 *     <SceneCanvas poster={…}>
 *       <ModelLabel portal={labels} position={LIEUX.energie.ancre} offset={LIEUX.energie.decalage}
 *                   hovered={hover === "energie"} active={active === "energie"}
 *                   onHover={(o) => setHover(o ? "energie" : null)} onSelect={() => go("energie")}>Salle Énergie</ModelLabel>
 *     </SceneCanvas>
 *     <LabelsLayer ref={labels} />
 *   </div>
 *
 * Par défaut une étiquette est un repère souris/tactile REDONDANT (aria-hidden, hors ordre de tabulation) : la liste DOM
 * équivalente (panneau, liste de pièces) porte la navigation clavier et lecteur d'écran. `tabbable` la rend focalisable.
 * L'opacité baisse avec la distance (comme l'original) ; ×1,1 au survol / à l'activation.
 */
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { forwardRef, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import styles from "./ModelLabel.module.css";

/** Calque DOM superposé à la scène, destiné à recevoir les étiquettes. */
export const LabelsLayer = forwardRef<HTMLDivElement, { className?: string }>(function LabelsLayer({ className }, ref) {
  return <div ref={ref} className={[styles.layer, className].filter(Boolean).join(" ")} />;
});

export interface ModelLabelProps {
  /** Point d'ancrage (coordonnées locales du parent dans la scène). */
  position: [number, number, number];
  /** Décalage écran (px) du bloc par rapport à l'ancre ; un trait relie les deux. Défaut [56, −60]. */
  offset?: [number, number];
  /** Calque DOM qui reçoit l'étiquette (voir <LabelsLayer/>). */
  portal?: RefObject<HTMLElement | null>;
  hovered?: boolean;
  active?: boolean;
  onHover?: (over: boolean) => void;
  onSelect?: () => void;
  /** Distances caméra→ancre entre lesquelles l'opacité passe de 1 à ~0,38. Défaut [20, 55]. */
  fade?: [number, number];
  /** Focalisable au clavier (sinon aria-hidden + tabIndex −1 : repère visuel redondant). */
  tabbable?: boolean;
  /** Nom accessible quand `tabbable`. */
  label?: string;
  children: ReactNode;
}

export function ModelLabel({ position, offset = [56, -60], portal, hovered, active, onHover, onSelect, fade = [20, 55], tabbable = false, label, children }: ModelLabelProps) {
  const group = useRef<THREE.Group>(null);
  const box = useRef<HTMLDivElement>(null);
  const world = useRef(new THREE.Vector3());
  const [dx, dy] = offset;

  useFrame(({ camera }) => {
    const g = group.current;
    const el = box.current;
    if (!g || !el) return;
    g.getWorldPosition(world.current);
    const d = camera.position.distanceTo(world.current);
    const t = THREE.MathUtils.clamp((d - fade[0]) / (fade[1] - fade[0]), 0, 1);
    el.style.opacity = hovered || active ? "1" : String(1 - 0.62 * t);
  });

  return (
    <group ref={group} position={position}>
      <Html zIndexRange={[40, 10]} portal={portal as RefObject<HTMLElement> | undefined} pointerEvents="none">
        <div
          ref={box}
          className={styles.anchor}
          data-over={hovered ? "true" : undefined}
          data-active={active ? "true" : undefined}
          style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, "--ty": dy <= 0 ? "-100%" : "0%" } as CSSProperties}
        >
          <svg className={styles.leader} width="1" height="1" aria-hidden="true" focusable="false">
            <line x1="0" y1="0" x2={dx} y2={dy} />
            <circle cx="0" cy="0" r="2.6" />
          </svg>
          <button
            type="button"
            className={styles.tag}
            tabIndex={tabbable ? 0 : -1}
            aria-hidden={tabbable ? undefined : true}
            aria-label={tabbable ? label : undefined}
            aria-pressed={tabbable && active !== undefined ? active : undefined}
            onPointerEnter={(e) => {
              if (e.buttons === 0) onHover?.(true);
            }}
            onPointerLeave={() => onHover?.(false)}
            onFocus={() => onHover?.(true)}
            onBlur={() => onHover?.(false)}
            onClick={onSelect}
          >
            {children}
          </button>
        </div>
      </Html>
    </group>
  );
}

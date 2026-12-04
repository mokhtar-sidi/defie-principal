"use client";

/**
 * Objets communs à l'ouverture et à la fin du récit.
 * Le cadran 2006 → 2046 : anneau de laiton dressé sur un socle de pierre, une encoche par année ;
 * le passé en laiton, le futur en verre lumineux, 2026 marqué par une aiguille.
 */
import { useFrame } from "@react-three/fiber";
import { useRef, type ComponentType } from "react";
import type * as THREE from "three";
import { Boite, Cyl, M, Sphere, Tore } from "../kit";

const DEBUT = 2006;
const FIN = 2046;
const PRESENT = 2026;
const R = 0.62;

function Cadran() {
  const aiguille = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (aiguille.current) aiguille.current.rotation.z = -angle(PRESENT) + Math.sin(clock.elapsedTime * 0.8) * 0.015;
  });
  const n = FIN - DEBUT;
  return (
    <group>
      {/* socle */}
      <Boite w={0.9} h={0.12} d={0.42} r={0.02} m={M.peint("#d9d2c4", 0.7)} position={[0, 0.06, 0]} />
      <Boite w={0.7} h={0.05} d={0.32} r={0.015} m={M.laiton()} position={[0, 0.145, 0]} />
      <Cyl r={0.05} h={0.12} m={M.laiton()} position={[0, 0.22, 0]} />
      <group position={[0, 0.28 + R, 0]}>
        {/* anneau */}
        <Tore R={R} r={0.035} m={M.laiton()} s={128} />
        <Tore R={R - 0.09} r={0.008} m={M.aluSombre()} s={128} />
        {/* encoches : une par année */}
        {Array.from({ length: n + 1 }, (_, i) => {
          const an = DEBUT + i;
          const a = angle(an);
          const futur = an > PRESENT;
          const long = an % 10 === 6 || an === PRESENT;
          return (
            <group key={an} rotation={[0, 0, -a]}>
              <Boite
                w={0.014}
                h={long ? 0.1 : 0.055}
                d={0.03}
                m={futur ? M.lumiere("#45d6ff", 1.4) : M.laiton()}
                position={[0, R - 0.035 - (long ? 0.05 : 0.0275), 0]}
              />
            </group>
          );
        })}
        {/* aiguille sur 2026 */}
        <group ref={aiguille}>
          <Boite w={0.02} h={R - 0.12} d={0.012} m={M.noir()} position={[0, (R - 0.12) / 2, 0.03]} />
        </group>
        <Sphere r={0.035} m={M.laiton()} position={[0, 0, 0.03]} />
      </group>
    </group>
  );
}

/** Angle d'une année sur le cadran : 2006 en bas à gauche, 2046 en bas à droite, 2026 en haut. */
function angle(an: number) {
  const t = (an - DEBUT) / (FIN - DEBUT);
  return (-0.8 + 1.6 * t) * Math.PI;
}

export const MODELES_COMMUNS: Record<string, ComponentType> = {
  cadran: Cadran,
};

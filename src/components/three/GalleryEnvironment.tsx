"use client";

import { Environment, Lightformer } from "@react-three/drei";

/**
 * Environnement de galerie 100 % procédural (aucun HDR téléchargé → fonctionne hors ligne).
 * Des panneaux lumineux (Lightformer) donnent des reflets nets au laiton, au verre et à la pierre :
 * les métaux ne reflètent QUE l'environnement, il doit donc être généreux autour de l'objet.
 * À placer UNE fois par scène.
 */
export function GalleryEnvironment({
  intensity = 1,
  warm = "#ffd7a1",
  cool = "#8f98ff",
}: {
  intensity?: number;
  warm?: string;
  cool?: string;
}) {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={intensity}>
      <color attach="background" args={["#0b0b0f"]} />
      {/* grand plafonnier chaud */}
      <Lightformer form="rect" intensity={3.4} color={warm} position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[12, 6, 1]} />
      {/* panneau de face (derrière la caméra) : fait chanter le laiton vu de face */}
      <Lightformer form="rect" intensity={2.2} color={warm} position={[0, 2.5, 7]} rotation-y={Math.PI} scale={[12, 4, 1]} />
      {/* bandeaux latéraux */}
      <Lightformer form="rect" intensity={2.4} color={warm} position={[-6, 2.5, -1]} rotation-y={Math.PI / 2} scale={[5, 3.5, 1]} />
      <Lightformer form="rect" intensity={1.8} color={cool} position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[5, 3.5, 1]} />
      {/* contre-jour froid, au fond */}
      <Lightformer form="rect" intensity={1.6} color={cool} position={[0, 3, -8]} scale={[10, 4, 1]} />
      {/* rebond du sol, sable chaud */}
      <Lightformer form="rect" intensity={0.7} color="#e3bf9e" position={[0, -2.5, 0]} rotation-x={-Math.PI / 2} scale={[14, 14, 1]} />
      {/* petit anneau : point brillant dans le laiton */}
      <Lightformer form="ring" intensity={5} color="#fff1d6" position={[2, 4, 3]} rotation-x={Math.PI / 3} scale={1.8} />
    </Environment>
  );
}

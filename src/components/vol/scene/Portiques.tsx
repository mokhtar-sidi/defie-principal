"use client";

/**
 * Les portiques d'autoroute : un par année, au-dessus de la route, que la voiture voit venir puis passe dessous.
 * Panneau sombre, l'année en grand (couleur de l'époque), l'invention en blanc : lisible d'un coup d'œil.
 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { PAS, mondeEn, type Etape } from "../monde";
import { cheminX, reliefSol } from "../trajet";

/** Distance du portique avant le point de l'année (m) : on le lit en approchant. */
export const AVANCE_PORTIQUE = 140;

const ACCENT: Record<string, string> = { passe: "#f0b65a", futur: "#62e0ff", alerte: "#ff5a47", guerre: "#ff5a47", temps: "#b39dff", paix: "#ffd27a" };

function dessiner(c: HTMLCanvasElement, annee: string, texte: string, accent: string) {
  const x = c.getContext("2d")!;
  const W = c.width;
  const H = c.height;
  x.fillStyle = "#14171b";
  x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(255,255,255,0.85)";
  x.lineWidth = 10;
  x.strokeRect(14, 14, W - 28, H - 28);
  x.textBaseline = "middle";
  x.font = `400 ${Math.round(H * 0.56)}px "Instrument Serif", Georgia, serif`;
  x.fillStyle = accent;
  const wa = x.measureText(annee).width;
  let t = Math.round(H * 0.3);
  x.font = `600 ${t}px "Inter Variable", system-ui, sans-serif`;
  while (x.measureText(texte).width > W - wa - 160 && t > 20) {
    t -= 2;
    x.font = `600 ${t}px "Inter Variable", system-ui, sans-serif`;
  }
  const wt = x.measureText(texte).width;
  const x0 = (W - (wa + 60 + wt)) / 2;
  x.font = `400 ${Math.round(H * 0.56)}px "Instrument Serif", Georgia, serif`;
  x.fillStyle = accent;
  x.fillText(annee, x0, H / 2 + 4);
  x.font = `600 ${t}px "Inter Variable", system-ui, sans-serif`;
  x.fillStyle = "#ffffff";
  x.fillText(texte, x0 + wa + 60, H / 2 + 2);
}

function Portique({ etape, i, etapes }: { etape: Etape; i: number; etapes: Etape[] }) {
  const z = -i * PAS - AVANCE_PORTIQUE;
  const cx = cheminX(z);
  const y = reliefSol(cx, z, mondeEn(etapes, i).desert);
  const cap = Math.atan2(-(cheminX(z - 1) - cheminX(z + 1)) / 2, 1);
  const { canvas, tex } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1400;
    canvas.height = 300;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { canvas, tex };
  }, []);
  useEffect(() => {
    const go = () => {
      dessiner(canvas, String(etape.annee), etape.banderole, ACCENT[etape.ciel] ?? "#f0b65a");
      tex.needsUpdate = true;
    };
    go();
    document.fonts?.ready.then(go);
  }, [canvas, tex, etape]);
  const acier = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8c939a", metalness: 0.85, roughness: 0.42 }), []);
  const panneau = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.35 }), [tex]);
  return (
    <group position={[cx, y, z]} rotation={[0, cap, 0]}>
      {[-15, 15].map((dx) => (
        <mesh key={dx} position={[dx, 4.5, 0]} material={acier} castShadow>
          <boxGeometry args={[0.6, 9, 0.6]} />
        </mesh>
      ))}
      <mesh position={[0, 8.6, 0]} material={acier} castShadow>
        <boxGeometry args={[31, 0.6, 0.9]} />
      </mesh>
      {/* le panneau, face aux conducteurs (qui roulent vers −Z) */}
      <mesh position={[0, 7.1, 0.5]} material={panneau} castShadow>
        <boxGeometry args={[16, 3.4, 0.15]} />
      </mesh>
    </group>
  );
}

export function Portiques({ etapes }: { etapes: Etape[] }) {
  return (
    <>
      {etapes.map((e, i) => (
        <Portique key={e.annee} etape={e} i={i} etapes={etapes} />
      ))}
    </>
  );
}

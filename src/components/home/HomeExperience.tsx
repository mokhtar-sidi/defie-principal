"use client";

import { useCallback, useState } from "react";
import { useQuality } from "@/lib/quality";
import { HomeClassic } from "./HomeClassic";
import HomeScrolly from "./HomeScrolly";

/**
 * Écran d'accueil. Par défaut : la version immersive (maquette 3D qui tourne, plongée par la porte verte, galerie).
 * Version classique (même contenu, défilement ordinaire, sans zone épinglée) si le mode léger est choisi,
 * si WebGL est absent ou si la scène 3D échoue.
 */
export function HomeExperience() {
  const { ready, use3D } = useQuality();
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  const classic = ready && (!use3D || failed);
  return classic ? <HomeClassic /> : <HomeScrolly onFail={onFail} />;
}

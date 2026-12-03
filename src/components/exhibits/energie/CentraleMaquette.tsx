"use client";

/**
 * Maquette de la centrale solaire Cheikh Zayed (15 MW, Nouakchott, 2013) — pièce documentée.
 * Socle en noyer à liseré de laiton (≈ 0,90 × 0,60 m), sable texturé, cinq rangées de modules inclinés,
 * bâtiment technique à porte verte patinée, câbles, palmiers, acacias et clôture.
 * Origine = centre de la base ; y = 0 = dessus du socle d'exposition ; 1 unité = 1 m (taille de maquette).
 */
import type { ExhibitProps } from "../types";
import { Building } from "./centrale/Building";
import { Cables } from "./centrale/Cables";
import { Fence } from "./centrale/Fence";
import { Ground } from "./centrale/Ground";
import { Panels } from "./centrale/Panels";
import { Vegetation } from "./centrale/Vegetation";
import { DebugStats } from "./shared/DebugStats";

export default function CentraleMaquette(_props: ExhibitProps) {
  return (
    <DebugStats label="centrale">
      <Ground />
      <Panels />
      <Building />
      <Cables />
      <Fence />
      <Vegetation />
    </DebugStats>
  );
}

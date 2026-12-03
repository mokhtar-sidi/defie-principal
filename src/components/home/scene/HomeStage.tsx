"use client";

import type { MutableRefObject } from "react";
import SceneCanvas from "@/components/three/SceneCanvas";
import { POSES } from "@/components/three/museumLayout";
import { HomePoster } from "../HomePoster";
import type { SceneLayout } from "../layout";
import type { HomeDriver } from "../timeline";
import HomeScene from "./HomeScene";

interface HomeStageProps {
  driver: MutableRefObject<HomeDriver>;
  layout: MutableRefObject<SceneLayout>;
  reducedMotion: boolean;
  tier: "high" | "low";
}

/** Canevas de l'accueil : l'affiche (HomePoster) s'affiche tant que la 3D n'est pas prête ou si elle est indisponible. */
export default function HomeStage({ driver, layout, reducedMotion, tier }: HomeStageProps) {
  return (
    <SceneCanvas
      poster={<HomePoster />}
      camera={{ fov: POSES.hero.fov, near: 0.1, far: 240, position: POSES.hero.position }}
    >
      <HomeScene driver={driver} layout={layout} reducedMotion={reducedMotion} tier={tier} />
    </SceneCanvas>
  );
}

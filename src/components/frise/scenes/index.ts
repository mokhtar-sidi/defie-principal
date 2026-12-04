import type { ComponentType } from "react";
import type { SceneId } from "@/data/frise";
import * as F from "./futur";
import * as P from "./passe";
import type { SceneProps } from "./types";

/** Registre : une animation par chapitre. Le typage garantit qu'aucun chapitre n'est sans scène. */
export const SCENES: Record<SceneId, ComponentType<SceneProps>> = {
  cloud: P.Cloud,
  smartphone: P.Smartphone,
  android: P.Android,
  blockchain: P.Blockchain,
  electrique: P.Electrique,
  vision: P.Vision,
  comete: P.Comete,
  fusee: P.Fusee,
  go: P.Go,
  attention: P.Attention,
  trouNoir: P.TrouNoir,
  arn: P.Arn,
  webb: P.Webb,
  chat: P.Chat,
  lune: P.Lune,
  implant: P.Implant,
  traducteur: F.Traducteur,
  pilule: F.Pilule,
  robot: F.Robot,
  fusion: F.Fusion,
  egide: F.Egide,
  mars: F.Mars,
  teleportation: F.Teleportation,
  soulevement: F.Soulevement,
  bastion: F.Bastion,
  kennedy: F.Kennedy,
  paradoxe: F.Paradoxe,
  paix: F.Paix,
  message: F.Message,
};

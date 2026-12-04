import type { TextesScenes } from "@/i18n/dictionnaires";

export interface SceneProps {
  /** Ce que montre la scène, en une phrase (description accessible). */
  accroche: string;
  /** Textes montrés dans l'image, dans la langue de la page. */
  t: TextesScenes;
}

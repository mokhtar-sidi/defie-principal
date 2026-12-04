/**
 * Progression du chargement du monde 3D, lue par l'écran de chargement (`Chargeur.tsx`).
 * Étapes réelles, pas une animation de façade :
 *  1. moteur  : le code 3D se télécharge (avant que le monde ne soit monté) ;
 *  2. objets  : les objets Blender arrivent (fichiers comptés par le gestionnaire de chargement de three.js) ;
 *  3. lumière : les shaders sont compilés en arrière-plan avec tous les objets en place ;
 *  4. prêt    : la visite peut commencer (la marche d'entrée attend ce moment).
 */
export type Etape = "moteur" | "objets" | "lumiere" | "pret";

export interface EtatChargement {
  progres: number;
  etape: Etape;
}

let etat: EtatChargement = { progres: 0.04, etape: "moteur" };
const abonnes = new Set<() => void>();
const ORDRE: Etape[] = ["moteur", "objets", "lumiere", "pret"];

export const chargement = {
  lire: () => etat,
  /** La progression ne recule jamais, l'étape non plus. */
  maj(p: Partial<EtatChargement>) {
    const etape = p.etape && ORDRE.indexOf(p.etape) > ORDRE.indexOf(etat.etape) ? p.etape : etat.etape;
    const progres = Math.min(1, Math.max(etat.progres, p.progres ?? 0, etape === "pret" ? 1 : 0));
    if (etape === etat.etape && progres === etat.progres) return;
    etat = { progres, etape };
    abonnes.forEach((f) => f());
  },
  abonner(f: () => void) {
    abonnes.add(f);
    return () => {
      abonnes.delete(f);
    };
  },
  pret: () => etat.etape === "pret",
};

/** Ailes dont les objets réels sont installés (leur Suspense est résolu). */
const ailesPretes = new Set<number>();
export function objetsInstalles(aile: number, total: number) {
  ailesPretes.add(aile);
  chargement.maj({ progres: 0.25 + 0.6 * (ailesPretes.size / total) });
  if (ailesPretes.size >= total) chargement.maj({ etape: "lumiere", progres: 0.88 });
}

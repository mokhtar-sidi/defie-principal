import styles from "./HomePoster.module.css";

/**
 * Silhouette au trait du musée (socle rond, hall à coupole, porche et porte verte). Volontairement neutre : elle ne
 * fige aucun plan d'ailes, la maquette 3D (components/three) reste la référence. Couleur du trait = `color` du conteneur.
 * Sert d'affiche (HomePoster) et d'illustration de l'ouverture quand l'accueil est en version classique.
 */
export function MaquetteDrawing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 800 520" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round">
      {/* socle de la maquette : deux anneaux */}
      <ellipse cx="400" cy="300" rx="360" ry="168" />
      <ellipse cx="400" cy="300" rx="338" ry="156" strokeOpacity="0.55" />
      {/* hall rond, coupole et lanterne */}
      <ellipse cx="400" cy="296" rx="120" ry="57" />
      <path d="M280 296 L280 238 M520 296 L520 238" />
      <ellipse cx="400" cy="238" rx="120" ry="57" />
      <path d="M286 226 L400 160 L514 226" />
      <ellipse cx="400" cy="166" rx="34" ry="16" />
      <path d="M400 150 L400 120" />
      {/* porche et porte verte, face au visiteur */}
      <path d="M346 346 L454 346 L468 414 L332 414 Z" />
      <path d="M372 360 L428 360 L434 408 L366 408 Z" fill="#41725f" fillOpacity="0.55" stroke="#14141b" strokeOpacity="0.7" />
    </svg>
  );
}

/**
 * Affiche du SceneCanvas (rendu serveur, puis fondu vers la 3D) : l'ivoire de la maquette avec son quadrillage
 * d'architecte et la silhouette du musée. Les textes sont du DOM, déjà présents : l'affiche n'a pas besoin de les répéter.
 */
export function HomePoster() {
  return (
    <div className={styles.poster} aria-hidden="true">
      <div className={styles.grid} />
      <MaquetteDrawing className={styles.draw} />
    </div>
  );
}

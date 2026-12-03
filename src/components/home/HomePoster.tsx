import styles from "./HomePoster.module.css";

/**
 * Affiche du SceneCanvas (rendu serveur, puis fondu vers la 3D) : l'ivoire de la maquette avec son quadrillage
 * d'architecte et une silhouette au trait du musée (hall rond, trois ailes, porche). Le portrait et les textes sont
 * du DOM, déjà présents : l'affiche n'a pas besoin de les répéter.
 */
export function HomePoster() {
  return (
    <div className={styles.poster} aria-hidden="true">
      <div className={styles.grid} />
      <svg className={styles.draw} viewBox="0 0 800 520" preserveAspectRatio="xMidYMid meet" focusable="false">
        {/* sol de la maquette */}
        <ellipse cx="400" cy="300" rx="360" ry="168" />
        {/* aile Énergie (droite) : dents de scie */}
        <path d="M470 292 L702 238 L742 262 L510 318 Z" />
        <path d="M510 318 L742 262 L742 286 L510 342 Z" />
        <path d="M530 278 l22 -16 l22 14 l22 -16 l22 14 l22 -16 l22 14 l22 -16 l22 14" />
        {/* aile Santé (gauche) : voûte */}
        <path d="M330 292 L98 238 L58 262 L290 318 Z" />
        <path d="M290 318 L58 262 L58 286 L290 342 Z" />
        {/* aile Communication (fond) */}
        <path d="M376 222 L338 88 L398 76 L424 214 Z" />
        <path d="M338 88 L398 76 L402 100 L342 112 Z" />
        {/* hall rond */}
        <ellipse cx="400" cy="296" rx="92" ry="44" />
        <path d="M308 296 L308 252 M492 296 L492 252" />
        <ellipse cx="400" cy="252" rx="92" ry="44" />
        <path d="M312 244 L400 196 L488 244" />
        <ellipse cx="400" cy="200" rx="28" ry="13" />
        {/* porche et porte verte */}
        <path d="M352 338 L448 338 L460 398 L340 398 Z" />
        <path d="M376 352 L424 352 L430 392 L370 392 Z" className={styles.door} />
      </svg>
    </div>
  );
}

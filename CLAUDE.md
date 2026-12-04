# Mémoires de 2046 — frise animée (Équipe 404, Nuit de l'Info 2026)

Site bilingue (français par défaut sur `/`, anglais sur `/en`), Next.js 16 (App Router), une seule page :
**on traverse 2006 → 2046 en voiture**, au défilement (`src/components/vol/`).
- La voiture change avec les époques (essence, électrique, autonome, volante dès 2037, blindé en 2040-2041) ;
  chaque année est annoncée par un portique d'autoroute (année + invention) ; le monde autour change
  (`vol/monde.ts` : désert, ville, tours, verdure, solaire, route devenue jardin, ruines, voitures volantes,
  robots, planches volantes, piétons) ; le ciel et le soleil racontent les époques (nuit pendant la guerre).
- Une seule ligne de texte à l'écran ; « En savoir plus » ouvre le récit, l'animation explicative 2D et les sources.
- Performance (règles prouvées par la mesure) : ville découpée en tronçons d'une année (élimination hors champ) ;
  aucune lumière ajoutée ou retirée en cours de route (recompilation de tous les matériaux) ; shaders compilés
  au chargement (`compileAsync`) ; géométries mémorisées (une géométrie recréée au rendu fait recréer le maillage).
  Mesure : `node scripts/perf-frise.mjs --url … --vsync` (60 Hz réels).
- Animations explicatives 2D (SVG + CSS) dans chaque intertitre : démarrent au défilement, bouclent, Pause/Lecture.
- Système visuel (inspiré de la rigueur éditoriale d'aman.mr) : Instrument Serif / Inter / JetBrains Mono, jetons OKLCH
  dans `globals.css` uniquement, grille visible, filets au lieu d'ombres, une couleur d'accent par écran.
  « La lumière raconte » : `html[data-ciel]` change de ciel par époque (passé, futur, alerte, guerre, temps, paix).
  Refusés : verre dépoli, ombres floues, halos, dégradés décoratifs.

- **Récit** (décision du 3 déc. 2026) : 16 années réelles 2006-2024, chacune avec ses références (lues dans `src/data/collection.ts`) ;
  2026 = charnière « Aujourd'hui » ; 12 chapitres imaginés 2028-2046 inspirés du cinéma de science-fiction (film cité dans chaque chapitre),
  avec compte à rebours. Ce récit **remplace** les 17 futurs du PDF de l'équipe. Données : `src/data/frise.ts`.
- Tout futur est marqué « Scénario imaginé », en texte. Les machines et personnages sont originaux (inspiration citée, rien de copié).
- **Animations** : l'état de base d'un élément est son état FINAL ; l'animation part de l'état initial (`anim.module.css`).
  Un élément animé ne porte jamais d'attribut `transform` (le CSS l'écraserait) : positionner avec un groupe parent.
  Boucles finies (WCAG 2.2.2) ; `prefers-reduced-motion` = image finale directe. Seuls transform, opacity, stroke-dashoffset s'animent.
- Ajouter une année : un chapitre dans `frise.ts` + une scène dans `scenes/passe.tsx` ou `scenes/futur.tsx` + son entrée dans
  `scenes/index.ts` (le typage refuse un chapitre sans scène).
- Le vert vif `--lime-404` est réservé au focus clavier.
- Commandes : `npm run dev`, `npm run typecheck`, `node scripts/planche.mjs --url http://localhost:3000/` (image finale de chaque scène 2D),
  `node scripts/atelier.mjs --url http://localhost:3000 --ids voiture,montre:futur` (photo de modèles 3D, serveur de dev),
  `node scripts/perf-frise.mjs --url http://localhost:3000/` (images et appels de dessin au défilement), `node scripts/qa-all.mjs --routes /`.
- `src/data/collection.ts`, `src/data/pictos/` et `public/api-docs/` servent aussi au défi « curl-moi ça » (`scripts/openapi*`) : ne pas les casser.

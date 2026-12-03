# Mémoires de 2046

**Le musée numérique des réussites humaines de l'Équipe 404** — prototype pour la Nuit de l'Info 2026.

> En 2026, l'Équipe 404 revient d'un voyage en 2046. Ses souvenirs s'effacent : elle ouvre un musée pour raconter les réussites humaines de 2006 à 2046. Le premier parcours commence à Nouakchott, avec la clé d'une salle de lecture.
> *Question fil rouge : « Pourquoi avons-nous rapporté cette clé de 2046 ? »*

## Lancer

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

Aucune ressource réseau à l'exécution : polices auto-hébergées, environnement 3D procédural, aucune API.

## Parcours en trois minutes

1. **Accueil** (`/`) — galerie 3D à défilement : le portrait de la gardienne, puis la clé, puis les trois salles.
2. **Visite guidée** (`/visite`) — 4 étapes : la gardienne → la clé → la centrale de 2013 → la salle éclairée.
3. **La clé** (`/piece/cle-salle-de-lecture-2046`) — modèle 3D reconstitué d'après la photographie (deux faces, échelle de main), loupe sur la photo, détails cliquables.
4. **Souvenir** (`/souvenir`) — la cour dessinée au crayon, puis la lumière revient ; trajet de l'énergie en trois repères.
5. **Carnet** (`/carnet`) — « Garder ce souvenir dans mon carnet », puis le retrouver (persistant sur l'appareil).

Parcours libre : **Plan du musée** (`/plan`, coupe 3D) → **Salles** (`/salle/energie|sante|communication`) → **Fiches** (`/piece/<slug>`) → **Chronologie** (`/chronologie`).

## Pile

Next.js 16 (App Router) · React 19 · TypeScript · three.js + React Three Fiber + drei · GSAP ScrollTrigger · CSS Modules · Spectral + Source Sans 3.

- **Mode léger** : bouton « Mode léger » dans l'en-tête, ou `?mode=light` (ou WebGL absent) → images légères, mêmes informations, mêmes actions.
- **Réduction des animations** : respectée partout (changements instantanés).
- **Palette** tirée des photographies ; le vert vif de l'Équipe 404 n'est utilisé que pour la sélection et le focus clavier.

## Organisation du code

```
src/app/                 routes (une par écran)
src/components/ui/       en-tête, pied de page, cartel, pastille de statut, icônes
src/components/three/    socle 3D partagé (canvas robuste, environnement, sol, socle, faisceaux, poussière, clé)
src/components/exhibits/ les 12 pièces exposées en 3D (+ registre)
src/components/<écran>/  composants propres à chaque écran
src/data/                collection (12 pièces, sources) et textes de récit
src/lib/                 carnet (localStorage), qualité 3D/léger, navigation, GSAP
scripts/                 capture d'écran WebGL, vignettes, reconstitution de la clé
docs/                    brief, contrat d'architecture, maquettes, inspirations 3D
```

## Honnêteté du contenu

Les pièces **documentées** (2006, 2012, 2013, 2016, 2019, 2021) renvoient à leur source officielle. Tout ce qui date de 2027 à 2046 est **imaginé** et le dit (« Scénario imaginé », « Récit imaginé »). Toute parole attribuée à la gardienne appartient au récit fictif.
Le modèle 3D de la clé est **reconstitué d'après la photographie** fournie (silhouette et usure), ce n'est pas un scan.

## Outils de développement

- `node scripts/shot.mjs --url http://localhost:3000/plan --out .shots/plan.png` — capture WebGL headless + diagnostic (erreurs console, débordement horizontal).
- `/dev/exhibit/<slug>` — prévisualisation d'une pièce 3D (désactivée en production).
- `node scripts/capture-thumbs.mjs` — régénère `public/pieces/*.webp` depuis les modèles 3D.

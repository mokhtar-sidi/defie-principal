# Mémoires de 2046

Prototype de l'**Équipe 404** pour la Nuit de l'Info 2026 : le musée de 2046, en 3D, qui se souvient de 2006 à 2046.

On entre dans une rotonde de lumière et l'on choisit l'une des six galeries. On y marche à travers le temps sous des arcs
de lumière : ambre pour le réel, cyan pour les projections.

## L'expérience

Six ailes : santé et vivant, technologie, espace, intelligence artificielle, énergie et climat, défense et sécurité.
Chaque aile est une longue galerie avec au moins une pièce par année, de 2006 à 2046 (41 par aile, 246 au total).
On marche en faisant défiler la page, on regarde autour de soi en glissant à la souris, on clique sur une pièce
pour lire sa fiche. Une frise en bas de l'écran mène directement à n'importe quelle année.

| Période | Contenu |
| --- | --- |
| 2006 → 2026 | Des faits réels. Chaque pièce cite sa source et donne un ou deux chiffres vérifiés. |
| 2027 → 2046 | Des projections ancrées dans le réel. Chaque pièce prolonge un projet qui existe (feuille de route, mission prévue, essai clinique), nommé et sourcé. Elle est marquée « prévue » si le calendrier est officiel, « spéculative » sinon. |

Chaque aile présente 6 à 8 pièces majeures, modélisées en détail sur de grands socles. Les autres années montrent un
objet réel modélisé dans Blender (vaccin, smartphone, satellite, batterie…) dans une vitrine éclairée par en dessous.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:3000 (français), /en (anglais), /sante, /en/espace…
npm run typecheck
```

Pile :

- Next.js 16 (App Router), React 19, TypeScript, CSS Modules ;
- React Three Fiber et three.js.

Aucune ressource réseau n'est chargée à l'exécution : polices auto-hébergées, objets 3D écrits en code, éclairage de studio généré localement.

## Organisation

```text
src/data/exhibits.json            les 246 pièces (une seule source), contrôlées par scripts/verifier-exhibits.mjs
src/data/musee.ts                 types, ailes, emblèmes, modèles des pièces majeures
src/app/[lang]/page.tsx           l'entrée du musée (la rotonde en 3D)
src/app/[lang]/[aile]/page.tsx    une aile
src/components/musee/Musee.tsx    l'interface d'une aile : légende, frise des années, fiche
src/components/musee/Galerie.tsx  la galerie 3D (architecture, lumière, cristaux, pièces majeures, visiteur)
src/components/musee/atlas.ts     gravures, cartels et millésimes dessinés une fois dans des atlas
src/components/musee/Rotonde.tsx  l'entrée : la rotonde et le scénario (entrer, regarder, choisir, marcher)
src/components/musee/emblemes.ts  les 58 emblèmes au trait (fiches)
blender/                          les 58 objets réels (Python, Blender 5) → public/musee/objets/*.glb
src/components/theatre/           le kit de modélisation et les modèles 3D des pièces majeures
```

## Ajouter ou corriger une pièce

Modifier `src/data/exhibits.json`, puis `node scripts/verifier-exhibits.mjs --liens`. Le script refuse :

- une année sans pièce ;
- un statut incohérent avec l'année ;
- une pièce future sans projet réel (`basedOn`) ;
- un texte manquant dans une langue ;
- un emblème ou un modèle inconnu ;
- une adresse qui ne répond pas.

## Outils

```bash
node scripts/galerie.mjs --url http://localhost:3000 --aile sante --indices 0,6,20 [--mobile]   # photos de la galerie
node scripts/perf.mjs --url http://localhost:3000/sante --runs 3 --vsync                          # images par seconde
node scripts/atelier.mjs --url http://localhost:3000 --ids adn,eolienne-flottante                  # photo d'un modèle 3D
```

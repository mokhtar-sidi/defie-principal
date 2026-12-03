# Mémoires de 2046 — Le musée des réussites de l'Humanité, 2006 → 2046

Prototype web de l'**Équipe 404** pour la Nuit de l'Info 2026.

> En 2026, l'Équipe 404 revient d'un voyage en 2046 ; ses souvenirs s'effacent, alors elle ouvre ce musée pour raconter cinquante réussites humaines, de 2006 à 2046.

## Contenu

- **50 pièces**, exactement celles du document `Musee des reussites 2006-2046 (FR).pdf` :
  - **33 réussites réelles** (2006 → 2024), chacune avec une source vérifiée ;
  - **17 réussites imaginées** (2028 → 2046), toujours marquées « Scénario imaginé ».
- **4 salles** : Numérique et IA (16) · Espace et univers (14) · Santé et vivant (12) · Énergie et planète (8).
- **Aucune photographie** : chaque pièce a un pictogramme dessiné (`src/data/pictos/`), exposé en relief 3D sur une stèle ; quatre pièces ont un modèle 3D sur mesure (Curiosity, Falcon 9, Vikram, base lunaire).
- Fil rouge de la visite guidée, « La route de la Lune » : *Pourquoi une base sur la Lune en 2046 ?* — Curiosity (2012) → fusées réutilisables (2015) → Chandrayaan-3 (2023) → base lunaire (2046, imaginée), puis le souvenir de 2046.

## Les huit écrans

| Écran | Route |
|---|---|
| Accueil 3D (scrollytelling) | `/` |
| Plan du musée (maquette 3D au trait, 4 ailes) | `/plan` |
| Chronologie 2006 → 2046 (charnière 2026) | `/chronologie` |
| Salle thématique | `/salle/numerique` · `/salle/espace` · `/salle/sante` · `/salle/energie` |
| Fiche d'une pièce | `/piece/<slug>` (ex. `/piece/curiosity-2012`) |
| Souvenir de 2046 (base lunaire) | `/souvenir` |
| Visite guidée (4 étapes, ≈ 3 min) | `/visite?etape=1…4` |
| Carnet de visite (sauvegardé sur l'appareil) | `/carnet` |

Expérience de référence : saydnaya.amnesty.org (maquette 3D dessinée au trait, étiquettes ancrées, vols de caméra, curseur de transparence, son à la demande) — voir `docs/EXPERIENCE-SAYDNAYA.md`.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck
```

Stack : Next.js 16 (App Router) · React 19 · TypeScript · CSS Modules · three / React Three Fiber / drei · GSAP · zustand. Aucune ressource réseau à l'exécution (polices auto-hébergées, environnements 3D procéduraux).

## Outils de l'équipe

| Commande | Rôle |
|---|---|
| `node scripts/shot.mjs --url http://localhost:3000/plan --out .shots/plan.png` | capture headless (WebGL logiciel) + diagnostic |
| `node scripts/e2e-parcours.mjs` | parcours principal de bout en bout (bureau + mobile) |
| `node scripts/qa-all.mjs` | audit de toutes les routes (console, accessibilité, contenu interdit…) |
| `node scripts/openapi-build.mjs` | régénère la documentation Swagger du défi « curl-moi ça » |
| `node scripts/recette-curl.mjs https://votre-site` | recette du défi terminal avec le vrai `curl` |
| `/dev/pictos` | galerie de contrôle des 50 pictogrammes |

## Documentation

- `docs/BRIEF.md` — brief d'origine et **décisions de l'utilisateur** (en tête, prioritaires).
- `docs/CONTRACT.md` — contrat d'architecture et API partagée.
- `docs/EXPERIENCE-SAYDNAYA.md` — l'expérience 3D de référence.
- `docs/inspirations-3d.md` — inspirations 3D et scrollytelling.
- `docs/api/` et `/api-docs` — contrat OpenAPI (Swagger) de la version terminal du musée (routes à implémenter).

## Règles

- Le vert vif `--lime-404` ne sert qu'à la **sélection** et au **focus clavier**.
- Tout récit de 2027 à 2046 est **imaginé** et le dit, en texte (« Scénario imaginé » / « Récit imaginé »).
- Le projet n'a aucun lien avec un pays en particulier ; aucune photographie.

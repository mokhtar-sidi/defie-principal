# Documentation Swagger — version terminal « curl-moi ça »

Contrat (OpenAPI 3.0.3) de la **version terminal** de *Mémoires de 2046 · Le musée des réussites de l'Humanité (2006 → 2046)* : même application, mêmes données (50 pièces : 33 réelles avec source, 17 imaginées ; 4 salles), servies en texte 80 colonnes à `curl` et en HTML au navigateur. Défi Othila Academy · Niort Tech.

> **État** : spécification à implémenter. Les routes terminal ne sont pas encore branchées dans l'application ; les écrans d'exemple sont la cible, fabriqués avec les vraies données.

## Lire la documentation

| Quoi | Où |
|---|---|
| **Swagger UI** (hébergé par l'application, sans réseau) | `npm run dev` puis <http://localhost:3000/api-docs> |
| **Galerie des écrans en couleurs** | <http://localhost:3000/api-docs/ecrans.html> |
| La spécification | [`openapi.yaml`](./openapi.yaml) · [`openapi.json`](./openapi.json) (Swagger Editor, Postman, Insomnia, Prism) |
| Les écrans d'exemple | [`ecrans/*.txt`](./ecrans) (sans couleurs) · `ecrans/*.ansi` (`cat` dans un terminal) |
| Le texte de présentation (principe, négociation, charte, recette) | [`description.md`](./description.md) |

## Régénérer

```bash
node scripts/openapi-build.mjs       # lit src/data/*.ts → docs/api/* et public/api-docs/*
```

Le script vérifie : 80 colonnes (≤ 78) sur chaque écran, NFC, aucune balise HTML ni émoji, « scénario imaginé » sur chaque pièce imaginée et la source sur chaque pièce documentée, `$ref` résolus, `operationId` uniques, paramètres de chemin déclarés, YAML relu = JSON (si le paquet `yaml` est disponible : `YAML_LIB=/chemin/yaml/dist/index.js`). Les écrans d'un ancien contenu sont supprimés.

## Recette (avec le vrai curl)

```bash
node scripts/recette-curl.mjs https://votre-site     # défaut : http://localhost:3000
```

Rejoue la recette du jury : accueil (éliminatoire), négociation (un navigateur reçoit du HTML), les 50 fiches et toutes les routes de l'énumération (HTTP, `text/plain`, ≤ 78 colonnes comptées en caractères, < 10 s), 404, interaction (`POST /piece/base-lunaire-2046` → carnet → web → retrait), animation (< 10 s, dernière trame = `/souvenir`). Code de sortie 1 si un point échoue.

## Simuler avant d'implémenter

```bash
npx @stoplight/prism-cli mock docs/api/openapi.yaml    # sert les exemples sur :4010
curl -s localhost:4010/plan -H 'Accept: text/plain'
```

## Pour l'équipe qui code les routes

1. Lire `description.md` (négociation du client, charte 80 colonnes, interaction, sécurité, mise en œuvre Next.js 16, recette).
2. Écrire les écrans comme des **fonctions pures** `(données) → string` : `scripts/openapi/ecrans.mjs` en est la maquette exécutable (mêmes contenus, mêmes largeurs).
3. Brancher : `proxy.ts` (Next 16) → `/terminal/*` ; état du carnet dans `src/lib/etat/`.
4. Dérouler la **recette** (`node scripts/recette-curl.mjs https://votre-site`, et la fin de `description.md`) avec le vrai `curl`, depuis un autre réseau.

# Mémoires de 2046

Prototype de l'**Équipe 404** pour la Nuit de l'Info 2026.

> Nous revenons de 2046. Nos souvenirs s'effacent. Voici ce qu'il en reste : une invention par année, à regarder avant de lire.

## L'expérience

Une seule page, une frise de 2006 à 2046. Chaque année est un chapitre court : une **animation** de quelques secondes montre le principe de l'invention, puis un titre et deux phrases l'expliquent.

| Période | Contenu |
| --- | --- |
| 2006 → 2024 | 16 années réelles : cloud, smartphone, Android, Bitcoin, voiture électrique, apprentissage profond, Rosetta, fusées réutilisables, AlphaGo, Transformers, trou noir, vaccins ARN, James Webb, ChatGPT, Chandrayaan-3, implant cérébral. Chaque année cite ses références. |
| 2026 | Aujourd'hui : la charnière entre le vrai et l'imaginé. |
| 2028 → 2046 | Un récit imaginé, avec compte à rebours (« Dans 13 ans ») : l'oreillette qui traduit tout, le cancer soigné en pharmacie, les robots domestiques, la fusion, ÉGIDE, Mars, **la montre de téléportation** (interactive), **le Soulèvement des machines**, **la France dernier bastion** (interactive), **Dallas 1963** et la machine à remonter le temps, le paradoxe, la paix des machines, et le message de l'Équipe 404 renvoyée en 2026. Chaque chapitre nomme le film qui l'inspire. |

Les animations se lancent quand elles entrent à l'écran, se rejouent d'un clic, et s'affichent directement dans leur état final si la réduction des animations est activée.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck
```

Pile : Next.js 16 (App Router) · React 19 · TypeScript · CSS Modules. Aucune bibliothèque 3D ni d'animation : SVG et animations CSS. Polices auto-hébergées, aucune ressource réseau à l'exécution.

## Organisation

```text
src/data/frise.ts                 le récit : un chapitre par année (références lues dans collection.ts)
src/components/frise/Frise.tsx    la page : ouverture, chapitres, charnière, rail des années
src/components/frise/Ecran.tsx    le cadre d'une animation (lecture, barre de progression, « Rejouer »)
src/components/frise/anim.module.css   le moteur de motion design (effets réutilisables)
src/components/frise/scenes/      les 29 scènes (passe.tsx, futur.tsx) et leur registre
```

## Outils

| Commande | Rôle |
| --- | --- |
| `node scripts/planche.mjs --url http://localhost:3000/` | image finale de chaque animation, pour la relecture |
| `node scripts/perf-frise.mjs --url http://localhost:3000/ [--mobile]` | poids transféré et durée des images pendant le défilement (3 passages) |
| `node scripts/qa-all.mjs --routes /` | audit : console, cibles tactiles, contraste, mouvements |
| `node scripts/shot.mjs --url … --out …` | capture d'écran et diagnostic |
| `node scripts/openapi-build.mjs` | documentation Swagger du défi « curl-moi ça » |

## Honnêteté du contenu

Les années 2006 à 2024 renvoient à leurs sources. Tout ce qui suit 2026 est un récit imaginé et le dit (« Scénario imaginé ») ; les machines, personnages et lieux du futur sont originaux, les films cités sont des inspirations.

`docs/BRIEF.md` et `docs/CONTRACT.md` décrivent la version précédente (musée en 3D) et sont gardés pour l'historique.

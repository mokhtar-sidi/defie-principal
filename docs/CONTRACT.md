# CONTRAT D'ÉQUIPE — Mémoires de 2046

> ⚠️ **MISE À JOUR DU 3 DÉCEMBRE 2026 — décision de l'utilisateur, prioritaire sur tout ce qui suit.**
> - Les pièces du musée sont **exactement les 50 réussites** du document `Musee des reussites 2006-2046 (FR).pdf` : 33 réelles (2006 → 2024, avec source vérifiée) et 17 imaginées (2028 → 2046, « Scénario imaginé »). Aucune autre pièce.
> - Le projet n'a **aucun lien avec la Mauritanie** : plus de Nouakchott, de gardienne, de clé de salle de lecture, de cour d'école, de centrale Cheikh Zayed, de câble ACE.
> - **Aucune photographie** : les images de `inspiring desing/` (photos et maquettes) sont retirées. Chaque pièce a un **pictogramme** (`src/data/pictos/`, composant `<Picto>`) et un **objet 3D** (relief générique du pictogramme, ou modèle sur mesure).
> - La mention « Scénario imaginé » / « Récit imaginé » reste obligatoire, **en texte** : plus de pastille posée sur une image.
> - 4 salles : `numerique` 01 Numérique et IA · `espace` 02 Espace et univers · `sante` 03 Santé et vivant · `energie` 04 Énergie et planète. Visite guidée « La route de la Lune » (Curiosity 2012 → fusées réutilisables 2015 → Chandrayaan-3 2023 → base lunaire 2046). Souvenir de 2046 = la base lunaire (dessins SVG, pas de photo).

Tu fais partie d'une équipe d'agents qui construisent **en parallèle** un musée numérique en Next.js + Three.js.
Chaque agent possède **ses propres fichiers**. Le socle commun (ce document décrit son API) est déjà écrit : **utilise-le, ne le modifie pas**.

## 0. À lire d'abord
1. `docs/BRIEF.md` — le brief complet (source de vérité : textes exacts, libellés des boutons, règles).
2. ~~`docs/maquettes/*.jpg`~~ — retirées à la demande de l'utilisateur (3 déc. 2026). Rappel : le vert vif n'est PAS la couleur des boutons, c'est la sélection/le focus (§4).
3. ~~`public/images/*.jpg`~~ — photos retirées (3 déc. 2026). `public/images/` ne contient plus que des DESSINS SVG (souvenir de 2046).
4. `docs/inspirations-3d.md` — références 3D/scrollytelling et techniques (si tu as besoin d'idées).
5. `src/data/collection.ts` et `src/data/story.ts` — contenu (50 pièces du PDF, 4 salles, sources vérifiées, textes de récit) ; `src/data/pictos/` — les 50 pictogrammes.

## 1. Le produit
Visite guidée en 3 minutes : **Accueil (maquette 3D) → visite « La route de la Lune » (Curiosity 2012 → fusées réutilisables 2015 → Chandrayaan-3 2023 → base lunaire 2046) → souvenir de 2046 (base lunaire) → sauvegarde dans le carnet**. Parcours libre : plan 3D → salles → fiches → chronologie → carnet.
Esprit : *exposition préparée par un scénographe et un photographe* — salles sombres, projecteurs chauds, cartels papier, laiton, légendes courtes. Une pièce, une question, une action principale par écran.

## 2. Pile technique (déjà installée — n'installe RIEN)
Next **16.5** (App Router, Turbopack) · React 19 · TypeScript strict · three 0.187 · @react-three/fiber 9 · @react-three/drei 10 · @react-three/postprocessing (optionnel, palier « high » seulement) · gsap 3 + ScrollTrigger + @gsap/react · zustand · maath · CSS Modules (pas de Tailwind) · polices auto-hébergées (Spectral titres, Source Sans 3 texte).
**Aucune dépendance réseau à l'exécution** (pas de CDN, pas de HDR distant, pas de Google Fonts, pas d'image externe).
Next 16 : `params` et `searchParams` sont des **Promises** (`await params`) ; `useSearchParams` exige `<Suspense>` ; `next/dynamic` avec `ssr:false` seulement depuis un composant **client** ; la doc locale est dans `node_modules/next/dist/docs/`.
Langue : **tout le texte visible est en français** (typographie française : espaces insécables avant `: ; ? !`, guillemets « », apostrophe ’ ou &rsquo;). Identifiants de code en anglais ou français, commentaires courts en français.

## 3. Propriétaires de fichiers
| Agent | Fichiers qu'il possède |
|---|---|
| **lead** | `package.json`, config, `src/app/layout.tsx`, `src/styles/globals.css`, `src/data/collection.ts`, `src/data/story.ts`, `src/lib/**`, `src/components/ui/**`, `src/components/three/{SceneCanvas,GalleryEnvironment,GalleryFloor,Plinth,SpotCone,Dust,palette}`, `src/components/exhibits/{types,registry}.ts`, `src/app/dev/**`, `scripts/shot.mjs`, `docs/**` (sauf ce qui est cité ci-dessous) |
| **home** | `src/app/page.tsx`, `src/components/home/**` |
| **plan** | `src/app/plan/page.tsx`, `src/components/plan/**` |
| **chrono** | `src/app/chronologie/page.tsx`, `src/components/chronologie/**` |
| **salle** | `src/app/salle/[slug]/page.tsx`, `src/components/salle/**` |
| **piece** | `src/app/piece/[slug]/page.tsx`, `src/components/piece/**` **sauf** `KeyViewer.*` |
| ~~cle~~ | supprimé (3 déc. 2026) : plus de clé ni de photo ; `KeyModel`, `three/key/**`, `KeyViewer`, `public/key/**`, `scripts/key/**` sont retirés |
| **pictos** (×4) | `src/data/pictos/{numerique,espace,sante,energie}.ts` (le lead possède `types.ts`, `index.ts`, `ui/Picto.tsx`, `ui/PieceThumb.tsx`) |
| **heros-A / heros-B** | `src/components/exhibits/sur-mesure/{herosA,herosB}.ts` + leurs modèles (Curiosity, Falcon 9 / Vikram, base lunaire) |
| **api** | `scripts/openapi/**`, `scripts/openapi-build.mjs`, `scripts/recette-curl.mjs`, `docs/api/**`, `public/api-docs/**` |
| **souvenir** | `src/app/souvenir/page.tsx`, `src/components/souvenir/**`, `src/data/souvenir.ts` |
| **visite** | `src/app/visite/page.tsx`, `src/components/visite/**`, `src/data/visite.ts` |
| **carnet** | `src/app/carnet/page.tsx`, `src/components/carnet/**` |
| **exhibits-energie** | `src/components/exhibits/energie/**` |
| **exhibits-sante** | `src/components/exhibits/sante/**` |
| **exhibits-communication** | `src/components/exhibits/communication/**` |

Il peut exister des **stubs provisoires** (marqués « ⚠️ STUB ») dans les fichiers des autres : ils seront remplacés ; code contre leur **contrat**, pas contre leur apparence actuelle.
Besoin d'un changement hors de tes fichiers ? **Ne le fais pas** : note-le dans « Demandes au lead » de ton rapport. Crée librement de nouveaux fichiers DANS ton périmètre.
Styles : **CSS Modules** (`Nom.module.css`) pour tout ce qui est propre à ton écran → pas de collision de classes. Jamais de CSS global hors `globals.css`.

## 4. Système visuel
Variables CSS dans `globals.css` (utilise-les, ne code pas de hex en dur dans le CSS sauf rare nuance) :
- **Nuit de galerie** : `--night-950 … --night-600` (fond), texte `--text` (ivoire), `--text-dim`, `--text-faint`, traits `--line`, `--line-strong`.
- **Sable** `--sand-100…700` · **Ivoire/papier** `--ivory`, `--paper`, `--paper-2`, encre `--ink`, `--ink-soft` · **Indigo** `--indigo-900…300` · **Vert patiné** `--verdigris-200…900` · **Laiton** `--brass-200…700`.
- **`--lime-404` (vert vif Équipe 404) : RÉSERVÉ à la SÉLECTION (onglet actif, salle/pièce/repère sélectionné, filtre actif, étape courante) et au FOCUS CLAVIER.** Jamais en fond de bouton d'action, jamais en décor.
- Boutons : `.btn .btn--primary` (laiton, action principale — UNE par écran), `.btn--ghost` (secondaire sur fond sombre), `.btn--on-paper` / `.btn--ink` (sur papier), `.btn--sm`. Bascule : `aria-pressed="true"` donne le contour de sélection automatiquement.
- Statut : `<StatusChip statut="documente|imagine">` → « Histoire documentée » / « Scénario imaginé ». **Un récit imaginé doit toujours le dire.**
- Cartel de musée : `<PieceCartel piece={…}>` ou les classes `.cartel`, `.cartel__meta`, `.cartel__title`, `.cartel__text`, `.cartel__note` (+ `.on-paper` sur tout fond papier).
- Typo : `--font-serif` (Spectral) pour titres/citations ; `--font-sans` (Source Sans 3) pour le texte. Échelles `--fs-hero`, `--fs-h1`, `--fs-h2`, `--fs-h3`. Étiquette : `.eyebrow` (petites capitales espacées, laiton). Filet de laiton : `.rule`. Intro : `.lede`.
- Gabarits : `.container`, `.container--wide`, `.page-top` (compense l'en-tête fixe `--header-h`), `.sr-only`. `data-reveal` / `<Reveal>` pour les apparitions au scroll.
- Légendes **courtes**, comme au musée. Photographies **libres de texte incrusté**. Toute parole située en 2046 porte la mention « Récit imaginé » (`MENTION_RECIT`).
- Formats variés dans le même esprit : portrait, cartel, plan architectural, frise, carnet.

## 5. API partagée (exports exacts)
```ts
// src/data/collection.ts
type SalleSlug = "numerique" | "espace" | "sante" | "energie"; type Statut = "documente" | "imagine";
interface Piece { slug; salle; annee; lieu; titre; titreCourt; evenement; statut; source?: {organisme,titre,url};
  sourcesComplementaires?: Source[]; noteDate?; resume: string[]; tailleReelle; associeA; libelleCarnet }
SALLES: Salle[]  (slug, numero "01"…"04", nom, titre "Salle Numérique et IA", accroche, objetDuPlan, icone antenna|orbit|heart-pulse|sun, teinte)
PIECES: Piece[]  // 50 pièces (33 « documente », 17 « imagine ») · NOTE_DATE_IMAGINEE · NB_REELLES · NB_IMAGINEES
getSalle(slug) · getPiece(slug) · piecesDeSalle(salle) (triées par année) · piecesChronologiques()
lienPiece(slug, origine?) → "/piece/<slug>?from=<origine>" · doublePage(slug) → {historique, imagine}
PIECE_SOUVENIR = "base-lunaire-2046" · PIECE_ORIGINE = "chandrayaan-3-2023" (doublePage défini pour les 50) · ANNEE_CHARNIERE = 2026 (+ DEBUT 2006, FIN 2046)

// src/data/story.ts
MENTION_RECIT · MENTION_SCENARIO · TITRE_MUSEE · PERIODE_MUSEE · SOUS_TITRE_MUSEE · LIEU_SOUVENIR · CITATION {texte, signature, mention} · PHRASE_VOYAGE · QUESTION_FIL_ROUGE
// src/data/pictos : getPicto(slug) → { pleins: string[] (evenodd, extrudables), traits?: string[] } sur une grille 64×64 · PICTOS

// src/lib/carnet.ts  ("use client")
useCarnet() → { ready, slugs, entries, count, motFinal, has(slug), add, remove, toggle, reflexion(slug), setReflexion(slug, txt), setMotFinal, vider }

// src/lib/quality.tsx  ("use client")
useQuality() → { ready, mode: "3d"|"light", setMode, webgl, reducedMotion, tier: "high"|"low", use3D }
//   ?mode=light|3d dans l'URL force le mode (mémorisé) — sert aux tests du repli sans 3D.

// src/lib/navigation.ts : lienRetour(origine, piece) → {href,label}   (origines : salle|chronologie|visite|plan|carnet|souvenir|accueil)
// src/lib/gsap.ts : { gsap, ScrollTrigger, useGSAP }   // composants client uniquement
// src/lib/scroll.ts : useSectionProgress(ref) → ref<number> progression 0..1 d'une section haute (sticky) — à lire dans useFrame

// src/components/ui : <Icon name size title?/> (arrow-right, arrow-left, arrow-up-right, check, close, menu, bookmark, bookmark-fill,
//   key, sun, heart-pulse, antenna, landmark, sparkle, play, pause, text, search, zoom-in, rotate, flip, hand, info, eye, speaker,
//   download, trash, compass) · <StatusChip statut/> · <PieceCartel piece as? compact?>children</PieceCartel>
//   <SaveToNotebook slug onPaper?/> (« Garder dans mon carnet », persistant) · <Reveal delay y as?>
//   <PieceThumb slug className alt?/> — vignette d'une pièce : son pictogramme sur la teinte de sa salle + l'année (jamais de photo, jamais d'image cassée).
//   <Picto slug size? className? style? title?/> — le pictogramme seul (currentColor ; repli = icône de la salle).

// src/components/three
//   <SceneCanvas poster={<img…/>} label? camera shadows … >…enfants 3D…</SceneCanvas>   // défaut export ; gère mode léger/WebGL absent/erreur/pause hors écran
//   <GalleryEnvironment intensity? /> (1 par scène) · <GalleryFloor/> · <Plinth radius height round plate selected position>enfants posés sur le dessus</Plinth>
//   <SpotCone position rotation height radius color opacity/> · <Dust count size position grain speed/> · COLORS (palette.ts)

// src/components/exhibits : types.ts (ExhibitProps, ExhibitMeta) · registry.ts → EXHIBITS, getExhibit(slug), exhibitsDeSalle(salle)
//   Contrat d'une pièce 3D : défaut export, <group>, ORIGINE = centre de la base, l'objet monte vers +Y, 1 unité = 1 m (taille de maquette),
//   sans props obligatoires, matériaux PBR, castShadow, < ~15 k triangles, aucun asset réseau.
//   getExhibit(slug) renvoie TOUJOURS un ExhibitMeta { slug, Component, realSizeCm, height, radius, display } : modèle sur mesure
//   (exhibits/sur-mesure/, 4 pièces de la visite) sinon relief générique du pictogramme (exhibits/Relief.tsx, agent salle).
```
Slugs : les 50 de `PIECES` (ex. `cloud-2006`, `curiosity-2012`, `chandrayaan-3-2023`, `base-lunaire-2046`).
**Routes** : `/` · `/plan` · `/chronologie` · `/salle/[numerique|espace|sante|energie]` · `/piece/[slug]?from=…` · `/souvenir` · `/visite?etape=1..4` · `/carnet`. Liens internes via `next/link`.
**Parcours** : Accueil → `/visite` (« Suivre la visite guidée ») ou `/plan` (« Explorer le musée »). Visite : 1 Curiosity · 2 fusées réutilisables · 3 Chandrayaan-3 · 4 base lunaire, puis `/souvenir`. Une pièce imaginée renvoie à sa réalisation réelle (`associeA`, « Comprendre l'origine ») et inversement. Le souvenir se termine par « Garder ce souvenir dans mon carnet » (base-lunaire-2046) puis `/carnet`.

## 6. Règles 3D (React Three Fiber)
- Une scène = un `<SceneCanvas poster=…>`. **Toujours fournir un `poster`** : une image légère (pictogramme, dessin SVG ou rendu — jamais de photo) avec les MÊMES informations ; les commandes interactives vivent dans le DOM, **hors** du canvas. Le canvas est décoratif (`aria-hidden`) sauf si tu passes `label`.
- Page client : `"use client"` + composants 3D importés normalement (SceneCanvas ne monte le Canvas que côté client). Page serveur (`page.tsx`) = métadonnées + composant client.
- Perf : `useQuality().tier` — sur `"low"` (mobile) : pas de réflexion (`GalleryFloor` le gère), moins de particules, pas de post-traitement, ombres simples ou `ContactShadows`. Pas d'allocation dans `useFrame` ; `useMemo` pour géométries/matériaux ; ≤ 2 lumières avec ombres.
- Réduction des animations : si `useQuality().reducedMotion` → pas de dérive/rotation automatique, caméra qui **saute** à la position cible (pas de glissement), `Dust speed={0}`.
- Textures : `texture.colorSpace = THREE.SRGBColorSpace` ; images locales de `/public`. Lumière : `GalleryEnvironment` + 1–2 `spotLight` chauds (`#ffe2b0`) ; fond `#0b0b0f` + `<fog>` pour fondre les bords dans la nuit ; faisceaux `SpotCone`.
- Navigation « stable » : `OrbitControls` avec `enablePan={false}`, angles/distances bornés, `enableDamping`, pas de dérive intempestive ; toujours un bouton « Réinitialiser la vue » si l'utilisateur peut orbiter.
- Le vert vif (`COLORS.lime`) n'apparaît en 3D que pour **la sélection** (anneau, contour).
- Continuité d'architecture entre les vues : mêmes portes vertes, fenêtres à croisillons, auvent de panneaux sur poteaux d'acier (voir les photos de la cour) ; mêmes ailes/halls entre accueil et plan.

## 7. Accessibilité, responsive, mouvement (critères de réception)
- **390 px de large** : aucun scroll horizontal (sauf carrousel voulu et annoncé), cibles tactiles ≥ 44 px, texte ≥ 16 px, mise en page pensée pour le téléphone (pas seulement réduite).
- **Clavier** : tout est atteignable et actionnable ; ordre de tabulation logique ; focus visible (global : anneau vert vif + liseré sombre) ; `Échap` ferme les panneaux ; aucun piège au clavier. Les repères/boutons ont un nom accessible.
- **Réduction des animations** : `prefers-reduced-motion` géré en CSS ET en JS (`useQuality().reducedMotion`) : transitions instantanées, pas de scrub/parallaxe, états finaux directs.
- **Contraste** : texte ≥ 4,5:1 (grand texte ≥ 3:1) ; cartels = encre sur papier ; ne jamais coder une info par la couleur seule.
- **Alternatives** : `alt` pertinent sur chaque image (utilise `IMAGES.*.alt` ou écris-en un précis) ; canvas décoratif `aria-hidden` ; contrôles 3D doublés par des contrôles DOM ; `aria-live="polite"` pour les changements d'état importants ; titres hiérarchisés (un seul `h1` par page).
- **Sans 3D** (`?mode=light`, WebGL absent, erreur) : mêmes informations, mêmes actions, avec images légères.
- Parler au visiteur, pas aux développeurs : pas de jargon technique dans l'interface.

## 8. Tester ton travail (obligatoire — juge sur captures, pas à l'aveugle)
- **Un serveur de dev partagé tourne déjà** sur http://localhost:3000 (rechargement à chaud). **Ne le relance pas, ne le tue pas, ne lance pas `next build`** (il corromprait `.next`). S'il est injoignable : `cd /home/mady/Documents/nuit-info/v1/defie-principal && setsid nohup npx next dev -p 3000 > /tmp/dev-agent.log 2>&1 < /dev/null &`.
- **Captures** : `node scripts/shot.mjs --url http://localhost:3000/<route> --out .shots/<nom>.png` puis **ouvre le PNG avec Read** pour le regarder. Options : `--mobile` (390×844), `--scroll 0%,50%,100%` (plusieurs captures), `--click "sélecteur"`, `--press Tab,Tab,Enter`, `--reduced-motion`, `--wait 8000` (la 1ʳᵉ compilation d'une route en dev prend 10–40 s ; la 3D tourne en WebGL logiciel : lente mais fidèle). Le JSON de sortie indique erreurs console, `overflowX`, `sceneState`, etc. Ajoute `?mode=light` pour tester le repli sans 3D.
- Préfixe tes fichiers de capture avec ton nom d'agent (`.shots/home-…png`) pour ne pas écraser ceux des autres.
- **Types** : `cd /home/mady/Documents/nuit-info/v1/defie-principal && npx tsc --noEmit` — corrige les erreurs de TES fichiers (les erreurs dans les fichiers des autres agents, en cours d'écriture, ne sont pas ton problème).
- Pièces 3D : prévisualisation sur `http://localhost:3000/dev/exhibit/<slug>` (`?az=35&el=18&zoom=1`, `?bare=1`).
- Vérifie au minimum : desktop 1440×900, mobile 390, clavier, `?mode=light`, `--reduced-motion`, zéro erreur console liée à ton code.
- Les `Failed to load resource … 404` isolés dans la console peuvent venir d'autres routes en cours de construction ; vérifie `failedRequests` pour ta page.

## 9. Interdits
Pas de `git commit/checkout/stash/reset/clean/add` · pas de `npm install`, pas de modification de `package.json`/`package-lock.json` (dépendance manquante → dis-le dans ton rapport et contourne) · pas de modification hors de tes fichiers · pas de fichier > 1 Mo ajouté · pas de ressource réseau · aucune photographie (dessins et 3D seulement) · rien qui ait un rapport avec la Mauritanie.
Écris tes fichiers **complets et valides** à chaque étape (le serveur de dev recompile en direct pour toute l'équipe : évite de laisser un fichier à moitié écrit).

## 10. Définition de « terminé » et rapport final
Ton écran est **fini, soigné et conforme au brief** : fonctionnel au clavier et au toucher, responsive à 390 px, avec repli sans 3D, animations sobres et élégantes, zéro erreur console. Tu as regardé tes captures (desktop + mobile) et corrigé ce qui était laid, coupé, illisible ou cassé.
**Rapport final (≤ 25 lignes, en français)** : (1) fichiers créés/modifiés ; (2) ce qui fonctionne + les captures que tu as vérifiées ; (3) écarts au brief ou limites connues ; (4) « Demandes au lead » (changements hors périmètre, dépendances, incohérences de données).

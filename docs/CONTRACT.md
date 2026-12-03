# CONTRAT D'ÉQUIPE — Mémoires de 2046

Tu fais partie d'une équipe d'agents qui construisent **en parallèle** un musée numérique en Next.js + Three.js.
Chaque agent possède **ses propres fichiers**. Le socle commun (ce document décrit son API) est déjà écrit : **utilise-le, ne le modifie pas**.

## 0. À lire d'abord
1. `docs/BRIEF.md` — le brief complet (source de vérité : textes exacts, libellés des boutons, règles).
2. `docs/maquettes/*.jpg` — maquettes d'interface à ouvrir avec l'outil Read : **reprends leur ORGANISATION** (agencement, hiérarchie, vocabulaire). ⚠️ Leurs couleurs diffèrent du brief : voir §4 (le vert vif n'est PAS la couleur des boutons, c'est la sélection/le focus).
   `01-accueil` · `02-plan` · `03-chronologie` · `04-salle-energie` · `05-fiche-piece-exemple` · `06-souvenir-exemple` · `07-visite-guidee` · `08-carnet`
3. `public/images/` — les 4 photos narratives (`gardienne.jpg`, `cle.jpg`, `cour-eclairee.jpg`, `cour-crayon.jpg`). **Ouvre-les avec Read** pour les connaître. Ne les modifie jamais, n'écris aucun texte DANS les images.
4. `docs/inspirations-3d.md` — références 3D/scrollytelling et techniques (si tu as besoin d'idées).
5. `src/data/collection.ts` et `src/data/story.ts` — contenu (12 pièces, salles, sources vérifiées, textes de récit).

## 1. Le produit
Visite guidée en 3 minutes : **Accueil (portrait) → visite guidée → clé (pièce 3D) → centrale 2013 → souvenir (cour éclairée) → sauvegarde dans le carnet**. Parcours libre : plan 3D → salles → fiches → chronologie → carnet.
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
| **cle** | `scripts/key/**`, `public/key/**`, `src/components/three/KeyModel.tsx` (+ `src/components/three/key/**`), `src/components/piece/KeyViewer.tsx` (+ `.module.css`) |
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
- Légendes **courtes**, comme au musée. Photographies **libres de texte incrusté**. Toute parole de la gardienne porte la mention « Récit imaginé » (`MENTION_RECIT`).
- Formats variés dans le même esprit : portrait, cartel, plan architectural, frise, carnet.

## 5. API partagée (exports exacts)
```ts
// src/data/collection.ts
type SalleSlug = "energie" | "sante" | "communication"; type Statut = "documente" | "imagine";
interface Piece { slug; salle; annee; lieu; titre; titreCourt; evenement; statut; source?: {organisme,titre,url};
  sourcesComplementaires?: Source[]; noteDate?; resume: string[]; tailleReelle; associeA; libelleCarnet; image? }
SALLES: Salle[]  (slug, numero "01"…, nom, titre "Salle Énergie", accroche, objetDuPlan, icone, teinte)
PIECES: Piece[]  // 12 pièces
getSalle(slug) · getPiece(slug) · piecesDeSalle(salle) (triées par année) · piecesChronologiques()
lienPiece(slug, origine?) → "/piece/<slug>?from=<origine>" · doublePage(slug) → {historique, imagine}
PIECE_CLE = "cle-salle-de-lecture-2046" · PIECE_ORIGINE = "centrale-nouakchott-2013" · ANNEE_CHARNIERE = 2026 (+ DEBUT 2006, FIN 2046)

// src/data/story.ts
CITATION {texte, signature, mention} · LIEU_ACCUEIL · PHRASE_VOYAGE · QUESTION_FIL_ROUGE · MENTION_RECIT
IMAGES {gardienne|cle|courEclairee|courCrayon: {src,width,height,alt}} · ALT · FOCUS_GARDIENNE {visage,main,serrure,recadrageX}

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
//   <PieceThumb slug className alt?/> — vignette d'une pièce : `/pieces/<slug>.webp` (rendus 3D générés plus tard par le lead ; la clé = /images/cle.jpg).
//   L'image peut être ABSENTE pendant le développement : PieceThumb a un repli élégant intégré, utilise-le (jamais d'image cassée).
// src/components/piece/KeyViewer (agent « cle ») : défaut export, props { className?: string; compact?: boolean } — visualiseur AUTONOME de la clé
//   (modèle 3D + photographie, loupe, détails cliquables, échelle de main, légendes) ; remplit son parent ; `compact` pour les petits cadres (visite guidée).

// src/components/three
//   <SceneCanvas poster={<img…/>} label? camera shadows … >…enfants 3D…</SceneCanvas>   // défaut export ; gère mode léger/WebGL absent/erreur/pause hors écran
//   <GalleryEnvironment intensity? /> (1 par scène) · <GalleryFloor/> · <Plinth radius height round plate selected position>enfants posés sur le dessus</Plinth>
//   <SpotCone position rotation height radius color opacity/> · <Dust count size position grain speed/> · COLORS (palette.ts)
//   KeyModel (défaut export, ExhibitProps) — modèle de la clé (STUB puis version finale de l'agent « cle »)

// src/components/exhibits : types.ts (ExhibitProps, ExhibitMeta) · registry.ts → EXHIBITS, getExhibit(slug), exhibitsDeSalle(salle)
//   Contrat d'une pièce 3D : défaut export, <group>, ORIGINE = centre de la base, l'objet monte vers +Y, 1 unité = 1 m (taille de maquette),
//   sans props obligatoires, matériaux PBR, castShadow, < ~15 k triangles, aucun asset réseau.
//   Dans /components/exhibits/<salle>/index.ts : ExhibitMeta { slug, Component, realSizeCm, height, radius, display }
```
Slugs des 12 pièces : `centrale-nouakchott-2013`, `solar-impulse-2-2016`, `aile-cartographe-2042`, `cle-salle-de-lecture-2046` · `drones-medicaux-ghana-2019`, `vaccin-rts-s-2021`, `colis-oued-2035`, `alerte-glaciere-2038` · `convention-handicap-2006`, `cable-ace-nouakchott-2012`, `billet-tactile-2029`, `bibliotheque-hors-ligne-2032`.
**Routes** : `/` · `/plan` · `/chronologie` · `/salle/[energie|sante|communication]` · `/piece/[slug]?from=…` · `/souvenir` · `/visite?etape=1..4` · `/carnet`. Liens internes via `next/link`.
**Parcours** : Accueil → `/visite` (« Suivre l'histoire de la clé ») ou `/plan` (« Explorer le musée »). Visite : 1 gardienne · 2 clé (`/piece/cle-salle-de-lecture-2046?from=visite`) · 3 centrale (`/piece/centrale-nouakchott-2013?from=visite`) · 4 souvenir (`/souvenir`). La fiche de la clé renvoie à la centrale (« Comprendre l'origine de cette histoire ») et à `/souvenir` (« Retrouver le souvenir »). Le souvenir se termine par « Garder dans mon carnet » (pièce de la clé) puis `/carnet`.

## 6. Règles 3D (React Three Fiber)
- Une scène = un `<SceneCanvas poster=…>`. **Toujours fournir un `poster`** : une image légère (photo du site, ou rendu) avec les MÊMES informations ; les commandes interactives vivent dans le DOM, **hors** du canvas. Le canvas est décoratif (`aria-hidden`) sauf si tu passes `label`.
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
Pas de `git commit/checkout/stash/reset/clean/add` · pas de `npm install`, pas de modification de `package.json`/`package-lock.json` (dépendance manquante → dis-le dans ton rapport et contourne) · pas de modification hors de tes fichiers · pas de fichier > 1 Mo ajouté · pas de ressource réseau · ne pas supprimer ni écraser `public/images/*`, `inspiring desing/`, `docs/maquettes/`.
Écris tes fichiers **complets et valides** à chaque étape (le serveur de dev recompile en direct pour toute l'équipe : évite de laisser un fichier à moitié écrit).

## 10. Définition de « terminé » et rapport final
Ton écran est **fini, soigné et conforme au brief** : fonctionnel au clavier et au toucher, responsive à 390 px, avec repli sans 3D, animations sobres et élégantes, zéro erreur console. Tu as regardé tes captures (desktop + mobile) et corrigé ce qui était laid, coupé, illisible ou cassé.
**Rapport final (≤ 25 lignes, en français)** : (1) fichiers créés/modifiés ; (2) ce qui fonctionne + les captures que tu as vérifiées ; (3) écarts au brief ou limites connues ; (4) « Demandes au lead » (changements hors périmètre, dépendances, incohérences de données).

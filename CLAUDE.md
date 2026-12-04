# Mémoires de 2046 — le musée (Équipe 404, Nuit de l'Info 2026)

Site bilingue (français par défaut sur `/` et `/sante`, anglais sur `/en` et `/en/sante`), Next.js 16 (App Router).
**Un musée du futur en 3D, de 2006 à 2046** : le bâtiment est celui de 2046 (céramique, résine, lumière).
Six ailes (`sante`, `technologie`, `espace`, `ia`, `energie`, `defense`), au moins une pièce par année dans chaque aile,
246 pièces au total.

- **Entrée** (`components/musee/Rotonde.tsx`, `Hall.tsx`) : une rotonde octogonale avec un oculus et six portails de lumière.
  Scénario :
  1. le visiteur entre en marchant ;
  2. il regarde autour de lui (glisser) ;
  3. il choisit une aile, se tourne vers elle, s'engage dans le passage, puis la page de l'aile prend le relais.
  Les six ailes sont aussi de vrais liens (sans JavaScript, au clavier).
- **Rythme** (décision de l'utilisateur, « la vitesse du mouvement est importante ») : on marche, on ne glisse pas.
  - Hall : 1,9 m/s, puis 2,6 m/s vers l'aile, accélération limitée à 1,6 m/s², rotation de 90°/s au plus,
    balancement du pas lié à la distance parcourue.
  - Aile : 3,6 m/s au plus (`VMAX`, `ACCEL`). Au-delà de 2,5 pièces d'écart : un fondu, puis les derniers mètres à pied.
- **Objets réels** (`blender/`) : un objet modélisé dans Blender par emblème (58), exporté en GLB compressé (Draco)
  dans `public/musee/objets/`. Ils sont exposés dans les vitrines des pièces non majeures.
  - Régénérer : `blender -b -P blender/generer.py -- --ids flacon,seringue --apercu build/objets`.
  - Contrat et budget (30 000 triangles, 200 Ko) : en tête de `blender/kit.py`.
  - Le verre réfracté est remplacé à l'exécution par un verre transparent, pour éviter une passe de rendu de plus.

- **Données** : `src/data/exhibits.json` est la seule source. Contrôle obligatoire après toute modification :
  `node scripts/verifier-exhibits.mjs --liens`.
  - 2006 → 2026 : des faits réels, chacun avec sa source et des chiffres vérifiés sur la page citée.
    Ne jamais inventer un fait ni un chiffre.
  - 2027 → 2046 : des projections, chacune ancrée dans un projet réel (`basedOn` et sa source), au statut `planned`
    (calendrier officiel) ou `speculative`. Les inventeurs fictifs sont inventés. Ne jamais attribuer une fiction à une personne réelle.
  - Les textes sont bilingues (`{ fr, en }`), en typographie française (espaces insécables).
- **Galerie** (`src/components/musee/Galerie.tsx`) :
  - un couloir, une travée tous les 8 m ;
  - une voûte de céramique et des arcs de lumière tous les 4 m : ambre au-dessus du réel, cyan au-dessus des projections ;
    la lumière seule dit l'époque, le bâtiment est le même ;
  - les socles, vitrines, cartels, bannières et arcs sont instanciés : une passe de dessin par famille ;
  - les pièces majeures sont des modèles écrits en code (`components/theatre/modeles/*`, registre `theatre/registre.tsx`),
    recadrés d'après leur boîte englobante.
- **Performance**, règles prouvées par la mesure (`node scripts/perf.mjs --url … --vsync`, 3 passages) :
  - `Galerie` et `Heros` sont mémoïsés ; sans cela, chaque changement d'année re-rendait toute la scène (pauses de 60 à 90 ms) ;
  - ne jamais masquer une pièce selon la distance : le plan lointain de la caméra (95 m, sous le brouillard) suffit,
    et réafficher une pièce coûtait 60 ms ;
  - ne jamais ajouter ni retirer une lumière en cours de route : cela recompile tous les matériaux ;
  - précompilation au chargement (`compileAsync`).
  - Mesures de référence (Radeon 780M, 60 Hz) : ordinateur 59,5 à 60 images par seconde, p99 de 16,8 ms, environ 40 passes de dessin ;
    mobile 60 images par seconde, sans tâche longue.
- **Interface** (`Musee.tsx`) :
  - la page défile sur une piste invisible, une section par pièce, chacune avec son titre et son bouton pour le clavier
    et les lecteurs d'écran ;
  - l'adresse garde l'année (`#2012`) ;
  - glisser à la souris oriente le regard, qui revient seul ; la fiche s'ouvre dans un `<dialog>`.
- **Système visuel**, inspiré d'aman.mr :
  - polices Instrument Serif, Inter et JetBrains Mono ;
  - jetons OKLCH dans `globals.css` uniquement ; deux époques, `passe` et `futur` (`[data-ere]`) ;
  - des filets au lieu d'ombres. Refusés : verre dépoli, ombres floues, halos, dégradés décoratifs.
- Le vert vif `--focus` est réservé au focus clavier.
- **Commandes** :
  - `npm run dev`, `npm run typecheck` ;
  - photos : `node scripts/galerie.mjs --url http://localhost:3000 --aile sante --indices 0,6,20` ;
  - un modèle seul : `node scripts/atelier.mjs --url http://localhost:3000 --ids adn` (atelier en développement uniquement).
- `src/data/collection.ts`, `src/data/pictos/` et `public/api-docs/` servent au défi « curl-moi ça » (`scripts/openapi*`) : ne pas les casser.

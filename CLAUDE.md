# Mémoires de 2046 — le musée (Équipe 404, Nuit de l'Info 2026)

Site bilingue (français par défaut sur `/` et `/sante`, anglais sur `/en` et `/en/sante`), Next.js 16 (App Router).
**Un musée du futur en 3D, de 2006 à 2046** : le bâtiment est celui de 2046 (céramique, résine, lumière).
Six ailes (`sante`, `technologie`, `espace`, `ia`, `energie`, `defense`), au moins une pièce par année dans chaque aile,
246 pièces au total.

- **Un seul monde, aucune coupure** (`components/musee/Monde.tsx`, monté dans `app/[lang]/layout.tsx` via `MondeHote`) :
  - la rotonde (`Rotonde.tsx`) et les six galeries (`AileContenu` de `Galerie.tsx`, posées derrière leur arche)
    forment une seule scène, jamais démontée ;
  - les pages (`Hall.tsx`, `Musee.tsx`) ne sont que l'interface et ne portent plus de Canvas : elles écrivent ce que veut
    le visiteur dans `visite.ts` (lieu, progression), le monde y emmène la caméra en marchant, puis l'adresse suit
    au passage de l'arche ;
  - pas de portes, pas de fondu ;
  - tout est courbe : rotonde ronde, arches en plein cintre, et la caméra suit des splines centripètes
    (jamais de rotation sur place à 90°) ;
  - reculer au-delà de la première pièce fait ressortir dans le hall ;
  - un onglet d'aile fait traverser la rotonde.
  - Piège : la caméra se calcule avec un `PerspectiveCamera` auxiliaire, car `Object3D.lookAt` oriente +Z vers la cible
    alors qu'une caméra regarde selon −Z (inversion avant/arrière constatée).
- **Rythme** (décision de l'utilisateur, « la vitesse du mouvement est importante ») : on marche, on ne glisse pas.
  - Dans une aile : vitesse selon la distance, de 3,6 à 20 m/s, accélération limitée, en continu.
  - Sur un chemin : 2,6 m/s et plus selon la distance restante.
  - Regard : la pièce à l'arrêt, la route quand on recule ; l'orientation est amortie (0,4 s).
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
- **Une aile = une salle ronde** (`src/components/musee/Galerie.tsx`) :
  - on y entre par un couloir voûté de 37 m, long assez pour que deux salles voisines autour de la rotonde ne se touchent pas ;
  - les 41 pièces sont sur une seule ligne, au sol, le long d'un arc de 130° (rayon 26 m), de 2006 à gauche à 2046 à droite ;
  - à l'entrée, le visiteur s'élève à 3,2 m et voit l'arc entier (progression −1) ;
  - le défilement l'amène tout près de chaque pièce (progression k), le long de l'arc ;
  - à l'arrêt tout près d'une pièce, la densité de pixels double et le champ se resserre (détail).
  - Décor sombre (céramique et résine à environ 45 % de leur clarté) ; chaque pièce a sa lumière : cône, source, flaque
    au sol, millésime flottant (ambre pour le réel, cyan pour les projections), et le projecteur suit la pièce regardée.
  - Les socles, vitrines, cartels, cônes et millésimes sont instanciés ; les pièces majeures sont des modèles écrits en code
    (`components/theatre/modeles/*`), recadrés d'après leur boîte englobante.
- **Polices** : Michroma (titres, millésimes, inscriptions 3D) et Space Grotesk (texte), auto-hébergées (fontsource) ;
  JetBrains Mono pour les étiquettes. Les atlas 3D se redessinent quand Michroma est chargée (`document.fonts.load`).
- **Performance**, règles prouvées par la mesure (`node scripts/perf.mjs --url … --vsync`, 3 passages) :
  - `Galerie` et `Heros` sont mémoïsés ; sans cela, chaque changement d'année re-rendait toute la scène (pauses de 60 à 90 ms) ;
  - ne jamais masquer une pièce selon la distance : le plan lointain de la caméra (95 m, sous le brouillard) suffit,
    et réafficher une pièce coûtait 60 ms ;
  - ne jamais ajouter ni retirer une lumière en cours de route : cela recompile tous les matériaux ;
  - précompilation au chargement (`compileAsync`).
  - Mesures de référence (Radeon 780M, 60 Hz, 3 passages) : aile 59,6 images par seconde, p99 16,8 ms, environ 146 passes
    de dessin ; hall 60 images par seconde.
  - Le passage en haute définition à l'arrêt coûte une pause d'environ 65 ms (redimensionnement du tampon), sur une image
    immobile.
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

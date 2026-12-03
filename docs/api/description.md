Spécification **design-first** de la **version terminal** de *Mémoires de 2046 · Le musée des réussites de l'Humanité* pour le défi **« curl-moi ça »** (Othila Academy · hub Niort Tech).

**Principe.** Une seule application, un seul jeu de données (`src/data/*.ts`), trois vues du même contenu, choisies selon le client :

| Client | Reçoit | Sur |
|---|---|---|
| Navigateur | `text/html` : le site web habituel | les mêmes adresses |
| `curl`, `wget`, scripts | `text/plain; charset=utf-8` : un écran de 80 colonnes (≤ 78 utilisées), couleurs ANSI | les mêmes adresses |
| Tests, front, scripts | `application/json` : les données brutes | `/api/…` |

> **État au 03/12/2026 : contrat à implémenter.** Les routes terminal décrites ici ne sont **pas encore branchées** dans l'application. Les écrans d'exemple sont **fabriqués à partir des vraies données du musée** par `node scripts/openapi-build.mjs` : ils fixent la cible (contenu, mise en page, ≤ 78 colonnes). Chaque opération porte `x-statut` ; `x-palier` indique le palier du barème qu'elle sert.
>
> **Voir les couleurs** : la [galerie des écrans](./ecrans.html) affiche chaque exemple tel que le terminal le rendra ; dans un terminal, `cat docs/api/ecrans/accueil.ansi`.

## Le contenu

{{CONTENU}}

Tout ce qui se passe après 2026 est **imaginé** et le dit, en mots : « scénario imaginé » sur les pièces, « récit imaginé » sur les paroles de 2046. Les pièces réelles montrent leur source. Aucune photo : seulement des dessins (en caractères, ici).

## La commande du jury

```bash
curl -sL --max-time 10 https://votre-site
```

Le jury travaille en deux temps : il lit d'abord une **copie enregistrée** des réponses où **seules les couleurs sont rendues** (pas les déplacements de curseur) ; les **animations** ne sont regardées **en direct** que pour les dix meilleures équipes. **Soignez l'écran fixe d'abord** ; l'animation vit à part (`GET /souvenir/animation`). En cas d'égalité, la lisibilité à 80 colonnes départage.

## Les paliers du barème → opérations

| Palier | Points | Opérations |
|---|---|---|
| **Accueil** (éliminatoire) | — | `GET /` : nom, propos en **trois lignes**, liste des commandes, aucune balise HTML |
| **Parcours** | 6 | 7 écrans réels : `/plan` · `/chronologie` · `/salle/{slug}` · `/piece/{slug}` · `/visite/{etape}` · `/souvenir` · `/carnet/{nom}` (3 suffisent ; navigation claire) |
| **Interaction** | 6 | `POST /piece/{slug}` : garder / retirer une pièce → visible dans `GET /carnet/{nom}`, sur la fiche (compteur) et **sur le web** |
| **Panache** | 6 | couleurs, cadres, frise, plan ASCII, `GET /souvenir/animation` |
| **Lien avec le sujet** | 2 | la route de la Lune, la Terre qui se lève, le carnet : la version terminal raconte la même histoire que le site (mêmes 50 réussites, mêmes mentions « scénario imaginé » / « récit imaginé ») |

Règles du défi à respecter partout : chaque commande répond en **moins de 10 secondes** · **80 colonnes**, UTF-8 · **aucune authentification** · site en ligne **jusqu'au vendredi 11 décembre** · pas de contenu choquant.

## Négociation du client

Une seule fonction `choisirVue(requête)`, appliquée avant tout rendu, dans cet ordre :

1. `?format=text|txt|plain|ansi` → terminal · `?format=html|web` → page web (tester un navigateur depuis curl, et l'inverse).
2. En-têtes internes de Next.js (`RSC`, `Next-Action`, `Next-Router-*`) ou chemins `/_next/*`, `/images/*`, `/fonts/*`, `/api-docs/*`… → **toujours** la réponse normale (sinon la navigation du site casse).
3. `Sec-Fetch-Dest: document | iframe | frame` → page web (un navigateur navigue ; `fetch()` envoie `empty`).
4. `Accept` contient `text/html` → page web.
5. Sinon → **terminal**. `curl` annonce `Accept: */*` et `User-Agent: curl/8.x` ; `wget`, HTTPie, PowerShell, `python-requests`… tombent aussi ici.

**Réponses terminal** : `Content-Type: text/plain; charset=utf-8` · `Vary: Accept, User-Agent` · `Cache-Control: no-store` · statut HTTP exact (404 pour une pièce inconnue, pas un 200 « poli »).

**Piège CDN.** La même URL renvoie deux corps. Sans `Vary` (ou `no-store`), un cache peut servir le texte à un navigateur : « un navigateur voit toujours le site normal » serait violé. Beaucoup de CDN ignorent `Vary: User-Agent` : préférez `no-store` sur ces chemins.

**Pas de redirection** sur les chemins de commande : un `POST` suivi d'un `301/302` devient un `GET`. Le `-L` du jury suit les redirections, inutile d'en créer.

## Charte terminal : 80 colonnes

- **Largeur** : ≤ **78 colonnes** par ligne (marge de 2 : certaines consoles Windows ajoutent une ligne vide à 80 pile). Compter les **caractères affichés**, pas les octets, hors codes ANSI.
- **UTF-8 normalisé NFC** (é en un seul caractère). Remplacer les espaces insécables `U+00A0` / `U+202F` du site (typographie française) par des espaces simples, et `’` par `'` : ils s'affichent mal dans certains terminaux. Pas d'émoji (largeur variable) ; cadres `─│┌┐└┘╔═╗`, blocs `▀▄█░▒▓`, flèches `→ ◂ ▸`.
- **Aucune balise HTML** et aucun `<` / `>` hors flèches : le jury vérifie la racine.
- **Couleurs** : séquences `ESC[…m` à **256 couleurs** (pas de truecolor : non rendu partout) ; chaque segment coloré **se referme** (`ESC[0m`) pour que chaque ligne soit autonome. **Aucun déplacement de curseur** sur les écrans fixes. `?couleur=0` retire tout ANSI ; `?ascii=1` remplace cadres et flèches par `+ - | > <`.
- **Statuts** : toujours dits en mots (« histoire documentée » / « scénario imaginé »), jamais par la couleur seule. Le **vert vif** de l'Équipe 404 n'apparaît que pour la **sélection** (étape courante, pièce gardée), comme sur le site.
- **Navigation** : chaque écran finit par quelques lignes `▸ …` avec la **commande exacte** à copier ; les URL de sources longues sont coupées après `/ - _ . ? & =`. Une **commande** trop longue pour 78 colonnes se coupe **avant l'adresse** par ` \` (continuation du shell), jamais au milieu de l'URL.
- **Fins de ligne** `\n`, un `\n` final. Chaque trame d'animation finit par `\n` (sans `-N`, curl n'affiche que les lignes complètes).
- Les commandes affichées reprennent **l'adresse réelle de la requête** (schéma + `Host`) ; les exemples utilisent `https://votre-site`. Si une ligne dépasse 78 colonnes avec une adresse longue, la description passe sur la ligne du dessus.

### Palette (jetons → SGR 256 couleurs)

{{PALETTE}}

## Interaction : « Garder dans un carnet »

État côté serveur : `carnets[nom] → { slug → { ajoutee_le, reflexion? } }`.

- `POST /piece/{slug}` (ex. `POST /piece/base-lunaire-2046`), corps `application/x-www-form-urlencoded` (`curl -d`) **ou** JSON : `carnet` (nom, `^[a-z0-9][a-z0-9-]{1,23}$` ; absent → le serveur en crée un, `visiteur-xxxxxx`, et le dit dans la réponse et l'en-tête `X-Carnet`), `action` = `garder` (défaut) | `retirer`, `reflexion` (≤ 280 caractères, optionnelle).
- **Idempotent** : garder deux fois la même pièce ne crée pas de doublon (`200` au lieu de `201`).
- **Double page** : chaque pièce a une pièce associée (réalisation réelle ↔ futur imaginé, ex. `chandrayaan-3-2023` ↔ `base-lunaire-2046`) ; la réponse `201` propose de l'ajouter aussi.
- **Effet visible des deux côtés** : `GET /carnet/{nom}` (terminal **et** page web du même chemin ; chaque pièce gardée y est listée avec sa commande `curl -sL …/piece/{slug}`) ; compteur « gardée dans N carnets » sur la fiche (terminal, web, et `gardee_dans` dans `GET /api/pieces/{slug}`). La page web `/carnet/{nom}` est **à créer** : lecture du carnet serveur + bouton « Reprendre dans mon carnet » qui copie les pièces dans le carnet local du navigateur (le carnet web actuel est local à l'appareil).
- Un carnet n'est **pas listé** (aucun index public) : qui connaît le nom le lit. Aucune authentification, comme le demande le défi.
- **Sécurité (important).** Du texte saisi puis renvoyé dans un terminal permet d'**injecter des séquences d'échappement** (changer le titre de la fenêtre, effacer l'écran…). Supprimer `ESC` et tous les caractères de contrôle (C0/C1, sauf espace) de `carnet` et `reflexion` **à l'écriture et à la lecture** ; échapper en HTML côté web ; limiter le corps à 2 Ko ; limiter à ~30 requêtes/minute/IP (`429` + `Retry-After`) ; plafonner le nombre de carnets (ex. 5 000).

## Mise en œuvre conseillée (Next.js 16)

1. **Séparer données et affichage** (c'est tout le défi). Les données restent dans `src/data/*.ts`. Ajouter `src/lib/terminal/` : des **fonctions pures** `(données) → string`, un écran = une fonction (`scripts/openapi/ecrans.mjs` en est la maquette exécutable : même contenu, mêmes largeurs) ; et `src/lib/etat/` pour le carnet (`garder`, `retirer`, `lire`, `compteur`).
2. **Aiguiller** vers les routes terminal :
   - `proxy.ts` (Next 16, ex-`middleware`, runtime Node.js) à la racine ou dans `src/` : appliquer `choisirVue()` puis `NextResponse.rewrite(new URL("/terminal" + pathname, request.url))` ; `config.matcher` qui exclut `/_next`, `/images`, `/fonts`, `/api`, `/api-docs`, `/favicon…`, `/icon.svg`. **Voie complète** (toutes les règles ci-dessus, `Sec-Fetch-Dest` compris).
   - ou `rewrites()` dans `next.config.ts` avec `has: [{ type: "header", key: "user-agent", value: "(.*)(curl|Wget|HTTPie)(.*)" }]` (même principe que l'exemple « content negotiation » de la doc Next) : plus court, mais limité aux expressions simples → bon pour démarrer, à compléter.
3. **Route handlers** `src/app/terminal/**/route.ts` : `export const dynamic = "force-dynamic"`, `new Response(texte, { headers })` avec les en-têtes ci-dessus ; `POST` lit `await request.formData()` ou `await request.json()`.
4. **Animation** (la Terre se lève sur la Lune) : `ReadableStream` qui émet une trame toutes les ~120 ms (`ESC[H` + trame de 20 lignes, `ESC[2J` en plus sur la première, `ESC[K` en fin de ligne) et **se termine d'elle-même avant 9 s** ; en-têtes `Cache-Control: no-cache, no-transform` et `X-Accel-Buffering: no`. La dernière trame = l'écran fixe `/souvenir` complet. Le jury n'utilise pas `-N` : terminer **chaque trame par `\n`**.
5. **État** : serveur Node (`next start`, VPS, Docker) → fichier JSON (écriture atomique) ou SQLite ; plateforme **serverless** → mémoire et disque sont éphémères : Redis/KV managé. Le site doit rester en ligne jusqu'au **11 décembre** : vérifier que l'état survit à un redémarrage.
6. **Budget temps** : < 10 s par commande, visez < 1 s : écrans fixes pré-calculés, aucun appel réseau externe dans le chemin d'une requête, attention aux fonctions serverless « endormies » (la première requête du jury est la racine).
7. **Hébergeur** : certains bloquent `curl` (anti-bot, WAF) : **tester avec le vrai `curl`, depuis un autre réseau** (4G), jamais seulement en local. Sous Windows : `curl.exe`.

## Recette (avant le jury)

```bash
S=https://votre-site
curl -sL --max-time 10 $S | head -40                       # accueil : texte, 3 lignes de propos, commandes
curl -sL --max-time 10 $S | grep -c '<[a-zA-Z/]'           # 0 : aucune balise HTML
curl -sL -o /dev/null -D - $S | grep -i -E '^(content-type|vary|cache-control):'   # text/plain; charset=utf-8 + Vary
node scripts/recette-curl.mjs https://votre-site           # tout, avec le vrai curl : 78 colonnes comptées en caractères (pas en octets)
curl -d carnet=essai $S/piece/base-lunaire-2046 && curl -sL $S/carnet/essai   # l'état change (terminal)
#   puis ouvrir $S/carnet/essai dans un navigateur : même état (web)
curl -sL -H 'Accept: text/html' -A 'Mozilla/5.0' $S | head -3   # un navigateur reçoit du HTML
time curl -sNL --max-time 10 $S/souvenir/animation > /dev/null   # < 10 s, se termine seule
```

## Fichiers de ce dépôt

| Fichier | Rôle |
|---|---|
| `docs/api/openapi.yaml` · `openapi.json` | cette spécification (importable dans Swagger Editor, Postman, Insomnia, Prism) |
| `docs/api/ecrans/*.txt` · `*.ansi` | tous les écrans d'exemple, sans et avec couleurs (`cat` dans un terminal) |
| `scripts/openapi-build.mjs` | régénère tout depuis `src/data/*.ts` (`node scripts/openapi-build.mjs`) ; supprime les écrans d'un ancien contenu |
| `scripts/openapi/ecrans.mjs` | la maquette exécutable des écrans : fonctions pures `(données) → texte`, contrôles 78 colonnes / NFC / honnêteté |
| `scripts/recette-curl.mjs` | rejoue la recette du jury avec le vrai `curl` : `node scripts/recette-curl.mjs https://votre-site` (accueil, négociation, toutes les routes de l'énumération, 78 colonnes, 404, interaction, animation ; code de sortie 1 si un point échoue) |
| `/api-docs` | cette page (Swagger UI hébergé par l'application, sans réseau) |
| `/api-docs/ecrans.html` | galerie des écrans en couleurs |

*Simuler avant d'implémenter* : `npx @stoplight/prism-cli mock docs/api/openapi.yaml` sert les exemples ci-dessous (`curl -s localhost:4010/plan -H 'Accept: text/plain'`).

#!/usr/bin/env node
/**
 * Génère la documentation OpenAPI (Swagger) du défi « curl-moi ça » à partir des VRAIES données du musée.
 *
 *   node scripts/openapi-build.mjs            # écrit docs/api/* et public/api-docs/*
 *
 * Sorties :
 *   docs/api/openapi.yaml · openapi.json      la spécification (OpenAPI 3.0.3)
 *   docs/api/ecrans/<écran>.txt · .ansi        chaque écran d'exemple, sans / avec couleurs
 *   public/api-docs/                           Swagger UI hébergé (index.html, openapi.*, ecrans.html, ecrans/*)
 *
 * Les exemples d'écrans viennent de scripts/openapi/ecrans.mjs (≤ 78 colonnes vérifiées, données réelles) :
 * si src/data/*.ts change, relancer ce script suffit (les écrans qui n'existent plus sont supprimés).
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chargerDonnees, RACINE } from "./openapi/donnees.mjs";
import { ansiVersHtml, construireEcrans, HOTE, JETONS, LARGEUR } from "./openapi/ecrans.mjs";
import { pageReference } from "./openapi/reference.mjs";

const d = await chargerDonnees();
const E = construireEcrans(d);
const P = (nom) => E[nom].plain;
const { SALLES, PIECES, PIECE_SOUVENIR, PIECE_ORIGINE, ETAPES, ANNEE_CHARNIERE } = d;
const netTxt = (s) => String(s).normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[\u00a0\u202f\u2007\u2009]/g, " ");

/* ───────────── briques ───────────── */
const md = (s) => s.replaceAll("§", "`");
const ref = (r) => ({ $ref: `#/components/${r}` });
const STATUT = "contrat — à implémenter";
const HTML_STUB = '<!DOCTYPE html>\n<html lang="fr">\n  <head><title>Mémoires de 2046</title></head>\n  <body>… le site web habituel (Next.js) …</body>\n</html>';

const ENTETES_TEXTE = {
  "Content-Type": { description: md("Toujours §text/plain; charset=utf-8§ pour le terminal."), schema: { type: "string", example: "text/plain; charset=utf-8" } },
  Vary: ref("headers/Vary"),
  "Cache-Control": ref("headers/CacheControl"),
};

/** items : [[clé, résumé, nomÉcran?]] → réponse 200 (texte + HTML pour le navigateur) */
function ecran(items, description, { status = "200" } = {}) {
  const texte =
    items.length === 1
      ? { example: P(items[0][2] ?? items[0][0]) }
      : { examples: Object.fromEntries(items.map(([cle, resume, nom]) => [cle, { summary: resume, value: P(nom ?? cle) }])) };
  return [
    status,
    {
      description: md(description),
      headers: ENTETES_TEXTE,
      content: {
        "text/plain": { schema: { type: "string" }, ...texte },
        "text/html": { schema: { type: "string" }, example: HTML_STUB },
      },
    },
  ];
}
const texteSeul = (description, nom, headers = ENTETES_TEXTE) => ({
  description: md(description),
  headers,
  content: { "text/plain": { schema: { type: "string" }, example: P(nom) } },
});

const QUERY = [ref("parameters/Couleur"), ref("parameters/Ascii"), ref("parameters/Format")];
const op = ({ id, tags, palier, resume, description, parameters = [], requestBody, responses, extra = {} }) => ({
  tags,
  summary: resume,
  description: md(description),
  operationId: id,
  ...(parameters.length ? { parameters } : {}),
  ...(requestBody ? { requestBody } : {}),
  responses,
  "x-palier": palier,
  "x-statut": STATUT,
  ...extra,
});
const R = (...paires) => Object.fromEntries(paires);

/* ───────────── données dérivées ───────────── */
const slugsPieces = PIECES.map((p) => p.slug);
const slugsSalles = SALLES.map((s) => s.slug);
const motStatut = (p) => (p.statut === "documente" ? "documentée" : "imaginée");
const nb = (st, liste = PIECES) => liste.filter((p) => p.statut === st).length;
const bornes = (st) => {
  const a = PIECES.filter((p) => p.statut === st).map((p) => p.annee);
  return `${Math.min(...a)} → ${Math.max(...a)}`;
};
const ordrePieces = [PIECE_ORIGINE, PIECE_SOUVENIR, ...d.piecesChronologiques().map((p) => p.slug).filter((x) => x !== PIECE_ORIGINE && x !== PIECE_SOUVENIR)];
const exPieces = ordrePieces.map((slug) => {
  const p = d.getPiece(slug);
  return [slug, `${p.annee} · ${netTxt(p.titreCourt)} (${motStatut(p)})`, `piece-${slug}`];
});
const pieceOrigine = d.getPiece(PIECE_ORIGINE);
const pieceSouvenir = d.getPiece(PIECE_SOUVENIR);
const REFLEXION = "Sans la glace du pôle Sud, pas de base.";
const etapesTexte = ETAPES.map((e) => `${netTxt(d.getPiece(e.piece).titreCourt)} (${d.getPiece(e.piece).annee})`).join(" → ");
const pieceJson = (p, extra = {}) => ({ ...p, ...extra });
const apiPiece = (p) => {
  const voisins = d.piecesDeSalle(p.salle);
  const i = voisins.findIndex((x) => x.slug === p.slug);
  return pieceJson(p, { gardee_dans: 7, precedent: voisins[i - 1]?.slug ?? null, suivant: voisins[i + 1]?.slug ?? null });
};
const MAINTENANT = "2026-12-03T22:14:07Z";
const carnetExemple = {
  nom: "ada",
  total: 2,
  pieces: [
    { slug: PIECE_SOUVENIR, ajoutee_le: "2026-12-03T22:09:51Z", reflexion: REFLEXION },
    { slug: PIECE_ORIGINE, ajoutee_le: MAINTENANT, reflexion: null },
  ],
};

/* ───────────── chemins ───────────── */
const paths = {};

paths["/"] = {
  get: op({
    id: "accueil",
    tags: ["Parcours"],
    palier: "accueil",
    resume: "Accueil : nom, propos en trois lignes, commandes",
    description:
      "**Palier éliminatoire.** La commande du jury vise cette adresse : §curl -sL --max-time 10 https://votre-site§. Réponse en **texte brut** : nom de l'application (*Mémoires de 2046 · " + netTxt(d.TITRE_MUSEE) + ", " + netTxt(d.PERIODE_MUSEE) + "*), **propos en trois lignes**, la question du fil rouge, liste des commandes à copier-coller (lire, garder une pièce), **aucune balise HTML**. Un navigateur reçoit la page d'accueil du site (3D) à la même adresse.",
    parameters: QUERY,
    responses: R(ecran([["accueil", "Accueil terminal"]], "Écran d'accueil (≤ 78 colonnes)."), ["429", ref("responses/Texte429")]),
  }),
};

paths["/aide"] = {
  get: op({
    id: "aide",
    tags: ["Parcours"],
    palier: "parcours",
    resume: "Toutes les commandes et options",
    description: "Liste exhaustive des commandes (lire, agir) et des options §?couleur§, §?ascii§, §?format§. Écran **terminal seulement** : un navigateur est renvoyé vers §/§ (§302§).",
    parameters: QUERY,
    responses: R(ecran([["aide", "Aide"]], "Écran d'aide."), ["302", { description: "Navigateur : redirigé vers la page d'accueil du site.", headers: { Location: { schema: { type: "string", example: "/" } } } }]),
  }),
};

paths["/plan"] = {
  get: op({
    id: "plan",
    tags: ["Parcours"],
    palier: "parcours",
    resume: `Plan du musée : ${SALLES.length} ailes autour du hall`,
    description: `Plan **schématique** vu de dessus : hall central, ${SALLES.length} ailes (${SALLES.map((s) => `${s.numero} ${netTxt(s.nom)}`).join(", ")}) avec leur objet repère, porte verte à l'entrée. Puis les salles avec leur accroche, leurs comptes (pièces, documentées, imaginées) et leur commande. Mêmes salles que le plan 3D du site ; la disposition ASCII reste schématique.`,
    parameters: QUERY,
    responses: R(ecran([["plan", "Plan du musée"]], "Plan ASCII + liste des salles.")),
  }),
};

paths["/chronologie"] = {
  get: op({
    id: "chronologie",
    tags: ["Parcours"],
    palier: "parcours",
    resume: "Frise 2006 → 2046 (charnière 2026)",
    description: `Les **${PIECES.length} pièces** par année : frise empilée (une colonne par année ; ● vert = histoire documentée, ● lavande = scénario imaginé ; charnière ${ANNEE_CHARNIERE} en laiton), puis deux tables séparées par la charnière : **histoire documentée** (${nb("documente")} réussites réelles, ${bornes("documente")}) et **scénario imaginé** (${nb("imagine")}, ${bornes("imagine")}). Une ligne par pièce : année, salle, titre court, **slug** à utiliser dans §/piece/{slug}§. Filtre §?salle=§ pour ne garder qu'une salle.`,
    parameters: [ref("parameters/FiltreSalle"), ...QUERY],
    responses: R(ecran([["chronologie", "Frise complète"]], "Frise et table des pièces."), ["400", ref("responses/Texte400")]),
  }),
};

paths["/salle/{slug}"] = {
  get: op({
    id: "salle",
    tags: ["Parcours"],
    palier: "parcours",
    resume: `Salle thématique (${SALLES.length} salles)`,
    description: `Accroche de la salle, objet repère du plan (dessiné), nombre de pièces documentées / imaginées, puis **ses pièces** en ordre chronologique (année, titre court, statut **en mots**) avec la commande de chacune ; la charnière ${ANNEE_CHARNIERE} sépare l'histoire du scénario. Salle précédente / suivante avec leur nom. ${SALLES.map((s) => `§${s.slug}§ (${d.piecesDeSalle(s.slug).length} pièces)`).join(", ")}.`,
    parameters: [ref("parameters/SalleChemin"), ...QUERY],
    responses: R(
      ecran(SALLES.map((s) => [s.slug, s.titre, `salle-${s.slug}`]), "Écran de la salle."),
      ["404", ref("responses/Texte404")],
    ),
  }),
};

const descriptionPiece = `Fiche de la pièce : cartel (année, lieu, **statut en mots**, titre complet), résumé (≤ 3 phrases) et un dessin (l'emblème de la salle ; les quatre pièces de la visite ont le leur), événement, taille réelle, note de date, **source officielle** pour les ${nb("documente")} pièces documentées (URL coupée sur 78 colonnes), pièce associée (double page du carnet), pièces **précédente / suivante** de la salle (avec leur titre) et la commande pour **garder** la pièce. Les ${nb("imagine")} pièces imaginées (${bornes("imagine")}) portent « scénario imaginé » et « Date indicative ». Les exemples couvrent les ${PIECES.length} slugs (Prism : en-tête §Prefer: example=<slug>§).`;
paths["/piece/{slug}"] = {
  get: op({
    id: "piece",
    tags: ["Parcours"],
    palier: "parcours",
    resume: `Fiche d'une pièce (${PIECES.length} pièces)`,
    description: descriptionPiece,
    parameters: [ref("parameters/PieceChemin"), ...QUERY],
    responses: R(ecran(exPieces, "Fiche de la pièce."), ["404", ref("responses/Texte404")]),
  }),
  post: op({
    id: "garderPiece",
    tags: ["Interaction"],
    palier: "interaction",
    resume: "Garder une pièce dans un carnet (ou l'en retirer)",
    description:
      `**Palier Interaction : l'action qui modifie l'état.** Ajoute la pièce au carnet §carnet§ (créé à la première pièce ; sans §carnet§, le serveur en crée un et le renvoie dans §X-Carnet§). §action=retirer§ l'enlève ; §reflexion§ (≤ 280 caractères) s'attache à la pièce.\n\n§§§bash\ncurl -d carnet=ada https://votre-site/piece/${PIECE_SOUVENIR}\ncurl -d carnet=ada https://votre-site/piece/${PIECE_ORIGINE}\ncurl -d "carnet=ada&action=retirer" https://votre-site/piece/${PIECE_SOUVENIR}\n§§§\n\n**Effet visible des deux côtés** : §GET /carnet/{nom}§ en terminal et en page web, compteur « gardée dans N carnets » sur la fiche, §gardee_dans§ dans l'API JSON. **Idempotent** : une pièce déjà gardée renvoie §200§ (pas de doublon). Pas de redirection (un §301/302§ transformerait le §POST§ en §GET§). La réponse §201§ propose aussi la pièce associée (les deux forment une double page du carnet). Voir « Interaction » et « Sécurité » dans la description générale.`,
    parameters: [ref("parameters/PieceChemin")],
    requestBody: {
      required: false,
      description: md("Corps §application/x-www-form-urlencoded§ (§curl -d§) ou JSON. Tous les champs sont facultatifs."),
      content: {
        "application/x-www-form-urlencoded": {
          schema: ref("schemas/CorpsGarder"),
          examples: {
            garder: { summary: "Garder dans le carnet « ada »", value: { carnet: "ada" } },
            retirer: { summary: "Retirer du carnet", value: { carnet: "ada", action: "retirer" } },
            reflexion: { summary: "Garder avec une réflexion", value: { carnet: "ada", reflexion: REFLEXION } },
          },
        },
        "application/json": { schema: ref("schemas/CorpsGarder"), example: { carnet: "ada", action: "garder", reflexion: REFLEXION } },
      },
    },
    responses: R(
      ["201", texteSeul("Pièce ajoutée au carnet (nouveau). En-tête §X-Carnet§ = nom du carnet.", "garder", { ...ENTETES_TEXTE, "X-Carnet": ref("headers/XCarnet") })],
      ["200", { ...texteSeul("Rien à changer (déjà gardée) ou pièce retirée.", "garder-deja", { ...ENTETES_TEXTE, "X-Carnet": ref("headers/XCarnet") }), content: { "text/plain": { schema: { type: "string" }, examples: { deja: { summary: "Déjà gardée", value: P("garder-deja") }, retiree: { summary: "Retirée", value: P("retirer") } } } } }],
      ["400", ref("responses/Texte400")],
      ["404", ref("responses/Texte404")],
      ["429", ref("responses/Texte429")],
    ),
  }),
};

paths["/souvenir"] = {
  get: op({
    id: "souvenir",
    tags: ["Parcours"],
    palier: "parcours",
    resume: `Souvenir de 2046 : « ${netTxt(d.SOUV.TITRE)} » (la base lunaire)`,
    description: `Le souvenir rapporté de 2046 : la **base permanente au pôle Sud de la Lune** (§${PIECE_SOUVENIR}§, scénario imaginé), dessinée en caractères et en couleurs : crêtes et panneaux solaires, **la Terre qui se lève** au-dessus de l'horizon, modules habités, glace du cratère. Puis la citation signée **Récit imaginé**, les **trois repères** (${d.SOUV.REPERES.map((r) => netTxt(r.court).toLowerCase()).join(", ")}), le **schéma** de la glace à l'eau et à l'air (${d.SOUV.SCHEMA.etapes.map((e) => netTxt(e.titre).toLowerCase()).join(" → ")} ; « schéma simplifié · scénario imaginé ») et la réponse à la question du fil rouge « ${netTxt(d.QUESTION_FIL_ROUGE)} ». **Écran fixe** : c'est lui que lit la copie enregistrée du jury.`,
    parameters: QUERY,
    responses: R(ecran([["souvenir", "Souvenir de 2046"]], "Écran du souvenir.")),
  }),
};

paths["/souvenir/animation"] = {
  get: op({
    id: "souvenirAnimation",
    tags: ["Panache"],
    palier: "panache",
    resume: "Animation : la Terre se lève sur la Lune (8 s)",
    description:
      "**Panache en direct** (vu pour les dix meilleures équipes seulement : soignez d'abord §/souvenir§). Réponse en **flux** (§Transfer-Encoding: chunked§) : ~66 trames, une toutes les 120 ms. Le croquis au crayon (tout en gris, la Terre encore sous l'horizon) reprend ses couleurs pendant que **la Terre se lève** au-dessus de l'horizon lunaire, ligne après ligne :\n\n- t = 0 → 1 s : le croquis, les étoiles une à une ;\n- t = 1 → 5 s : la Terre monte d'une ligne toutes les 0,8 s (5 lignes), les couleurs reviennent ;\n- t = 5 → 6,5 s : les cinq hublots des modules s'allument ;\n- t = 6,5 → 7,5 s : les repères ① ② ③ et la légende « la Terre se lève » apparaissent ;\n- t ≈ 7,9 s : **dernière trame = l'écran fixe §/souvenir§ complet**, puis fin du flux.\n\nChaque trame tient en 20 lignes (bandeau, titre, scène) : la 1ʳᵉ commence par §ESC[2J ESC[H§ (effacer, curseur en haut à gauche), les suivantes par §ESC[H§ ; chaque ligne finit par §ESC[K§ puis §\\n§ (le jury lance §curl -sL§ sans §-N§). **Se termine d'elle-même en moins de 9 s.** §Cache-Control: no-cache, no-transform§ et §X-Accel-Buffering: no§ ; jamais d'animation infinie (coupée à 10 s). Un navigateur est renvoyé vers §/souvenir§.\n\n```bash\ncurl -sNL --max-time 10 https://votre-site/souvenir/animation\n```\n\nL'exemple montre trois trames (la 1ʳᵉ, une intermédiaire, la dernière) ; la ligne « ┄┄ TRAME … ┄┄ » est une annotation, pas une sortie.",
    parameters: [ref("parameters/Couleur")],
    responses: R(
      ecran([["trame-1", "Trame 1 · t = 0 s : le croquis, la Terre sous l'horizon", "animation-1"], ["trame-2", "Trame 32 · t = 3,8 s : la Terre se lève", "animation-2"], ["trame-3", "Trame 66 · t = 7,9 s : fin (= /souvenir)", "animation-3"]], "Flux de trames, terminé en moins de 9 s."),
    ),
  }),
};

const exVisite = d.ETAPES.map((e) => [String(e.numero), `Étape ${e.numero} · ${e.nom}`, `visite-${e.numero}`]);
paths["/visite"] = {
  get: op({
    id: "visite",
    tags: ["Parcours"],
    palier: "parcours",
    resume: `Visite guidée « ${netTxt(d.TITRE_VISITE)} » : étape 1`,
    description: `Alias de §/visite/1§ : « ${netTxt(d.TITRE_VISITE)} », ${ETAPES.length} étapes (${etapesTexte}). Chaque étape donne la commande de l'étape voisine.`,
    parameters: QUERY,
    responses: R(ecran([["1", "Étape 1 · " + d.ETAPES[0].nom, "visite-1"]], "Étape 1.")),
  }),
};
paths["/visite/{etape}"] = {
  get: op({
    id: "visiteEtape",
    tags: ["Parcours"],
    palier: "parcours",
    resume: `Visite guidée : une étape (1 à ${ETAPES.length})`,
    description: `Une étape de « ${netTxt(d.TITRE_VISITE)} » : la route (●━━●──○──○ avec les années, étape courante en vert vif = sélection), titre, lieu et **statut en mots** (${ETAPES.map((e) => `${e.numero} : ${netTxt(e.mention).toLowerCase()}`).join(" ; ")}), dessin de la pièce, récit court, note d'honnêteté, **source** pour les étapes documentées, navigation précédente / suivante avec le **titre de l'étape voisine**, lien vers la fiche. Sur le web, le même parcours est §/visite?etape=N§.`,
    parameters: [ref("parameters/Etape"), ...QUERY],
    responses: R(ecran(exVisite, "Étape de la visite."), ["404", ref("responses/Texte404")]),
  }),
};

paths["/carnet/{nom}"] = {
  get: op({
    id: "carnet",
    tags: ["Parcours", "Interaction"],
    palier: "interaction",
    resume: "Relire un carnet (effet visible de l'interaction)",
    description: "Les pièces gardées dans le carnet §nom§, avec réflexions et « double pages » complètes (une réalisation documentée + le futur imaginé qui lui répond). **Chaque pièce gardée est listée avec sa commande de lecture** (§curl -sL …/piece/{slug}§ : la recette s'en sert pour vérifier l'ajout et le retrait). **C'est ici que l'effet du §POST§ se voit côté terminal** ; la page web du même chemin affiche le même carnet (à créer : lecture + « Reprendre dans mon carnet »). Un carnet inexistant renvoie §404§ avec la commande pour le créer.",
    parameters: [ref("parameters/Nom"), ...QUERY],
    responses: R(ecran([["carnet", "Carnet « ada »"]], "Carnet."), ["404", texteSeul("Aucun carnet de ce nom (il naît à la première pièce gardée).", "carnet-introuvable")], ["429", ref("responses/Texte429")]),
  }),
};

/* — données JSON — */
const JSON_TAG = ["Données (JSON)"];
const erreurJson = (code, message) => ({ code, message });
paths["/api/salles"] = {
  get: op({
    id: "apiSalles",
    tags: JSON_TAG,
    palier: "donnees",
    resume: `Les ${SALLES.length} salles`,
    description: "Les salles du musée. Les écrans terminal, la page web et ce JSON lisent la **même source** (§src/data/collection.ts§).",
    responses: R(["200", { description: "Liste des salles.", content: { "application/json": { schema: { type: "array", items: ref("schemas/Salle") }, example: SALLES.map(({ slug, numero, nom, titre, accroche, objetDuPlan, icone, teinte }) => ({ slug, numero, nom, titre, accroche, objetDuPlan, icone, teinte })) } } }]),
  }),
};
paths["/api/pieces"] = {
  get: op({
    id: "apiPieces",
    tags: JSON_TAG,
    palier: "donnees",
    resume: `Les ${PIECES.length} pièces (filtrables)`,
    description: "Toutes les pièces, triées par année. Filtres §salle§ et §statut§. Chaque pièce porte §gardee_dans§ (nombre de carnets qui la contiennent).",
    parameters: [ref("parameters/FiltreSalle"), ref("parameters/FiltreStatut")],
    responses: R(["200", { description: "Liste des pièces.", content: { "application/json": { schema: { type: "array", items: ref("schemas/Piece") }, example: d.piecesChronologiques().slice(0, 2).map(apiPiece) } } }], ["400", ref("responses/Json400")]),
  }),
};
paths["/api/pieces/{slug}"] = {
  get: op({
    id: "apiPiece",
    tags: JSON_TAG,
    palier: "donnees",
    resume: "Une pièce, avec ses voisines de salle",
    description: "La pièce complète (source, résumé, pièce associée…) + §precedent§ / §suivant§ (slugs dans la salle) + §gardee_dans§.",
    parameters: [ref("parameters/PieceChemin")],
    responses: R(["200", { description: "La pièce.", content: { "application/json": { schema: ref("schemas/Piece"), example: apiPiece(pieceOrigine) } } }], ["404", ref("responses/Json404")]),
  }),
};
paths["/api/carnets/{nom}"] = {
  get: op({
    id: "apiCarnet",
    tags: JSON_TAG,
    palier: "donnees",
    resume: "Un carnet",
    description: "Le carnet §nom§ en JSON. Même état que §GET /carnet/{nom}§ (terminal et web).",
    parameters: [ref("parameters/Nom")],
    responses: R(["200", { description: "Le carnet.", content: { "application/json": { schema: ref("schemas/Carnet"), example: carnetExemple } } }], ["404", ref("responses/Json404")]),
  }),
};
paths["/api/carnets/{nom}/pieces/{slug}"] = {
  put: op({
    id: "apiGarder",
    tags: JSON_TAG,
    palier: "donnees",
    resume: "Garder une pièce (ressource REST)",
    description: "Équivalent JSON de §POST /piece/{slug}§ : c'est la **même fonction** de la couche d'état (§garder(nom, slug, reflexion?)§). Le front web peut l'appeler depuis le bouton « Garder dans mon carnet ».",
    parameters: [ref("parameters/Nom"), ref("parameters/PieceChemin")],
    requestBody: { required: false, content: { "application/json": { schema: { type: "object", properties: { reflexion: { type: "string", maxLength: 280 } } }, example: { reflexion: REFLEXION } } } },
    responses: R(
      ["201", { description: "Pièce ajoutée.", content: { "application/json": { schema: ref("schemas/Carnet"), example: carnetExemple } } }],
      ["200", { description: "Déjà gardée (carnet inchangé).", content: { "application/json": { schema: ref("schemas/Carnet"), example: carnetExemple } } }],
      ["400", ref("responses/Json400")],
      ["404", ref("responses/Json404")],
    ),
  }),
  delete: op({
    id: "apiRetirer",
    tags: JSON_TAG,
    palier: "donnees",
    resume: "Retirer une pièce du carnet",
    description: "Équivalent JSON de §POST /piece/{slug}§ avec §action=retirer§.",
    parameters: [ref("parameters/Nom"), ref("parameters/PieceChemin")],
    responses: R(["200", { description: "Le carnet après retrait.", content: { "application/json": { schema: ref("schemas/Carnet"), example: { ...carnetExemple, total: 1, pieces: carnetExemple.pieces.slice(1) } } } }], ["404", ref("responses/Json404")]),
  }),
};

/* ───────────── composants ───────────── */
const sourceEx = pieceOrigine.source;
const components = {
  parameters: {
    Couleur: { name: "couleur", in: "query", description: md("§0§ retire **tous** les codes ANSI (texte pur) ; §1§ (défaut) garde les couleurs."), schema: { type: "integer", enum: [0, 1], default: 1 } },
    Ascii: { name: "ascii", in: "query", description: md("§1§ remplace cadres et flèches par de l'ASCII pur (§+ - | > <§), pour les consoles sans UTF-8."), schema: { type: "integer", enum: [0, 1], default: 0 } },
    Format: { name: "format", in: "query", description: md("Force la vue, prioritaire sur §Accept§ et §User-Agent§ (tester le navigateur depuis curl, et l'inverse)."), schema: { type: "string", enum: ["text", "txt", "plain", "ansi", "html", "web"] } },
    FiltreSalle: { name: "salle", in: "query", description: "Ne garder que cette salle.", schema: ref("schemas/SalleSlug") },
    FiltreStatut: { name: "statut", in: "query", description: "Ne garder que ce statut.", schema: ref("schemas/Statut") },
    SalleChemin: { name: "slug", in: "path", required: true, description: "Identifiant de la salle.", schema: ref("schemas/SalleSlug") },
    PieceChemin: { name: "slug", in: "path", required: true, description: md("Identifiant de la pièce (les slugs figurent dans §/chronologie§)."), schema: ref("schemas/PieceSlug") },
    Etape: { name: "etape", in: "path", required: true, description: "Numéro de l'étape de la visite.", schema: { type: "integer", minimum: 1, maximum: d.ETAPES.length, example: 2 } },
    Nom: { name: "nom", in: "path", required: true, description: "Nom du carnet : 2 à 24 caractères, minuscules, chiffres et tirets.", schema: ref("schemas/NomCarnet") },
  },
  headers: {
    Vary: { description: "Toujours §Accept, User-Agent§ sur un chemin négocié (même URL, deux corps).".replaceAll("§", "`"), schema: { type: "string", example: "Accept, User-Agent" } },
    CacheControl: { description: "§no-store§ : un cache ne doit jamais servir le texte à un navigateur.".replaceAll("§", "`"), schema: { type: "string", example: "no-store" } },
    XCarnet: { description: "Nom du carnet utilisé ou créé par la requête.", schema: ref("schemas/NomCarnet") },
    RetryAfter: { description: "Secondes à attendre avant de réessayer.", schema: { type: "integer", example: 12 } },
  },
  responses: {
    Texte404: { description: "Pièce, salle, étape ou carnet inconnu : écran d'erreur en texte, avec une suggestion.", headers: ENTETES_TEXTE, content: { "text/plain": { schema: { type: "string" }, example: P("erreur404") } } },
    Texte400: { description: md("Paramètre invalide (nom de carnet, action, réflexion trop longue, salle inconnue…) : §400§ avec l'explication et un exemple."), headers: ENTETES_TEXTE, content: { "text/plain": { schema: { type: "string" }, example: P("erreur400") } } },
    Texte429: { description: md("Trop de requêtes (≈ 30/min/IP) : §429§ + §Retry-After§."), headers: { ...ENTETES_TEXTE, "Retry-After": ref("headers/RetryAfter") }, content: { "text/plain": { schema: { type: "string" }, example: P("erreur429") } } },
    Json404: { description: "Ressource inconnue.", content: { "application/json": { schema: ref("schemas/Erreur"), example: erreurJson("introuvable", `Pièce inconnue : « ${PIECE_SOUVENIR.replace(/-\d{4}$/, "")} ».`) } } },
    Json400: { description: "Paramètre invalide.", content: { "application/json": { schema: ref("schemas/Erreur"), example: erreurJson("nom_invalide", "Nom de carnet invalide : 2 à 24 caractères (a-z, 0-9, -).") } } },
  },
  schemas: {
    SalleSlug: { type: "string", enum: slugsSalles, example: pieceSouvenir.salle },
    PieceSlug: { type: "string", enum: slugsPieces, description: md(`Les ${PIECES.length} pièces (${nb("documente")} documentées, ${nb("imagine")} imaginées). Liste lisible : §GET /chronologie§.`), example: PIECE_SOUVENIR },
    Statut: { type: "string", enum: ["documente", "imagine"], description: md(`§documente§ = histoire documentée (avec source, ${bornes("documente")}) ; §imagine§ = scénario imaginé (${bornes("imagine")}, doit le dire : « Scénario imaginé » / « Récit imaginé »).`), example: "imagine" },
    NomCarnet: { type: "string", pattern: "^[a-z0-9][a-z0-9-]{1,23}$", minLength: 2, maxLength: 24, example: "ada" },
    Source: { type: "object", required: ["organisme", "titre", "url"], properties: { organisme: { type: "string" }, titre: { type: "string" }, url: { type: "string", format: "uri" } }, example: sourceEx },
    Salle: {
      type: "object",
      required: ["slug", "numero", "nom", "titre", "accroche", "objetDuPlan"],
      properties: {
        slug: ref("schemas/SalleSlug"),
        numero: { type: "string", enum: SALLES.map((s) => s.numero) },
        nom: { type: "string" },
        titre: { type: "string" },
        accroche: { type: "string" },
        objetDuPlan: { type: "string" },
        icone: { type: "string", description: "Nom de l'icône du site (components/ui/Icon)." },
        teinte: { type: "string", pattern: "^#[0-9a-f]{6}$", description: "Teinte de l'aile (plan, scènes 3D)." },
      },
    },
    Piece: {
      type: "object",
      required: ["slug", "salle", "annee", "lieu", "titre", "titreCourt", "evenement", "statut", "resume", "tailleReelle", "associeA", "libelleCarnet"],
      description: md("Mêmes champs que §Piece§ de §src/data/collection.ts§ + §gardee_dans§, §precedent§, §suivant§ (API seulement)."),
      properties: {
        slug: ref("schemas/PieceSlug"),
        salle: ref("schemas/SalleSlug"),
        annee: { type: "integer", minimum: 2006, maximum: 2046 },
        lieu: { type: "string" },
        titre: { type: "string" },
        titreCourt: { type: "string" },
        evenement: { type: "string" },
        statut: ref("schemas/Statut"),
        source: { allOf: [ref("schemas/Source")], description: "Obligatoire pour les pièces documentées." },
        sourcesComplementaires: { type: "array", items: ref("schemas/Source") },
        noteDate: { type: "string" },
        resume: { type: "array", items: { type: "string" }, maxItems: 3 },
        tailleReelle: { type: "string" },
        associeA: { allOf: [ref("schemas/PieceSlug")], description: "Pièce associée (réalisation historique ↔ futur imaginé) : double page du carnet." },
        libelleCarnet: { type: "string" },
        gardee_dans: { type: "integer", minimum: 0, description: "Nombre de carnets qui contiennent la pièce." },
        precedent: { type: "string", nullable: true },
        suivant: { type: "string", nullable: true },
      },
      example: apiPiece(pieceOrigine),
    },
    CarnetEntree: {
      type: "object",
      required: ["slug", "ajoutee_le"],
      properties: { slug: ref("schemas/PieceSlug"), ajoutee_le: { type: "string", format: "date-time" }, reflexion: { type: "string", maxLength: 280, nullable: true } },
    },
    Carnet: { type: "object", required: ["nom", "total", "pieces"], properties: { nom: ref("schemas/NomCarnet"), total: { type: "integer" }, pieces: { type: "array", items: ref("schemas/CarnetEntree") } }, example: carnetExemple },
    CorpsGarder: {
      type: "object",
      properties: {
        carnet: { allOf: [ref("schemas/NomCarnet")], description: md("Absent : le serveur crée §visiteur-xxxxxx§ et le renvoie (corps + §X-Carnet§).") },
        action: { type: "string", enum: ["garder", "retirer"], default: "garder" },
        reflexion: { type: "string", maxLength: 280, description: "Une phrase pour soi. Les caractères de contrôle (dont ESC) sont supprimés par le serveur." },
      },
    },
    Erreur: { type: "object", required: ["code", "message"], properties: { code: { type: "string", example: "introuvable" }, message: { type: "string" } } },
  },
};

/* ───────────── la spécification ───────────── */
const palette = ["| Jeton | SGR | Usage |", "|---|---|---|", ...Object.entries(JETONS).map(([n, j]) => `| \`${n}\` | \`ESC[${j.sgr}m\` | ${j.usage} |`)].join("\n");
const contenu = [
  `**${netTxt(d.TITRE_MUSEE)}, ${netTxt(d.PERIODE_MUSEE)}** : ${PIECES.length} pièces, ${nb("documente")} réussites réelles (${bornes("documente")}, chacune avec sa source) et ${nb("imagine")} réussites imaginées (${bornes("imagine")}, toujours dites « scénario imaginé »). Charnière : ${ANNEE_CHARNIERE}.`,
  "",
  "| Salle | Slug | Pièces | Documentées | Imaginées |",
  "|---|---|---|---|---|",
  ...SALLES.map((s) => {
    const ps = d.piecesDeSalle(s.slug);
    return `| ${s.numero} · ${netTxt(s.nom)} | \`${s.slug}\` | ${ps.length} | ${nb("documente", ps)} | ${nb("imagine", ps)} |`;
  }),
  "",
  `Visite guidée « ${netTxt(d.TITRE_VISITE)} » : ${ETAPES.map((e) => `\`${e.piece}\``).join(" → ")}. Souvenir de 2046 : \`${PIECE_SOUVENIR}\` (origine réelle : \`${PIECE_ORIGINE}\`).`,
].join("\n");
const description = readFileSync(path.join(RACINE, "docs/api/description.md"), "utf8").replace("{{PALETTE}}", palette).replace("{{CONTENU}}", contenu);
if (/\{\{[A-Z]+\}\}/.test(description)) throw new Error("description.md : gabarit {{…}} non remplacé");

const spec = {
  openapi: "3.0.3",
  info: {
    title: "Mémoires de 2046 — version terminal (« curl-moi ça »)",
    version: "2.0.0",
    description,
    contact: { name: "Équipe 404 — Nuit de l'Info 2026" },
  },
  servers: [
    { url: "/", description: "Cette instance (même origine que cette page) : « Try it out » fonctionne ici une fois les routes branchées" },
    { url: "http://localhost:3000", description: "Développement local (npm run dev)" },
    { url: "https://{domaine}", description: "Production (remplacer par l'adresse publiée)", variables: { domaine: { default: HOTE.replace("https://", "") } } },
  ],
  tags: [
    { name: "Parcours", description: md("Écrans de consultation : **Accueil** (palier éliminatoire) et **Parcours** (6 pts). Mêmes chemins que le site web : un navigateur reçoit la page, §curl§ reçoit ce texte (≤ 78 colonnes).") },
    { name: "Interaction", description: md("L'action qui **modifie l'état** (palier Interaction, 6 pts) : garder / retirer une pièce dans un carnet. Effet visible côté terminal **et** côté web.") },
    { name: "Panache", description: md("Couleurs, cadres, frise, plan ASCII (écrans fixes) et animation en direct (6 pts). L'écran fixe passe avant l'animation.") },
    { name: "Données (JSON)", description: md("Couche de données partagée par les trois vues (web, terminal, scripts). Facultative pour le défi, mais c'est elle qui rend la version terminal rapide à écrire : §garder()§ est **la même fonction** pour §POST /piece/{slug}§ et §PUT /api/carnets/…§.") },
  ],
  externalDocs: { description: "Galerie des écrans en couleurs", url: "./ecrans.html" },
  paths,
  components,
  "x-defi": { nom: "curl-moi ça", organisateur: "Othila Academy · Niort Tech", largeurMax: 80, tempsMaxSecondes: 10, enLigneJusquAu: "2026-12-11" },
  "x-collection": {
    titre: netTxt(d.TITRE_MUSEE),
    periode: netTxt(d.PERIODE_MUSEE),
    salles: SALLES.length,
    pieces: PIECES.length,
    documentees: nb("documente"),
    imaginees: nb("imagine"),
    charniere: ANNEE_CHARNIERE,
    visite: ETAPES.map((e) => e.piece),
    souvenir: PIECE_SOUVENIR,
    origine: PIECE_ORIGINE,
  },
};

/* ───────────── YAML (émetteur minimal, vérifié par aller-retour) ───────────── */
const ID = /^[A-Za-z_$][A-Za-z0-9_.$-]*$/;
const aControle = (s) => [...s].some((ch) => ch.codePointAt(0) < 32 && ch !== "\n");
function bloc(v) {
  return typeof v === "string" && v.includes("\n") && !aControle(v) && !v.endsWith("\n\n") && !/^\s*$/.test(v);
}
function inline(v) {
  if (v === null) return "null";
  if (typeof v === "boolean" || typeof v === "number") return String(v);
  const sur =
    /^[A-Za-zÀ-ÿ0-9/(«][^\n:#]*$/.test(v) &&
    !/^(true|false|null|yes|no|on|off|y|n|~)$/i.test(v) &&
    !/^[0-9][0-9._:-]*$/.test(v) &&
    !/\s$/.test(v) &&
    !/: |:$| #/.test(v) &&
    !/^[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?$/.test(v);
  return sur ? v : JSON.stringify(v);
}
function emit(v, ind) {
  const sp = " ".repeat(ind);
  if (Array.isArray(v)) {
    if (!v.length) return sp + "[]";
    return v
      .map((x) => {
        if (x !== null && typeof x === "object") {
          const lignes = emit(x, ind + 2).split("\n");
          return sp + "- " + lignes[0].slice(ind + 2) + (lignes.length > 1 ? "\n" + lignes.slice(1).join("\n") : "");
        }
        return sp + "- " + inline(x);
      })
      .join("\n");
  }
  if (v !== null && typeof v === "object") {
    const cles = Object.keys(v).filter((k) => v[k] !== undefined);
    if (!cles.length) return sp + "{}";
    return cles
      .map((k) => {
        const val = v[k];
        const cle = ID.test(k) ? k : JSON.stringify(k);
        if (val !== null && typeof val === "object") {
          const vide = Array.isArray(val) ? !val.length : !Object.keys(val).length;
          return vide ? `${sp}${cle}: ${Array.isArray(val) ? "[]" : "{}"}` : `${sp}${cle}:\n${emit(val, ind + 2)}`;
        }
        if (bloc(val)) {
          const clip = val.endsWith("\n");
          const lignes = (clip ? val.slice(0, -1) : val).split("\n");
          return `${sp}${cle}: |2${clip ? "" : "-"}\n` + lignes.map((l) => (l === "" ? "" : `${sp}  ${l}`)).join("\n");
        }
        return `${sp}${cle}: ${inline(val)}`;
      })
      .join("\n");
  }
  return sp + inline(v);
}
/* ───────────── contrôle structurel (sans dépendance : $ref, operationId, paramètres de chemin, réponses) ───────────── */
function lint(sp) {
  const problemes = [];
  const lire = (r) => r.replace(/^#\//, "").split("/").reduce((o, k) => o?.[k], sp);
  const parcourir = (o, chemin) => {
    if (Array.isArray(o)) return o.forEach((x, i) => parcourir(x, `${chemin}[${i}]`));
    if (o && typeof o === "object") {
      if (typeof o.$ref === "string" && lire(o.$ref) === undefined) problemes.push(`$ref cassé : ${o.$ref} (${chemin})`);
      for (const [k, v] of Object.entries(o)) parcourir(v, `${chemin}.${k}`);
    }
  };
  parcourir(sp, "spec");
  const ids = new Set();
  const tags = new Set(sp.tags.map((t) => t.name));
  for (const [chemin, item] of Object.entries(sp.paths)) {
    const attendus = [...chemin.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    for (const [methode, o] of Object.entries(item)) {
      const lieu = `${methode.toUpperCase()} ${chemin}`;
      if (!o.operationId || ids.has(o.operationId)) problemes.push(`operationId manquant ou dupliqué : ${lieu}`);
      ids.add(o.operationId);
      for (const t of o.tags ?? []) if (!tags.has(t)) problemes.push(`tag inconnu « ${t} » : ${lieu}`);
      const params = (o.parameters ?? []).map((x) => (x.$ref ? lire(x.$ref) : x));
      const duChemin = params.filter((x) => x.in === "path");
      for (const a of attendus) if (!duChemin.some((x) => x.name === a && x.required === true)) problemes.push(`paramètre de chemin {${a}} non déclaré ou non requis : ${lieu}`);
      for (const x of duChemin) if (!attendus.includes(x.name)) problemes.push(`paramètre de chemin « ${x.name} » absent du chemin : ${lieu}`);
      const reps = Object.entries(o.responses ?? {});
      if (!reps.length) problemes.push(`aucune réponse : ${lieu}`);
      for (const [code, r] of reps) if (!(r.$ref ? lire(r.$ref) : r)?.description) problemes.push(`réponse ${code} sans description : ${lieu}`);
      if (!o["x-statut"] || !o["x-palier"]) problemes.push(`x-statut / x-palier manquant : ${lieu}`);
    }
  }
  return problemes;
}
const problemes = lint(spec);
if (problemes.length) {
  console.error("✗ Contrôle structurel :\n  - " + problemes.join("\n  - "));
  process.exit(1);
}
console.log("✓ contrôle structurel : $ref résolus, operationId uniques, paramètres de chemin et réponses complets");

const yaml = emit(spec, 0) + "\n";
const json = JSON.stringify(spec, null, 2) + "\n";

/* aller-retour : le YAML relu doit être identique au JSON */
try {
  const require = createRequire(import.meta.url);
  const lib = process.env.YAML_LIB ? require(process.env.YAML_LIB) : require("yaml");
  assert.deepStrictEqual(lib.parse(yaml), JSON.parse(json));
  console.log("✓ YAML relu = JSON (aller-retour vérifié)");
} catch (e) {
  if (e?.code === "MODULE_NOT_FOUND") console.log("· aller-retour YAML non vérifié (paquet « yaml » absent : YAML_LIB=/chemin/yaml/dist/index.js)");
  else throw e;
}

/* ───────────── écriture ───────────── */
const ecrire = (rel, contenu) => {
  const f = path.join(RACINE, rel);
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, contenu);
};
ecrire("docs/api/openapi.yaml", yaml);
ecrire("docs/api/openapi.json", json);
ecrire("public/api-docs/openapi.yaml", yaml);
ecrire("public/api-docs/openapi.json", json);
// les écrans qui n'existent plus (anciens slugs, anciennes salles) sont supprimés : aucune trace d'un ancien contenu
for (const base of ["docs/api/ecrans", "public/api-docs/ecrans"]) {
  const dossier = path.join(RACINE, base);
  mkdirSync(dossier, { recursive: true });
  for (const f of readdirSync(dossier)) if (/\.(txt|ansi)$/.test(f) && !E[f.replace(/\.(txt|ansi)$/, "")]) rmSync(path.join(dossier, f));
}
for (const [nom, { plain, ansi }] of Object.entries(E)) {
  for (const base of ["docs/api/ecrans", "public/api-docs/ecrans"]) {
    ecrire(`${base}/${nom}.txt`, plain + "\n");
    ecrire(`${base}/${nom}.ansi`, ansi + "\n");
  }
}

/* galerie des écrans, par groupes */
const TITRES = {
  accueil: ["GET /", "Accueil (palier éliminatoire)"],
  aide: ["GET /aide", "Aide"],
  plan: ["GET /plan", "Plan du musée"],
  chronologie: ["GET /chronologie", `Frise ${d.ANNEE_DEBUT} → ${d.ANNEE_FIN}`],
  souvenir: ["GET /souvenir", "Souvenir de 2046 (écran fixe)"],
  "animation-1": ["GET /souvenir/animation", "Animation : trame 1"],
  "animation-2": ["GET /souvenir/animation", "Animation : trame 32"],
  "animation-3": ["GET /souvenir/animation", "Animation : trame 66 (fin)"],
  garder: [`POST /piece/${PIECE_SOUVENIR}  (carnet=ada)`, "Interaction : réponse 201"],
  carnet: ["GET /carnet/ada", "Carnet (l'effet de l'interaction)"],
  "garder-deja": [`POST /piece/${PIECE_SOUVENIR}  (carnet=ada)`, "Interaction : déjà gardée (200)"],
  retirer: [`POST /piece/${PIECE_SOUVENIR}  (carnet=ada&action=retirer)`, "Interaction : retrait (200)"],
  "carnet-introuvable": ["GET /carnet/zoe", "Carnet inconnu (404)"],
  erreur404: [`GET /piece/${PIECE_SOUVENIR.replace(/-\d{4}$/, "")}`, "Erreur 404"],
  erreur400: [`POST /piece/${PIECE_SOUVENIR}  (carnet=Ada Lovelace!)`, "Erreur 400"],
  erreur429: ["(trop de requêtes)", "Erreur 429"],
};
for (const s of SALLES) TITRES[`salle-${s.slug}`] = [`GET /salle/${s.slug}`, netTxt(s.titre)];
ETAPES.forEach((e, i) => (TITRES[`visite-${i + 1}`] = [`GET /visite/${i + 1}`, `Visite · étape ${i + 1} : ${netTxt(e.nom)}`]));
for (const p of d.piecesChronologiques()) TITRES[`piece-${p.slug}`] = [`GET /piece/${p.slug}`, `${p.annee} · ${netTxt(p.titreCourt)} (${motStatut(p)})`];
const GROUPES = [
  ["Parcours", ["accueil", "aide", "plan", "chronologie"]],
  [`Salles (${SALLES.length})`, SALLES.map((s) => `salle-${s.slug}`)],
  ["Souvenir de 2046 et animation", ["souvenir", "animation-1", "animation-2", "animation-3"]],
  [`Visite « ${netTxt(d.TITRE_VISITE)} »`, ETAPES.map((_, i) => `visite-${i + 1}`)],
  ["Interaction (carnet)", ["garder", "carnet", "garder-deja", "retirer", "carnet-introuvable"]],
  ["Erreurs", ["erreur404", "erreur400", "erreur429"]],
  [`Pièces (${PIECES.length})`, d.piecesChronologiques().map((p) => `piece-${p.slug}`)],
].map(([g, noms]) => [g, noms.filter((n) => E[n])]);
const oublies = Object.keys(E).filter((n) => !GROUPES.some(([, noms]) => noms.includes(n)));
if (oublies.length) GROUPES.push(["Autres", oublies]);
const echapper = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const carte = (n) => {
  const [req, titre] = TITRES[n] ?? [n, n];
  return `<section id="${n}"><header><h3>${echapper(titre)}</h3><code>${echapper(req)}</code><span><a href="ecrans/${n}.txt">.txt</a> · <a href="ecrans/${n}.ansi">.ansi</a></span></header><pre>${ansiVersHtml(E[n].ansi)}</pre></section>`;
};
const cartes = GROUPES.map(([g, noms], i) => `<h2 id="groupe-${i + 1}">${echapper(g)}</h2>\n${noms.map(carte).join("\n")}`).join("\n");
const nav = GROUPES.map(([g, noms]) => `<p><b>${echapper(g)}</b> ${noms.map((n) => `<a href="#${n}">${echapper(n.startsWith("piece-") ? n.slice(6) : (TITRES[n] ?? [0, n])[1])}</a>`).join(" ")}</p>`).join("\n");
const galerie = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Écrans terminal — Mémoires de 2046</title>
<link rel="icon" href="./favicon-32x32.png">
<style>
:root{color-scheme:dark}
body{margin:0;background:#0d0d12;color:#ece5d4;font:16px/1.5 system-ui,sans-serif}
main{max-width:${LARGEUR + 12}ch;margin:0 auto;padding:24px 16px 80px}
h1{font:600 28px/1.2 Georgia,serif;margin:0 0 6px;color:#e1bd66}
p.intro{margin:0 0 24px;color:#b9b2a0;max-width:70ch}
nav{margin:0 0 28px;font-size:14px}
a{color:#e1bd66}a:focus-visible{outline:2px solid #bef264;outline-offset:2px}
section{margin:0 0 34px}
header{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;margin-bottom:8px}
h2{font:600 22px/1.3 Georgia,serif;margin:44px 0 16px;color:#e1bd66;border-bottom:1px solid #2a2a36;padding-bottom:6px}
h3{font:600 17px/1.3 system-ui,sans-serif;margin:0}
nav p{margin:0 0 8px;line-height:1.7}nav b{color:#ece5d4;margin-right:6px}nav a{margin-right:10px;white-space:nowrap}
code{font:13px ui-monospace,Menlo,Consolas,monospace;background:#1d1d27;padding:2px 8px;border-radius:3px;color:#9fd3c5}
header span{margin-left:auto;font-size:13px}
pre{margin:0;padding:14px 16px;background:#14141b;border:1px solid #2a2a36;border-radius:4px;overflow-x:auto;width:${LARGEUR + 2}ch;max-width:100%;box-sizing:content-box;font:14px/1.28 "DejaVu Sans Mono","Cascadia Mono",Menlo,Consolas,monospace;color:#ece5d4;tab-size:4}
.regle{font:12px ui-monospace,monospace;color:#6f6f80;margin:0 0 6px}
</style></head><body><main>
<h1>Écrans terminal · « curl-moi ça »</h1>
<p class="intro">${echapper(netTxt(d.TITRE_MUSEE))}, ${echapper(netTxt(d.PERIODE_MUSEE))} : ${Object.keys(E).length} écrans fabriqués à partir des vraies données du musée (<code>src/data</code>) et vérifiés : aucune ligne au-delà de ${LARGEUR} colonnes (la boîte ci-dessous en fait ${LARGEUR + 2}), NFC, ni balise ni émoji ; chaque pièce imaginée le dit, chaque pièce documentée montre sa source. Contrat à implémenter : les routes terminal ne sont pas encore branchées. Même rendu dans un terminal : <code>cat docs/api/ecrans/accueil.ansi</code>. <a href="./index.html">← Documentation Swagger</a> · <a href="./reference.html">Référence (sans JavaScript tiers)</a></p>
<nav aria-label="Écrans">${nav}</nav>
${cartes}
</main></body></html>
`;
ecrire("public/api-docs/ecrans.html", galerie);

/* page Swagger UI */
const index = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mémoires de 2046 — API terminal « curl-moi ça »</title>
<link rel="stylesheet" href="./swagger-ui.css">
<link rel="icon" href="./favicon-32x32.png">
<style>
body{margin:0;background:#fafafa}
.barre{background:#14141b;color:#ece5d4;font:600 14px/1.4 system-ui,sans-serif;padding:10px 20px;display:flex;gap:6px 20px;flex-wrap:wrap;align-items:center}
.barre b{margin-right:auto;font-weight:700}
.barre a{color:#e1bd66;text-decoration:none}
.barre a:hover{text-decoration:underline}
.barre a:focus-visible{outline:2px solid #bef264;outline-offset:2px}
</style></head><body>
<nav class="barre" aria-label="Documentation"><b>Mémoires de 2046 · version terminal</b><a href="./reference.html">Référence (sans JavaScript tiers)</a><a href="./ecrans.html">Galerie des écrans (couleurs)</a><a href="./openapi.yaml" download>openapi.yaml</a><a href="./openapi.json" download>openapi.json</a></nav>
<div id="swagger-ui"></div>
<script src="./swagger-ui-bundle.js" charset="UTF-8"></script>
<script>
window.onload = function () {
  window.ui = SwaggerUIBundle({
    url: "./openapi.json",
    dom_id: "#swagger-ui",
    validatorUrl: null, // aucun appel au validateur en ligne (aucune ressource réseau)
    deepLinking: true,
    docExpansion: "list",
    defaultModelsExpandDepth: 0,
    displayRequestDuration: true,
    tryItOutEnabled: true,
    presets: [SwaggerUIBundle.presets.apis],
    layout: "BaseLayout"
  });
};
</script></body></html>
`;
ecrire("public/api-docs/index.html", index);

/* page de référence autonome (sans Swagger UI ni aucune ressource tierce) */
const textesEcrans = Object.fromEntries(Object.entries(E).map(([n, e]) => [n, e.plain]));
ecrire("public/api-docs/reference.html", pageReference(spec, description, { ecrans: textesEcrans }));
ecrire("docs/api/reference.html", pageReference(spec, description, { ecrans: textesEcrans, galerie: "../../public/api-docs/ecrans.html" }));

const nbOps = Object.values(paths).reduce((n, p) => n + Object.keys(p).length, 0);
console.log(`✓ ${Object.keys(paths).length} chemins · ${nbOps} opérations · ${Object.keys(E).length} écrans (≤ ${LARGEUR} colonnes) · ${Math.round(yaml.length / 1024)} Ko de YAML`);
console.log("  → docs/api/openapi.yaml|json · docs/api/ecrans/ · public/api-docs/ (Swagger UI : /api-docs)");

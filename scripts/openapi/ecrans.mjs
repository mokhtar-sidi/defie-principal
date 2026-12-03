/**
 * Écrans terminal de RÉFÉRENCE (80 colonnes) du défi « curl-moi ça ».
 * Fabriqués à partir des VRAIES données du musée (src/data/*.ts) : slugs, titres, années, sources, étapes.
 * Servent (1) d'exemples à la spécification OpenAPI, (2) de maquette cible pour l'équipe qui code les routes.
 *
 * Fonctions pures : (données) → { nom: { plain, ansi } }. Chaque ligne est vérifiée ≤ 78 colonnes
 * (marge de 2 colonnes : certaines consoles Windows ajoutent une ligne vide à 80 colonnes pile).
 */
export const LARGEUR = 78;
export const HOTE = "https://votre-site";

/* ───────────── couleurs (SGR 256 couleurs, jamais de déplacement de curseur sur les écrans fixes) ───────────── */
export const JETONS = {
  titre: { sgr: "1;38;5;178", usage: "titres, nom du musée (laiton, gras)" },
  accent: { sgr: "38;5;178", usage: "filets, puces, accents (laiton)" },
  laiton: { sgr: "38;5;178", usage: "aile Énergie, objets en laiton (idem accent)" },
  commande: { sgr: "1;38;5;116", usage: "commandes à copier (cyan clair, gras)" },
  documente: { sgr: "38;5;72", usage: "« histoire documentée » (vert patiné)" },
  imagine: { sgr: "38;5;141", usage: "« scénario imaginé » (indigo clair)" },
  selection: { sgr: "1;38;5;154", usage: "SÉLECTION seulement : étape courante, pièce gardée (vert vif Équipe 404)" },
  discret: { sgr: "38;5;245", usage: "texte secondaire, slugs, légendes (gris)" },
  erreur: { sgr: "1;38;5;203", usage: "erreurs (rouge doux)" },
  indigo: { sgr: "38;5;105", usage: "aile Communication, panneaux (indigo clair)" },
  porte: { sgr: "1;38;5;72", usage: "porte verte patinée" },
};
const ESC = "\x1b[";
const peindre = (couleur) =>
  Object.fromEntries(Object.entries(JETONS).map(([nom, { sgr }]) => [nom, (s) => (couleur && s !== "" ? `${ESC}${sgr}m${s}${ESC}0m` : s)]));

/* ───────────── typographie et largeur ───────────── */
const GLUE = "\u0001"; // espace insécable provisoire : ne se coupe pas en fin de ligne
const typo = (s) =>
  String(s)
    .normalize("NFC")
    .replace(/[‘’]/g, "'")
    .replace(/[    ]/g, GLUE)
    .replace(/ ([:;?!»])/g, `${GLUE}$1`)
    .replace(/(«) /g, `$1${GLUE}`);
const fin = (s) => s.replaceAll(GLUE, " ");
const net = (s) => fin(typo(s));
const sansAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");
export const larg = (s) => [...sansAnsi(s)].length;
const droite = (s, n) => s + " ".repeat(Math.max(0, n - larg(s)));
const centre = (s, n) => {
  const t = Math.max(0, n - larg(s));
  const a = Math.floor(t / 2);
  return " ".repeat(a) + s + " ".repeat(t - a);
};
const rep = (c, n) => c.repeat(Math.max(0, n));

function couper(texte, largeur) {
  const mots = typo(texte).split(" ").filter(Boolean);
  const lignes = [];
  let ligne = "";
  for (const m of mots) {
    if (!ligne) ligne = m;
    else if ([...(ligne + " " + m)].length <= largeur) ligne += " " + m;
    else {
      lignes.push(ligne);
      ligne = m;
    }
  }
  if (ligne) lignes.push(ligne);
  return lignes.map(fin);
}
/** Coupe en exactement `n` lignes (ou moins), le plus équilibré possible. */
function couperEn(texte, n, max) {
  for (let w = Math.ceil(larg(net(texte)) / n) + 4; w <= max; w++) {
    const l = couper(texte, w);
    if (l.length <= n) return l;
  }
  return couper(texte, max);
}
/** Coupe une URL (ou un slug) sans espace : après / - _ . ? & = quand c'est possible, jamais au milieu d'un mot court. */
function couperDur(s, largeur) {
  const out = [];
  let reste = s;
  while (reste.length > largeur) {
    let coupe = largeur;
    for (let i = largeur; i > largeur / 2; i--) {
      if ("/-_.?&=".includes(reste[i - 1])) {
        coupe = i;
        break;
      }
    }
    out.push(reste.slice(0, coupe));
    reste = reste.slice(coupe);
  }
  out.push(reste);
  return out;
}

/* ───────────── toile pour les dessins ───────────── */
class Toile {
  constructor(w, h) {
    this.w = w;
    this.rows = Array.from({ length: h }, () => Array.from({ length: w }, () => ({ ch: " ", t: null })));
  }
  put(r, c, str, t = null) {
    [...str].forEach((ch, i) => {
      if (this.rows[r] && c + i >= 0 && c + i < this.w) this.rows[r][c + i] = { ch, t };
    });
  }
  rendu(k) {
    return this.rows.map((row) => {
      let dernier = row.length - 1;
      while (dernier >= 0 && row[dernier].ch === " ") dernier--;
      let out = "";
      let cur = null;
      let buf = "";
      const flush = () => {
        if (buf) out += cur && k[cur] ? k[cur](buf) : buf;
        buf = "";
      };
      for (let i = 0; i <= dernier; i++) {
        if (row[i].t !== cur) {
          flush();
          cur = row[i].t;
        }
        buf += row[i].ch;
      }
      flush();
      return out;
    });
  }
}

/* ───────────── briques de mise en page ───────────── */
const statutMot = (st) => (st === "documente" ? "documentée" : "imaginée");
const puce = (k, st) => (st === "documente" ? k.documente("[histoire documentée]") : k.imagine("[scénario imaginé]"));

function bandeau(k, section, detail = "") {
  const inner = LARGEUR - 2;
  const g = "  " + k.titre("MÉMOIRES DE 2046") + k.discret("  ·  ") + k.accent(section);
  const d = detail ? k.discret(detail) + "  " : "";
  const trou = Math.max(1, inner - larg(g) - larg(d));
  return [k.accent("┌" + rep("─", inner) + "┐"), k.accent("│") + g + " ".repeat(trou) + d + k.accent("│"), k.accent("└" + rep("─", inner) + "┘")];
}
const section = (k, titre, note = "") => ["", "  " + k.titre(titre) + (note ? "  " + k.discret(note) : ""), "  " + k.discret(rep("─", LARGEUR - 4))];
const pied = (k, ...suites) => [
  "",
  "  " + k.discret(rep("─", LARGEUR - 4)),
  ...suites.flatMap(([lib, cmd, marque = "▸"]) => {
    const une = "  " + k.accent(marque + " ") + lib + " : " + k.commande(cmd);
    return larg(une) <= LARGEUR ? [une] : ["  " + k.accent(marque + " ") + lib + " :", "    " + k.commande(cmd)];
  }),
];
function tableCommandes(k, rows, marge = 2) {
  const cw = Math.max(...rows.map(([c]) => larg(c)));
  const tient = rows.every(([c, d]) => marge + cw + 2 + larg(d) <= LARGEUR);
  return rows.flatMap(([c, d]) =>
    tient
      ? [" ".repeat(marge) + k.commande(droite(c, cw)) + "  " + k.discret(d)]
      : [" ".repeat(marge) + k.discret("# " + d), " ".repeat(marge) + k.commande(c)],
  );
}
function cadre(k, lignes, jeton = "accent") {
  const inner = LARGEUR - 2;
  return [
    k[jeton]("┌" + rep("─", inner) + "┐"),
    ...lignes.map((l) => (l === "--" ? k[jeton]("├" + rep("─", inner) + "┤") : k[jeton]("│") + " " + droite(l, inner - 2) + " " + k[jeton]("│"))),
    k[jeton]("└" + rep("─", inner) + "┘"),
  ];
}

/* ───────────── dessins ───────────── */
const CLE = ["╭───╮", "│ ○ │", "╰─┬─╯", "  │  ", "  ├──╴", "  │  ", "  ├─╴", "  ╰──╴"];

function planAscii(k) {
  const t = new Toile(LARGEUR - 4, 14);
  const X = 37;
  const boite = (r, c, w, titre, sous, jeton, lien) => {
    const inner = w - 2;
    t.put(r, c, "┌" + rep("─", inner) + "┐", jeton);
    t.put(r + 1, c, "│" + centre(titre, inner) + (lien === "droite" ? "├" : "│"), jeton);
    t.put(r + 2, c, "│" + centre(sous, inner) + "│", jeton);
    t.put(r + 3, c, "└" + rep("─", inner) + "┘", jeton);
  };
  // Énergie, au fond (axe de l'entrée)
  t.put(0, X - 12, "┌" + rep("─", 23) + "┐", "laiton");
  t.put(1, X - 12, "│" + centre("01 · ÉNERGIE", 23) + "│", "laiton");
  t.put(2, X - 12, "│" + centre("panneau solaire", 23) + "│", "laiton");
  t.put(3, X - 12, "└" + rep("─", 11) + "┬" + rep("─", 11) + "┘", "laiton");
  t.put(4, X, "│", "discret");
  // Hall
  t.put(5, X - 8, "╭" + rep("─", 7) + "┴" + rep("─", 7) + "╮", "accent");
  t.put(6, X - 8, "│" + rep(" ", 15) + "│", "accent");
  t.put(7, X - 8, "┤" + centre("HALL", 15) + "├", "accent");
  t.put(8, X - 8, "│" + centre("départ", 15) + "│", "accent");
  t.put(9, X - 8, "│" + rep(" ", 15) + "│", "accent");
  t.put(10, X - 8, "╰" + rep("─", 7) + "┬" + rep("─", 7) + "╯", "accent");
  // ailes
  const g = { c: 1, w: 25 };
  t.put(6, g.c, "┌" + rep("─", 23) + "┐", "porte");
  t.put(7, g.c, "│" + centre("02 · SANTÉ", 23) + "├", "porte");
  t.put(8, g.c, "│" + centre("colis médical", 23) + "│", "porte");
  t.put(9, g.c, "└" + rep("─", 23) + "┘", "porte");
  t.put(7, g.c + g.w, rep("─", 3), "discret");
  t.put(6, X + 12, "┌" + rep("─", 23) + "┐", "indigo");
  t.put(7, X + 12, "┤" + centre("03 · COMMUNICATION", 23) + "│", "indigo");
  t.put(8, X + 12, "│" + centre("câble sous-marin", 23) + "│", "indigo");
  t.put(9, X + 12, "└" + rep("─", 23) + "┘", "indigo");
  t.put(7, X + 9, rep("─", 3), "discret");
  // entrée
  t.put(11, X, "│", "discret");
  t.put(12, X - 1, "▐█▌", "porte");
  t.put(12, X + 3, "entrée · porte verte", "porte");
  t.put(13, X - 6, rep("▔", 13), "discret");
  void boite;
  return t.rendu(k).map((l) => "  " + l);
}

function scene(k, etat) {
  // etat : "croquis" (crayon) · "lumiere" (la cour éclairée)
  const crayon = etat === "croquis";
  const T = (j) => (crayon ? "discret" : j);
  const t = new Toile(72, 11);
  t.put(0, 14, "① panneaux de l'auvent", crayon ? "discret" : "accent");
  t.put(1, 12, "▗" + rep("▄", 40) + "▖", T("indigo"));
  t.put(2, 12, "▐" + rep(crayon ? "░" : "▓", 40) + "▌", T("indigo"));
  for (const r of [3, 4, 5, 6, 7, 8]) {
    t.put(r, 14, "┃", "discret");
    t.put(r, 49, "┃", "discret");
  }
  // local technique (batterie)
  t.put(4, 0, "┌" + rep("─", 11) + "┐", T("laiton"));
  t.put(5, 0, "│" + centre("② local", 11) + "│", T("laiton"));
  t.put(6, 0, "│" + centre("technique", 11) + "│", T("laiton"));
  t.put(7, 0, "│" + centre(crayon ? "(batterie)" : "▐▓▓▓▓▌ pile", 11) + "│", T("laiton"));
  t.put(8, 0, "└" + rep("─", 11) + "┘", T("laiton"));
  // porte verte
  t.put(5, 27, "╭────╮", "discret");
  for (const r of [6, 7, 8]) t.put(r, 27, "│" + (crayon ? "    " : "████") + "│", crayon ? "discret" : "porte");
  // salle de lecture éclairée
  t.put(3, 56, "③ lampes", crayon ? "discret" : "accent");
  t.put(4, 60, crayon ? "╷  ╷" : "╷  ╷", "discret");
  t.put(5, 54, "┌" + rep("─", 16) + "┐", T("laiton"));
  t.put(6, 54, "│" + (crayon ? "  ·    ·    ·   " : " ░◉░  ░◉░  ░◉░  ") + "│", crayon ? "discret" : "laiton");
  t.put(7, 54, "│" + (crayon ? "                " : " ░░░  ░░░  ░░░  ") + "│", crayon ? "discret" : "laiton");
  t.put(8, 54, "└" + rep("─", 16) + "┘", T("laiton"));
  t.put(9, 0, rep(crayon ? "·" : "▔", 72), "discret");
  t.put(10, 24, crayon ? "le crayon s'arrête" : "la lumière est restée", crayon ? "discret" : "accent");
  return t.rendu(k).map((l) => "  " + l);
}

/* ───────────── les écrans ───────────── */
export function construireEcrans(d) {
  const { SALLES, PIECES, getPiece, getSalle, piecesDeSalle, piecesChronologiques, ANNEE_CHARNIERE, PIECE_CLE, PHRASE_VOYAGE, QUESTION_FIL_ROUGE, CITATION, ETAPES, TITRE_VISITE, SOUV } = d;
  const H = HOTE;
  const nbDoc = (s) => piecesDeSalle(s).filter((p) => p.statut === "documente").length;
  const nbImag = (s) => piecesDeSalle(s).filter((p) => p.statut === "imagine").length;
  const defs = {};

  /* — Accueil — */
  defs.accueil = (k) => {
    const art = CLE.map((l) => k.laiton(l));
    const gauche = [
      "",
      k.titre("M É M O I R E S   D E   2 0 4 6"),
      k.discret(rep("─", 33)),
      "le musée numérique des réussites humaines",
      k.discret("2006 → 2046 · Équipe 404 · Nuit de l'Info 2026"),
      "",
      "",
      "",
    ];
    const inner = LARGEUR - 2;
    const ban = [k.accent("╔" + rep("═", inner) + "╗")];
    gauche.forEach((g, i) => ban.push(k.accent("║") + "   " + droite(g, 56) + " ".repeat(2) + droite(art[i] ?? "", 13) + k.accent("║")));
    ban.push(k.accent("╚" + rep("═", inner) + "╝"));
    const L = [...ban, ""];
    couperEn(PHRASE_VOYAGE, 3, 74).forEach((l) => L.push("  " + l));
    L.push("", "  " + k.accent("« " + net(QUESTION_FIL_ROUGE) + " »"));
    L.push(...section(k, "COMMANDES", "(remplacez l'adresse par celle de votre site)"));
    L.push(
      ...tableCommandes(k, [
        [`curl -sL ${H}/plan`, "le plan du musée"],
        [`curl -sL ${H}/chronologie`, "la frise 2006 → 2046"],
        [`curl -sL ${H}/salle/energie`, "une salle du musée"],
        [`curl -sL ${H}/cle`, "la clé de 2046"],
        [`curl -sL ${H}/visite`, "visite guidée en 4 étapes"],
        [`curl -sL ${H}/souvenir`, "le souvenir de 2046"],
        [`curl -d carnet=ada ${H}/cle`, "garder la clé (carnet ada)"],
        [`curl -sL ${H}/carnet/ada`, "relire le carnet « ada »"],
        [`curl -sL ${H}/aide`, "toutes les commandes"],
      ]),
    );
    L.push("", "  " + k.discret("salles : ") + "energie · sante · communication");
    L.push("  " + k.documente("■") + " histoire documentée   " + k.imagine("■") + " scénario imaginé (2027 → 2046)");
    L.push("", "  " + k.discret("Même contenu que le site web : ouvrez " + H + " dans un navigateur."));
    return L;
  };

  /* — Aide — */
  defs.aide = (k) => {
    const L = [...bandeau(k, "AIDE", "toutes les commandes")];
    L.push(...section(k, "LIRE"));
    L.push(
      ...tableCommandes(k, [
        [`curl -sL ${H}/`, "accueil"],
        [`curl -sL ${H}/plan`, "plan du musée"],
        [`curl -sL ${H}/chronologie`, "frise 2006 → 2046"],
        [`curl -sL ${H}/chronologie?salle=sante`, "filtrer par salle"],
        [`curl -sL ${H}/salle/{salle}`, "energie · sante · communication"],
        [`curl -sL ${H}/piece/{slug}`, "fiche d'une pièce (12 pièces)"],
        [`curl -sL ${H}/cle`, "raccourci : la clé de 2046"],
        [`curl -sL ${H}/visite/{1..4}`, "visite guidée, étape par étape"],
        [`curl -sL ${H}/souvenir`, "le souvenir de 2046"],
        [`curl -sNL ${H}/souvenir/animation`, "animation (8 s)"],
        [`curl -sL ${H}/carnet/{nom}`, "relire un carnet"],
      ]),
    );
    L.push(...section(k, "AGIR"));
    L.push(
      ...tableCommandes(k, [
        [`curl -d carnet=ada ${H}/cle`, "garder dans le carnet « ada »"],
        [`curl -d "carnet=ada&action=retirer" ${H}/cle`, "retirer du carnet"],
        [`curl -d "carnet=ada&reflexion=…" ${H}/cle`, "ajouter une réflexion (≤ 280)"],
      ]),
    );
    L.push(...section(k, "OPTIONS", "(à ajouter à n'importe quelle adresse)"));
    L.push("  " + k.commande(droite("?couleur=0", 14)) + "sans couleurs (aucun code ANSI)");
    L.push("  " + k.commande(droite("?ascii=1", 14)) + "cadres et flèches en ASCII pur (+ - | > <)");
    L.push("  " + k.commande(droite("?format=text", 14)) + "forcer le texte, même depuis un navigateur");
    L.push("  " + k.commande(droite("?format=html", 14)) + "forcer la page web, même depuis curl");
    L.push(...pied(k, ["Retour à l'accueil", `curl -sL ${H}/`]));
    return L;
  };

  /* — Plan — */
  defs.plan = (k) => {
    const L = [...bandeau(k, "PLAN DU MUSÉE", "vue de dessus, schématique"), ""];
    L.push(...planAscii(k));
    L.push(...section(k, "TROIS SALLES AUTOUR DU HALL"));
    for (const s of SALLES) {
      L.push("  " + k.accent(s.numero) + "  " + k.titre(s.nom) + k.discret(`  ${piecesDeSalle(s.slug).length} pièces · ${nbDoc(s.slug)} documentées · ${nbImag(s.slug)} imaginées`));
      L.push("      " + k.discret("« " + net(s.accroche) + " »"));
      L.push("      " + k.commande(`curl -sL ${H}/salle/${s.slug}`));
    }
    L.push(...pied(k, ["La frise du temps", `curl -sL ${H}/chronologie`], ["Commencer la visite", `curl -sL ${H}/visite`]));
    return L;
  };

  /* — Chronologie — */
  defs.chronologie = (k) => {
    const L = [...bandeau(k, "CHRONOLOGIE", "2006 → 2046"), ""];
    const toutes = piecesChronologiques();
    L.push("  " + net(`${toutes.length} pièces, de 2006 à 2046. Charnière : ${ANNEE_CHARNIERE}, l'année d'aujourd'hui.`));
    // frise horizontale
    const t = new Toile(72, 2);
    const x = (a) => Math.round(((a - 2006) / 40) * 66) + 2;
    t.put(0, 2, rep("─", 66), "discret");
    for (const p of toutes) t.put(0, x(p.annee), "●", p.statut === "documente" ? "documente" : "imagine");
    t.put(0, x(ANNEE_CHARNIERE), "┃", "accent");
    t.put(1, 0, "2006", "discret");
    t.put(1, x(ANNEE_CHARNIERE) - 2, "2026", "accent");
    t.put(1, 66, "2046", "discret");
    L.push("", ...t.rendu(k).map((l) => "  " + l));
    L.push(...section(k, "ANNÉE  SALLE           PIÈCE"));
    let charniere = false;
    for (const p of toutes) {
      if (!charniere && p.annee > ANNEE_CHARNIERE) {
        charniere = true;
        L.push("  " + k.accent("━━━ 2026 ━ aujourd'hui ━ avant : documenté · après : imaginé " + "━".repeat(8)));
      }
      const salle = getSalle(p.salle).nom;
      L.push("  " + k.accent(String(p.annee)) + "   " + droite(salle, 15) + droite(net(p.titreCourt), 32) + (p.statut === "documente" ? k.documente("documentée") : k.imagine("imaginée")));
      L.push(" ".repeat(24) + k.discret(p.slug));
    }
    L.push(...pied(k, ["Ouvrir une pièce", `curl -sL ${H}/piece/{slug}`], ["Filtrer par salle", `curl -sL ${H}/chronologie?salle=sante`]));
    return L;
  };

  /* — Salle — */
  const ecranSalle = (slug) => (k) => {
    const s = getSalle(slug);
    const ordre = SALLES.map((x) => x.slug);
    const i = ordre.indexOf(slug);
    const pieces = piecesDeSalle(slug);
    const L = [...bandeau(k, s.titre.toUpperCase(), `salle ${s.numero} sur 03`), ""];
    L.push("  " + k.accent("« " + net(s.accroche) + " »"), "  " + k.discret("Objet du plan : " + s.objetDuPlan));
    L.push(...section(k, `${pieces.length} PIÈCES`, "(ordre chronologique)"));
    for (const p of pieces) {
      L.push("  " + k.accent(String(p.annee)) + "  " + droite(net(p.titreCourt), 34) + " " + puce(k, p.statut));
      L.push("        " + k.commande(`curl -sL ${H}/piece/${p.slug}`));
    }
    const pre = SALLES[i - 1];
    const suiv = SALLES[i + 1];
    L.push(
      ...pied(
        k,
        ...(pre ? [[`Salle précédente (${pre.nom})`, `curl -sL ${H}/salle/${pre.slug}`]] : []),
        ...(suiv ? [[`Salle suivante (${suiv.nom})`, `curl -sL ${H}/salle/${suiv.slug}`]] : []),
        ["Retour au plan", `curl -sL ${H}/plan`],
      ),
    );
    return L;
  };

  /* — Pièce — */
  const ecranPiece = (slug, { alias = false } = {}) => (k) => {
    const p = getPiece(slug);
    const s = getSalle(p.salle);
    const voisins = piecesDeSalle(p.salle);
    const i = voisins.findIndex((x) => x.slug === slug);
    const assoc = getPiece(p.associeA);
    const L = [...bandeau(k, s.titre.toUpperCase(), `pièce ${i + 1} sur ${voisins.length}`)];
    const art = slug === PIECE_CLE ? CLE.map((l) => k.laiton(l)) : [];
    const largTexte = art.length ? 58 : 72;
    const texte = p.resume.flatMap((par, j) => [...(j ? [""] : []), ...couper(par, largTexte)]);
    const n = Math.max(texte.length, art.length);
    const corps = Array.from({ length: n }, (_, j) => (art.length ? droite(texte[j] ?? "", largTexte) + "  " + (art[j] ?? "") : (texte[j] ?? "")));
    L.push(
      ...cadre(k, [
        droite(k.accent(`${p.annee}`) + k.discret(" · " + net(p.lieu)), 72 - larg(puce(k, p.statut))) + puce(k, p.statut),
        k.titre(net(p.titre)),
        "--",
        ...corps,
      ]),
    );
    L.push("");
    const champ = (nom, texte) => couper(texte, 60).forEach((l, j) => L.push("  " + k.discret(droite(j ? "" : nom, 15)) + l));
    champ("Événement", p.evenement);
    champ("Taille réelle", p.tailleReelle);
    if (p.noteDate) champ("Note", p.noteDate);
    if (p.source) {
      L.push("  " + k.discret(droite("Source", 15)) + net(p.source.organisme));
      couper(p.source.titre, 60).forEach((l) => L.push("  " + " ".repeat(15) + k.discret(l)));
      couperDur(p.source.url, 60).forEach((l) => L.push("  " + " ".repeat(15) + k.commande(l)));
    }
    L.push("  " + k.discret(droite("Associée à", 15)) + net(assoc.titreCourt) + k.discret(` (${assoc.annee})`));
    L.push("    " + k.commande(`curl -sL ${H}/piece/${assoc.slug}`));
    L.push("");
    L.push("  " + k.selection("★ Garder dans mon carnet"));
    L.push("    " + k.commande(`curl -d carnet=ada ${H}${alias ? "/cle" : "/piece/" + slug}`));
    L.push("    " + k.discret("(exemple : gardée dans 7 carnets)"));
    const prec = voisins[i - 1];
    const suiv = voisins[i + 1];
    L.push(
      ...pied(
        k,
        ...(prec ? [[`précédente · ${net(prec.titreCourt)} (${prec.annee})`, `curl -sL ${H}/piece/${prec.slug}`, "◂"]] : []),
        ...(suiv ? [[`suivante · ${net(suiv.titreCourt)} (${suiv.annee})`, `curl -sL ${H}/piece/${suiv.slug}`, "▸"]] : []),
        [`Retour à la salle ${s.nom}`, `curl -sL ${H}/salle/${s.slug}`],
      ),
    );
    return L;
  };

  /* — Souvenir — */
  const ecranSouvenir = (etat) => (k) => {
    const L = [...bandeau(k, "SOUVENIR DE 2046", "Nouakchott"), ""];
    L.push("  " + k.titre("LA LUMIÈRE EST RESTÉE") + "  " + k.imagine("[scénario imaginé]"), "");
    L.push(...scene(k, etat), "");
    if (etat === "croquis") {
      L.push("  " + k.discret(net(SOUV.LEGENDE_CROQUIS) + " " + net(SOUV.PHRASE_CROQUIS)));
      return L;
    }
    L.push("  " + k.accent("« " + net(CITATION.texte) + " »"));
    L.push("  " + k.discret("— " + CITATION.signature + " · " + CITATION.mention));
    L.push(...section(k, net(SOUV.LISTE_TITRE).toUpperCase(), "trois repères"));
    const nums = ["①", "②", "③"];
    SOUV.REPERES.forEach((r, i) => {
      L.push("  " + k.accent(nums[i]) + " " + k.titre(net(r.court)));
      couper(r.detail, 68).forEach((l) => L.push("    " + l));
      if (i < SOUV.REPERES.length - 1) L.push("    " + k.discret("│"));
    });
    L.push("", "  " + k.discret(net(SOUV.LISTE_FIN)));
    L.push(...pied(k, ["Garder ce souvenir dans mon carnet", `curl -d carnet=ada ${H}/cle`], ["Revoir l'animation", `curl -sNL ${H}/souvenir/animation`]));
    return L;
  };

  /* — Visite — */
  const ecranVisite = (n) => (k) => {
    const e = ETAPES[n - 1];
    const L = [...bandeau(k, "VISITE GUIDÉE", `étape ${n} sur ${ETAPES.length}`), ""];
    L.push("  " + k.discret(net(TITRE_VISITE)));
    const prog = ETAPES.map((_, i) => (i + 1 < n ? k.accent("●") : i + 1 === n ? k.selection("●") : k.discret("○"))).join(k.discret("──"));
    L.push("  " + prog + "  " + k.discret(`${n}/${ETAPES.length}`), "");
    L.push("  " + k.titre(net(e.nom).toUpperCase()));
    L.push("  " + net(e.lieu) + "  " + puce(k, e.statut));
    couper(e.legende, 72).forEach((l) => L.push("  " + k.discret(l)));
    L.push("");
    for (const phrase of e.recit) couper(phrase, 70).forEach((l, j) => L.push("  " + k.accent(j ? "  " : "▍ ") + l));
    L.push("", ...couper(e.note, 72).map((l) => "  " + k.discret(l)));
    const prec = ETAPES[n - 2];
    const suiv = ETAPES[n];
    L.push(
      ...pied(
        k,
        ...(prec ? [[`étape ${n - 1} · ${net(prec.nom)}`, `curl -sL ${H}/visite/${n - 1}`, "◂"]] : []),
        ...(suiv ? [[`étape ${n + 1} · ${net(suiv.nom)}`, `curl -sL ${H}/visite/${n + 1}`, "▸"]] : [["Garder le souvenir", `curl -d carnet=ada ${H}/cle`]]),
        ...(n === 2 ? [["Observer la clé en détail", `curl -sL ${H}/cle`]] : []),
      ),
    );
    return L;
  };

  /* — Carnet — */
  const gardes = ["cle-salle-de-lecture-2046", "centrale-nouakchott-2013"];
  defs.carnet = (k) => {
    const pieces = gardes.map((s) => getPiece(s));
    const L = [...bandeau(k, "CARNET « ada »", `${pieces.length} pièces gardées`), ""];
    pieces.forEach((p, i) => {
      L.push("  " + k.selection("◆") + " " + k.titre(net(p.libelleCarnet)) + "  " + puce(k, p.statut));
      L.push("    " + k.discret(getSalle(p.salle).titre + " · " + net(p.lieu)));
      if (i === 0) L.push("    " + k.accent("« ") + "Elle ouvre la salle même quand le courant s'arrête." + k.accent(" »") + k.discret("  — votre réflexion"));
      L.push("    " + k.commande(`curl -sL ${H}/piece/${p.slug}`));
    });
    L.push(...section(k, "DOUBLE PAGE COMPLÈTE"));
    L.push("  " + k.documente("2013 Nouakchott") + k.discret("  ←→  ") + k.imagine("2046 La salle de lecture"));
    L.push("  " + k.discret("une réalisation documentée et le futur qu'elle rend possible"));
    L.push(...pied(k, ["Voir ce carnet sur le web", `${H}/carnet/ada`], ["Garder une autre pièce", `curl -d carnet=ada ${H}/piece/{slug}`]));
    return L;
  };
  defs.garder = (k) => {
    const p = getPiece(PIECE_CLE);
    const L = ["", "  " + k.selection("✓ Gardé dans le carnet « ada »")];
    L.push("    " + k.titre(net(p.titre)) + k.discret(` · ${p.annee} · ${getSalle(p.salle).titre}`));
    L.push("", "  " + k.discret(rep("─", LARGEUR - 4)));
    L.push("  " + droite("Votre carnet", 14) + "2 pièces gardées");
    L.push("  " + droite("Cette pièce", 14) + "gardée dans 7 carnets");
    L.push("", "  " + k.discret(droite("Relire", 9)) + k.commande(`curl -sL ${H}/carnet/ada`));
    L.push("  " + k.discret(droite("Le web", 9)) + k.commande(`${H}/carnet/ada`));
    L.push("  " + k.discret(droite("Retirer", 9)) + k.commande(`curl -d "carnet=ada&action=retirer" ${H}/cle`));
    return L;
  };

  defs["garder-deja"] = (k) => [
    "",
    "  " + k.selection("✓ Déjà dans le carnet « ada »") + k.discret("  (rien n'a changé)"),
    "    " + k.titre(net(getPiece(PIECE_CLE).titre)) + k.discret(` · ${getPiece(PIECE_CLE).annee}`),
    "",
    "  " + k.discret("Relire") + "   " + k.commande(`curl -sL ${H}/carnet/ada`),
  ];
  defs.retirer = (k) => [
    "",
    "  " + k.selection("✓ Retiré du carnet « ada »"),
    "    " + k.titre(net(getPiece(PIECE_CLE).titre)) + k.discret(` · ${getPiece(PIECE_CLE).annee}`),
    "",
    "  " + k.discret("Votre carnet : 1 pièce gardée."),
    "  " + k.discret("Relire") + "   " + k.commande(`curl -sL ${H}/carnet/ada`),
  ];
  defs["carnet-introuvable"] = (k) => [
    "",
    "  " + k.erreur("✗ 404 · aucun carnet « zoe »") + k.discret("  (il naît à la première pièce gardée)"),
    "",
    "  " + k.discret("Le créer :") + " " + k.commande(`curl -d carnet=zoe ${H}/cle`),
  ];

  /* — Erreurs — */
  defs.erreur404 = (k) => [
    "",
    "  " + k.erreur("✗ 404 · pièce introuvable") + " : « cle-2046 »",
    "",
    "  " + k.discret("Vouliez-vous dire :"),
    "    " + k.commande(`curl -sL ${H}/piece/cle-salle-de-lecture-2046`),
    "",
    "  " + k.discret("La liste des 12 pièces :") + " " + k.commande(`curl -sL ${H}/chronologie`),
  ];
  defs.erreur400 = (k) => [
    "",
    "  " + k.erreur("✗ 400 · nom de carnet invalide") + " : « Ada Lovelace! »",
    "",
    "  2 à 24 caractères : minuscules, chiffres et tirets (a-z, 0-9, -).",
    "  " + k.discret("Exemple :") + " " + k.commande(`curl -d carnet=ada-l ${H}/cle`),
  ];
  defs.erreur429 = (k) => [
    "",
    "  " + k.erreur("✗ 429 · trop de requêtes"),
    "  Patientez 12 secondes (en-tête Retry-After) puis relancez la commande.",
  ];

  /* — Souvenir : trame par trame (animation) — */
  defs["animation-1"] = (k) => ["  " + k.discret("TRAME 1 · t = 0 s · le croquis"), ...scene(k, "croquis")];
  defs["animation-2"] = (k) => ["  " + k.discret("TRAME 2 · t = 4 s · la lumière monte"), ...scene(k, "lumiere").map((l, i) => (i < 6 ? l : l))];
  defs["animation-3"] = (k) => ["  " + k.discret("TRAME 3 · t = 8 s · fin (= écran fixe /souvenir)"), ...scene(k, "lumiere")];

  defs.souvenir = ecranSouvenir("lumiere");
  defs["souvenir-croquis"] = ecranSouvenir("croquis");
  defs["salle-energie"] = ecranSalle("energie");
  defs["salle-sante"] = ecranSalle("sante");
  defs["salle-communication"] = ecranSalle("communication");
  defs["piece-cle"] = ecranPiece(PIECE_CLE, { alias: true });
  defs["piece-centrale"] = ecranPiece("centrale-nouakchott-2013");
  ETAPES.forEach((_, i) => (defs[`visite-${i + 1}`] = ecranVisite(i + 1)));
  for (const p of PIECES) if (p.slug !== PIECE_CLE && p.slug !== "centrale-nouakchott-2013") defs[`piece-${p.slug}`] = ecranPiece(p.slug);

  const out = {};
  const depassements = [];
  for (const [nom, f] of Object.entries(defs)) {
    const plain = f(peindre(false));
    const ansi = f(peindre(true));
    plain.forEach((l, i) => {
      if (larg(l) > LARGEUR) depassements.push(`${nom}:${i + 1} (${larg(l)} col.) ${l}`);
      if (/[<>]/.test(l.replace(/[◂▸]/g, "")) && /<\/?[a-z][^>]*>/i.test(l)) depassements.push(`${nom}:${i + 1} balise HTML ?`);
    });
    out[nom] = { plain: plain.join("\n"), ansi: ansi.join("\n") };
  }
  if (depassements.length) throw new Error("Lignes > " + LARGEUR + " colonnes :\n" + depassements.join("\n"));
  return out;
}

/* ───────────── ANSI → HTML (galerie de couleurs) ───────────── */
function xterm(n) {
  const base = ["000000", "cd0000", "00cd00", "cdcd00", "0000ee", "cd00cd", "00cdcd", "e5e5e5", "7f7f7f", "ff0000", "00ff00", "ffff00", "5c5cff", "ff00ff", "00ffff", "ffffff"];
  if (n < 16) return "#" + base[n];
  if (n < 232) {
    const v = [0, 95, 135, 175, 215, 255];
    const i = n - 16;
    return "#" + [v[Math.floor(i / 36)], v[Math.floor(i / 6) % 6], v[i % 6]].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  const g = 8 + (n - 232) * 10;
  return "#" + g.toString(16).padStart(2, "0").repeat(3);
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export function ansiVersHtml(texte) {
  let out = "";
  let ouvert = false;
  const re = /\x1b\[([0-9;]*)m/g;
  let dernier = 0;
  let m;
  while ((m = re.exec(texte))) {
    out += esc(texte.slice(dernier, m.index));
    dernier = re.lastIndex;
    if (ouvert) {
      out += "</span>";
      ouvert = false;
    }
    const codes = m[1].split(";").map(Number);
    if (codes[0] === 0 && codes.length === 1) continue;
    let style = "";
    for (let i = 0; i < codes.length; i++) {
      if (codes[i] === 1) style += "font-weight:700;";
      else if (codes[i] === 38 && codes[i + 1] === 5) {
        style += `color:${xterm(codes[i + 2])};`;
        i += 2;
      }
    }
    out += `<span style="${style}">`;
    ouvert = true;
  }
  out += esc(texte.slice(dernier));
  if (ouvert) out += "</span>";
  return out;
}

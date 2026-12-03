/**
 * Écrans terminal de RÉFÉRENCE (80 colonnes) du défi « curl-moi ça » :
 * « Le musée des réussites de l'Humanité, 2006 → 2046 » (50 pièces, 4 salles, la visite « La route de la Lune »,
 * le souvenir de 2046 : la base lunaire).
 * Fabriqués à partir des VRAIES données du musée (src/data/*.ts) : slugs, titres, années, sources, étapes, repères.
 * Servent (1) d'exemples à la spécification OpenAPI, (2) de maquette cible pour l'équipe qui code les routes.
 *
 * Fonctions pures : (données) → { nom: { plain, ansi } }. Chaque ligne est vérifiée : ≤ 78 colonnes (marge de 2 :
 * certaines consoles Windows ajoutent une ligne vide à 80 pile), NFC, aucune balise HTML, aucun émoji, aucune
 * espace insécable ; chaque fiche « imaginée » le dit, chaque fiche « documentée » montre sa source.
 */
export const LARGEUR = 78;
export const HOTE = "https://votre-site";

/* ───────────── couleurs (SGR 256 couleurs, jamais de déplacement de curseur sur les écrans fixes) ───────────── */
export const JETONS = {
  titre: { sgr: "1;38;5;178", usage: "titres, nom du musée (laiton, gras)" },
  accent: { sgr: "38;5;178", usage: "filets, puces, années, citations (laiton)" },
  commande: { sgr: "1;38;5;116", usage: "commandes à copier (cyan clair, gras)" },
  documente: { sgr: "38;5;72", usage: "« histoire documentée » (vert patiné)" },
  imagine: { sgr: "38;5;141", usage: "« scénario imaginé », « récit imaginé » (lavande)" },
  selection: { sgr: "1;38;5;154", usage: "SÉLECTION seulement : étape courante, pièce gardée (vert vif Équipe 404)" },
  discret: { sgr: "38;5;245", usage: "texte secondaire, slugs, légendes, croquis au crayon (gris)" },
  erreur: { sgr: "1;38;5;203", usage: "erreurs (rouge doux)" },
  numerique: { sgr: "38;5;105", usage: "aile 01 · Numérique et IA (indigo clair)" },
  espace: { sgr: "38;5;173", usage: "aile 02 · Espace et univers (terre cuite)" },
  sante: { sgr: "38;5;108", usage: "aile 03 · Santé et vivant (vert sauge)" },
  energie: { sgr: "38;5;179", usage: "aile 04 · Énergie et planète (laiton clair)" },
  porte: { sgr: "1;38;5;72", usage: "porte verte patinée (entrée du plan)" },
  sol: { sgr: "38;5;250", usage: "sol lunaire, modules de la base (gris clair)" },
  panneau: { sgr: "38;5;62", usage: "panneaux solaires des crêtes (indigo)" },
  terre: { sgr: "38;5;33", usage: "la Terre : océans (bleu)" },
  continent: { sgr: "38;5;71", usage: "la Terre : continents (vert moyen, jamais le vert vif)" },
  nuage: { sgr: "38;5;255", usage: "la Terre : nuages ; étoiles (blanc)" },
  glace: { sgr: "38;5;153", usage: "glace du cratère (bleu glacier)" },
  hublot: { sgr: "1;38;5;221", usage: "hublots éclairés, plasma (jaune chaud)" },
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
const premierMot = (s) => s.split(" ")[0];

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
/** Coupe une URL (ou un slug) sans espace : après / - _ . ? & = quand c'est possible. */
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
  /** Dessin multicolore : `jeton(ch)` choisit la couleur de chaque caractère ; les espaces sont transparents. */
  sprite(r, c, lignes, jeton) {
    lignes.forEach((l, i) => [...l].forEach((ch, j) => ch !== " " && this.put(r + i, c + j, ch, jeton(ch))));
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

/** Petit dessin (liste de lignes) : couleur par défaut + couleurs par caractère ; les espaces restent sans couleur. */
const dessin =
  (lignes, defaut, carte = {}) =>
  (k) =>
    lignes.map((l) => {
      let out = "";
      let cur = null;
      let buf = "";
      const flush = () => {
        if (buf) out += cur ? k[cur](buf) : buf;
        buf = "";
      };
      for (const ch of l.replace(/\s+$/, "")) {
        const t = ch === " " ? null : (carte[ch] ?? defaut);
        if (t !== cur) {
          flush();
          cur = t;
        }
        buf += ch;
      }
      flush();
      return out;
    });

/* ───────────── dessins ───────────── */
/** Disque de la Terre (w colonnes × h lignes) en demi-blocs ; océans █ ▀ ▄, continents ▓, nuages ░ (jamais sur le bord). */
function disqueTerre(w, h) {
  const a = w / 2;
  const b = h / 2;
  const dedans = (x, y) => ((x - a) / a) ** 2 + ((y - b) / b) ** 2 <= 1;
  const tache = (u, v, liste) => liste.some(([cu, cv, ru, rv]) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1);
  const CONTINENTS = [
    [-0.45, -0.35, 0.28, 0.3],
    [0.15, 0.05, 0.2, 0.5],
    [0.5, -0.45, 0.25, 0.2],
  ];
  const NUAGES = [
    [-0.05, -0.62, 0.3, 0.1],
    [0.45, 0.3, 0.2, 0.1],
  ];
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const haut = dedans(x + 0.5, y + 0.25);
      const bas = dedans(x + 0.5, y + 0.75);
      if (haut && bas) {
        const u = (x + 0.5 - a) / a;
        const v = (y + 0.5 - b) / b;
        if (u * u + v * v > 0.6) return "█";
        return tache(u, v, NUAGES) ? "░" : tache(u, v, CONTINENTS) ? "▓" : "█";
      }
      return haut ? "▀" : bas ? "▄" : " ";
    }).join(""),
  );
}
const couleurTerre = (ch) => (ch === "▓" ? "continent" : ch === "░" ? "nuage" : "terre");

/** Emblème de chaque salle (son objet du plan) : dessiné à droite du cartel des pièces. */
const EMBLEMES = {
  numerique: dessin(["  ╭───────╮", "  │ ───── │", "  │ ▒▒▒▒▒ │", "  │ ▒▒▒▒▒ │", "  │ ▒▒▒▒▒ │", "  │   ○   │", "  ╰───────╯"], "numerique", { "▒": "discret" }),
  espace: dessin(["", "      ▄▄▄▄▄", "  ╭─▄███████▄─╮", "  ╰─▀███████▀─╯", "      ▀▀▀▀▀"], "espace"),
  sante: dessin(["  ╲━━━━━╱", "   ╲━━━╱", "    ╲━╱", "     ╳", "    ╱━╲", "   ╱━━━╲", "  ╱━━━━━╲"], "sante"),
  energie: dessin(["     ▄▄▄▄▄▄", "   ▄█▀▀  ▀▀█▄", "  █   ░▒▒░   █", "   ▀█▄▄  ▄▄█▀", "     ▀▀▀▀▀▀"], "energie", { "░": "hublot", "▒": "hublot" }),
};
/** Les quatre étapes de « La route de la Lune » ont leur propre dessin. */
const ARTS_PIECES = {
  "curiosity-2012": dessin(["        ▄█▄", "         ┃", "  ┌──────┸──┐", "  │▒▒▒▒▒▒▒▒▒├──╮", "  └┬───┬───┬┘  ╹", "   ●   ●   ●"], "espace", { "●": "discret" }),
  "fusees-reutilisables-2015": dessin(["      ╓╖", "      ║║", "      ║║", "      ║║", "     ╱║║╲", "    ╱ ▀▀ ╲", "  ▔▔▔▔▔▔▔▔▔▔"], "sol", { "▀": "hublot", "▔": "discret" }),
  "chandrayaan-3-2023": dessin(["       ╻", "    ┌──┸──┐", "    │▓▓▓▓▓│", "    └┬───┬┘", "    ╱│   │╲", "  ▔▔▔▔▔▔▔▔▔▔▔"], "sol", { "▓": "energie", "▔": "discret" }),
  "base-lunaire-2046": dessin(["   ▄▄▄   ▄▄▄", "    │     │", " ╭──┴─╮ ╭─┴──╮", " │●  ●├═┤●  ●│", " ╰────╯ ╰────╯", "▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔"], "sol", { "▄": "panneau", "●": "hublot", "▔": "discret" }),
};
const artDe = (p) => ARTS_PIECES[p.slug] ?? EMBLEMES[p.salle] ?? null;

/** La Terre se lève au-dessus de l'horizon lunaire (bannière d'accueil, 17 × 8). */
function artAccueil(k) {
  const t = new Toile(17, 8);
  for (const [r, c] of [[0, 0], [0, 15], [2, 15], [3, 0]]) t.put(r, c, "·", "nuage");
  t.sprite(1, 2, disqueTerre(12, 6), couleurTerre);
  for (const r of [5, 6, 7]) t.put(r, 0, rep(" ", 17));
  t.put(5, 0, rep("▔", 16), "sol");
  t.put(5, 4, "╭───╮ ╭───╮", "sol");
  t.put(6, 4, "│ ● ├═┤ ● │", "sol");
  t.put(7, 4, "╰───╯ ╰───╯", "sol");
  t.put(6, 6, "●", "hublot");
  t.put(6, 12, "●", "hublot");
  return t.rendu(k);
}

/**
 * La scène du souvenir de 2046 (74 × 12) : crêtes et panneaux à gauche, la Terre qui se lève au centre,
 * modules habités à droite, cratère et glace au premier plan.
 * etat : { montee 0..5 (lignes de Terre au-dessus de l'horizon), couleur (false = croquis au crayon),
 *          hublots 0..5 allumés, etoiles 0..8, etiquettes, legende }
 */
const ETOILES = [[0, 25], [1, 49], [0, 60], [2, 72], [3, 23], [1, 67], [3, 48], [0, 47]];
const HUBLOTS = [[5, 53], [5, 55], [5, 61], [5, 63], [5, 69]];
function scene(k, R, etat) {
  const W = 74;
  const HORIZON = 5;
  const t = new Toile(W, 12);
  const c = (j) => (etat.couleur ? j : "discret");
  ETOILES.slice(0, etat.etoiles ?? ETOILES.length).forEach(([r, col]) => t.put(r, col, "·", c("nuage")));
  // la Terre (disque 20 × 8), centrée sur la colonne 37 ; le sol cache ce qui est sous l'horizon
  t.sprite(HORIZON - etat.montee, 27, disqueTerre(20, 8), (ch) => c(couleurTerre(ch)));
  for (let r = HORIZON; r < 12; r++) t.put(r, 0, rep(" ", W));
  // horizon (ligne au sommet de la rangée 5)
  t.put(HORIZON, 0, rep("▔", W), c("sol"));
  // crête 1 (deux rangées) et crête 2 (une rangée), panneaux sur mâts
  t.put(4, 3, "╱", c("sol"));
  t.put(3, 4, "╱▔▔▔╲", c("sol"));
  t.put(4, 9, "╲", c("sol"));
  t.put(HORIZON, 3, rep(" ", 7));
  t.put(4, 12, "╱▔▔▔▔▔╲", c("sol"));
  t.put(HORIZON, 12, rep(" ", 7));
  t.put(2, 6, "│", c("sol"));
  t.put(1, 5, "▄▄▄", c("panneau"));
  t.put(3, 15, "│", c("sol"));
  t.put(2, 14, "▄▄▄", c("panneau"));
  // modules habités, reliés par des sas
  t.put(4, 51, "╭─────╮ ╭─────╮ ╭───╮", c("sol"));
  t.put(5, 51, "│     ├═┤     ├═┤   │", c("sol"));
  t.put(6, 51, "╰─────╯ ╰─────╯ ╰───╯", c("sol"));
  t.put(3, 60, "╻", c("sol"));
  HUBLOTS.forEach(([r, col], i) => t.put(r, col, i < (etat.hublots ?? 0) ? "●" : "○", i < (etat.hublots ?? 0) ? c("hublot") : "discret"));
  // cratère au premier plan, glace au fond
  t.put(7, 7, rep("▁", 17), c("sol"));
  t.put(8, 6, "╱", c("sol"));
  t.put(8, 8, "░▒░░▒▒░░░▒░░▒▒░", c("glace"));
  t.put(8, 24, "╲", c("sol"));
  t.put(9, 6, "╲" + rep("▁", 17) + "╱", c("sol"));
  for (const [r, col] of [[6, 30], [7, 44], [9, 38], [10, 58], [7, 69], [10, 16]]) t.put(r, col, "·", "discret");
  // repères (étiquettes avec trait de rappel)
  if (etat.etiquettes) {
    const [r1, r2, r3] = R.map((x) => net(x.court).toLowerCase());
    t.put(0, 2, "① " + r1, "accent");
    t.put(8, 28, "◂ ② " + r2, "accent");
    t.put(2, 53, "③ " + r3, "accent");
    t.put(3, 55, "╵", "discret");
  }
  if (etat.legende) t.put(11, 0, centre(etat.legende, W), etat.couleur ? "accent" : "discret");
  return t.rendu(k).map((l) => (l ? "  " + l : ""));
}

function planAscii(k, SALLES, piecesDeSalle) {
  const W = 75;
  const X = 37; // axe de l'entrée
  const t = new Toile(W, 14);
  const [a, b, c, d] = SALLES; // 01 et 02 au fond, 03 et 04 de part et d'autre de l'entrée
  const jeton = (s) => (JETONS[s.slug] ? s.slug : "accent");
  const IW = 26; // largeur intérieure d'une aile
  const objet = (s) => net(s.objetDuPlan).replace(/^./, (x) => x.toLowerCase());
  const aile = (r, col, s, raccord, bas) => {
    const j = jeton(s);
    const coin = raccord - col - 1;
    const bord = (g, m, dr) => g + rep("─", coin) + m + rep("─", IW - coin - 1) + dr;
    t.put(r, col, bas ? bord("┌", "┴", "┐") : "┌" + rep("─", IW) + "┐", j);
    t.put(r + 1, col, "│" + centre(`${s.numero} · ${net(s.nom).toUpperCase()}`, IW) + "│", j);
    t.put(r + 2, col, "│" + centre(objet(s), IW) + "│", j);
    t.put(r + 3, col, bas ? "└" + rep("─", IW) + "┘" : bord("└", "┬", "┘"), j);
  };
  const G = 14; // raccord des ailes de gauche ; celles de droite en 2X − G (symétrie)
  const D = 2 * X - G;
  if (a) aile(0, 1, a, G, false);
  if (b) aile(0, W - 2 - IW - 1, b, D, false);
  // hall
  t.put(4, G, "│", "discret");
  t.put(4, D, "│", "discret");
  t.put(4, X - 8, "╭" + rep("─", 15) + "╮", "accent");
  t.put(5, G, "╰" + rep("─", X - 8 - G - 1), "discret");
  t.put(5, X - 8, "┤" + rep(" ", 15) + "├", "accent");
  t.put(5, X + 9, rep("─", D - X - 9) + "╯", "discret");
  t.put(6, X - 8, "│" + centre("HALL", 15) + "│", "accent");
  t.put(7, G, "╭" + rep("─", X - 8 - G - 1), "discret");
  t.put(7, X - 8, "┤" + centre("départ", 15) + "├", "accent");
  t.put(7, X + 9, rep("─", D - X - 9) + "╮", "discret");
  t.put(8, G, "│", "discret");
  t.put(8, D, "│", "discret");
  t.put(8, X - 8, "╰" + rep("─", 7) + "┬" + rep("─", 7) + "╯", "accent");
  if (c) aile(9, 1, c, G, true);
  if (d) aile(9, W - 2 - IW - 1, d, D, true);
  t.put(9, X, "│", "discret");
  t.put(10, X, "│", "discret");
  t.put(11, X - 1, "▐█▌", "porte");
  t.put(12, X - 6, rep("▔", 13), "discret");
  t.put(13, X - 10, "entrée · porte verte", "porte");
  return t.rendu(k).map((l) => (l ? "  " + l : ""));
}

/* ───────────── briques de mise en page ───────────── */
const statutMot = (st) => (st === "documente" ? "documentée" : "imaginée");
const puce = (k, st) => (st === "documente" ? k.documente("[histoire documentée]") : k.imagine("[scénario imaginé]"));
const jetonSalle = (slug) => (JETONS[slug] ? slug : "accent");

function bandeau(k, section, detail = "") {
  const inner = LARGEUR - 2;
  const g = "  " + k.titre("MÉMOIRES DE 2046") + k.discret("  ·  ") + k.accent(section);
  const d = detail ? k.discret(detail) + "  " : "";
  const trou = Math.max(1, inner - larg(g) - larg(d));
  return [k.accent("┌" + rep("─", inner) + "┐"), k.accent("│") + g + " ".repeat(trou) + d + k.accent("│"), k.accent("└" + rep("─", inner) + "┘")];
}
const section = (k, titre, note = "") => ["", "  " + k.titre(titre) + (note ? "  " + k.discret(note) : ""), "  " + k.discret(rep("─", LARGEUR - 4))];

/**
 * Une commande à copier, en retrait `marge`. Trop longue pour 78 colonnes : coupée AVANT l'adresse par
 * « \ » (continuation du shell), jamais au milieu de l'URL.
 */
function cmdLignes(k, cmd, marge) {
  if (marge + larg(cmd) <= LARGEUR) return [" ".repeat(marge) + k.commande(cmd)];
  const mots = cmd.split(" ");
  let i = mots.length - 1;
  while (i > 1 && marge + larg(mots.slice(0, i).join(" ")) + 2 > LARGEUR) i--;
  return [" ".repeat(marge) + k.commande(mots.slice(0, i).join(" ") + " \\"), " ".repeat(marge + 2) + k.commande(mots.slice(i).join(" "))];
}
const pied = (k, ...suites) => [
  "",
  "  " + k.discret(rep("─", LARGEUR - 4)),
  ...suites.flatMap(([lib, cmd, marque = "▸"]) => {
    const une = "  " + k.accent(marque + " ") + lib + " : " + k.commande(cmd);
    return larg(une) <= LARGEUR ? [une] : ["  " + k.accent(marque + " ") + lib + " :", ...cmdLignes(k, cmd, 4)];
  }),
];
function tableCommandes(k, rows, marge = 2) {
  const cw = Math.max(...rows.map(([c]) => larg(c)));
  const tient = rows.every(([, d]) => marge + cw + 2 + larg(d) <= LARGEUR);
  return rows.flatMap(([c, d]) =>
    tient ? [" ".repeat(marge) + k.commande(droite(c, cw)) + "  " + k.discret(d)] : [" ".repeat(marge) + k.discret("# " + d), ...cmdLignes(k, c, marge)],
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
/** Deux colonnes : texte à gauche (largeur `lg`), dessin à droite ; aucune espace en fin de ligne. */
const cote = (gauche, art, lg, ecart = 2) =>
  Array.from({ length: Math.max(gauche.length, art.length) }, (_, i) => (art[i] ? droite(gauche[i] ?? "", lg) + " ".repeat(ecart) + art[i] : (gauche[i] ?? "")));

/* ───────────── les écrans ───────────── */
export function construireEcrans(d) {
  const {
    SALLES,
    PIECES,
    getPiece,
    getSalle,
    piecesDeSalle,
    piecesChronologiques,
    doublePage,
    ANNEE_CHARNIERE,
    ANNEE_DEBUT,
    ANNEE_FIN,
    PIECE_SOUVENIR,
    PIECE_ORIGINE,
    TITRE_MUSEE,
    PERIODE_MUSEE,
    PHRASE_VOYAGE,
    QUESTION_FIL_ROUGE,
    CITATION,
    MENTION_SCENARIO,
    ETAPES,
    TITRE_VISITE,
    INTRO_VISITE,
    SOUV,
  } = d;
  const H = HOTE;
  const NOM = "ada";
  const nbStatut = (liste, st) => liste.filter((p) => p.statut === st).length;
  const bornes = (st) => {
    const a = PIECES.filter((p) => p.statut === st).map((p) => p.annee);
    return `${Math.min(...a)} → ${Math.max(...a)}`;
  };
  const souvenir = getPiece(PIECE_SOUVENIR);
  const origine = getPiece(PIECE_ORIGINE);
  /** « Ajouter aussi la pièce associée » : les deux formeront une double page du carnet. */
  const suggestion = (p) => {
    const q = getPiece(p.associeA);
    return [`Ajouter aussi ${p.statut === "imagine" ? "l'origine" : "le futur imaginé"} (${net(q.libelleCarnet)})`, `curl -d carnet=${NOM} ${H}/piece/${q.slug}`];
  };
  const SALLE_EX = souvenir.salle;
  const defs = {};

  /* — Accueil — */
  defs.accueil = (k) => {
    const art = artAccueil(k);
    const gauche = [
      "",
      k.titre("M É M O I R E S   D E   2 0 4 6"),
      k.discret(rep("─", 33)),
      net(TITRE_MUSEE) + k.discret(" · ") + net(PERIODE_MUSEE),
      k.discret(`${PIECES.length} réussites : ${nbStatut(PIECES, "documente")} réelles, ${nbStatut(PIECES, "imagine")} imaginées`),
      k.discret("Équipe 404 · Nuit de l'Info 2026"),
      "",
      "",
    ];
    const inner = LARGEUR - 2;
    const ban = [k.accent("╔" + rep("═", inner) + "╗")];
    gauche.forEach((g, i) => ban.push(k.accent("║") + "   " + droite(g, 54) + "  " + droite(art[i] ?? "", 17) + k.accent("║")));
    ban.push(k.accent("╚" + rep("═", inner) + "╝"));
    const L = [...ban, ""];
    couperEn(PHRASE_VOYAGE, 3, 74).forEach((l) => L.push("  " + l));
    L.push("", "  " + k.accent("« " + net(QUESTION_FIL_ROUGE) + " »"));
    L.push(...section(k, "COMMANDES", "(remplacez l'adresse par celle de votre site)"));
    L.push(
      ...tableCommandes(k, [
        [`curl -sL ${H}/plan`, "le plan du musée"],
        [`curl -sL ${H}/chronologie`, `la frise ${ANNEE_DEBUT} → ${ANNEE_FIN}`],
        [`curl -sL ${H}/salle/${SALLE_EX}`, `une des ${SALLES.length} salles`],
        [`curl -sL ${H}/piece/${PIECE_ORIGINE}`, `une des ${PIECES.length} pièces`],
        [`curl -sL ${H}/visite`, "la visite guidée"],
        [`curl -sL ${H}/souvenir`, "le souvenir de 2046"],
        [`curl -sL ${H}/aide`, "toutes les commandes"],
      ]),
    );
    L.push(...section(k, "GARDER UNE PIÈCE", `(le carnet « ${NOM} » naît à la première pièce)`));
    L.push(
      ...tableCommandes(k, [
        [`curl -d carnet=${NOM} ${H}/piece/${PIECE_SOUVENIR}`, "garder"],
        [`curl -sL ${H}/carnet/${NOM}`, "relire"],
      ]),
    );
    L.push("", "  " + k.discret("salles : ") + SALLES.map((s) => s.slug).join(" · "));
    L.push("  " + k.documente("■") + ` histoire documentée (${bornes("documente")})   ` + k.imagine("■") + ` scénario imaginé (${bornes("imagine")})`);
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
        [`curl -sL ${H}/chronologie`, `frise ${ANNEE_DEBUT} → ${ANNEE_FIN}`],
        [`curl -sL ${H}/chronologie?salle=${SALLE_EX}`, "filtrer par salle"],
        [`curl -sL ${H}/salle/{salle}`, `une des ${SALLES.length} salles`],
        [`curl -sL ${H}/piece/{slug}`, `une des ${PIECES.length} pièces`],
        [`curl -sL ${H}/visite`, "visite guidée"],
        [`curl -sL ${H}/visite/{1..${ETAPES.length}}`, "une étape"],
        [`curl -sL ${H}/souvenir`, "le souvenir de 2046"],
        [`curl -sNL ${H}/souvenir/animation`, "animation (8 s)"],
        [`curl -sL ${H}/carnet/{nom}`, "relire un carnet"],
      ]),
    );
    L.push("", "  " + k.discret("{salle} : ") + SALLES.map((s) => s.slug).join(" · "));
    L.push("  " + k.discret("{slug}  : la liste complète est dans ") + k.commande(`curl -sL ${H}/chronologie`));
    L.push(...section(k, "AGIR", "(garder une pièce dans un carnet nommé)"));
    L.push(
      ...tableCommandes(k, [
        [`curl -d carnet=${NOM} ${H}/piece/{slug}`, `garder dans le carnet « ${NOM} »`],
        [`curl -d "carnet=${NOM}&action=retirer" ${H}/piece/{slug}`, "retirer du carnet"],
        [`curl -d "carnet=${NOM}&reflexion=…" ${H}/piece/{slug}`, "ajouter une réflexion (≤ 280)"],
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
    L.push(...planAscii(k, SALLES, piecesDeSalle));
    L.push(...section(k, `${SALLES.length === 4 ? "QUATRE" : SALLES.length} AILES AUTOUR DU HALL`));
    for (const s of SALLES) {
      const ps = piecesDeSalle(s.slug);
      L.push("  " + k[jetonSalle(s.slug)](s.numero) + "  " + k.titre(net(s.nom)) + k.discret(`  ${ps.length} pièces · ${nbStatut(ps, "documente")} documentées · ${nbStatut(ps, "imagine")} imaginées`));
      L.push("      " + k.discret("« " + net(s.accroche) + " »"));
      L.push("      " + k.commande(`curl -sL ${H}/salle/${s.slug}`));
    }
    L.push(...pied(k, ["La frise du temps", `curl -sL ${H}/chronologie`], ["Commencer la visite", `curl -sL ${H}/visite`]));
    return L;
  };

  /* — Chronologie — */
  defs.chronologie = (k) => {
    const L = [...bandeau(k, "CHRONOLOGIE", `${ANNEE_DEBUT} → ${ANNEE_FIN}`), ""];
    const toutes = piecesChronologiques();
    const nd = nbStatut(toutes, "documente");
    const ni = nbStatut(toutes, "imagine");
    couper(`${toutes.length} réussites, de ${ANNEE_DEBUT} à ${ANNEE_FIN} : ${nd} réelles et ${ni} imaginées. Charnière : ${ANNEE_CHARNIERE}, l'année d'aujourd'hui.`, 74).forEach((l) => L.push("  " + l));
    // frise : une colonne par année, les pièces s'empilent
    const x = (a) => 2 + Math.round(((a - ANNEE_DEBUT) * 70) / (ANNEE_FIN - ANNEE_DEBUT));
    const parAnnee = {};
    for (const p of toutes) (parAnnee[p.annee] ??= []).push(p);
    const haut = Math.max(...Object.values(parAnnee).map((l) => l.length));
    const t = new Toile(74, haut + 2);
    for (const [a, ps] of Object.entries(parAnnee)) ps.forEach((p, i) => t.put(haut - 1 - i, x(+a), "●", p.statut === "documente" ? "documente" : "imagine"));
    for (let r = 0; r < haut; r++) t.put(r, x(ANNEE_CHARNIERE), "┃", "accent");
    t.put(haut, 2, rep("─", 71), "discret");
    const pas = 10;
    for (let a = ANNEE_DEBUT; a <= ANNEE_FIN; a += pas) {
      t.put(haut, x(a), a === ANNEE_CHARNIERE ? "╂" : "┴", a === ANNEE_CHARNIERE ? "accent" : "discret");
      t.put(haut + 1, x(a) - 2, String(a), a === ANNEE_CHARNIERE ? "accent" : "discret");
    }
    if ((ANNEE_CHARNIERE - ANNEE_DEBUT) % pas) {
      t.put(haut, x(ANNEE_CHARNIERE), "╂", "accent");
      t.put(haut + 1, x(ANNEE_CHARNIERE) - 2, String(ANNEE_CHARNIERE), "accent");
    }
    L.push("", ...t.rendu(k).map((l) => (l ? "  " + l : "")));
    L.push("  " + k.documente("●") + " histoire documentée   " + k.imagine("●") + " scénario imaginé   " + k.accent("┃") + ` ${ANNEE_CHARNIERE}, aujourd'hui`);
    const ligne = (p) => {
      const salle = premierMot(net(getSalle(p.salle).nom));
      return "  " + k.accent(String(p.annee)) + "  " + k[jetonSalle(p.salle)](droite(salle, 9)) + "  " + droite(net(p.titreCourt), 27) + "  " + k.discret(p.slug);
    };
    const doc = toutes.filter((p) => p.statut === "documente");
    const ima = toutes.filter((p) => p.statut === "imagine");
    L.push(...section(k, "HISTOIRE DOCUMENTÉE", `${doc.length} réussites réelles, ${bornes("documente")}, avec leur source`));
    doc.forEach((p) => L.push(ligne(p)));
    L.push("", "  " + k.accent(`━━━ ${ANNEE_CHARNIERE} ━ aujourd'hui ━ avant : documenté · après : imaginé ` + rep("━", 10)));
    L.push(...section(k, "SCÉNARIO IMAGINÉ", `${ima.length} réussites imaginées, ${bornes("imagine")} : des futurs possibles`));
    ima.forEach((p) => L.push(ligne(p)));
    L.push(...pied(k, ["Ouvrir une pièce", `curl -sL ${H}/piece/{slug}`], ["Filtrer par salle", `curl -sL ${H}/chronologie?salle=${SALLE_EX}`]));
    return L;
  };

  /* — Salle — */
  const ecranSalle = (slug) => (k) => {
    const s = getSalle(slug);
    const i = SALLES.findIndex((x) => x.slug === slug);
    const pieces = piecesDeSalle(slug);
    const L = [...bandeau(k, net(s.titre).toUpperCase(), `salle ${s.numero} sur ${String(SALLES.length).padStart(2, "0")}`), ""];
    const art = EMBLEMES[slug]?.(k) ?? [];
    const tete = [
      k.accent("« " + net(s.accroche) + " »"),
      k.discret("Objet du plan : " + net(s.objetDuPlan).replace(/^./, (x) => x.toLowerCase())),
      "",
      `${pieces.length} pièces : ` + k.documente(`${nbStatut(pieces, "documente")} documentées`) + ", " + k.imagine(`${nbStatut(pieces, "imagine")} imaginées`),
    ];
    L.push(...cote(tete, art, 56).map((l) => (l ? "  " + l : "")));
    L.push(...section(k, `${pieces.length} PIÈCES`, "(ordre chronologique)"));
    let charniere = false;
    for (const p of pieces) {
      if (!charniere && p.annee > ANNEE_CHARNIERE) {
        charniere = true;
        L.push("  " + k.accent(`━━━ ${ANNEE_CHARNIERE} ━ aujourd'hui ` + rep("━", 20)));
      }
      L.push("  " + k.accent(String(p.annee)) + "  " + droite(net(p.titreCourt), 34) + " " + puce(k, p.statut));
      L.push(...cmdLignes(k, `curl -sL ${H}/piece/${p.slug}`, 8));
    }
    const pre = SALLES[i - 1];
    const suiv = SALLES[i + 1];
    L.push(
      ...pied(
        k,
        ...(pre ? [[`salle précédente · ${net(pre.nom)}`, `curl -sL ${H}/salle/${pre.slug}`, "◂"]] : []),
        ...(suiv ? [[`salle suivante · ${net(suiv.nom)}`, `curl -sL ${H}/salle/${suiv.slug}`, "▸"]] : []),
        ["Retour au plan", `curl -sL ${H}/plan`],
      ),
    );
    return L;
  };

  /* — Pièce — */
  const ecranPiece = (slug) => (k) => {
    const p = getPiece(slug);
    const s = getSalle(p.salle);
    const voisins = piecesDeSalle(p.salle);
    const i = voisins.findIndex((x) => x.slug === slug);
    const assoc = getPiece(p.associeA);
    const L = [...bandeau(k, net(s.titre).toUpperCase(), `pièce ${i + 1} sur ${voisins.length}`)];
    const art = artDe(p)?.(k) ?? [];
    const wArt = Math.max(0, ...art.map(larg));
    const largTexte = art.length ? 74 - 2 - wArt : 74;
    const texte = p.resume.flatMap((par, j) => [...(j ? [""] : []), ...couper(par, largTexte)]);
    const debut = k.accent(String(p.annee)) + k.discret(" · " + net(p.lieu));
    const pu = puce(k, p.statut);
    const tete = larg(debut) + 2 + larg(pu) <= 74 ? [droite(debut, 74 - larg(pu)) + pu] : [debut, pu];
    L.push(...cadre(k, [...tete, k.titre(net(p.titre)), "--", ...cote(texte, art, largTexte)], jetonSalle(p.salle)));
    L.push("");
    const champ = (nom, texte, jeton) => couper(texte, 60).forEach((l, j) => L.push("  " + k.discret(droite(j ? "" : nom, 15)) + (jeton ? k[jeton](l) : l)));
    champ("Événement", p.evenement);
    champ("Taille réelle", p.tailleReelle);
    if (p.noteDate) champ("Date", p.noteDate, p.statut === "imagine" ? "imagine" : null);
    for (const [n, src] of [p.source, ...(p.sourcesComplementaires ?? [])].filter(Boolean).entries()) {
      L.push("  " + k.discret(droite(n ? "Voir aussi" : "Source", 15)) + net(src.organisme));
      couper(src.titre, 60).forEach((l) => L.push(" ".repeat(17) + k.discret(l)));
      couperDur(src.url, 60).forEach((l) => L.push(" ".repeat(17) + k.commande(l)));
    }
    L.push("  " + k.discret(droite("Associée à", 15)) + net(assoc.titreCourt) + k.discret(` (${assoc.annee}, ${statutMot(assoc.statut)})`));
    L.push(...cmdLignes(k, `curl -sL ${H}/piece/${assoc.slug}`, 4));
    L.push("", "  " + k.accent("★ ") + k.titre("Garder dans mon carnet"));
    L.push(...cmdLignes(k, `curl -d carnet=${NOM} ${H}/piece/${slug}`, 4));
    L.push("    " + k.discret("(exemple : gardée dans 7 carnets)"));
    const prec = voisins[i - 1];
    const suiv = voisins[i + 1];
    L.push(
      ...pied(
        k,
        ...(prec ? [[`précédente · ${net(prec.titreCourt)} (${prec.annee})`, `curl -sL ${H}/piece/${prec.slug}`, "◂"]] : []),
        ...(suiv ? [[`suivante · ${net(suiv.titreCourt)} (${suiv.annee})`, `curl -sL ${H}/piece/${suiv.slug}`, "▸"]] : []),
        [`Retour à la salle ${net(s.nom)}`, `curl -sL ${H}/salle/${s.slug}`],
      ),
    );
    return L;
  };

  /* — Souvenir de 2046 — */
  const FINAL = { montee: 5, couleur: true, hublots: HUBLOTS.length, etiquettes: true, legende: "la Terre se lève" };
  const enTeteSouvenir = (k) => [
    ...bandeau(k, "SOUVENIR DE 2046", "pôle Sud de la Lune"),
    "",
    "  " + k.titre(net(SOUV.TITRE).toUpperCase()) + "  " + k.imagine("[scénario imaginé]"),
    "  " + k.discret(net(SOUV.LIEU_CARTEL)),
    "",
  ];
  const ecranSouvenir = (k) => {
    const L = [...enTeteSouvenir(k), ...scene(k, SOUV.REPERES, FINAL), ""];
    couper("« " + CITATION.texte + " »", 74).forEach((l) => L.push("  " + k.accent(l)));
    L.push("  " + k.discret("— " + net(CITATION.signature) + " · ") + k.imagine(net(CITATION.mention)));
    L.push(...section(k, net(SOUV.LISTE_TITRE).toUpperCase(), net(SOUV.LISTE_META)));
    const nums = ["①", "②", "③", "④", "⑤"];
    SOUV.REPERES.forEach((r, i) => {
      L.push("  " + k.accent(nums[i]) + " " + k.titre(net(r.court)));
      couper(r.detail, 72).forEach((l) => L.push("    " + l));
      if (i < SOUV.REPERES.length - 1) L.push("    " + k.discret("│"));
    });
    const S = SOUV.SCHEMA;
    L.push(...section(k, "SCHÉMA · " + net(S.titre).toUpperCase()));
    L.push("  " + k.imagine(net(S.mention)));
    couper(S.chapeau, 74).forEach((l) => L.push("  " + k.discret(l)));
    const titres = S.etapes.map((e) => net(e.titre).toUpperCase());
    const fleche = k.discret("──▸");
    L.push("  " + titres.map((x) => k.glace("┌" + rep("─", larg(x) + 2) + "┐")).join("   "));
    L.push("  " + titres.map((x) => k.glace("│ ") + k.titre(x) + k.glace(" │")).join(fleche));
    L.push("  " + titres.map((x) => k.glace("└" + rep("─", larg(x) + 2) + "┘")).join("   "));
    S.etapes.forEach((e, i) => couper(e.lignes.join(" "), 70).forEach((l, j) => L.push("  " + k.accent(j ? "  " : `${i + 1} `) + l)));
    const F = SOUV.FINALE;
    L.push(...section(k, net(F.titre).toUpperCase(), net(F.meta)));
    L.push("  " + k.accent("« " + net(F.question) + " »"));
    couper(F.reponse, 74).forEach((l) => L.push("  " + l));
    L.push(
      ...pied(
        k,
        ["Garder ce souvenir dans mon carnet", `curl -d carnet=${NOM} ${H}/piece/${PIECE_SOUVENIR}`],
        suggestion(souvenir),
        ["Revoir l'animation", `curl -sNL ${H}/souvenir/animation`],
      ),
    );
    return L;
  };
  defs.souvenir = ecranSouvenir;

  /* — Animation : trois trames d'exemple (le flux en compte ~65, une toutes les 120 ms) — */
  const trame = (n, t, quoi, etat) => (k) => [k.discret(`┄┄ TRAME ${n} · t = ${t} · ${quoi} ┄┄`), ...enTeteSouvenir(k), ...scene(k, SOUV.REPERES, etat)];
  defs["animation-1"] = trame(1, "0 s", "le croquis au crayon, la Terre sous l'horizon", {
    montee: 0,
    couleur: false,
    hublots: 0,
    etoiles: 3,
    etiquettes: false,
    legende: net(SOUV.LEGENDE_CROQUIS) + " " + net(SOUV.PHRASE_CROQUIS),
  });
  defs["animation-2"] = trame(32, "3,8 s", "la Terre se lève, les couleurs reviennent", { montee: 2, couleur: true, hublots: 1, etoiles: 6, etiquettes: false, legende: "" });
  defs["animation-3"] = (k) => [
    k.discret("┄┄ TRAME 66 · t = 7,9 s · dernière trame = l'écran fixe /souvenir ┄┄"),
    ...enTeteSouvenir(k),
    ...scene(k, SOUV.REPERES, FINAL),
    "",
    k.discret("   … la suite est identique à GET /souvenir (citation, repères, schéma)."),
  ];

  /* — Visite — */
  const versTerminal = (href) => {
    const u = new URL(href, "http://musee.invalid");
    return u.pathname === "/visite" && u.searchParams.has("etape") ? `/visite/${u.searchParams.get("etape")}` : u.pathname;
  };
  const ecranVisite = (n) => (k) => {
    const e = ETAPES[n - 1];
    const p = getPiece(e.piece);
    const L = [...bandeau(k, "VISITE GUIDÉE", `étape ${n} sur ${ETAPES.length}`), ""];
    const pas = 14;
    let route = "";
    let annees = "";
    ETAPES.forEach((x, i) => {
      const num = i + 1;
      route += num < n ? k.accent("●") : num === n ? k.selection("●") : k.discret("○");
      if (num < ETAPES.length) route += num < n ? k.accent(rep("━", pas - 1)) : k.discret(rep("─", pas - 1));
      const an = String(getPiece(x.piece)?.annee ?? "");
      annees += num === n ? k.selection(an) : k.discret(an);
      if (num < ETAPES.length) annees += " ".repeat(pas - an.length);
    });
    const statut = e.statut === "documente" ? k.documente(`[${net(e.mention).toLowerCase()}]`) : k.imagine(`[${net(e.mention).toLowerCase()}]`);
    L.push("  " + k.titre(net(TITRE_VISITE).toUpperCase()) + k.discret(" · " + net(INTRO_VISITE)), "");
    const gauche = [
      route + "  " + k.discret(`${n}/${ETAPES.length}`),
      annees,
      "",
      k.titre(net(e.nom).toUpperCase()),
      net(e.lieu) + "  " + statut,
      ...couper(e.legende, 56).map((l) => k.discret(l)),
    ];
    const art = artDe(p)?.(k) ?? [];
    L.push(...cote(gauche, art, 56).map((l) => (l ? "  " + l : "")), "");
    for (const phrase of e.recit) couper(phrase, 72).forEach((l, j) => L.push("  " + k.accent(j ? "  " : "▍ ") + l));
    L.push("", ...couper(e.note, 74).map((l) => "  " + (e.statut === "documente" ? k.documente(l) : k.imagine(l))));
    for (const lien of e.liens.filter((x) => x.externe)) {
      const titre = lien.href === p?.source?.url ? " · " + p.source.titre : "";
      couper(lien.label + titre, 74).forEach((l) => L.push("  " + k.discret(l)));
      couperDur(lien.href, 72).forEach((l) => L.push("    " + k.commande(l)));
    }
    const prec = ETAPES[n - 2];
    const suiv = ETAPES[n];
    const internes = e.liens.filter((x) => !x.externe && versTerminal(x.href) !== `/visite/${n + 1}`);
    L.push(
      ...pied(
        k,
        ...(prec ? [[`étape ${n - 1} · ${net(prec.nom)}`, `curl -sL ${H}/visite/${n - 1}`, "◂"]] : []),
        ...(suiv ? [[`étape ${n + 1} · ${net(suiv.nom)}`, `curl -sL ${H}/visite/${n + 1}`, "▸"]] : []),
        ...internes.map((x) => [net(x.label), `curl -sL ${H}${versTerminal(x.href)}`]),
      ),
    );
    return L;
  };
  ETAPES.forEach((_, i) => (defs[`visite-${i + 1}`] = ecranVisite(i + 1)));

  /* — Carnet et interaction (exemple : la base lunaire puis son origine, Chandrayaan-3) — */
  const REFLEXION = "Sans la glace du pôle Sud, pas de base.";
  const dp = doublePage(PIECE_SOUVENIR);
  defs.garder = (k) => {
    const p = souvenir;
    const L = ["", "  " + k.selection(`✓ Gardé dans le carnet « ${NOM} »`)];
    L.push("    " + k.titre(net(p.titre)) + k.discret(` · ${p.annee} · ${net(getSalle(p.salle).titre)}`));
    L.push("", "  " + k.discret(rep("─", LARGEUR - 4)));
    L.push("  " + droite("Votre carnet", 14) + "1 pièce gardée");
    L.push("  " + droite("Cette pièce", 14) + "gardée dans 7 carnets");
    L.push("", "  " + k.discret(droite("Relire", 9)) + k.commande(`curl -sL ${H}/carnet/${NOM}`));
    L.push("  " + k.discret(droite("Le web", 9)) + k.commande(`${H}/carnet/${NOM}`));
    L.push("  " + k.discret("Retirer"), ...cmdLignes(k, `curl -d "carnet=${NOM}&action=retirer" ${H}/piece/${p.slug}`, 4));
    const [lib, cmd] = suggestion(p);
    L.push(...pied(k, [lib, cmd]), "    " + k.discret(net(SOUV.FINALE.suggestionNote)));
    return L;
  };
  defs.carnet = (k) => {
    const gardes = [souvenir, origine];
    const L = [...bandeau(k, `CARNET « ${NOM} »`, `${gardes.length} pièces gardées`), ""];
    gardes.forEach((p, i) => {
      L.push("  " + k.selection("◆") + " " + k.titre(net(p.libelleCarnet)) + "  " + puce(k, p.statut));
      L.push("    " + k.discret(net(getSalle(p.salle).titre) + " · " + net(p.lieu)));
      if (i === 0) L.push("    " + k.accent("« ") + REFLEXION + k.accent(" »") + k.discret("  — votre réflexion"));
      L.push("    " + k.commande(`curl -sL ${H}/piece/${p.slug}`));
    });
    L.push(...section(k, "DOUBLE PAGE COMPLÈTE"));
    L.push("  " + k.documente(`${dp.historique.annee} ${net(dp.historique.titreCourt)}`) + k.discret("  ←→  ") + k.imagine(`${dp.imagine.annee} ${net(dp.imagine.titreCourt)}`));
    L.push("  " + k.discret("une réalisation documentée et le futur qu'elle rend possible"));
    L.push(...pied(k, ["Voir ce carnet sur le web", `${H}/carnet/${NOM}`], ["Garder une autre pièce", `curl -d carnet=${NOM} ${H}/piece/{slug}`]));
    return L;
  };
  defs["garder-deja"] = (k) => [
    "",
    "  " + k.selection(`✓ Déjà dans le carnet « ${NOM} »`) + k.discret("  (rien n'a changé)"),
    "    " + k.titre(net(souvenir.titre)) + k.discret(` · ${souvenir.annee}`),
    "",
    "  " + k.discret("Relire") + "   " + k.commande(`curl -sL ${H}/carnet/${NOM}`),
  ];
  defs.retirer = (k) => [
    "",
    "  " + k.selection(`✓ Retiré du carnet « ${NOM} »`),
    "    " + k.titre(net(souvenir.titre)) + k.discret(` · ${souvenir.annee}`),
    "",
    "  " + k.discret(`Votre carnet : 1 pièce gardée (${net(origine.libelleCarnet)}).`),
    "  " + k.discret("Relire") + "   " + k.commande(`curl -sL ${H}/carnet/${NOM}`),
  ];
  defs["carnet-introuvable"] = (k) => [
    "",
    "  " + k.erreur("✗ 404 · aucun carnet « zoe »") + k.discret("  (il naît à la première pièce gardée)"),
    "",
    "  " + k.discret("Le créer :") + " " + k.commande(`curl -d carnet=zoe ${H}/piece/${PIECE_SOUVENIR}`),
  ];

  /* — Erreurs — */
  const SLUG_FAUX = PIECE_SOUVENIR.replace(/-\d{4}$/, "");
  defs.erreur404 = (k) => [
    "",
    "  " + k.erreur("✗ 404 · pièce introuvable") + ` : « ${SLUG_FAUX} »`,
    "",
    "  " + k.discret("Vouliez-vous dire :"),
    ...cmdLignes(k, `curl -sL ${H}/piece/${PIECE_SOUVENIR}`, 4),
    "",
    "  " + k.discret(`La liste des ${PIECES.length} pièces :`) + " " + k.commande(`curl -sL ${H}/chronologie`),
  ];
  defs.erreur400 = (k) => [
    "",
    "  " + k.erreur("✗ 400 · nom de carnet invalide") + " : « Ada Lovelace! »",
    "",
    "  2 à 24 caractères : minuscules, chiffres et tirets (a-z, 0-9, -).",
    "  " + k.discret("Exemple :") + " " + k.commande(`curl -d carnet=ada-l ${H}/piece/${PIECE_SOUVENIR}`),
  ];
  defs.erreur429 = (k) => ["", "  " + k.erreur("✗ 429 · trop de requêtes"), "  Patientez 12 secondes (en-tête Retry-After) puis relancez la commande."];

  /* — Salles et pièces — */
  for (const s of SALLES) defs[`salle-${s.slug}`] = ecranSalle(s.slug);
  for (const p of piecesChronologiques()) defs[`piece-${p.slug}`] = ecranPiece(p.slug);

  /* — rendu + contrôles (largeur, typographie, honnêteté) — */
  const out = {};
  const problemes = [];
  for (const [nom, f] of Object.entries(defs)) {
    const plain = f(peindre(false));
    const ansi = f(peindre(true));
    if (plain.length !== ansi.length || plain.some((l, i) => l !== sansAnsi(ansi[i]))) problemes.push(`${nom} : la version couleur diffère du texte`);
    plain.forEach((l, i) => {
      const ou = `${nom}:${i + 1}`;
      if (larg(l) > LARGEUR) problemes.push(`${ou} (${larg(l)} col.) ${l}`);
      if (/<\/?[a-z][^>]*>/i.test(l)) problemes.push(`${ou} balise HTML ?`);
      if (l !== l.normalize("NFC")) problemes.push(`${ou} texte non NFC`);
      if (/\p{Emoji_Presentation}|️/u.test(l)) problemes.push(`${ou} émoji`);
      if (/[    ’\u0001\t]/.test(l)) problemes.push(`${ou} espace insécable, apostrophe courbe ou tabulation`);
      if (/\s$/.test(l)) problemes.push(`${ou} espace en fin de ligne`);
    });
    out[nom] = { plain: plain.join("\n"), ansi: ansi.join("\n") };
  }
  for (const p of PIECES) {
    const txt = out[`piece-${p.slug}`]?.plain ?? "";
    if (p.statut === "imagine" && !/scénario imaginé/.test(txt)) problemes.push(`piece-${p.slug} : la mention « scénario imaginé » manque`);
    if (p.statut === "documente" && !(p.source && txt.includes(couperDur(p.source.url, 60)[0]))) problemes.push(`piece-${p.slug} : la source manque`);
  }
  for (const nom of ["souvenir", "visite-4"]) if (!/imaginé/.test(out[nom].plain)) problemes.push(`${nom} : la mention « imaginé » manque`);
  if (problemes.length) throw new Error("Écrans non conformes :\n" + problemes.join("\n"));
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

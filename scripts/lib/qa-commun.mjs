/**
 * Outils communs aux scripts de recette (scripts/e2e-parcours.mjs, scripts/qa-all.mjs).
 *  - chargerDonnees() : les VRAIES données du musée (src/data/*.ts) — Node retire les types, ts-resolve résout
 *    « ./collection » ; si un fichier ne se charge pas (écran en cours de réécriture), repli explicite ;
 *  - norm() : normalisation de texte (typographie française : ’ → ', espaces insécables, casse) ;
 *  - CONTENU_INTERDIT + controleContenuInPage() : récit abandonné (Mauritanie…), photos, pastille posée sur une image ;
 *  - raisonErreurServeur() : cause d'une page 500 de Next (souvent une erreur de compilation d'un écran en cours).
 */
import { register } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Clé du carnet dans localStorage (src/lib/carnet.ts). */
export const CLE_CARNET = "memoires2046:carnet:v1";

/**
 * Décision de l'utilisateur du 3 déc. 2026 : aucun lien avec la Mauritanie. Aucune de ces expressions ne doit rester
 * visible (motifs appliqués au texte normalisé, en minuscules). Ajouter ici toute trace de l'ancien récit.
 */
export const CONTENU_INTERDIT = [
  { terme: "Nouakchott", src: "nouakchott" },
  { terme: "Mauritanie", src: "mauritani" },
  { terme: "gardienne", src: "gardienne" },
  { terme: "salle de lecture", src: "salle de lecture" },
  { terme: "Cheikh", src: "cheikh" },
  { terme: "câble ACE", src: "c[âa]ble (sous-marin )?ace\\b" },
  { terme: "histoire de la clé", src: "(histoire|traces) de la cl[ée]" },
  { terme: "hassaniya", src: "hassaniya" },
  { terme: "melhafa", src: "melhafa" },
];

/** Image matricielle (photo) : extension du chemin. Les favicons ne sont pas des photos. */
export const RASTER_SRC = "\\.(jpe?g|png|webp|avif|gif|bmp|tiff?|heic)$";
export const RASTER_AUTORISES = ["/favicon[^/]*$", "/api-docs/favicon-32x32\\.png$"];

/** Mentions de statut (textes de <StatusChip> et MENTION_RECIT) : jamais en pastille posée sur un visuel. */
export const MENTIONS_SRC = "(scénario|récit) imaginé|histoire documentée";

export const OPTIONS_CONTROLE = { interdits: CONTENU_INTERDIT, raster: RASTER_SRC, autorises: RASTER_AUTORISES, mentions: MENTIONS_SRC };

export const norm = (s) =>
  String(s ?? "")
    .normalize("NFC")
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[    ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Chemin d'une image (décode /_next/image?url=…) ; "" pour data: / blob:. */
export function cheminImage(u, base) {
  try {
    const url = new URL(u, base);
    if (url.protocol === "data:" || url.protocol === "blob:") return "";
    return url.pathname.startsWith("/_next/image") ? decodeURIComponent(url.searchParams.get("url") || "") : url.pathname;
  } catch {
    return "";
  }
}
export function estPhoto(u, base) {
  const p = cheminImage(u, base);
  return !!p && new RegExp(RASTER_SRC, "i").test(p) && !RASTER_AUTORISES.some((s) => new RegExp(s, "i").test(p));
}

/** Résume une page 500 de Next : « Module not found: … @ ./src/…:5:1 ». */
export function raisonErreurServeur(html) {
  const t = String(html || "")
    .replace(/\\u001b\[[0-9;]*m|\u001b\[[0-9;]*m/g, "")
    .replace(/\\n/g, "\n")
    .replace(/\\"/g, '"');
  const cause =
    t.match(/Module not found:[^\n<"]{0,140}/)?.[0] ||
    t.match(/(?:Export [^\n<"]{0,100}doesn't exist[^\n<"]{0,60})/)?.[0] ||
    t.match(/(?:Parsing ecmascript source code failed|Ecmascript file had an error|SyntaxError|TypeError|ReferenceError)[^\n<"]{0,140}/)?.[0] ||
    t.match(/\bError: [^\n<"]{0,140}/)?.[0] ||
    "";
  const fichier = t.match(/\.\/src\/[\w/@[\]().-]+:\d+:\d+/)?.[0] || t.match(/\.\/src\/[\w/@[\]().-]+\.(?:tsx?|css)/)?.[0] || "";
  return [cause.trim(), fichier].filter(Boolean).join(" @ ").slice(0, 240);
}

/* ───────────── Données du musée ───────────── */
let chargement = null;
/** { SALLES, PIECES, getPiece, getSalle, piecesDeSalle, doublePage, PIECE_SOUVENIR, PIECE_ORIGINE, ANNEE_CHARNIERE, story, visite, souvenir, repli[] } */
export function chargerDonnees() {
  return (chargement ??= charger());
}

async function charger() {
  // src/data/*.ts n'est pas déclaré « module » : Node le signale à chaque import (depuis le fil des hooks, qui hérite
  // de l'environnement au moment de register()), sans conséquence ici.
  const avant = process.env.NODE_NO_WARNINGS;
  process.env.NODE_NO_WARNINGS = "1";
  register("./ts-resolve.mjs", import.meta.url);
  if (avant === undefined) delete process.env.NODE_NO_WARNINGS;
  else process.env.NODE_NO_WARNINGS = avant;
  process.removeAllListeners("warning");
  process.on("warning", (w) => {
    if (w?.code !== "MODULE_TYPELESS_PACKAGE_JSON" && w?.name !== "ExperimentalWarning") console.warn(`${w.name}: ${w.message}`);
  });
  const repli = [];
  const imp = async (rel) => {
    try {
      return await import(pathToFileURL(path.join(RACINE, rel)).href);
    } catch (e) {
      repli.push(rel);
      console.warn(`⚠ données : ${rel} ne se charge pas (${String(e.message).split("\n")[0].slice(0, 160)}) → valeurs de repli.`);
      return null;
    }
  };
  const c = (await imp("src/data/collection.ts")) ?? collectionParRegex();
  const story = await imp("src/data/story.ts");
  const visite = await imp("src/data/visite.ts");
  const souvenir = await imp("src/data/souvenir.ts");
  return {
    SALLES: c.SALLES,
    PIECES: c.PIECES,
    getPiece: c.getPiece,
    getSalle: c.getSalle,
    piecesDeSalle: c.piecesDeSalle,
    doublePage: c.doublePage,
    PIECE_SOUVENIR: c.PIECE_SOUVENIR ?? "base-lunaire-2046",
    PIECE_ORIGINE: c.PIECE_ORIGINE ?? "chandrayaan-3-2023",
    ANNEE_CHARNIERE: c.ANNEE_CHARNIERE ?? 2026,
    story,
    visite,
    souvenir,
    repli,
  };
}

/** Repli : lecture minimale de collection.ts par expressions régulières (si l'import TypeScript échoue). */
function collectionParRegex() {
  const src = fs.readFileSync(path.join(RACINE, "src/data/collection.ts"), "utf8");
  const champ = (b, k) => b.match(new RegExp(`\\b${k}:\\s*"([^"]*)"`))?.[1];
  const blocs = src.split(/\{\s*\n\s*slug:/).slice(1).map((b) => "slug:" + b);
  const SALLES = blocs.filter((b) => /\bnumero:/.test(b)).map((b) => ({ slug: champ(b, "slug"), numero: champ(b, "numero"), nom: champ(b, "nom"), titre: champ(b, "titre") }));
  const PIECES = blocs
    .filter((b) => /^slug:\s*"[a-z0-9-]+-\d{4}"/.test(b))
    .map((b) => {
      const url = b.match(/source:\s*\{[^}]*?url:\s*"([^"]+)"/s)?.[1];
      return {
        slug: champ(b, "slug"),
        salle: champ(b, "salle"),
        annee: +(b.match(/\bannee:\s*(\d{4})/)?.[1] || 0),
        titre: champ(b, "titre"),
        titreCourt: champ(b, "titreCourt"),
        statut: champ(b, "statut"),
        associeA: champ(b, "associeA"),
        libelleCarnet: champ(b, "libelleCarnet"),
        source: url ? { url, organisme: b.match(/source:\s*\{[^}]*?organisme:\s*"([^"]+)"/s)?.[1] } : undefined,
      };
    });
  const getPiece = (s) => PIECES.find((p) => p.slug === s);
  const cst = (k) => src.match(new RegExp(`export const ${k}\\s*=\\s*"?([\\w-]+)"?`))?.[1];
  return {
    SALLES,
    PIECES,
    getPiece,
    getSalle: (s) => SALLES.find((x) => x.slug === s),
    piecesDeSalle: (s) => PIECES.filter((p) => p.salle === s).sort((a, b) => a.annee - b.annee),
    doublePage: (s) => {
      const p = getPiece(s);
      const q = p && getPiece(p.associeA);
      return p && q ? (p.statut === "documente" ? { historique: p, imagine: q } : { historique: q, imagine: p }) : undefined;
    },
    PIECE_SOUVENIR: cst("PIECE_SOUVENIR"),
    PIECE_ORIGINE: cst("PIECE_ORIGINE"),
    ANNEE_CHARNIERE: +(cst("ANNEE_CHARNIERE") || 2026),
  };
}

/* ───────────── Contrôle exécuté DANS la page (fonction autonome : aucune variable extérieure) ───────────── */
/**
 * Renvoie { interditsVisibles, interditsAttributs, imgsPhoto, fondsPhoto, pastilles } (listes de chaînes) :
 *  1. termes interdits dans le texte rendu (innerText : y compris .sr-only et le texte pas encore révélé), puis dans
 *     le titre d'onglet, les méta, alt / aria-label / title / placeholder et les <title> des SVG ;
 *  2. photos : <img> (src, srcset, currentSrc, /_next/image), <picture><source>, <video poster>, <image> SVG,
 *     fonds CSS en .jpg / .png / .webp… ;
 *  3. pastille posée sur une image : une .chip ou un court texte de statut (« Scénario imaginé »…) dont le cadre tombe
 *     à ≥ 60 % sur un <img>, <picture>, <video>, <canvas> (hors décor plein écran), un fond photo, ou un <svg> de dessin
 *     (≥ 64 px, confirmé par test de superposition). Une mention posée sur un panneau opaque (cartel) n'est pas une pastille.
 */
export function controleContenuInPage({ interdits, raster, autorises, mentions }) {
  const N = (s) =>
    String(s ?? "")
      .normalize("NFC")
      .replace(/[‘’ʼ]/g, "'")
      .replace(/[    ]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  const rasterRe = new RegExp(raster, "i");
  const autRe = autorises.map((s) => new RegExp(s, "i"));
  const chemin = (u) => {
    try {
      const url = new URL(u, location.href);
      if (url.protocol === "data:" || url.protocol === "blob:") return "";
      return url.pathname.startsWith("/_next/image") ? decodeURIComponent(url.searchParams.get("url") || "") : url.pathname;
    } catch {
      return "";
    }
  };
  const photo = (u) => {
    const p = u ? chemin(u) : "";
    return p && rasterRe.test(p) && !autRe.some((r) => r.test(p)) ? p : "";
  };
  const desc = (e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : ""}`;
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
  };
  const out = { interditsVisibles: [], interditsAttributs: [], imgsPhoto: [], fondsPhoto: [], pastilles: [] };
  const body = document.body;
  if (!body) return out;

  // 1. contenu interdit
  const texte = N(body.innerText);
  for (const { terme, src } of interdits) {
    const m = texte.match(new RegExp(src, "gi"));
    if (!m) continue;
    const i = texte.search(new RegExp(src, "i"));
    out.interditsVisibles.push(`${terme}×${m.length} « …${texte.slice(Math.max(0, i - 35), i + 45)}… »`);
  }
  const champs = [["<title>", document.title]];
  for (const m of document.querySelectorAll("meta[name='description'],meta[property^='og:'],meta[name^='twitter:']"))
    champs.push([`meta ${m.getAttribute("name") || m.getAttribute("property")}`, m.getAttribute("content")]);
  const ATTRS = ["alt", "aria-label", "title", "placeholder", "aria-description", "aria-roledescription", "aria-valuetext"];
  for (const e of body.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(","))) for (const a of ATTRS) if (e.hasAttribute(a)) champs.push([`${desc(e)}[${a}]`, e.getAttribute(a)]);
  for (const e of document.querySelectorAll("svg title, svg desc")) champs.push([`svg ${e.tagName.toLowerCase()}`, e.textContent]);
  for (const { terme, src } of interdits) {
    const re = new RegExp(src, "i");
    const hits = champs.filter(([, v]) => v && re.test(N(v)));
    if (hits.length) out.interditsAttributs.push(`${terme} dans ${hits.length} champ(s), ex. ${hits[0][0]} « ${N(hits[0][1]).slice(0, 80)} »`);
  }

  // 2. photos
  for (const img of document.querySelectorAll("img")) {
    const srcs = [img.currentSrc, img.getAttribute("src"), ...(img.getAttribute("srcset") || "").split(",").map((s) => s.trim().split(/\s+/)[0])];
    const p = srcs.map(photo).find(Boolean);
    if (p) out.imgsPhoto.push(`<img> ${p}`);
  }
  for (const s of document.querySelectorAll("picture source[srcset], video[poster], svg image")) {
    const u = (s.getAttribute("srcset") || "").split(",")[0].trim().split(/\s+/)[0] || s.getAttribute("poster") || s.getAttribute("href") || s.getAttribute("xlink:href");
    const p = photo(u);
    if (p) out.imgsPhoto.push(`<${s.tagName.toLowerCase()}> ${p}`);
  }
  const tous = [...body.querySelectorAll("*")].slice(0, 9000);
  const fonds = [];
  for (const e of tous) {
    const bg = getComputedStyle(e).backgroundImage;
    if (!bg || bg === "none" || !bg.includes("url(")) continue;
    for (const m of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      const p = photo(m[1]);
      if (p) {
        out.fondsPhoto.push(`${desc(e)} ${p}`);
        fonds.push(e);
      }
    }
  }

  // 3. pastille posée sur une image
  const mentionRe = new RegExp(mentions, "i");
  const cands = new Set();
  for (const e of body.querySelectorAll(".chip")) if (visible(e)) cands.add(e);
  for (const e of tous) {
    let own = "";
    for (const n of e.childNodes) if (n.nodeType === 3) own += n.textContent;
    own = N(own);
    if (own && own.length <= 60 && mentionRe.test(own) && visible(e)) cands.add(e);
  }
  const liste = [...cands].filter((e) => ![...cands].some((o) => o !== e && o.contains(e)));
  // partie réellement visible d'un visuel : rognée par les ancêtres en overflow ≠ visible (image agrandie dans un cadre…)
  const rectVisible = (v) => {
    let { left, top, right, bottom } = v.getBoundingClientRect();
    for (let p = v.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
      const q = p.getBoundingClientRect();
      if (cs.overflowX !== "visible") (left = Math.max(left, q.left)), (right = Math.min(right, q.right));
      if (cs.overflowY !== "visible") (top = Math.max(top, q.top)), (bottom = Math.min(bottom, q.bottom));
    }
    return { left, top, right, bottom, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  };
  const aire = innerWidth * innerHeight;
  const visuels = [];
  for (const v of body.querySelectorAll("img, picture, video, canvas, svg")) {
    const tag = v.tagName.toLowerCase();
    if (!visible(v) || (tag === "svg" && v.parentElement?.closest("svg"))) continue;
    const r = rectVisible(v);
    if (r.width < 32 || r.height < 32 || (tag === "svg" && (r.width < 64 || r.height < 64))) continue;
    if ((tag === "canvas" || tag === "svg") && r.width * r.height >= 0.85 * aire) continue; // décor plein écran
    visuels.push([v, r]);
  }
  for (const f of fonds) if (visible(f)) visuels.push([f, rectVisible(f)]);
  const alpha = (c) => {
    let m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return p.length > 3 ? p[3] : 1;
    }
    m = c.match(/^color\([\w-]+ ([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
      return p.length > 3 ? p[3] : 1;
    }
    return 0;
  };
  // un vrai panneau (cartel, carte) : opaque ou dépoli, et nettement plus grand que la pastille elle-même
  const surPanneau = (c, v, aa) => {
    for (let p = c.parentElement; p && p !== body; p = p.parentElement) {
      if (p.contains(v)) return false;
      const cs = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      if ((alpha(cs.backgroundColor) >= 0.85 || (cs.backdropFilter && cs.backdropFilter !== "none")) && r.width * r.height >= 4 * aa) return true;
    }
    return false;
  };
  for (const c of liste) {
    const a = c.getBoundingClientRect();
    const aa = a.width * a.height;
    if (!aa) continue;
    for (const [v, r] of visuels) {
      if (c.contains(v)) continue; // icône de la pastille
      const tag = v.tagName.toLowerCase();
      if (v.contains(c) && tag !== "svg") continue;
      const ix = Math.max(0, Math.min(a.right, r.right) - Math.max(a.left, r.left));
      const iy = Math.max(0, Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top));
      if (ix * iy < 0.6 * aa || surPanneau(c, v, aa)) continue;
      if (tag === "svg" && !v.contains(c)) {
        // dessin : on confirme que le SVG est bien sous la pastille (les décors sans pointeur sont ignorés)
        const cx = a.left + a.width / 2,
          cy = a.top + a.height / 2;
        if (cx < 0 || cy < 0 || cx >= innerWidth || cy >= innerHeight) continue;
        if (!document.elementsFromPoint(cx, cy).some((x) => x === v || v.contains(x))) continue;
      }
      out.pastilles.push(`« ${N(c.textContent).slice(0, 32)} » (${desc(c)}) sur ${desc(v)} ${Math.round(r.width)}×${Math.round(r.height)}`);
      break;
    }
  }
  return out;
}

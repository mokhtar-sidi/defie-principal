#!/usr/bin/env node
/**
 * Audit automatique de toutes les routes × profils (desktop, mobile 390 px, mode léger, réduction des animations).
 * Pour chaque page : statut HTTP (une page 500 de Next est résumée par sa cause, souvent un écran en cours de réécriture),
 * erreurs console / réseau, requêtes hors origine (interdit : aucune ressource réseau externe),
 * débordement horizontal, images cassées ou sans alt, contrôles sans nom accessible, cibles tactiles < 44 px (mobile),
 * h1 / main / lang, canvas non aria-hidden, contraste du texte (calcul approché), usage du vert vif (règle d'or),
 * animations CSS encore actives avec réduction des animations, ordre de tabulation (indicateur de focus visible),
 * et, depuis la décision du 3 déc. 2026 (scripts/lib/qa-commun.mjs) :
 *  - CONTENU INTERDIT : « Nouakchott », « Mauritanie », « gardienne », « salle de lecture », « Cheikh »… dans le texte
 *    visible, puis dans le titre d'onglet, les méta, alt / aria-label / title ;
 *  - AUCUNE PHOTO : <img>/<source>/fond CSS en .jpg/.png/.webp, et toute requête d'image matricielle ;
 *  - AUCUNE PASTILLE de statut (« Scénario imaginé »…) posée sur une image, un dessin ou la 3D (heuristique).
 * Routes par défaut (tirées de src/data) : accueil, plan, chronologie, les 4 salles, 10 fiches (les 4 de la visite +
 * une documentée et une imaginée par autre salle ; --pieces all : les 50), souvenir, visite ?etape=1..4, carnet vide,
 * carnet rempli (/carnet[rempli]), /api-docs (Swagger : contrôles de contenu seulement), page 404.
 * Chaque page est ouverte dans un contexte de navigation vierge (carnet vide, aides de 1re visite).
 *
 * Usage : node scripts/qa-all.mjs [--base http://localhost:3000] [--profiles desk,mob,desk-light,mob-light,desk-rm]
 *                                  [--routes /,/plan,/souvenir] [--pieces all|slug,slug] [--par 2] [--rapide]
 *                                  [--out .shots/qa] [--no-shots]
 *   --rapide : attente courte, sans contraste ni tabulation (utile pour un balayage « contenu » de toutes les fiches).
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";
import { CLE_CARNET, OPTIONS_CONTROLE, chargerDonnees, cheminImage, controleContenuInPage, estPhoto, raisonErreurServeur } from "./lib/qa-commun.mjs";

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > -1 ? process.argv[i + 1] : d;
};
const BASE = arg("base", "http://localhost:3000");
const OUT = path.resolve(arg("out", ".shots/qa"));
const PAR = +arg("par", 2);
const NO_SHOTS = process.argv.includes("--no-shots");
const RAPIDE = process.argv.includes("--rapide");
fs.mkdirSync(OUT, { recursive: true });

const PROFILES = {
  desk: { w: 1440, h: 900, mobile: false, qs: "", rm: false },
  mob: { w: 390, h: 844, mobile: true, qs: "", rm: false },
  "desk-light": { w: 1440, h: 900, mobile: false, qs: "mode=light", rm: false },
  "mob-light": { w: 390, h: 844, mobile: true, qs: "mode=light", rm: false },
  "desk-rm": { w: 1440, h: 900, mobile: false, qs: "", rm: true },
  "mob-rm": { w: 390, h: 844, mobile: true, qs: "", rm: true },
};
const wanted = arg("profiles", "desk,mob,desk-light,mob-light,desk-rm").split(",");

const D = await chargerDonnees();
if (D.repli.length) console.log(`⚠ données de repli pour : ${D.repli.join(", ")}`);
/** Fiches auditées par défaut : les 4 de la visite, puis une documentée et une imaginée par autre salle. */
const PIECES_AUDIT = [
  "curiosity-2012",
  "fusees-reutilisables-2015",
  "chandrayaan-3-2023",
  "base-lunaire-2046", // visite « La route de la Lune » (espace)
  "chatgpt-2022",
  "assistant-ia-2028", // numérique
  "vaccins-arn-2020",
  "remarcher-2041", // santé
  "fusion-2022",
  "centrale-fusion-2035", // énergie
];
const connues = new Set(D.PIECES.map((p) => p.slug));
const piecesArg = arg("pieces", "");
const pieces = (piecesArg === "all" ? [...connues] : piecesArg ? piecesArg.split(",") : PIECES_AUDIT).filter(
  (s) => connues.has(s) || (console.log(`⚠ pièce inconnue de src/data/collection.ts, ignorée : ${s}`), false),
);
/** Routes spéciales : préparation avant chargement, contrôles adaptés. */
const SPECIALES = {
  "/carnet[rempli]": { chemin: "/carnet", carnet: [D.PIECE_ORIGINE, D.PIECE_SOUVENIR] }, // la double page de fin de parcours
  "/api-docs": { chemin: "/api-docs", statique: true }, // Swagger UI (page tierce) : statut, réseau, langue, contenu, photos
  "/page-qui-nexiste-pas": { chemin: "/page-qui-nexiste-pas", attendu404: true },
};
const ROUTES = arg("routes", "")
  ? arg("routes", "").split(",")
  : [
      "/",
      "/plan",
      "/chronologie",
      ...D.SALLES.map((s) => `/salle/${s.slug}`),
      ...pieces.map((s) => `/piece/${s}`),
      "/souvenir",
      ...(D.visite?.ETAPES ?? [1, 2, 3, 4].map((numero) => ({ numero }))).map((e) => `/visite?etape=${e.numero}`),
      "/carnet",
      "/carnet[rempli]",
      "/api-docs",
      "/page-qui-nexiste-pas",
    ];
if (process.argv.includes("--liste")) {
  console.log(`${ROUTES.length} routes × ${wanted.length} profil(s) (${wanted.join(", ")}) :\n  ${ROUTES.join("\n  ")}`);
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LIME = "190, 242, 100"; // --lime-404 : #bef264

/** Exécuté dans la page. */
function auditInPage({ mobile, lime, rapide }) {
  const vis = (e) => {
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && cs.opacity !== "0";
  };
  const desc = (e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`;
  const text = (e) => (e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);
  const accName = (e) => {
    const lb = e.getAttribute("aria-labelledby");
    return (
      e.getAttribute("aria-label") ||
      (lb && lb.split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ")) ||
      e.textContent ||
      e.getAttribute("title") ||
      e.querySelector("img[alt]")?.getAttribute("alt") ||
      e.querySelector("svg title")?.textContent ||
      (e.tagName === "INPUT" || e.tagName === "TEXTAREA" || e.tagName === "SELECT" ? e.labels?.[0]?.textContent || e.getAttribute("placeholder") : "") ||
      ""
    ).replace(/\s+/g, " ").trim();
  };
  const clipped = (e) => {
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return true;
    return false;
  };
  const out = {};

  out.lang = document.documentElement.lang;
  out.h1 = document.querySelectorAll("h1").length;
  out.main = document.querySelectorAll("main").length;
  out.title = document.title;
  out.canvases = [...document.querySelectorAll("canvas")].map((c) => ({ ariaHidden: c.getAttribute("aria-hidden") === "true" || !!c.closest("[aria-hidden='true']"), w: c.width, h: c.height }));

  // débordement horizontal
  out.overflowX = document.documentElement.scrollWidth > innerWidth + 1;
  out.overflowers = out.overflowX
    ? [...document.querySelectorAll("body *")].filter((e) => vis(e) && e.getBoundingClientRect().right > innerWidth + 1 && !clipped(e)).slice(0, 4).map((e) => `${desc(e)} (${Math.round(e.getBoundingClientRect().right)}px) « ${text(e)} »`)
    : [];

  // images
  out.imgsBroken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && vis(i)).map((i) => i.getAttribute("src"));
  out.imgsNoAlt = [...document.images].filter((i) => !i.hasAttribute("alt")).map((i) => i.getAttribute("src"));

  // contrôles sans nom
  const ctrls = [...document.querySelectorAll("a[href],button,[role='button'],[role='tab'],[role='radio'],[role='switch'],input:not([type='hidden']),select,textarea,summary")].filter(vis);
  out.noName = ctrls.filter((e) => !accName(e)).slice(0, 6).map(desc);
  out.ctrlCount = ctrls.length;

  // cibles tactiles (mobile) : hors liens en ligne dans un paragraphe
  if (mobile) {
    const small = ctrls.filter((e) => {
      const cs = getComputedStyle(e);
      if (cs.display === "inline" && e.closest("p,li,span,small,figcaption")) return false;
      const r = e.getBoundingClientRect();
      return r.width < 43.5 || r.height < 43.5;
    });
    out.smallTargets = small.length;
    out.smallExamples = small.slice(0, 6).map((e) => `${desc(e)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)} « ${accName(e).slice(0, 24)} »`);
  }

  // règle d'or : le vert vif hors focus/sélection (état statique)
  const limeHits = [];
  for (const e of document.querySelectorAll("body *")) {
    if (!vis(e) || e.matches(":focus,:focus-visible,:focus-within")) continue;
    const cs = getComputedStyle(e);
    const props = [cs.color, cs.backgroundColor, cs.borderTopColor, cs.borderBottomColor, cs.borderLeftColor, cs.borderRightColor, cs.outlineColor, cs.textDecorationColor, cs.fill, cs.stroke];
    const hasBorder = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) > 0;
    const shadow = cs.boxShadow !== "none" && cs.boxShadow.includes(lime);
    const bad = props.some((p, i) => p && p.includes(lime) && (i !== 2 && i !== 3 && i !== 4 && i !== 5 ? !(i === 6 && cs.outlineStyle === "none") : hasBorder)) || shadow;
    if (bad) {
      const selected = e.matches("[aria-selected='true'],[aria-current],[aria-pressed='true'],[aria-checked='true'],[data-selected='true'],[data-active='true'],.is-selected,.selected,.active") || !!e.closest("[aria-selected='true'],[aria-current],[aria-pressed='true'],[data-selected='true'],[data-active='true']");
      limeHits.push(`${selected ? "(état sélectionné) " : "⚠ "}${desc(e)} « ${text(e)} »`);
    }
  }
  out.limeStatic = limeHits.filter((s) => s.startsWith("⚠")).slice(0, 8);
  out.limeSelected = limeHits.filter((s) => !s.startsWith("⚠")).length;

  // animations actives (utile avec reduced-motion)
  out.runningAnims = document.getAnimations().filter((a) => a.playState === "running" && (a.effect?.getComputedTiming().duration || 0) > 20).length;
  out.infiniteAnims = document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity).map((a) => (a.animationName || a.constructor.name) + " " + (a.effect?.target ? desc(a.effect.target) : "")).slice(0, 5);

  // contraste (approché) ----------------------------------------------------
  if (rapide) {
    out.lowContrast = [];
    out.textChecked = 0;
    return out;
  }
  const toRGBA = (c) => {
    let m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    }
    m = c.match(/^color\(srgb ([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
      return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 };
    }
    return null;
  };
  const over = (top, bot) => {
    const a = top.a + bot.a * (1 - top.a);
    return a === 0 ? { r: 0, g: 0, b: 0, a: 0 } : { r: (top.r * top.a + bot.r * bot.a * (1 - top.a)) / a, g: (top.g * top.a + bot.g * bot.a * (1 - top.a)) / a, b: (top.b * top.a + bot.b * bot.a * (1 - top.a)) / a, a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const lows = new Map();
  let checked = 0;
  for (const e of document.querySelectorAll("body *")) {
    if (checked > 3500) break;
    if (!vis(e) || ["SCRIPT", "STYLE", "CANVAS", "SVG", "PATH"].includes(e.tagName.toUpperCase())) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    const cs = getComputedStyle(e);
    // fond : on remonte jusqu'à un fond opaque ; si image/dégradé/filtre → incertain, on ignore
    const layers = [];
    let uncertain = false;
    for (let p = e; p; p = p.parentElement) {
      const pcs = getComputedStyle(p);
      if (pcs.backgroundImage !== "none" || pcs.backdropFilter !== "none") {
        uncertain = true;
        break;
      }
      const bg = toRGBA(pcs.backgroundColor);
      if (bg && bg.a > 0) {
        layers.push(bg);
        if (bg.a >= 0.999) break;
      }
    }
    if (uncertain) continue;
    // une pile de 3D/canvas ou une image sous le texte rend le calcul faux : on ignore si un canvas/img couvre l'élément
    const r = e.getBoundingClientRect();
    const mx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), my = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    if (r.top > innerHeight || r.bottom < 0) {
      /* hors écran : on garde le calcul CSS */
    } else {
      const under = document.elementsFromPoint(mx, my).find((x) => x.tagName === "CANVAS" || x.tagName === "IMG" || x.tagName === "VIDEO");
      if (under && !e.contains(under)) continue;
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    let fg = toRGBA(cs.color);
    if (!fg) continue;
    fg = over({ ...fg, a: fg.a * (parseFloat(cs.opacity) || 1) }, bg);
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(cs.fontSize);
    const large = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    const need = large ? 3 : 4.5;
    checked++;
    if (ratio < need) {
      const key = `${cs.color}|${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)}|${Math.round(px)}`;
      const cur = lows.get(key) || { n: 0, ratio: +ratio.toFixed(2), need, ex: `${desc(e)} « ${text(e)} »`, px: Math.round(px) };
      cur.n++;
      lows.set(key, cur);
    }
  }
  out.lowContrast = [...lows.values()].sort((a, b) => a.ratio - b.ratio).slice(0, 8);
  out.textChecked = checked;
  return out;
}

/* ── Avant le navigateur : une erreur de compilation (export supprimé, module introuvable) rend TOUTES les routes 500 ── */
const sonder = async (p) => {
  try {
    const r = await fetch(BASE + p, { signal: AbortSignal.timeout(120000), redirect: "manual" });
    return r.status >= 500 ? { p, cause: raisonErreurServeur(await r.text()) || `HTTP ${r.status}` } : null;
  } catch (e) {
    return { p, cause: `injoignable (${e.message})` };
  }
};
const SONDES = ["/", "/plan", "/carnet"];
const sondes = (await Promise.all(SONDES.map(sonder))).filter(Boolean);
if (sondes.length) {
  const globale = sondes.length === SONDES.length;
  console.log(`${globale ? "✗ CAUSE GLOBALE" : "⚠ ERREUR SERVEUR"} (${sondes.map((s) => s.p).join(", ")}) : ${[...new Set(sondes.map((s) => s.cause))].join(" | ")}`);
  if (globale && !process.argv.includes("--force")) {
    console.log("  Toutes les sondes sont en 500 : audit inutile tant que ça ne compile pas (relancer, ou --force).");
    process.exit(2);
  }
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});

const origin = new URL(BASE).origin;
const report = [];

async function audit(route, pname) {
  const P = PROFILES[pname];
  const S = SPECIALES[route] ?? { chemin: route };
  const ctx = await browser.createBrowserContext(); // stockage vierge : carnet vide, aides de 1re visite
  const page = await ctx.newPage();
  await page.setViewport({ width: P.w, height: P.h, deviceScaleFactor: 1, isMobile: P.mobile, hasTouch: P.mobile });
  if (P.rm) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  if (S.carnet) {
    const pieces = S.carnet.filter(Boolean).map((slug, i, a) => ({ slug, ajouteLe: Date.now() - (a.length - i) * 60000 }));
    await page.evaluateOnNewDocument(
      (k, v) => {
        try {
          localStorage.setItem(k, v);
        } catch {}
      },
      CLE_CARNET,
      JSON.stringify({ version: 1, pieces, reflexions: {}, motFinal: "" }),
    );
  }
  const errors = [], external = [], bad = [], rasters = [];
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e.message).slice(0, 140)));
  page.on("console", (m) => {
    if (m.type() === "error" || (m.type() === "warning" && /WebGL|THREE|Warning:|Hydration|hydrat/i.test(m.text()))) errors.push(`${m.type()}: ${m.text().slice(0, 140)}`);
  });
  page.on("request", (r) => {
    const u = r.url();
    if (!u.startsWith("data:") && !u.startsWith("blob:") && !u.startsWith(origin) && !u.startsWith("about:")) external.push(u.slice(0, 100));
    else if (estPhoto(u, origin)) rasters.push(cheminImage(u, origin));
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(origin) && !/hot-update|__nextjs|favicon/.test(r.url())) bad.push(`${r.status()} ${r.url().replace(origin, "")}`);
  });
  const url = BASE + S.chemin + (P.qs ? (S.chemin.includes("?") ? "&" : "?") + P.qs : "");
  const res = { route, profile: pname, status: 0 };
  try {
    const resp = await page.goto(url, { waitUntil: "load", timeout: 120000 });
    res.status = resp?.status() ?? 0;
    if (res.status >= 500) {
      // page d'erreur de Next : on garde la cause (compilation), le reste de l'audit n'aurait pas de sens
      res.erreurServeur = raisonErreurServeur(await resp.text().catch(() => ""));
    } else {
      const light = P.qs.includes("light");
      await sleep(S.statique ? 2500 : RAPIDE ? (light ? 1000 : 2500) : light ? 1500 : 4200);
      if (S.statique) res.lang = await page.evaluate(() => document.documentElement.lang);
      else {
        // parcours de scroll (scrollytelling) pour déclencher les effets
        const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        if (max > 200) {
          for (const f of RAPIDE ? [1, 0] : [0.25, 0.5, 0.75, 1, 0]) {
            await page.evaluate((y) => window.scrollTo(0, y), Math.round(max * f));
            await sleep(RAPIDE ? 400 : 700);
          }
        }
        await sleep(500);
        Object.assign(res, await page.evaluate(auditInPage, { mobile: P.mobile, lime: LIME, rapide: RAPIDE }));
      }
      // contenu interdit, photos, pastille sur image (décision du 3 déc. 2026)
      Object.assign(res, await page.evaluate(controleContenuInPage, OPTIONS_CONTROLE));
      if (!S.statique && !RAPIDE) {
        // tabulation : les 14 premiers arrêts ont-ils un indicateur de focus visible ?
        const noFocus = [];
        await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press("Tab");
          const r = await page.evaluate(() => {
            const e = document.activeElement;
            if (!e || e === document.body) return null;
            const cs = getComputedStyle(e);
            const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow !== "none" && /rgb/.test(cs.boxShadow)) || e.matches(":focus-visible");
            const r = e.getBoundingClientRect();
            return { tag: e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : ""), ring, hasSize: r.width > 0 && r.height > 0, outline: cs.outlineStyle + " " + cs.outlineWidth + " " + cs.outlineColor, shadow: cs.boxShadow.slice(0, 60) };
          });
          if (r && (!r.ring || !r.hasSize)) noFocus.push(`${r.tag} (${!r.hasSize ? "invisible au focus" : "pas d'anneau"})`);
        }
        res.focusProblems = noFocus.slice(0, 5);
      }
      if (!NO_SHOTS) await page.screenshot({ path: path.join(OUT, `${pname}__${route.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "accueil"}.png`) });
    }
  } catch (e) {
    errors.push("AUDIT " + String(e.message).slice(0, 140));
  }
  res.errors = errors.slice(0, 5);
  res.external = [...new Set(external)].slice(0, 4);
  res.bad = [...new Set(bad)].slice(0, 5);
  res.rasters = [...new Set(rasters)].slice(0, 5);
  await ctx.close();
  return res;
}

const jobs = [];
for (const route of ROUTES) for (const p of wanted) jobs.push([route, p]);
let idx = 0;
async function worker() {
  while (idx < jobs.length) {
    const [route, p] = jobs[idx++];
    const r = await audit(route, p);
    report.push(r);
    const S = SPECIALES[route] ?? {};
    const is404 = !!S.attendu404;
    const issues = [];
    if (r.erreurServeur !== undefined) issues.push(`HTTP ${r.status} — ${r.erreurServeur || "erreur serveur"}`);
    else {
      if (is404 ? r.status !== 404 : r.status !== 200) issues.push(`HTTP ${r.status}${is404 ? " (404 attendu)" : ""}`);
      if (r.errors?.length) issues.push(`${r.errors.length} erreur(s) console`);
      if (r.external?.length) issues.push("requête externe");
      if (r.bad?.length) issues.push("ressource 4xx/5xx");
      if (r.lang !== "fr") issues.push("lang≠fr");
      // décision du 3 déc. 2026
      if (r.interditsVisibles?.length) issues.push(`CONTENU INTERDIT (${r.interditsVisibles.map((s) => s.split(" «")[0]).join(", ")})`);
      if (r.interditsAttributs?.length) issues.push(`interdit en titre/méta/attributs (${r.interditsAttributs.map((s) => s.split(" dans ")[0]).join(", ")})`);
      if (r.imgsPhoto?.length || r.fondsPhoto?.length) issues.push("PHOTO (.jpg/.png/.webp)");
      if (r.rasters?.length) issues.push(`${r.rasters.length} image(s) matricielle(s) demandée(s)`);
      if (r.pastilles?.length) issues.push("PASTILLE sur une image");
      if (!S.statique) {
        if (r.overflowX) issues.push("débordement horizontal");
        if (r.imgsBroken?.length) issues.push("image cassée");
        if (r.imgsNoAlt?.length) issues.push("img sans alt");
        if (r.noName?.length) issues.push("contrôle sans nom");
        if (!is404 && r.h1 !== 1) issues.push(`h1×${r.h1}`);
        if (r.main !== 1) issues.push(`main×${r.main}`);
        if (r.canvases?.some((c) => !c.ariaHidden)) issues.push("canvas non aria-hidden");
        if (r.limeStatic?.length) issues.push("vert vif hors sélection/focus");
        if (r.lowContrast?.length) issues.push(`contraste (${r.lowContrast.length})`);
        if (r.smallTargets > 0) issues.push(`${r.smallTargets} cible(s) < 44 px`);
        if (r.focusProblems?.length) issues.push("focus peu visible");
        if (p.endsWith("-rm") && r.infiniteAnims?.length) issues.push("animation infinie malgré reduced-motion");
      }
    }
    r.issues = issues;
    console.log(`${issues.length ? "✗" : "✓"} ${p.padEnd(10)} ${route.padEnd(44)} ${issues.join(" · ")}`);
  }
}
await Promise.all(Array.from({ length: PAR }, worker));
await browser.close();

fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
const bad = report.filter((r) => r.issues.length);
console.log(`\n${report.length - bad.length}/${report.length} pages sans remarque. Détail : ${path.join(OUT, "report.json")}`);
// En tête : les erreurs serveur, regroupées par cause (un export supprimé ou un module introuvable casse souvent tout)
const causes = new Map();
for (const r of report) if (r.erreurServeur !== undefined) causes.set(r.erreurServeur || `HTTP ${r.status}`, [...(causes.get(r.erreurServeur || `HTTP ${r.status}`) ?? []), r.route]);
if (causes.size) {
  console.log("\n✗ ERREURS SERVEUR — écran pas prêt (réécriture en cours, export supprimé…) : relancer ces routes quand elles compilent");
  for (const [c, rs] of causes) console.log(`   ${c}\n      ← ${rs.length} page(s) : ${[...new Set(rs)].slice(0, 10).join(", ")}`);
}
const contenu = report.filter((r) => ["interditsVisibles", "interditsAttributs", "imgsPhoto", "fondsPhoto", "rasters", "pastilles"].some((k) => r[k]?.length));
if (contenu.length) {
  console.log(`\n✗ CONTENU (décision du 3 déc. 2026 : pas de Mauritanie, pas de photo, pas de pastille sur image) — ${contenu.length} page(s)`);
  for (const r of contenu) for (const k of ["interditsVisibles", "interditsAttributs", "imgsPhoto", "fondsPhoto", "rasters", "pastilles"]) if (r[k]?.length) console.log(`   ${r.profile} ${r.route} ${k}: ${r[k].slice(0, 3).join(" | ")}`);
}
for (const r of bad) {
  if (r.erreurServeur !== undefined) continue;
  console.log(`\n— ${r.profile} ${r.route}`);
  for (const k of ["errors", "external", "bad", "overflowers", "imgsBroken", "imgsNoAlt", "noName", "limeStatic", "smallExamples", "focusProblems", "infiniteAnims"]) if (r[k]?.length) console.log(`   ${k}: ${r[k].slice(0, 4).join(" | ")}`);
  if (r.lowContrast?.length) for (const c of r.lowContrast.slice(0, 4)) console.log(`   contraste ${c.ratio}:1 (min ${c.need}) ×${c.n} ${c.px}px ${c.ex}`);
}
process.exit(0);

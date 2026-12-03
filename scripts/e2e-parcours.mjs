#!/usr/bin/env node
/**
 * Test de bout en bout — bureau puis mobile 390 px ; chaque profil part d'un navigateur vierge (carnet vide).
 *  Parcours principal (≈ 3 min) : Accueil → « Suivre la visite guidée » → /visite « La route de la Lune » (4 étapes ;
 *    « Étape suivante / précédente » portent le titre de l'étape voisine ; retour arrière) → « Retrouver le souvenir de
 *    2046 » → /souvenir (« Retrouver le souvenir », 3 repères dont « Glace du cratère » qui ouvre le schéma « De la glace
 *    à l'eau et à l'air », finale « Pourquoi nous sommes restés », « Garder ce souvenir dans mon carnet ») → /carnet
 *    (double page) → rechargement (persistance) → réflexion → retrait d'une pièce.
 *  Parcours libre : /plan → une salle → « Observer la pièce » → fiche (titre, statut, source, carnet) → « Sortir »
 *    (retour à la salle) ; fiche imaginée (base lunaire) → « Comprendre l'origine » → fiche documentée et sa source ;
 *    chronologie (charnière 2026, les 50 pièces, filtre par salle).
 *  Sur chaque écran visité : contenu interdit (Nouakchott, gardienne…), photo (.jpg/.png/.webp), pastille sur une image.
 * Les attentes viennent des DONNÉES (src/data/*.ts) et du bloc ATTENDU ci-dessous (libellés à ajuster ici) ; les éléments
 * sont trouvés par leur texte visible ou leur nom accessible, jamais par une classe interne.
 * Si un lien manque, l'écran suivant est quand même testé par accès direct (signalé « accès direct »).
 * Usage : node scripts/e2e-parcours.mjs [--base http://localhost:3000] [--only desktop|mobile]
 *                                       [--parcours principal|libre] [--shots .shots/e2e] [--attente 20000] [--force]
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";
import { CLE_CARNET, OPTIONS_CONTROLE, chargerDonnees, cheminImage, controleContenuInPage, estPhoto, norm, raisonErreurServeur } from "./lib/qa-commun.mjs";

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > -1 ? process.argv[i + 1] : d;
};
const BASE = arg("base", "http://localhost:3000");
const ONLY = arg("only", "");
const PARCOURS = arg("parcours", ""); // "" = les deux
const SHOTS = path.resolve(arg("shots", ".shots/e2e"));
const ATTENTE = +arg("attente", 20000); // apparition d'un élément (ms)
const NAV = Math.max(60000, ATTENTE); // changement de route : en dev, la route peut compiler à la demande
fs.mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ═══════════════════ Attentes (à ajuster ici si un libellé change) ═══════════════════ */
const D = await chargerDonnees();
const S = D.souvenir ?? {};
const ETAPES_REPLI = [
  { numero: 1, piece: "curiosity-2012", nom: "Des robots en éclaireurs", statut: "documente" },
  { numero: 2, piece: "fusees-reutilisables-2015", nom: "La fusée qui revient", statut: "documente" },
  { numero: 3, piece: "chandrayaan-3-2023", nom: "De la glace au pôle Sud", statut: "documente" },
  { numero: 4, piece: "base-lunaire-2046", nom: "Une base pour rester", statut: "imagine" },
];
const REPERES_REPLI = [
  { court: "Panneaux des crêtes", legende: "Sur les crêtes, les panneaux captent la lumière" },
  { court: "Glace du cratère", legende: "Au fond du cratère, la glace devient de l'eau et de l'air", ouvreSchema: true },
  { court: "Modules habités", legende: "Dans les modules, l'équipage vit et travaille" },
];
const ATTENDU = {
  accueil: {
    titres: [D.story?.TITRE_MUSEE, "Mémoires de 2046"], // l'un des deux
    versVisite: ["Suivre la visite guidée", "Suivre la visite"], // → /visite
    versPlan: ["Explorer le musée"], // → /plan
  },
  visite: {
    titre: D.visite?.TITRE_VISITE ?? "La route de la Lune",
    etapes: D.visite?.ETAPES ?? ETAPES_REPLI, // nom affiché + statut (documente → « Histoire documentée »)
    suivante: "Étape suivante",
    precedente: "Étape précédente",
    versSouvenir: ["Retrouver le souvenir de 2046", "Retrouver le souvenir"], // → /souvenir
  },
  souvenir: {
    titre: S.TITRE ?? "La Terre se lève",
    retrouver: S.BOUTON_RETROUVER ?? "Retrouver le souvenir",
    reperes: S.REPERES ?? REPERES_REPLI, // court + legende ; ouvreSchema → dialogue
    ouvrirSchema: [S.BOUTON_SCHEMA, "schéma"], // si le repère n'ouvre pas le schéma lui-même
    titreSchema: (S.SCHEMA?.titre ?? "De la glace à l'eau et à l'air").split(",")[0],
    versFinale: [S.BOUTON_FINALE, "Pourquoi nous sommes restés"],
    titreFinale: S.FINALE?.titre ?? "Pourquoi nous sommes restés",
    garder: ["Garder ce souvenir dans mon carnet", "Garder dans mon carnet"],
    garde: [S.FINALE?.gardeConfirme, "Dans mon carnet"], // état « gardé » visible
    versCarnet: [S.FINALE?.lienCarnet, "Ouvrir mon carnet", "Mon carnet", "Carnet"],
  },
  mentionsImaginees: ["Scénario imaginé", "Récit imaginé"],
  mentionDocumentee: "Histoire documentée",
  citation: D.story?.CITATION, // si elle est affichée : signature + « Récit imaginé »
  carnet: { reflexion: "La glace du pôle Sud nous a permis de rester.", retirer: "Retirer" },
  libre: {
    salle: "energie",
    observer: ["Observer la pièce"],
    garder: ["Garder dans mon carnet", "Dans mon carnet"],
    sortir: ["Sortir", "Retour à la salle"],
    retourVisite: "Retour à la visite",
    versOrigine: ["Comprendre l'origine", "Voir l'origine"],
  },
  chrono: { charniere: String(D.ANNEE_CHARNIERE), filtre: "sante" },
};

/* ═══════════════════ Avant de lancer le navigateur : le serveur compile-t-il ? ═══════════════════ */
const pret = async (p) => {
  try {
    const r = await fetch(BASE + p, { signal: AbortSignal.timeout(120000), redirect: "manual" });
    return r.status < 500 ? "" : `HTTP ${r.status} sur ${p} — ${raisonErreurServeur(await r.text())}`;
  } catch (e) {
    return `${p} injoignable (${e.message})`;
  }
};
// Une erreur de compilation fait renvoyer 500 à TOUTES les routes (Turbopack) : inutile de lancer le navigateur.
const sondes = ["/", "/plan", "/carnet"];
const pannes = (await Promise.all(sondes.map(pret))).filter(Boolean);
if (pannes.length === sondes.length && !process.argv.includes("--force")) {
  console.log(`✗ Serveur en erreur sur ${sondes.join(", ")} — écran(s) pas prêt(s), rien à tester :\n  ${pannes.join("\n  ")}\n  (relancer quand ça compile, ou --force)`);
  process.exit(2);
}
for (const p of pannes) console.log(`⚠ ${p}`);
if (D.repli.length) console.log(`⚠ attentes de repli pour : ${D.repli.join(", ")}`);

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});

const results = [];
const record = (profile, name, ok, detail = "") => {
  results.push({ profile, name, ok, detail });
  console.log(`${ok ? "✓" : "✗"} [${profile}] ${name}${detail ? " — " + detail : ""}`);
};
/** Problèmes → échec (avec les notes entre parenthèses) ; sinon les notes en détail. */
const bilan = (pb, notes = []) => {
  const n = notes.filter(Boolean);
  if (pb.length) throw new Error([...pb, ...n.map((x) => `(${x})`)].join(" · "));
  return n.join(" · ");
};

const SEL_CTRL = "a,button,[role='button'],[role='tab'],[role='link'],[role='menuitem'],summary";

/**
 * Élément visible dont le texte, l'aria-label ou le title contient l'un des libellés (dans l'ordre de préférence).
 * Préfère un lien vers `href` (obligatoire si `exigeHref`), puis un élément réellement actionnable (opaque, cliquable).
 */
async function trouver(page, libelles, { selector = SEL_CTRL, timeout = ATTENTE, href = "", exigeHref = false } = {}) {
  const textes = [].concat(libelles).filter(Boolean).map(norm);
  const chercher = (sel, textes, href, exige, strict) => {
    const N = (s) =>
      String(s ?? "")
        .normalize("NFC")
        .replace(/[‘’ʼ]/g, "'")
        .replace(/[    ]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
    const ok = (e) => {
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      if (!(r.width > 0 && r.height > 0) || cs.visibility === "hidden" || cs.display === "none") return false;
      if (!strict) return true;
      if (cs.pointerEvents === "none" || e.closest("[inert]")) return false;
      let o = 1;
      for (let p = e; p && o > 0.1; p = p.parentElement) o *= parseFloat(getComputedStyle(p).opacity);
      return o > 0.1;
    };
    const nom = (e) => `${N(e.textContent)} | ${N(e.getAttribute("aria-label"))} | ${N(e.getAttribute("title"))}`;
    const vers = (e) => (e.getAttribute("href") || "").split(/[?#]/)[0];
    const els = [...document.querySelectorAll(sel)].filter(ok);
    const ts = textes.length ? textes : [""];
    for (const avecHref of href ? (exige ? [true] : [true, false]) : [false])
      for (const t of ts) {
        const e = els.find((e) => nom(e).includes(t) && (!avecHref || vers(e).startsWith(href)));
        if (e) return e;
      }
    return null;
  };
  let h = await page.waitForFunction(chercher, { timeout, polling: 300 }, selector, textes, href, exigeHref, true).catch(() => null);
  if (!h) h = await page.evaluateHandle(chercher, selector, textes, href, exigeHref, false).catch(() => null);
  return h?.asElement() ?? null;
}

async function run(profile, { w, h, mobile }) {
  const ctx = await browser.createBrowserContext(); // navigateur vierge : carnet vide, aides de 1re visite
  const page = await ctx.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const errors = [];
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e.message).slice(0, 160)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 160));
  });
  const contenu = { interdits: new Map(), photos: new Map(), pastilles: new Map() };
  page.on("request", (r) => {
    if (estPhoto(r.url(), BASE)) contenu.photos.set(cheminImage(r.url(), BASE), `image matricielle demandée : ${cheminImage(r.url(), BASE)}`);
  });
  const recouverts = [];
  const shot = (n) => page.screenshot({ path: path.join(SHOTS, `${profile}-${n}.png`) }).catch(() => {});
  const ici = () => page.evaluate(() => location.pathname + location.search).catch(() => "?");
  const texte = async () => norm(await page.evaluate(() => document.body?.innerText ?? "").catch(() => ""));
  const erreurNext = () =>
    page
      .evaluate(() => {
        const t = [...document.querySelectorAll("nextjs-portal")].map((p) => p.shadowRoot?.textContent || "").join(" ");
        const m = t.match(/(Build Error|Failed to compile|Module not found)[\s\S]{0,200}/);
        return m ? m[0].replace(/\s+/g, " ") : "";
      })
      .catch(() => "");
  const go = async (p, wait = 3500) => {
    const resp = await page.goto(BASE + p, { waitUntil: "load", timeout: 120000 });
    const st = resp?.status() ?? 0;
    if (st >= 500) throw new Error(`HTTP ${st} sur ${p} — écran pas prêt ? ${raisonErreurServeur(await resp.text().catch(() => ""))}`);
    if (st >= 400) throw new Error(`HTTP ${st} sur ${p}`);
    await sleep(wait);
    const e = await erreurNext();
    if (e) throw new Error(`erreur de compilation affichée sur ${p} : ${e}`);
  };
  /** Si l'écran attendu n'est pas affiché (étape précédente en échec), on y va directement. */
  const assurer = async (ok, url, notes) => {
    const loc = await ici();
    if (ok(loc)) return;
    await go(url);
    notes.push(`accès direct à ${url} (on était sur ${loc})`);
  };
  /** Clic réel si l'élément est bien sous le pointeur ; sinon clic DOM (noté : élément recouvert). */
  const clic = async (el) => {
    await el.evaluate((e) => e.scrollIntoView({ block: "center", inline: "center" }));
    await sleep(300);
    const dessus = await el.evaluate((e) => {
      const r = e.getBoundingClientRect();
      const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!x || e === x || e.contains(x)) return "";
      return `${x.tagName.toLowerCase()}${typeof x.className === "string" && x.className ? "." + x.className.trim().split(/\s+/)[0] : ""}`;
    });
    if (dessus) {
      recouverts.push(`« ${(await el.evaluate((e) => e.textContent)).replace(/\s+/g, " ").trim().slice(0, 40)} » sous ${dessus} (${await ici()})`);
      await el.evaluate((e) => e.click());
      return;
    }
    try {
      await el.click();
    } catch {
      await el.evaluate((e) => e.click());
    }
  };
  const arrivee = (prefixe, ms) => page.waitForFunction((p) => location.pathname.startsWith(p), { timeout: ms }, prefixe).then(() => true, () => false);
  /** Clic puis arrivée sur une route ; un second clic (DOM) si rien ne se passe. */
  const clicNav = async (el, prefixe) => {
    await clic(el);
    let note = "";
    if (!(await arrivee(prefixe, 20000))) {
      await el.evaluate((e) => e.click()).catch(() => {});
      note = "arrivée après un second clic (DOM)";
      if (!(await arrivee(prefixe, NAV))) throw new Error(`le clic ne mène pas à ${prefixe} (reste sur ${await ici()})`);
    }
    await sleep(500);
    const e = await erreurNext();
    if (e) throw new Error(`erreur de compilation affichée sur ${prefixe} : ${e}`);
    return note;
  };
  const noter = async (etat) => {
    const r = await page.evaluate(controleContenuInPage, OPTIONS_CONTROLE).catch(() => null);
    if (!r) return;
    const ou = (await ici()).split("?")[0];
    for (const s of r.interditsVisibles) contenu.interdits.set(`${ou}|${s.split("×")[0]}`, `${ou} : ${s}`);
    for (const s of r.interditsAttributs) contenu.interdits.set(`${ou}|attr|${s.split(" dans ")[0]}`, `${ou} (titre/méta/attributs) : ${s}`);
    for (const s of [...r.imgsPhoto, ...r.fondsPhoto]) contenu.photos.set(s, `${ou} : ${s}`);
    for (const s of r.pastilles) contenu.pastilles.set(`${ou}|${s}`, `${ou} [${etat}] : ${s}`);
  };
  const step = async (name, fn) => {
    try {
      const d = await fn();
      record(profile, name, true, typeof d === "string" ? d : "");
    } catch (e) {
      record(profile, name, false, String(e.message || e).slice(0, 360));
    }
    await noter(name);
  };

  const A = ATTENDU;
  const imaginee = (t) => A.mentionsImaginees.some((m) => t.includes(norm(m)));
  /** Si la citation de 2046 est affichée, elle doit porter « Récit imaginé » (et sa signature, hors visite). */
  const verifCitation = (t, pb, { signature = true } = {}) => {
    const c = A.citation;
    if (!c || !t.includes(norm(c.texte).slice(0, 40))) return false;
    if (signature && !t.includes(norm(c.signature))) pb.push(`citation sans signature (« ${c.signature} »)`);
    if (!t.includes(norm(c.mention ?? "Récit imaginé"))) pb.push(`citation sans « ${c.mention ?? "Récit imaginé"} »`);
    return true;
  };
  const titreVu = (titre) =>
    page.evaluate((t) => {
      const N = (s) => String(s ?? "").normalize("NFC").replace(/[‘’ʼ]/g, "'").replace(/[    ]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
      return [...document.querySelectorAll("h1,h2,h3,h4,[role='heading']")].some((h) => h.getBoundingClientRect().height > 0 && N(h.textContent).includes(t));
    }, norm(titre));
  const lienPresent = (url) => page.evaluate((u) => [...document.querySelectorAll("a[href]")].some((a) => a.getAttribute("href") === u || a.href === u), url);

  /* ─────────────── Parcours principal ─────────────── */
  if (PARCOURS !== "libre") {
    const E = A.visite.etapes;
    const reEtape = (n) => new RegExp(`étape\\s*${n}\\s*(sur|/)\\s*${E.length}`, "i");
    const surEtape = async (n) => reEtape(n).test(await texte());
    const attendreEtape = (n) =>
      page.waitForFunction((src) => new RegExp(src, "i").test(document.body.innerText.replace(/\s+/g, " ")), { timeout: ATTENTE }, reEtape(n).source).then(() => true, () => false);

    await step("Accueil : titre, mention « imaginé », « Suivre la visite guidée » et « Explorer le musée », 3D", async () => {
      const pb = [],
        notes = [];
      await go("/", 6000);
      const t = await texte();
      const titres = A.accueil.titres.filter(Boolean);
      const titre = titres.find((x) => t.includes(norm(x)));
      if (!titre) pb.push(`titre absent (${titres.map((x) => `« ${x} »`).join(" ou ")})`);
      if (!imaginee(t)) pb.push("aucune mention « Récit imaginé » / « Scénario imaginé »");
      if (verifCitation(t, pb)) notes.push("citation signée");
      if (!(await trouver(page, A.accueil.versVisite, { href: "/visite", timeout: 6000 }))) pb.push(`« ${A.accueil.versVisite[0]} » absent`);
      if (!(await trouver(page, A.accueil.versPlan, { href: "/plan", timeout: 3000 }))) pb.push(`« ${A.accueil.versPlan[0]} » absent`);
      const { canvas, poster, overflow } = await page.evaluate(() => ({
        canvas: document.querySelectorAll("canvas").length,
        poster: !!document.querySelector("[data-scene]"),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      }));
      if (!canvas && !poster) pb.push("aucune scène 3D (ni <canvas> ni poster)");
      if (overflow) pb.push("défilement horizontal");
      await shot("01-accueil");
      notes.push(`${canvas} canvas`);
      return bilan(pb, notes);
    });

    await step(`Accueil → « ${A.accueil.versVisite[0]} » ouvre la visite`, async () => {
      const el = await trouver(page, A.accueil.versVisite, { href: "/visite" });
      if (!el) throw new Error(`élément introuvable : « ${A.accueil.versVisite[0]} »`);
      const note = await clicNav(el, "/visite");
      await sleep(3500);
      await shot("02-visite-1");
      return note;
    });

    await step(`Visite « ${A.visite.titre} » : ${E.length} étapes, titres des étapes voisines, retour arrière`, async () => {
      const pb = [],
        notes = [];
      await assurer((l) => l.startsWith("/visite"), "/visite?etape=1", notes);
      let t = await texte();
      if (!t.includes(norm(A.visite.titre))) pb.push(`titre « ${A.visite.titre} » absent`);
      if (!reEtape(1).test(t)) pb.push(`« Étape 1 sur ${E.length} » absent`);
      if (!t.includes(norm(E[0].nom))) pb.push(`étape 1 : « ${E[0].nom} » absent`);
      const mentionDe = (e) => (e.statut === "imagine" ? A.mentionsImaginees : [A.mentionDocumentee]);
      if (!mentionDe(E[0]).some((m) => t.includes(norm(m)))) pb.push(`étape 1 : mention « ${mentionDe(E[0])[0]} » absente`);
      let bloque = false;
      for (let n = 2; n <= E.length && !bloque; n++) {
        const e = E[n - 1];
        const btn = await trouver(page, A.visite.suivante);
        if (!btn) {
          pb.push(`« ${A.visite.suivante} » introuvable à l'étape ${n - 1}`);
          bloque = true;
          break;
        }
        if (!norm(await btn.evaluate((b) => b.textContent)).includes(norm(e.nom))) pb.push(`« ${A.visite.suivante} » sans le titre de l'étape ${n} (« ${e.nom} »)`);
        await clic(btn);
        const ok = await attendreEtape(n);
        await sleep(1500);
        await shot(`03-visite-${n}`);
        if (!ok) {
          pb.push(`étape ${n} non atteinte`);
          bloque = true;
          break;
        }
        t = await texte();
        if (!t.includes(norm(e.nom))) pb.push(`étape ${n} : « ${e.nom} » absent`);
        if (!mentionDe(e).some((m) => t.includes(norm(m)))) pb.push(`étape ${n} : mention « ${mentionDe(e)[0]} » absente`);
        if (n === E.length && verifCitation(t, pb, { signature: false })) notes.push("citation de 2046 avec sa mention");
        if (!(await ici()).includes(`etape=${n}`)) notes.push(`URL sans ?etape=${n}`);
      }
      if (!bloque) {
        const prev = await trouver(page, A.visite.precedente);
        if (!prev) pb.push(`« ${A.visite.precedente} » introuvable`);
        else {
          if (!norm(await prev.evaluate((b) => b.textContent)).includes(norm(E[E.length - 2].nom))) pb.push(`« ${A.visite.precedente} » sans le titre de l'étape ${E.length - 1}`);
          await clic(prev);
          if (!(await attendreEtape(E.length - 1))) pb.push(`retour à l'étape ${E.length - 1} impossible`);
          else {
            const s = await trouver(page, A.visite.suivante);
            if (s) {
              await clic(s);
              await attendreEtape(E.length);
              await sleep(1200);
            }
          }
        }
      }
      return bilan(pb, notes);
    });

    await step(`Visite, dernière étape → « ${A.visite.versSouvenir[0]} » ouvre le souvenir`, async () => {
      const notes = [];
      if (!(await ici()).startsWith("/visite") || !(await surEtape(E.length))) await assurer(() => false, `/visite?etape=${E.length}`, notes);
      const el = await trouver(page, A.visite.versSouvenir, { href: "/souvenir" });
      if (!el) throw new Error(`élément introuvable : « ${A.visite.versSouvenir[0]} »`);
      notes.push(await clicNav(el, "/souvenir"));
      await sleep(3500);
      await shot("04-souvenir-ouverture");
      return bilan([], notes);
    });

    await step(`Souvenir : ouverture « ${A.souvenir.titre} », mention imaginée en texte`, async () => {
      const pb = [],
        notes = [];
      await assurer((l) => l.startsWith("/souvenir"), "/souvenir", notes);
      const t = await texte();
      if (!t.includes(norm(A.souvenir.titre))) pb.push(`titre « ${A.souvenir.titre} » absent`);
      if (!imaginee(t)) pb.push("mention « Scénario imaginé » / « Récit imaginé » absente");
      return bilan(pb, notes);
    });

    await step(`Souvenir : « ${A.souvenir.retrouver} » révèle la base et ses ${A.souvenir.reperes.length} repères`, async () => {
      const pb = [],
        notes = [];
      await assurer((l) => l.startsWith("/souvenir"), "/souvenir", notes);
      const b = await trouver(page, A.souvenir.retrouver, { selector: "button,[role='button']" });
      if (!b) throw new Error(`bouton « ${A.souvenir.retrouver} » introuvable`);
      await clic(b);
      await sleep(3500);
      await shot("05-souvenir-retrouve");
      if (!imaginee(await texte())) pb.push("la mention imaginée doit rester visible");
      for (const r of A.souvenir.reperes)
        if (!(await trouver(page, [r.court, r.legende], { selector: "button,[role='button']", timeout: 5000 }))) pb.push(`repère « ${r.court} » absent`);
      return bilan(pb, notes);
    });

    const schema = () =>
      page.evaluate((titre) => {
        const N = (s) => String(s ?? "").normalize("NFC").replace(/[‘’ʼ]/g, "'").replace(/[    ]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
        const vis = (e) => {
          const r = e.getBoundingClientRect();
          const cs = getComputedStyle(e);
          return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
        };
        const ds = [...document.querySelectorAll("[role='dialog'],[role='alertdialog'],dialog[open]")].filter(vis);
        const d = ds.find((x) => N(x.textContent).includes(titre)) || ds.find((x) => x.getAttribute("aria-modal") === "true" || x.tagName === "DIALOG");
        return d ? N(d.textContent) || "(dialogue vide)" : "";
      }, norm(A.souvenir.titreSchema));
    const repSchema = A.souvenir.reperes.find((r) => r.ouvreSchema);
    await step(`Souvenir : les repères ; « ${repSchema?.court} » ouvre le schéma « ${A.souvenir.titreSchema} » (Échap le ferme)`, async () => {
      const pb = [],
        notes = [];
      await assurer((l) => l.startsWith("/souvenir"), "/souvenir", notes);
      for (const r of A.souvenir.reperes) {
        const el = await trouver(page, [r.court, r.legende], { selector: "button,[role='button']" });
        if (!el) {
          pb.push(`repère introuvable : « ${r.court} »`);
          continue;
        }
        await clic(el);
        await sleep(1000);
        if (r.ouvreSchema) {
          let d = await schema();
          if (!d) {
            const b = await trouver(page, A.souvenir.ouvrirSchema, { selector: "button,[role='button']", timeout: 4000 });
            if (b) {
              await clic(b);
              await sleep(1000);
              d = await schema();
              if (d) notes.push("schéma ouvert par son bouton");
            }
          }
          if (!d) {
            pb.push(`« ${r.court} » n'ouvre pas de schéma (role="dialog")`);
            continue;
          }
          if (!d.includes(norm(A.souvenir.titreSchema))) pb.push(`schéma sans le titre « ${A.souvenir.titreSchema} »`);
          await shot("06-souvenir-schema");
          await noter("schéma ouvert");
          await page.keyboard.press("Escape");
          await sleep(800);
          if (await schema()) pb.push("Échap ne ferme pas le schéma");
        } else {
          const choisi = await page.evaluate(
            (ts) => {
              const N = (s) => String(s ?? "").normalize("NFC").replace(/[‘’ʼ]/g, "'").replace(/[    ]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
              return [...document.querySelectorAll("button,[role='button']")].some(
                (b) =>
                  ts.some((t) => `${N(b.textContent)} ${N(b.getAttribute("aria-label"))}`.includes(t)) &&
                  (b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-expanded") === "true" || b.getAttribute("data-selected") === "true" || b.hasAttribute("aria-current")),
              );
            },
            [norm(r.court), norm(r.legende)],
          );
          if (!choisi) pb.push(`le repère « ${r.court} » n'indique pas sa sélection (aria-pressed)`);
        }
      }
      await shot("06b-souvenir-reperes");
      return bilan(pb, notes);
    });

    await step(`Souvenir : finale « ${A.souvenir.titreFinale} » (citation signée, « Récit imaginé »)`, async () => {
      const pb = [],
        notes = [];
      await assurer((l) => l.startsWith("/souvenir"), "/souvenir", notes);
      const b = await trouver(page, A.souvenir.versFinale, { selector: "button,[role='button'],a" });
      if (!b) throw new Error(`commande « ${A.souvenir.versFinale.filter(Boolean)[0]} » introuvable`);
      await clic(b);
      await sleep(2500);
      await shot("07-souvenir-finale");
      const t = await texte();
      if (!(await titreVu(A.souvenir.titreFinale))) pb.push(`titre « ${A.souvenir.titreFinale} » absent (h1-h4)`);
      if (!verifCitation(t, pb)) notes.push("citation de 2046 non affichée");
      if (!imaginee(t)) pb.push("mention imaginée absente de la finale");
      return bilan(pb, notes);
    });

    await step(`Souvenir : « ${A.souvenir.garder[0]} » (état gardé + enregistrement)`, async () => {
      const pb = [],
        notes = [];
      await assurer((l) => l.startsWith("/souvenir"), "/souvenir", notes);
      const b = await trouver(page, A.souvenir.garder, { selector: "button,[role='button']" });
      if (!b) throw new Error(`bouton « ${A.souvenir.garder[0]} » introuvable`);
      const lib = (await b.evaluate((e) => e.textContent)).replace(/\s+/g, " ").trim();
      if (norm(lib) !== norm(A.souvenir.garder[0])) notes.push(`libellé « ${lib} »`);
      await clic(b);
      const stocke = await page
        .waitForFunction((k, s) => (localStorage.getItem(k) || "").includes(`"${s}"`), { timeout: 6000 }, CLE_CARNET, D.PIECE_SOUVENIR)
        .then(() => true, () => false);
      await sleep(700);
      await shot("08-souvenir-garde");
      if (!stocke) pb.push(`« ${D.PIECE_SOUVENIR} » absent du carnet (localStorage « ${CLE_CARNET} »)`);
      const etat = await page.evaluate(
        (ts) => {
          const N = (s) => String(s ?? "").normalize("NFC").replace(/[‘’ʼ]/g, "'").replace(/[    ]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
          const page = N(document.body.innerText);
          return [...document.querySelectorAll("button,[role='button']")].some((e) => e.getAttribute("aria-pressed") === "true" && N(e.textContent).includes("carnet")) || ts.some((t) => page.includes(t));
        },
        A.souvenir.garde.filter(Boolean).map(norm),
      );
      if (!etat) pb.push("aucun état « gardé » visible (aria-pressed, « Dans mon carnet »)");
      return bilan(pb, notes);
    });

    const dp = D.doublePage(D.PIECE_SOUVENIR);
    await step(`Carnet : double page « ${dp?.historique.libelleCarnet} » ↔ « ${dp?.imagine.libelleCarnet} », persistance après rechargement`, async () => {
      const pb = [],
        notes = [];
      if (!(await ici()).startsWith("/carnet")) {
        const l = (await ici()).startsWith("/souvenir") ? await trouver(page, A.souvenir.versCarnet, { selector: "a", href: "/carnet", exigeHref: true, timeout: 8000 }) : null;
        if (l) notes.push(await clicNav(l, "/carnet"));
        else await assurer(() => false, "/carnet", notes);
      }
      await sleep(2500);
      const garde = await page.evaluate((k, s) => (localStorage.getItem(k) || "").includes(`"${s}"`), CLE_CARNET, D.PIECE_SOUVENIR);
      if (!garde) {
        await page.evaluate((k, s) => localStorage.setItem(k, JSON.stringify({ version: 1, pieces: [{ slug: s, ajouteLe: Date.now() }], reflexions: {}, motFinal: "" })), CLE_CARNET, D.PIECE_SOUVENIR);
        await page.reload({ waitUntil: "load" });
        await sleep(3000);
        notes.push("carnet pré-rempli : « Garder » n'avait rien enregistré");
      }
      let t = await texte();
      for (const l of [dp.imagine.libelleCarnet, dp.historique.libelleCarnet]) if (!t.includes(norm(l))) pb.push(`« ${l} » absent du carnet`);
      await shot("09-carnet");
      await page.reload({ waitUntil: "load" });
      await sleep(3000);
      t = await texte();
      if (!t.includes(norm(dp.imagine.libelleCarnet))) pb.push("le carnet n'a pas survécu à l'actualisation");
      else notes.push("persistant");
      return bilan(pb, notes);
    });

    await step("Carnet : réflexion enregistrée puis retrouvée après rechargement", async () => {
      const ta = await trouver(page, [], { selector: "textarea", timeout: 8000 });
      if (!ta) throw new Error("aucune zone de réflexion (textarea)");
      await clic(ta);
      await page.keyboard.type(A.carnet.reflexion);
      await sleep(1200);
      await page.reload({ waitUntil: "load" });
      await sleep(3000);
      const { valeurs, stock } = await page.evaluate((k) => ({ valeurs: [...document.querySelectorAll("textarea")].map((t) => t.value).join("|"), stock: localStorage.getItem(k) || "" }), CLE_CARNET);
      if (!valeurs.includes(A.carnet.reflexion)) throw new Error(stock.includes(A.carnet.reflexion) ? "réflexion enregistrée mais pas réaffichée" : "réflexion perdue au rechargement");
    });

    await step("Carnet : retirer une pièce", async () => {
      const b = await trouver(page, A.carnet.retirer, { selector: "button,[role='button']", timeout: 8000 });
      if (!b) throw new Error(`bouton « ${A.carnet.retirer} » introuvable`);
      const nom = (await b.evaluate((e) => e.getAttribute("aria-label") || e.textContent)).replace(/\s+/g, " ").trim();
      const compte = (k) => {
        try {
          return JSON.parse(localStorage.getItem(k) || "{}").pieces?.length ?? 0;
        } catch {
          return 0;
        }
      };
      const avant = await page.evaluate(compte, CLE_CARNET);
      await clic(b);
      const ok = await page
        .waitForFunction((k, n) => (JSON.parse(localStorage.getItem(k) || "{}").pieces?.length ?? 0) < n, { timeout: 8000 }, CLE_CARNET, avant)
        .then(() => true, () => false);
      await sleep(600);
      await shot("10-carnet-apres-retrait");
      if (!ok) throw new Error(`« ${nom} » : retrait non enregistré (${avant} pièce(s) avant)`);
      return `« ${nom} »`;
    });
  }

  /* ─────────────── Parcours libre ─────────────── */
  if (PARCOURS !== "principal") {
    const salle = D.getSalle(A.libre.salle) ?? D.SALLES[0];
    const entrerSalle = async () => {
      const cible = `/salle/${salle.slug}`;
      const viaLien = async (ms) => {
        const l = await trouver(page, [], { selector: "a[href]", href: cible, exigeHref: true, timeout: ms });
        if (!l) return false;
        await clic(l);
        return arrivee(cible, NAV);
      };
      if (await viaLien(5000)) return "lien vers la salle";
      // accordéon « Par salle » ou étiquette 3D au nom de la salle (vol de caméra), puis le lien qu'il révèle
      const b = await trouver(page, [salle.titre, salle.nom], { selector: "button,[role='button'],[role='tab'],summary", timeout: 4000 });
      if (b) {
        await clic(b);
        if (await arrivee(cible, 10000)) return "commande au nom de la salle (vol de caméra)";
        if (await viaLien(4000)) return "accordéon puis lien";
      }
      // téléphone : panneau replié
      for (const p of (await page.$$("button[aria-expanded='false']")).slice(0, 4)) {
        const ok = await p.evaluate((e) => !e.closest("header") && e.getBoundingClientRect().height > 0);
        if (!ok) continue;
        await clic(p);
        await sleep(600);
        if (await viaLien(3000)) return "panneau déplié puis lien";
      }
      throw new Error(`aucun accès à ${cible} depuis le plan (lien, accordéon ou étiquette)`);
    };
    const verifierFiche = async (p, pb) => {
      const h1 = norm(await page.evaluate(() => [...document.querySelectorAll("h1")].map((h) => h.textContent).join(" | ")));
      if (!h1.includes(norm(p.titre)) && !h1.includes(norm(p.titreCourt))) pb.push(`h1 sans le titre « ${p.titre} »`);
      const t = await texte();
      if (p.statut === "imagine") {
        if (!imaginee(t)) pb.push("« Scénario imaginé » absent");
      } else {
        if (!t.includes(norm(A.mentionDocumentee))) pb.push(`« ${A.mentionDocumentee} » absent`);
        if (p.source?.url && !(await lienPresent(p.source.url))) pb.push(`lien vers la source (${p.source.organisme}) absent`);
      }
      if (!(await trouver(page, A.libre.garder, { selector: "button,[role='button']", timeout: 4000 }))) pb.push(`« ${A.libre.garder[0]} » absent`);
    };

    await step(`Parcours libre : plan → salle « ${salle.nom} » (toutes ses pièces)`, async () => {
      const pb = [],
        notes = [];
      await go("/plan", 6000);
      const aide = await trouver(page, ["Fermer l'aide"], { selector: "button", timeout: 2500 });
      if (aide) {
        await clic(aide);
        notes.push("aide de 1re visite fermée");
      }
      await shot("11-plan");
      notes.push(await entrerSalle());
      await sleep(5000);
      await shot(`12-salle-${salle.slug}`);
      const t = await texte();
      if (!t.includes(norm(salle.nom))) pb.push(`nom « ${salle.nom} » absent`);
      const ps = D.piecesDeSalle(salle.slug);
      const manquent = ps.filter((p) => !t.includes(norm(p.titreCourt)) && !t.includes(norm(p.titre)));
      if (manquent.length) pb.push(`${manquent.length}/${ps.length} pièces de la salle absentes (ex. « ${manquent[0].titreCourt} »)`);
      return bilan(pb, notes);
    });

    await step(`Salle « ${salle.nom} » → « ${A.libre.observer[0]} » → fiche (titre, statut, source, carnet)`, async () => {
      const pb = [],
        notes = [];
      await assurer((l) => l.startsWith(`/salle/${salle.slug}`), `/salle/${salle.slug}`, notes);
      const el = await trouver(page, A.libre.observer, { href: "/piece/" });
      if (!el) throw new Error(`« ${A.libre.observer[0]} » introuvable`);
      notes.push(await clicNav(el, "/piece/"));
      await sleep(4000);
      await shot("13-fiche");
      const loc = await ici();
      const p = D.getPiece(loc.split("?")[0].split("/")[2]);
      if (!p) throw new Error(`fiche d'une pièce inconnue des données : ${loc}`);
      notes.unshift(p.slug);
      if (p.salle !== salle.slug) pb.push(`pièce d'une autre salle (${p.salle})`);
      if (!loc.includes("from=salle")) notes.push("sans ?from=salle");
      await verifierFiche(p, pb);
      return bilan(pb, notes);
    });

    await step(`Fiche → « ${A.libre.sortir[0]} » revient à la salle « ${salle.nom} »`, async () => {
      if (!(await ici()).startsWith("/piece/")) throw new Error("pas de fiche ouverte (étape précédente en échec)");
      const el = await trouver(page, A.libre.sortir, { selector: "a", href: `/salle/${salle.slug}` });
      if (!el) throw new Error(`lien « ${A.libre.sortir[0]} » introuvable`);
      const href = await el.evaluate((e) => e.getAttribute("href") || "");
      if (!href.startsWith(`/salle/${salle.slug}`)) throw new Error(`« ${A.libre.sortir[0]} » mène à ${href}, pas à la salle d'origine`);
      return clicNav(el, `/salle/${salle.slug}`);
    });

    const souv = D.getPiece(D.PIECE_SOUVENIR);
    const orig = D.getPiece(souv?.associeA);
    await step(`Fiche imaginée « ${souv?.titreCourt} » (from=visite) → « ${A.libre.versOrigine[0]} » → « ${orig?.titreCourt} » et sa source`, async () => {
      const pb = [],
        notes = [];
      await go(`/piece/${souv.slug}?from=visite`, 6000);
      await shot("14-fiche-imaginee");
      await verifierFiche(souv, pb);
      if (!(await texte()).includes(norm(A.libre.retourVisite))) pb.push(`« ${A.libre.retourVisite} » absent (from=visite)`);
      const el = await trouver(page, A.libre.versOrigine, { href: `/piece/${orig.slug}` });
      if (!el) pb.push(`lien « ${A.libre.versOrigine[0]} » absent`);
      else {
        notes.push(await clicNav(el, `/piece/${orig.slug}`).catch((e) => (pb.push(e.message), "")));
        if ((await ici()).startsWith(`/piece/${orig.slug}`)) {
          await sleep(3500);
          await shot("15-fiche-origine");
          await verifierFiche(orig, pb);
          if (orig.source?.organisme && !(await texte()).includes(norm(orig.source.organisme))) pb.push(`source « ${orig.source.organisme} » non nommée`);
        }
      }
      return bilan(pb, notes);
    });

    const salleF = D.getSalle(A.chrono.filtre) ?? D.SALLES[0];
    await step(`Chronologie : charnière ${A.chrono.charniere}, les ${D.PIECES.length} pièces, filtre « ${salleF.nom} »`, async () => {
      const pb = [],
        notes = [];
      await go("/chronologie", 5000);
      await shot("16-chronologie");
      const compter = async () => {
        const t = await texte();
        const vus = D.PIECES.filter((p) => t.includes(norm(p.titreCourt)) || t.includes(norm(p.titre)));
        return { total: vus.length, dans: vus.filter((p) => p.salle === salleF.slug).length, hors: vus.filter((p) => p.salle !== salleF.slug).length };
      };
      if (!(await texte()).includes(A.chrono.charniere)) pb.push(`charnière ${A.chrono.charniere} absente`);
      const avant = await compter();
      if (avant.total < D.PIECES.length) pb.push(`${avant.total}/${D.PIECES.length} pièces présentes dans la page`);
      const b = await trouver(page, [salleF.nom, salleF.nom.split(" ")[0]], {
        selector: "button,[role='tab'],[role='radio'],[role='checkbox'],[role='option'],label,a[aria-pressed],a[aria-current]",
        timeout: 6000,
      });
      if (!b) pb.push(`filtre « ${salleF.nom} » introuvable`);
      else {
        await clic(b);
        await sleep(1800);
        await shot("17-chronologie-filtre");
        const apres = await compter();
        if (!(apres.hors < avant.hors)) pb.push(`le filtre ne masque aucune pièce des autres salles (${avant.hors} → ${apres.hors})`);
        if (apres.dans === 0) pb.push("le filtre masque aussi les pièces de la salle choisie");
        notes.push(`${avant.total} → ${apres.total} pièces affichées`);
      }
      return bilan(pb, notes);
    });
  }

  const liste = (m) => [...m.values()].slice(0, 5).join(" | ") + (m.size > 5 ? ` | … (${m.size})` : "");
  record(profile, "Contenu interdit absent (Nouakchott, Mauritanie, gardienne, salle de lecture, Cheikh…)", contenu.interdits.size === 0, liste(contenu.interdits));
  record(profile, "Aucune photo (<img>, fond ou requête .jpg/.png/.webp)", contenu.photos.size === 0, liste(contenu.photos));
  record(profile, "Aucune pastille de statut posée sur une image", contenu.pastilles.size === 0, liste(contenu.pastilles));
  record(profile, "Erreurs JavaScript pendant le parcours", errors.length === 0, errors.slice(0, 3).join(" | "));
  if (recouverts.length) console.log(`  ⚠ [${profile}] clic DOM de secours (élément recouvert à l'écran) : ${[...new Set(recouverts)].slice(0, 4).join(" | ")}`);
  await ctx.close();
}

if (ONLY !== "mobile") await run("desktop", { w: 1440, h: 900, mobile: false });
if (ONLY !== "desktop") await run("mobile", { w: 390, h: 844, mobile: true });
await browser.close();

const fails = results.filter((r) => !r.ok);
console.log(`\n${results.length - fails.length}/${results.length} vérifications passées. Captures : ${SHOTS}`);
process.exit(fails.length ? 1 : 0);

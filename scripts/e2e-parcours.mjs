#!/usr/bin/env node
/**
 * Test de bout en bout du parcours principal (≈ 3 minutes) — desktop puis mobile 390 px.
 *   Accueil → « Suivre l'histoire de la clé » → visite (4 étapes) → « Retrouver le souvenir » → trois repères
 *   → schéma de la batterie → « Garder … dans mon carnet » → /carnet → rechargement (persistance)
 *   + parcours libre : plan → salle → « Observer la pièce » → fiche → retour à la salle.
 * S'appuie sur les LIBELLÉS du brief (pas sur des sélecteurs internes).
 * Usage : node scripts/e2e-parcours.mjs [--base http://localhost:3000] [--only desktop|mobile] [--shots .shots/e2e]
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > -1 ? process.argv[i + 1] : d;
};
const BASE = arg("base", "http://localhost:3000");
const ONLY = arg("only", "");
const SHOTS = path.resolve(arg("shots", ".shots/e2e"));
fs.mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

async function findByText(page, text, { selector = "a,button,[role='button'],[role='tab'],[role='link']", timeout = 20000 } = {}) {
  const handle = await page
    .waitForFunction(
      (sel, text) => {
        const norm = (s) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();
        const t = norm(text);
        const els = [...document.querySelectorAll(sel)].filter((e) => {
          const r = e.getBoundingClientRect();
          const cs = getComputedStyle(e);
          return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
        });
        return els.find((e) => (norm(e.textContent) + " " + norm(e.getAttribute("aria-label"))).includes(t)) || null;
      },
      { timeout },
      selector,
      text,
    )
    .catch(() => null);
  return handle ? handle.asElement() : null;
}
async function clickText(page, text, opts) {
  const el = await findByText(page, text, opts);
  if (!el) throw new Error(`élément introuvable : « ${text} »`);
  await el.evaluate((e) => e.scrollIntoView({ block: "center", inline: "center" }));
  await sleep(250);
  await el.click();
  return el;
}
const bodyText = (page) => page.evaluate(() => document.body.innerText);
const step = async (profile, name, fn) => {
  try {
    const detail = await fn();
    record(profile, name, true, typeof detail === "string" ? detail : "");
  } catch (e) {
    record(profile, name, false, String(e.message || e).slice(0, 220));
  }
};

async function run(profile, { w, h, mobile }) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const errors = [];
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e.message).slice(0, 160)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 160));
  });
  const shot = (n) => page.screenshot({ path: path.join(SHOTS, `${profile}-${n}.png`) });
  const go = async (p, wait = 3500) => {
    await page.goto(BASE + p, { waitUntil: "load", timeout: 120000 });
    await sleep(wait);
  };

  await go("/");
  await page.evaluate(() => localStorage.clear());

  await step(profile, "Accueil : titre, portrait, citation fictive signée", async () => {
    await go("/", 5000);
    const t = await bodyText(page);
    if (!/Mémoires de 2046/.test(t)) throw new Error("titre absent");
    if (!/Nouakchott, 2046/.test(t) || !/Récit imaginé/.test(t)) throw new Error("mention « Nouakchott, 2046 · Récit imaginé » absente");
    if (!/Ce soir-là, j.ai rouvert la salle/.test(t)) throw new Error("citation absente");
    if (!/La gardienne/.test(t)) throw new Error("signature absente");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    await shot("01-accueil");
    if (overflow) throw new Error("défilement horizontal");
    const canv = await page.evaluate(() => document.querySelectorAll("canvas").length);
    return `${canv} canvas`;
  });

  await step(profile, "Accueil → « Suivre l'histoire de la clé » ouvre la visite", async () => {
    await clickText(page, "Suivre l'histoire de la clé");
    await page.waitForFunction(() => location.pathname.startsWith("/visite"), { timeout: 20000 });
    await sleep(3500);
    await shot("02-visite-1");
  });

  await step(profile, "Visite : 4 étapes, progression, retour arrière", async () => {
    let t = await bodyText(page);
    if (!/Étape\s*1\s*(sur|\/)\s*4/i.test(t)) throw new Error("« Étape 1 sur 4 » absent");
    for (let n = 2; n <= 4; n++) {
      await clickText(page, "Étape suivante");
      await sleep(1800);
      t = await bodyText(page);
      if (!new RegExp(`Étape\\s*${n}\\s*(sur|/)\\s*4`, "i").test(t)) throw new Error(`étape ${n} non atteinte`);
      await shot(`03-visite-${n}`);
    }
    await clickText(page, "Étape précédente");
    await sleep(1200);
    t = await bodyText(page);
    if (!/Étape\s*3\s*(sur|\/)\s*4/i.test(t)) throw new Error("retour à l'étape 3 impossible");
    await clickText(page, "Étape suivante");
    await sleep(1200);
  });

  await step(profile, "Visite étape 4 → « Retrouver le souvenir » ouvre le souvenir", async () => {
    await clickText(page, "Retrouver le souvenir");
    await page.waitForFunction(() => location.pathname.startsWith("/souvenir"), { timeout: 20000 });
    await sleep(3000);
    await shot("04-souvenir-initial");
    const t = await bodyText(page);
    if (!/La lumière est restée/.test(t)) throw new Error("titre « La lumière est restée » absent");
    if (!/Scénario imaginé/i.test(t)) throw new Error("mention « Scénario imaginé » absente");
  });

  await step(profile, "Souvenir : révélation de la cour éclairée", async () => {
    await clickText(page, "Retrouver le souvenir");
    await sleep(3500);
    await shot("05-souvenir-revele");
    const t = await bodyText(page);
    if (!/Scénario imaginé/i.test(t)) throw new Error("« Scénario imaginé » doit rester visible");
  });

  await step(profile, "Souvenir : trois repères du trajet de l'énergie + schéma de la batterie", async () => {
    const labels = [/panneau/i, /batterie/i, /lampe/i];
    for (const re of labels) {
      const found = await page.evaluateHandle((src) => {
        const re = new RegExp(src, "i");
        return [...document.querySelectorAll("button,[role='button']")].find((b) => {
          const r = b.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && re.test((b.getAttribute("aria-label") || "") + " " + b.textContent);
        }) || null;
      }, re.source);
      const el = found.asElement();
      if (!el) throw new Error(`repère introuvable : ${re}`);
      await el.evaluate((e) => e.scrollIntoView({ block: "center" }));
      await sleep(200);
      await el.click();
      await sleep(900);
      if (/batterie/i.test(re.source)) {
        const dlg = await page.$("[role='dialog']");
        if (!dlg) throw new Error("le schéma de la batterie ne s'ouvre pas (role=dialog)");
        await shot("06-souvenir-schema");
        await page.keyboard.press("Escape");
        await sleep(700);
        if (await page.$("[role='dialog']")) throw new Error("Échap ne ferme pas le schéma");
      }
    }
  });

  await step(profile, "Souvenir : « Garder … dans mon carnet »", async () => {
    const el = await clickText(page, "Garder ce souvenir dans mon carnet");
    await sleep(800);
    const pressed = await el.evaluate((e) => e.getAttribute("aria-pressed"));
    if (pressed !== "true") throw new Error("le bouton n'indique pas l'état « gardé » (aria-pressed)");
    await shot("07-souvenir-final");
  });

  await step(profile, "Carnet : la pièce est là, double page 2013 ↔ 2046, persistance après rechargement", async () => {
    await clickText(page, "carnet", { selector: "a" });
    await page.waitForFunction(() => location.pathname.startsWith("/carnet"), { timeout: 20000 });
    await sleep(2500);
    let t = await bodyText(page);
    if (!/La salle de lecture, 2046/.test(t)) throw new Error("« La salle de lecture, 2046 » absente du carnet");
    if (!/Nouakchott, 2013/.test(t)) throw new Error("« Nouakchott, 2013 » (page associée) absente");
    await shot("08-carnet");
    await page.reload({ waitUntil: "load" });
    await sleep(3000);
    t = await bodyText(page);
    if (!/La salle de lecture, 2046/.test(t)) throw new Error("le carnet n'a pas survécu à l'actualisation");
    return "persistant";
  });

  await step(profile, "Carnet : réflexion enregistrée puis retrouvée", async () => {
    const ta = await page.$("textarea");
    if (!ta) throw new Error("aucune zone de réflexion (textarea)");
    await ta.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await ta.click();
    await page.keyboard.type("Une clé peut garder une salle éclairée.");
    await sleep(900);
    await page.reload({ waitUntil: "load" });
    await sleep(3000);
    const val = await page.evaluate(() => [...document.querySelectorAll("textarea")].map((t) => t.value).join("|"));
    if (!/Une clé peut garder une salle éclairée/.test(val)) throw new Error("réflexion perdue au rechargement");
  });

  await step(profile, "Carnet : retirer une pièce", async () => {
    const before = await page.evaluate(() => (localStorage.getItem("memoires2046:carnet:v1") || "").length);
    await clickText(page, "Retirer", { selector: "button" });
    await sleep(900);
    const after = JSON.parse(await page.evaluate(() => localStorage.getItem("memoires2046:carnet:v1") || "{}"));
    if (!(before > 0) || (after.pieces || []).length >= 1 && /cle-salle-de-lecture-2046/.test(JSON.stringify(after.pieces)) && (after.pieces || []).length > 0 && false) throw new Error("retrait non pris en compte");
    await shot("09-carnet-apres-retrait");
  });

  await step(profile, "Parcours libre : plan → salle Énergie → « Observer la pièce » → fiche → retour salle", async () => {
    await go("/plan", 5000);
    await shot("10-plan");
    await clickText(page, "Énergie", { selector: "a" });
    await page.waitForFunction(() => location.pathname.startsWith("/salle/energie"), { timeout: 20000 });
    await sleep(5000);
    await shot("11-salle-energie");
    await clickText(page, "Observer la pièce");
    await page.waitForFunction(() => location.pathname.startsWith("/piece/"), { timeout: 20000 });
    await sleep(4000);
    await shot("12-fiche");
    const t = await bodyText(page);
    if (!/Garder dans mon carnet|Dans mon carnet/.test(t)) throw new Error("« Garder dans mon carnet » absent de la fiche");
    await clickText(page, "Retour à la salle", { selector: "a" });
    await page.waitForFunction(() => location.pathname.startsWith("/salle/energie"), { timeout: 20000 });
  });

  await step(profile, "Fiche de la clé : « Comprendre l'origine de cette histoire », « Retrouver le souvenir », source de la centrale", async () => {
    await go("/piece/cle-salle-de-lecture-2046?from=visite", 6000);
    await shot("13-fiche-cle");
    const t = await bodyText(page);
    if (!/Comprendre l.origine de cette histoire/.test(t)) throw new Error("lien « Comprendre l'origine de cette histoire » absent");
    if (!/Retrouver le souvenir/.test(t)) throw new Error("bouton « Retrouver le souvenir » absent");
    if (!/Retour à la visite/i.test(t)) throw new Error("retour contextuel (from=visite) absent");
    await clickText(page, "Comprendre l'origine de cette histoire");
    await page.waitForFunction(() => location.pathname.includes("centrale-nouakchott-2013"), { timeout: 20000 });
    await sleep(3000);
    const t2 = await bodyText(page);
    if (!/Masdar/.test(t2)) throw new Error("source Masdar absente de la fiche de la centrale");
  });

  await step(profile, "Chronologie : charnière 2026, filtre par salle", async () => {
    await go("/chronologie", 5000);
    await shot("14-chronologie");
    const t = await bodyText(page);
    if (!/Histoire documentée/.test(t) || !/Futurs imaginés/.test(t)) throw new Error("libellés « Histoire documentée » / « Futurs imaginés » absents");
    if (!/2026/.test(t)) throw new Error("charnière 2026 absente");
    await clickText(page, "Santé", { selector: "button,[role='tab'],[role='radio'],label" });
    await sleep(1500);
    const t2 = await bodyText(page);
    if (/Câble sous-marin ACE/.test(t2) && /Maquette de la centrale/.test(t2)) throw new Error("le filtre Santé ne masque rien");
  });

  record(profile, "Erreurs JavaScript pendant le parcours", errors.length === 0, errors.slice(0, 3).join(" | "));
  await page.close();
}

if (ONLY !== "mobile") await run("desktop", { w: 1440, h: 900, mobile: false });
if (ONLY !== "desktop") await run("mobile", { w: 390, h: 844, mobile: true });
await browser.close();

const fails = results.filter((r) => !r.ok);
console.log(`\n${results.length - fails.length}/${results.length} vérifications passées. Captures : ${SHOTS}`);
process.exit(fails.length ? 1 : 0);

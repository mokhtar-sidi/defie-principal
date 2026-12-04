/**
 * Photographie une aile du musée à plusieurs pièces (GPU réel), pour juger à l'œil.
 * node scripts/galerie.mjs --url http://localhost:3047 --aile sante --indices 0,6,20,21,30 [--mobile] [--sortie dossier]
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const url = arg("url", "http://localhost:3047");
const aile = arg("aile", "sante");
const indices = arg("indices", "0,6,20,21,30,40").split(",").map(Number);
const mobile = process.argv.includes("--mobile");
const sortie = arg("sortie", "build/galerie");
const fiche = arg("fiche", "");
fs.mkdirSync(sortie, { recursive: true });

const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/chromium", headless: true, args: ["--no-sandbox", "--use-angle=gl", "--ignore-gpu-blocklist"] });
const p = await b.newPage();
await p.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
const erreurs = [];
p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()));
p.on("pageerror", (e) => erreurs.push(String(e)));
await p.goto(`${url}/${aile}`, { waitUntil: "networkidle0", timeout: 120000 });
await new Promise((r) => setTimeout(r, 5000));
for (const i of indices) {
  await p.evaluate((i) => {
    document.documentElement.style.scrollBehavior = "auto";
    const piste = document.querySelector("section[id^=p]")?.parentElement;
    window.scrollTo(0, (piste?.offsetTop ?? 0) + (i + 1) * window.innerHeight);
  }, i);
  await new Promise((r) => setTimeout(r, 4000));
  const f = path.join(sortie, `${aile}-${mobile ? "m" : "d"}-${String(i).padStart(2, "0")}.png`);
  await p.screenshot({ path: f });
  console.log(f);
}
if (fiche) {
  await p.evaluate(() => document.querySelector("[class*=bouton]")?.click());
  await new Promise((r) => setTimeout(r, 800));
  const f = path.join(sortie, `${aile}-${mobile ? "m" : "d"}-fiche.png`);
  await p.screenshot({ path: f });
  console.log(f);
}
if (erreurs.length) console.log("ERREURS:\n" + [...new Set(erreurs)].slice(0, 10).join("\n"));
await b.close();

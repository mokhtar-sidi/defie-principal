/**
 * Photographie le scénario d'entrée : pendant la marche d'entrée, au centre, après un regard à gauche, pendant le départ vers une aile.
 * node scripts/hall.mjs --url http://localhost:3000 [--mobile]
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";

const arg = (n, d) => (process.argv.indexOf(`--${n}`) > 0 ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d);
const url = arg("url", "http://localhost:3000");
const mobile = process.argv.includes("--mobile");
fs.mkdirSync("build/hall", { recursive: true });
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/chromium", headless: true, args: ["--no-sandbox", "--use-angle=gl", "--ignore-gpu-blocklist"] });
const p = await b.newPage();
await p.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
const err = [];
p.on("pageerror", (e) => err.push(String(e)));
p.on("console", (m) => m.type() === "error" && err.push(m.text()));
const t0 = Date.now();
await p.goto(url + "/", { waitUntil: "domcontentloaded" });
const photo = async (nom, ms) => {
  const att = ms - (Date.now() - t0);
  if (att > 0) await new Promise((r) => setTimeout(r, att));
  await p.screenshot({ path: `build/hall/${mobile ? "m" : "d"}-${nom}.png` });
  console.log(nom, Math.round((Date.now() - t0) / 100) / 10, "s");
};
await photo("1-entree", 4500);
await photo("2-centre", 12000);
const vw = mobile ? 390 : 1440;
await p.mouse.move(vw * 0.3, 300);
await p.mouse.down();
await p.mouse.move(vw * 0.7, 300, { steps: 12 });
await p.mouse.up();
await photo("3-regard", 14500);
await p.evaluate(() => document.querySelectorAll("nav ol a")[2].click());
await photo("4-depart", 16500);
await photo("5-arrivee", 20500);
console.log("adresse finale :", p.url());
console.log(err.length ? "ERREURS:\n" + [...new Set(err)].slice(0, 6).join("\n") : "aucune erreur");
await b.close();

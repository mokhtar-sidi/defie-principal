#!/usr/bin/env node
/**
 * Planche-contact des animations de la frise : capture l'image finale de chaque écran
 * (mouvements réduits = état final immédiat), pour la relecture visuelle.
 *   node scripts/planche.mjs [--url http://localhost:3000/] [--out build/planche]
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const url = arg("url", "http://localhost:3000/");
const out = arg("out", "build/planche");
fs.mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--use-angle=gl", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
const erreurs = [];
page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()));
page.on("pageerror", (e) => erreurs.push(String(e)));
await page.goto(url, { waitUntil: "load", timeout: 60000 });
await new Promise((r) => setTimeout(r, 1500));
const sections = await page.$$("section[id^=a]");
for (const sec of sections) {
  const id = await sec.evaluate((n) => n.id.slice(1));
  await sec.evaluate((n) => n.scrollIntoView({ block: "center" }));
  await new Promise((r) => setTimeout(r, 120));
  const ecran = await sec.$("[data-etat]");
  await ecran.screenshot({ path: path.join(out, `${id}.png`) });
}
console.log(JSON.stringify({ captures: sections.length, erreurs }));
await browser.close();

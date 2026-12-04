#!/usr/bin/env node
/**
 * Photographie chaque modèle du théâtre dans l'atelier (serveur de développement requis).
 *   node scripts/atelier.mjs --url http://localhost:3000 [--ids a,b,c] [--out build/atelier]
 * Rendu GPU (ANGLE/OpenGL). Sortie : une image par modèle + les erreurs console.
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const base = arg("url", "http://localhost:3000");
const out = arg("out", "build/atelier");
const ids = arg("ids", "").split(",").filter(Boolean);
fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/chromium", headless: true, args: ["--no-sandbox", "--use-angle=gl", "--ignore-gpu-blocklist"] });
const p = await b.newPage();
await p.setViewport({ width: 1100, height: 760 });
const erreurs = [];
p.on("pageerror", (e) => erreurs.push(String(e).slice(0, 200)));
p.on("console", (m) => m.type() === "error" && erreurs.push(m.text().slice(0, 200)));
for (const id of ids) {
  const [m, c] = id.split(":");
  await p.goto(`${base}/fr/atelier?m=${m}&c=${c ?? "passe"}`, { waitUntil: "networkidle0", timeout: 120000 });
  await p.waitForSelector("canvas");
  await new Promise((r) => setTimeout(r, 2500));
  await p.screenshot({ path: path.join(out, `${m}.png`) });
}
console.log(JSON.stringify({ images: ids.length, erreurs }));
await b.close();

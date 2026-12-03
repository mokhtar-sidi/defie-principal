#!/usr/bin/env node
/**
 * Génère les vignettes de repli des pièces (sans 3D, cartes, carnet…) à partir des modèles 3D eux-mêmes :
 *   /dev/exhibit/<slug>?hud=0  →  public/pieces/<slug>.webp  (1280×960)
 * La clé utilise la photographie fournie (public/images/cle.jpg) : elle est ignorée ici.
 * Pré-requis : serveur de dev sur :3000.   Usage : node scripts/capture-thumbs.mjs [slug ...]
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const run = promisify(execFile);
const ALL = [
  "centrale-nouakchott-2013", "solar-impulse-2-2016", "aile-cartographe-2042",
  "drones-medicaux-ghana-2019", "vaccin-rts-s-2021", "colis-oued-2035", "alerte-glaciere-2038",
  "convention-handicap-2006", "cable-ace-nouakchott-2012", "billet-tactile-2029", "bibliotheque-hors-ligne-2032",
];
const slugs = process.argv.length > 2 ? process.argv.slice(2) : ALL;
const base = process.env.BASE_URL || "http://localhost:3000";
const tmp = path.resolve(".shots/thumbs");
const out = path.resolve("public/pieces");
fs.mkdirSync(tmp, { recursive: true });
fs.mkdirSync(out, { recursive: true });

async function one(slug) {
  const png = path.join(tmp, `${slug}.png`);
  const { stdout } = await run("node", [
    "scripts/shot.mjs", "--url", `${base}/dev/exhibit/${slug}?hud=0&az=30&el=14`,
    "--out", png, "--w", "1280", "--h", "960", "--wait", "10000",
  ], { maxBuffer: 1 << 24 });
  const rep = JSON.parse(stdout);
  if (rep.fatal || rep.sceneState !== "3d") throw new Error(`${slug}: rendu 3D indisponible (${rep.fatal ?? rep.sceneState})`);
  await sharp(png).resize(1280, 960, { fit: "cover" }).webp({ quality: 84 }).toFile(path.join(out, `${slug}.webp`));
  const kb = Math.round(fs.statSync(path.join(out, `${slug}.webp`)).size / 1024);
  console.log(`✓ ${slug} → public/pieces/${slug}.webp (${kb} Ko)`);
}

// 3 rendus en parallèle (le WebGL logiciel est gourmand en CPU)
const queue = [...slugs];
await Promise.all(Array.from({ length: 3 }, async () => {
  while (queue.length) {
    const s = queue.shift();
    try { await one(s); } catch (e) { console.error("✗", String(e.message || e)); process.exitCode = 1; }
  }
}));

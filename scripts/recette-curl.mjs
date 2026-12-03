#!/usr/bin/env node
/**
 * Recette « curl-moi ça » : rejoue ce que fera le jury, avec le VRAI curl.
 *
 *   node scripts/recette-curl.mjs https://votre-site        (défaut : http://localhost:3000)
 *
 * Vérifie, écran par écran (liste lue dans docs/api/openapi.json : toutes les salles, étapes et pièces de l'énumération) :
 *   - HTTP 200, Content-Type « text/plain; charset=utf-8 », aucune balise HTML,
 *   - ≤ 78 colonnes (caractères affichés, hors codes ANSI : jamais des octets), réponse < 10 s,
 *   - chaque fiche dit son statut en mots (« documentée » / « imaginée ») ;
 * puis l'accueil (éliminatoire), la négociation (un navigateur reçoit du HTML), l'interaction
 * (POST /piece/<souvenir> → relire → web → retirer), l'animation (< 10 s, se termine seule, dernière trame = /souvenir),
 * les erreurs (404, 400).
 * Code de sortie 1 si une exigence du défi n'est pas tenue. Testez aussi depuis un AUTRE réseau.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const spec = JSON.parse(readFileSync(new URL("../docs/api/openapi.json", import.meta.url), "utf8"));
const PIECES = spec.components.schemas.PieceSlug.enum;
const SALLES = spec.components.schemas.SalleSlug.enum;
const ETAPES = spec.components.parameters.Etape.schema.maximum;
/** Pièce de l'interaction : le souvenir de 2046 (base-lunaire-2046). */
const PIECE = spec["x-collection"]?.souvenir ?? spec.components.schemas.PieceSlug.example;
const LARGEUR_MAX = 78;
const nom = "recette-" + Math.random().toString(36).slice(2, 8);
const NAVIGATEUR = ["-A", "Mozilla/5.0 (X11; Linux x86_64) Chrome/130", "-H", "Accept: text/html,application/xhtml+xml,*/*;q=0.8", "-H", "Sec-Fetch-Dest: document"];

const sansAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");
const largeur = (s) => Math.max(0, ...s.split("\n").map((l) => [...sansAnsi(l)].length));
const aBalises = (s) => /<\/?[a-zA-Z][^>\n]*>/.test(s);

function appel(chemin, { donnees, entetes = [], max = 10, sansBuffer = false } = {}) {
  const f = path.join(tmpdir(), `recette-${process.pid}-${Math.random().toString(36).slice(2)}.h`);
  const args = ["-sL", ...(sansBuffer ? ["-N"] : []), "--max-time", String(max), "-D", f, "-w", "\n%{http_code}", ...(donnees ? ["-d", donnees] : []), ...entetes, base + chemin];
  const t0 = performance.now();
  const r = spawnSync("curl", args, { encoding: "utf8", maxBuffer: 1 << 25 });
  const duree = (performance.now() - t0) / 1000;
  if (r.error) {
    console.error("✗ curl introuvable ou en erreur :", r.error.message);
    process.exit(2);
  }
  let brut = "";
  try {
    brut = readFileSync(f, "utf8");
    rmSync(f);
  } catch {
    /* pas d'en-têtes (connexion refusée) */
  }
  const blocs = brut.trim().split(/\r?\n\r?\n/);
  const enTetes = Object.fromEntries(
    (blocs.at(-1) ?? "")
      .split(/\r?\n/)
      .slice(1)
      .map((l) => [l.slice(0, l.indexOf(":")).toLowerCase(), l.slice(l.indexOf(":") + 1).trim()]),
  );
  const sortie = r.stdout ?? "";
  const i = sortie.lastIndexOf("\n");
  return { code: Number(sortie.slice(i + 1)) || 0, corps: sortie.slice(0, Math.max(0, i)), enTetes, duree, sortie: r.status };
}

const echecs = [];
const bilan = {};
function verifierEcran(chemin, { attendu = 200, groupe = "Parcours", opts } = {}) {
  const r = appel(chemin, opts);
  const pb = [];
  if (r.code !== attendu) pb.push(`HTTP ${r.code} (attendu ${attendu})`);
  if (!/^text\/plain;\s*charset=utf-8/i.test(r.enTetes["content-type"] ?? "")) pb.push(`Content-Type « ${r.enTetes["content-type"] ?? "absent"} »`);
  if (aBalises(r.corps)) pb.push("balise HTML dans le texte");
  const w = largeur(r.corps);
  if (w > LARGEUR_MAX) pb.push(`${w} colonnes (> ${LARGEUR_MAX})`);
  if (r.duree >= 10) pb.push(`${r.duree.toFixed(1)} s`);
  if (!r.corps.trim()) pb.push("réponse vide");
  console.log(`${pb.length ? "✗" : "✓"} ${chemin.padEnd(44)} ${String(r.code).padEnd(4)} ${String(w).padStart(2)} col. ${r.duree.toFixed(2)} s${pb.length ? "   ← " + pb.join(" · ") : ""}`);
  (bilan[groupe] ??= { ok: 0, total: 0 }).total++;
  if (!pb.length) bilan[groupe].ok++;
  else echecs.push(`${groupe} ${chemin} : ${pb.join(", ")}`);
  return r;
}
function verifier(cond, libelle, groupe, detail = "") {
  console.log(`${cond ? "✓" : "✗"} ${libelle}${!cond && detail ? "   ← " + detail : ""}`);
  (bilan[groupe] ??= { ok: 0, total: 0 }).total++;
  if (cond) bilan[groupe].ok++;
  else echecs.push(`${groupe} ${libelle}${detail ? " : " + detail : ""}`);
}

console.log(`Recette « curl-moi ça » sur ${base}\ncommande du jury : curl -sL --max-time 10 ${base}\n`);

/* 1. Accueil (éliminatoire) */
console.log("— Accueil (éliminatoire)");
const accueil = verifierEcran("/", { groupe: "Accueil" });
const lignesCurl = accueil.corps.split("\n").filter((l) => /curl /.test(l)).length;
verifier(lignesCurl >= 5, `l'accueil liste les commandes (${lignesCurl} lignes « curl »)`, "Accueil", "moins de 5 commandes");
verifier(/M\s?É\s?M\s?O\s?I\s?R\s?E\s?S|Mémoires de 2046/i.test(sansAnsi(accueil.corps)), "l'accueil donne le nom de l'application", "Accueil");

/* 2. Négociation : un navigateur voit le site normal */
console.log("\n— Négociation du client");
const nav = appel("/", { entetes: NAVIGATEUR });
verifier(/^\s*<!doctype html|^\s*<html/i.test(nav.corps) && /text\/html/i.test(nav.enTetes["content-type"] ?? ""), "un navigateur reçoit le site HTML à la même adresse", "Accueil", `Content-Type « ${nav.enTetes["content-type"] ?? "absent"} »`);
const vary = (accueil.enTetes.vary ?? "").toLowerCase();
verifier(vary.includes("accept") && vary.includes("user-agent"), "Vary: Accept, User-Agent sur la réponse texte", "Parcours", `Vary « ${accueil.enTetes.vary ?? "absent"} »`);
verifier(/no-store|private/i.test(accueil.enTetes["cache-control"] ?? ""), "Cache-Control no-store (un CDN ne doit pas servir le texte au navigateur)", "Parcours", `Cache-Control « ${accueil.enTetes["cache-control"] ?? "absent"} »`);
const html = appel("/?format=html");
verifier(/^\s*<!doctype html|^\s*<html/i.test(html.corps), "?format=html force la page web, même depuis curl", "Parcours");

/* 3. Parcours */
console.log("\n— Parcours (écrans réels)");
const routes = ["/aide", "/plan", "/chronologie", `/chronologie?salle=${SALLES[0]}`, "/souvenir", "/visite", ...Array.from({ length: ETAPES }, (_, i) => `/visite/${i + 1}`), ...SALLES.map((s) => `/salle/${s}`)];
for (const c of routes) verifierEcran(c);
let sansStatut = 0;
for (const p of PIECES) {
  const r = verifierEcran(`/piece/${p}`);
  if (!/documentée|imaginé/i.test(sansAnsi(r.corps))) sansStatut++;
}
verifier(sansStatut === 0, `les ${PIECES.length} fiches disent leur statut en mots (documentée / imaginée)`, "Parcours", `${sansStatut} fiche(s) sans statut`);
const e404 = verifierEcran("/piece/n-existe-pas", { attendu: 404 });
verifier(/404|introuvable/i.test(e404.corps), "l'erreur 404 est un écran lisible (suggestion)", "Parcours");

/* 4. Interaction */
console.log(`\n— Interaction (garder ${PIECE} → relire → web → retirer)`);
const CHEMIN = `/piece/${PIECE}`;
// la pièce est « listée » quand sa commande de lecture apparaît dans le carnet (convention du contrat)
const listee = (corps) => new RegExp(`curl -sL \\S*/piece/${PIECE}(\\s|$)`, "m").test(sansAnsi(corps));
const p1 = appel(CHEMIN, { donnees: `carnet=${nom}` });
verifier([200, 201].includes(p1.code) && /^text\/plain/i.test(p1.enTetes["content-type"] ?? "") && p1.corps.includes(nom), `POST ${CHEMIN} (carnet=${nom}) → ${p1.code}, confirmation lisible`, "Interaction", `HTTP ${p1.code}`);
const lu = appel(`/carnet/${nom}`);
verifier(lu.code === 200 && listee(lu.corps), `GET /carnet/${nom} montre la pièce gardée (effet côté terminal)`, "Interaction", `HTTP ${lu.code}`);
const web = appel(`/carnet/${nom}`, { entetes: NAVIGATEUR });
verifier(web.code === 200 && /<html/i.test(web.corps) && web.corps.includes(nom), `la page web /carnet/${nom} montre le même carnet (effet côté web)`, "Interaction", `HTTP ${web.code}`);
const fiche = appel(CHEMIN);
verifier(/gardée dans \d+ carnet/i.test(fiche.corps), "la fiche affiche « gardée dans N carnets »", "Interaction");
const p2 = appel(CHEMIN, { donnees: `carnet=${nom}` });
verifier(p2.code === 200, "garder deux fois la même pièce est idempotent (200, pas de doublon)", "Interaction", `HTTP ${p2.code}`);
const p3 = appel(CHEMIN, { donnees: `carnet=${nom}&action=retirer` });
const relu = appel(`/carnet/${nom}`);
verifier(p3.code === 200 && (relu.code === 404 || !listee(relu.corps)), "retirer la pièce la fait disparaître du carnet", "Interaction", `HTTP ${p3.code}`);
const mauvais = appel(CHEMIN, { donnees: "carnet=Ada Lovelace!" });
verifier(mauvais.code === 400, "un nom de carnet invalide renvoie 400", "Interaction", `HTTP ${mauvais.code}`);
const injection = appel(CHEMIN, { donnees: `carnet=${nom}&reflexion=${encodeURIComponent("avant\x1b[2Japrès")}` });
const relire2 = appel(`/carnet/${nom}`);
verifier(!relire2.corps.includes("\x1b[2J") && injection.code < 500, "les séquences d'échappement saisies ne ressortent jamais (injection de terminal)", "Interaction");
appel(CHEMIN, { donnees: `carnet=${nom}&action=retirer` });

/* 5. Panache : animation */
console.log("\n— Panache (animation en direct)");
const anim = appel("/souvenir/animation", { sansBuffer: true });
verifier(anim.sortie === 0 && anim.duree < 10, `l'animation se termine d'elle-même en ${anim.duree.toFixed(1)} s`, "Panache", `curl a quitté avec ${anim.sortie} (28 = coupée à 10 s)`);
const trames = (anim.corps.match(/\x1b\[H/g) ?? []).length;
verifier(trames >= 5, `l'animation compte ${trames} trames (ESC[H)`, "Panache");
const fixe = appel("/souvenir");
verifier(/\x1b\[[0-9;]*m/.test(fixe.corps) && /imaginé/i.test(sansAnsi(fixe.corps)), "l'écran fixe /souvenir est coloré et dit « imaginé » (la copie du jury ne rend que les couleurs)", "Panache");
const texte = (s) => s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").split("\n").map((l) => l.trimEnd()).join("\n").trim();
const derniere = anim.corps.split("\x1b[H").at(-1) ?? "";
verifier(texte(derniere) === texte(fixe.corps), "la dernière trame de l'animation est l'écran fixe /souvenir", "Panache");
verifier(!/\x1b\[[0-9;]*[ABCDHJKfsu]/.test(fixe.corps), "aucun déplacement de curseur sur les écrans fixes", "Panache");

/* bilan */
console.log("\n— Bilan");
for (const [g, { ok, total }] of Object.entries(bilan)) console.log(`${ok === total ? "✓" : "✗"} ${g.padEnd(12)} ${ok}/${total}`);
if (echecs.length) {
  console.log(`\n${echecs.length} point(s) à corriger (le palier Accueil est éliminatoire) :`);
  echecs.slice(0, 40).forEach((e) => console.log("  - " + e));
  process.exit(1);
}
console.log("\nTout est conforme. Refaites la même recette depuis un autre réseau (4G) et avec curl.exe sous Windows.");

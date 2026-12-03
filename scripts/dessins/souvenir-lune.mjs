#!/usr/bin/env node
/**
 * Les deux dessins du souvenir de 2046 (écran 6, /souvenir) — « La Terre se lève » :
 * la base permanente du pôle Sud de la Lune (pièce « base-lunaire-2046 », SCÉNARIO IMAGINÉ).
 *
 *   public/images/souvenir-lune.svg        version « retrouvée » : encre et lavis, Soleil rasant venu de la gauche,
 *                                           ombres longues, hublots chauds, la Terre qui se lève derrière l'horizon
 *   public/images/souvenir-lune-trait.svg  version « croquis » : crayon graphite sur papier ivoire ; la moitié gauche
 *                                           est dessinée, la droite s'efface (traits de construction, pointillés)
 *
 * Même géométrie (GEO), même cadrage (1280 × 655) : les deux images s'empilent au pixel près.
 * Aucune photographie, aucun texte, aucune ressource externe, aucun filtre SVG (l'image est zoomée en CSS).
 * Tirages pseudo-aléatoires à graine fixe : relancer le script redonne exactement les mêmes fichiers.
 *
 *   node scripts/dessins/souvenir-lune.mjs
 *
 * Le script imprime les points utiles à src/data/souvenir.ts (ancres des repères, liaisons TRAJET) et au
 * zoom final (src/components/souvenir/PhotoStage.module.css).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SORTIE = path.join(RACINE, "public/images");
const W = 1280;
const H = 655;
const TAU = Math.PI * 2;
const ENCRE = "#14141b";

/* ═════════════════════════ Outils ═════════════════════════ */

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
function alea(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const n = (v) => {
  const r = Math.round(v * 10) / 10;
  return r === 0 ? "0" : String(r);
};
const pt = ([x, y]) => `${n(x)} ${n(y)}`;
const ligne = (pts, ferme = false) => "M" + pts.map(pt).join("L") + (ferme ? "Z" : "");

/** Courbe lisse (Catmull-Rom → Bézier) qui passe par tous les points. `debut` = "M" (nouveau tracé) ou "L" (suite). */
function courbe(pts, ferme = false, debut = "M", t = 1 / 6) {
  const N = pts.length;
  if (N < 3) return debut + pts.map(pt).join("L") + (ferme ? "Z" : "");
  const g = (i) => (ferme ? pts[(i + N) % N] : pts[borne(i, 0, N - 1)]);
  let d = debut + pt(pts[0]);
  const fin = ferme ? N : N - 1;
  for (let i = 0; i < fin; i++) {
    const p0 = g(i - 1);
    const p1 = g(i);
    const p2 = g(i + 1);
    const p3 = g(i + 2);
    d += `C${n(p1[0] + (p2[0] - p0[0]) * t)} ${n(p1[1] + (p2[1] - p0[1]) * t)} ${n(p2[0] - (p3[0] - p1[0]) * t)} ${n(p2[1] - (p3[1] - p1[1]) * t)} ${pt(p2)}`;
  }
  return ferme ? d + "Z" : d;
}

/** Tremblement de la main : chaque point bouge un peu. */
const secoue = (pts, amp, R) => pts.map(([x, y]) => [x + (R() - 0.5) * amp, y + (R() - 0.5) * amp]);

/** Points d'une ellipse, de l'angle a0 à a1 (radians, y vers le bas). */
function ellipse(cx, cy, rx, ry, a0 = 0, a1 = TAU, k = 36) {
  const pts = [];
  for (let i = 0; i <= k; i++) {
    const a = a0 + ((a1 - a0) * i) / k;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
}
const ellipseFermee = (cx, cy, rx, ry, k = 36) => ellipse(cx, cy, rx, ry, 0, TAU, k).slice(0, -1);

/** Hauteur d'un profil (liste de points triés en x) à l'abscisse x. */
function yProfil(profil, x) {
  for (let i = 0; i < profil.length - 1; i++) {
    const [x0, y0] = profil[i];
    const [x1, y1] = profil[i + 1];
    if (x >= x0 && x <= x1) return lerp(y0, y1, (x - x0) / (x1 - x0));
  }
  return x < profil[0][0] ? profil[0][1] : profil[profil.length - 1][1];
}

/** Morceau d'un profil entre deux abscisses (points intermédiaires conservés, extrémités interpolées). */
function morceau(profil, xa, xb) {
  const pts = [[xa, yProfil(profil, xa)]];
  for (const p of profil) if (p[0] > xa && p[0] < xb) pts.push(p);
  pts.push([xb, yProfil(profil, xb)]);
  return pts;
}

/**
 * Hachures parallèles couvrant un rectangle (à rogner ensuite par un clipPath).
 * `coupe` : abscisse où le crayon s'arrête (bord irrégulier, ±coupeJ/2).
 */
function hachures({ x0, y0, x1, y1, angle, pas, R, jeu = 0.3, coupe = null, coupeJ = 0, manque = 0 }) {
  const a = (angle * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const vx = -uy;
  const vy = ux;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const demi = Math.hypot(x1 - x0, y1 - y0) / 2;
  let d = "";
  for (let s = -demi; s <= demi; s += pas) {
    if (manque && R() < manque) continue;
    const o = s + (R() - 0.5) * pas * jeu;
    const px = cx + vx * o;
    const py = cy + vy * o;
    let ax = px - ux * demi;
    let ay = py - uy * demi;
    let bx = px + ux * demi;
    let by = py + uy * demi;
    if (coupe !== null) {
      const xc = coupe + (R() - 0.5) * coupeJ;
      if (ax > xc && bx > xc) continue;
      if (bx > xc) {
        const t = (xc - ax) / (bx - ax);
        bx = xc;
        by = ay + (by - ay) * t;
      }
      if (ax > xc) {
        const t = (xc - bx) / (ax - bx);
        ax = xc;
        ay = by + (ay - by) * t;
      }
    }
    d += `M${n(ax)} ${n(ay)}L${n(bx)} ${n(by)}`;
  }
  return d;
}

const attrs = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
const P = (d, o = {}) => `<path d="${d}" ${attrs(o)}/>`;

/* ═════════════════════════ Géométrie commune (pixels du dessin) ═════════════════════════ */

const GEO = (() => {
  const R = alea(2046);

  /** Horizon lointain : massifs du pôle Sud ; la Terre se lève derrière, à droite. */
  const loin = [
    [-10, 322], [60, 318], [140, 321], [220, 315], [300, 318], [380, 312], [450, 314], [510, 306], [560, 293],
    [602, 282], [640, 276], [676, 279], [716, 290], [760, 300], [810, 305], [860, 302], [910, 298], [955, 301],
    [1000, 296], [1045, 292], [1092, 297], [1140, 302], [1185, 296], [1230, 290], [1290, 297],
  ];
  /** Crête de gauche : le sommet presque toujours éclairé, où se dressent les mâts de panneaux. */
  const crete = [
    [-10, 296], [40, 282], [95, 264], [150, 249], [205, 238], [258, 232], [300, 229], [350, 230], [395, 235],
    [436, 243], [480, 257], [525, 277], [570, 300], [615, 322], [660, 338], [705, 349], [760, 356],
  ];
  /** Bord haut de la plaine : pied de la crête à gauche, puis lisière lointaine de la plaine à droite. */
  const plaine = [
    [-10, 452], [120, 447], [260, 441], [400, 431], [520, 413], [620, 389], [700, 369], [760, 358], [800, 353],
    [880, 357], [960, 352], [1040, 356], [1120, 351], [1200, 355], [1290, 352],
  ];
  /** Versant à l'ombre (tourné vers la droite, à l'opposé du Soleil). */
  const ombreCrete = [
    ...crete.filter(([x]) => x >= 300),
    [752, 372], [640, 400], [520, 424], [430, 440], [404, 402], [376, 344], [346, 288], [322, 250],
  ];
  /** Ravines sur la face éclairée. */
  const ravines = [
    [[58, 286], [66, 318], [72, 350], [70, 380]],
    [[118, 258], [126, 296], [140, 338], [152, 384]],
    [[200, 240], [208, 276], [224, 316], [236, 352]],
    [[268, 234], [274, 262], [288, 300]],
  ];

  /** Le grand cratère : son fond n'est jamais éclairé, la glace y dort. */
  const cratere = { cx: 262, cy: 566, rx: 232, ry: 72 };

  /** Mâts de panneaux solaires verticaux sur la crête (pied sur la ligne de crête). */
  const mats = [
    { x: 258, y: 232, h: 118 },
    { x: 350, y: 230, h: 134 },
    { x: 436, y: 243, h: 110 },
  ];

  /** La Terre, qui se lève derrière l'horizon. */
  const terre = { cx: 1045, cy: 272, r: 54 };

  /** Le robot récolteur, au fond du cratère (point de contact au sol) et son phare. */
  const robot = { x: 205, y: 596, s: 1.35 };
  const phare = [robot.x - 10.5 * robot.s, robot.y - 25.5 * robot.s];
  const faisceau = [phare, [phare[0] - 88, phare[1] + 44], [phare[0] - 36, phare[1] + 58]];
  /** Éclats de glace dans le faisceau (tirés dans le triangle) et quelques autres dans le noir. */
  const glace = [];
  for (let i = 0; i < 11; i++) {
    let u = R();
    let v = R();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    u = 0.25 + u * 0.75;
    const [a, b, c] = faisceau;
    glace.push([a[0] + (b[0] - a[0]) * u * (1 - v) + (c[0] - a[0]) * u * v, a[1] + (b[1] - a[1]) * u * (1 - v) + (c[1] - a[1]) * u * v, 0.8 + R() * 1.6]);
  }
  const glaceNoire = [];
  while (glaceNoire.length < 16) {
    const a = R() * TAU;
    const k = Math.sqrt(R()) * 0.8;
    const x = cratere.cx + Math.cos(a) * cratere.rx * k;
    const y = cratere.cy + 14 + Math.sin(a) * cratere.ry * k * 0.7;
    if (Math.hypot(x - robot.x, y - robot.y) < 30) continue;
    glaceNoire.push([x, y, 0.6 + R() * 0.9]);
  }

  /** Le petit rover pressurisé (point de contact au sol), en route vers la base. */
  const rover = { x: 737, y: 490 };

  /** La base : modules habités reliés, hublots chauds, antenne tournée vers la Terre. */
  const base = {
    A: { x0: 812, x1: 912, cy: 428, r: 30 },
    D: { x0: 1060, x1: 1168, cy: 392, r: 17 },
    B: { cx: 1012, sol: 466, rx: 74, h: 92 },
    C: { x0: 1112, x1: 1214, cy: 430, r: 28 },
    ab: { x0: 906, x1: 944, cy: 438, r: 12 },
    bc: { x0: 1080, x1: 1116, cy: 440, r: 11 },
    sol: 464,
  };
  const hublots = [
    [846, 424, 6],
    [878, 424, 6],
    [981, 427, 7],
    [1012, 422, 7.5],
    [1043, 427, 7],
    [1146, 428, 6],
    [1180, 428, 6],
    [1134, 389, 4.5],
  ];
  const porte = { x: 1012, sol: 466, l: 18, h: 22 };
  const antenne = { x: 1238, sol: 464, haut: 326, plat: { cx: 1229, cy: 318, rx: 24, ry: 9, rot: -66 } };

  /** Liaisons : a = câble d'énergie (panneaux → modules), b = conduite de l'eau (cratère → modules). */
  const cable = [[440, 246], [492, 270], [548, 300], [604, 334], [660, 368], [716, 398], [770, 424], [808, 442]];
  const conduite = [[226, 590], [262, 598], [330, 600], [404, 588], [452, 566], [486, 546], [540, 534], [640, 518], [748, 503], [850, 485], [944, 466]];
  /** Traces de roues : du bord du cratère au rover. */
  const traces = [[330, 498], [430, 494], [540, 491], [640, 489], [704, 489]];

  /** Rochers (point bas-centre, largeur, hauteur) : face éclairée à gauche, ombre longue à droite. */
  const rochers = [
    { x: 560, y: 606, w: 30, h: 13 },
    { x: 612, y: 634, w: 18, h: 8 },
    { x: 668, y: 574, w: 12, h: 6 },
    { x: 528, y: 466, w: 12, h: 6 },
    { x: 70, y: 462, w: 16, h: 8 },
    { x: 1088, y: 566, w: 34, h: 15 },
    { x: 1214, y: 612, w: 24, h: 11 },
    { x: 884, y: 598, w: 14, h: 7 },
    { x: 968, y: 642, w: 28, h: 11 },
    { x: 1256, y: 522, w: 12, h: 6 },
    { x: 806, y: 548, w: 10, h: 5 },
    { x: 452, y: 470, w: 9, h: 5 },
  ].map((k) => {
    const { x, y, w, h } = k;
    const pts = [
      [x - w / 2, y],
      [x - w / 2 - w * 0.04 + R() * w * 0.08, y - h * (0.45 + R() * 0.2)],
      [x - w * 0.28, y - h * (0.85 + R() * 0.15)],
      [x - w * 0.02 + (R() - 0.5) * w * 0.1, y - h],
      [x + w * 0.26, y - h * (0.78 + R() * 0.15)],
      [x + w / 2, y - h * (0.35 + R() * 0.2)],
      [x + w / 2 - w * 0.05, y],
    ];
    const lumiere = [pts[0], pts[1], pts[2], pts[3], [x + w * 0.04, y - h * 0.5], [x - w * 0.2, y]];
    return { ...k, pts, lumiere, ombre: w * (3 + R() * 2) };
  });

  /** Petits cratères de la plaine (plus petits et plus plats au loin). */
  const libre = (x, y, rx) => {
    if (((x - cratere.cx) / (cratere.rx + 44 + rx)) ** 2 + ((y - cratere.cy) / (cratere.ry + 30)) ** 2 < 1) return false;
    if (x > 780 - rx && x < 1262 + rx && y < 492) return false;
    if (x > 676 - rx && x < 800 + rx && y > 446 && y < 508) return false;
    if (y < yProfil(plaine, x) + 12) return false;
    if (rochers.some((k) => Math.abs(k.x - x) < k.w + rx && Math.abs(k.y - y) < 14)) return false;
    return true;
  };
  const crateres = [];
  for (let essai = 0; crateres.length < 15 && essai < 4000; essai++) {
    const x = 20 + R() * 1240;
    const y = 372 + R() * 272;
    const prof = borne((y - 350) / 305, 0, 1);
    const rx = (6 + R() ** 1.7 * 26) * (0.45 + 0.55 * prof);
    if (!libre(x, y, rx)) continue;
    if (crateres.some((c) => Math.abs(c.x - x) < c.rx + rx + 12 && Math.abs(c.y - y) < (c.rx + rx) * 0.4 + 8)) continue;
    crateres.push({ x, y, rx, ry: rx * (0.22 + 0.14 * prof) });
  }

  /** Étoiles (jamais devant la Terre, la crête ou les mâts). */
  const etoiles = [];
  for (let essai = 0; etoiles.length < 58 && essai < 6000; essai++) {
    const x = R() * W;
    const y = 4 + R() * 300;
    if (y > yProfil(loin, x) - 10) continue;
    if (x < 780 && y > yProfil(crete, x) - 8) continue;
    if (Math.hypot(x - terre.cx, y - terre.cy) < terre.r + 14) continue;
    if (mats.some((m) => Math.abs(x - m.x) < 20 && y > m.y - m.h - 12)) continue;
    if (x > 1200 && y > 290) continue;
    etoiles.push({ x, y, r: 0.6 + R() ** 2.4 * 1.4, o: 0.35 + R() * 0.6 });
  }

  return { loin, crete, plaine, ombreCrete, ravines, cratere, mats, terre, robot, phare, faisceau, glace, glaceNoire, rover, base, hublots, porte, antenne, cable, conduite, traces, rochers, crateres, etoiles };
})();

/* ═════════════════════════ Version « retrouvée » : encre et lavis ═════════════════════════ */

function dessinEncre(G) {
  const R = alea(404);
  const defs = [];
  const s = [];
  const add = (...x) => s.push(...x);

  defs.push(
    `<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="340" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#05050a"/><stop offset=".55" stop-color="#0b0c1b"/><stop offset=".86" stop-color="#18193b"/><stop offset="1" stop-color="#25264f"/></linearGradient>`,
    `<radialGradient id="soleil" cx="-90" cy="300" r="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e8be78" stop-opacity=".3"/><stop offset=".5" stop-color="#e8be78" stop-opacity=".08"/><stop offset="1" stop-color="#e8be78" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="terre" cx=".36" cy=".4" r=".72"><stop offset="0" stop-color="#c9d3f4"/><stop offset=".3" stop-color="#8291d4"/><stop offset=".7" stop-color="#434c98"/><stop offset="1" stop-color="#262a62"/></radialGradient>`,
    `<radialGradient id="halo-terre" cx="${G.terre.cx}" cy="${G.terre.cy}" r="${G.terre.r + 12}" gradientUnits="userSpaceOnUse"><stop offset="${n((G.terre.r - 1) / (G.terre.r + 12))}" stop-color="#9fb0ff" stop-opacity=".3"/><stop offset="1" stop-color="#9fb0ff" stop-opacity="0"/></radialGradient>`,
    `<clipPath id="c-terre"><circle cx="${G.terre.cx}" cy="${G.terre.cy}" r="${G.terre.r}"/></clipPath>`,
    `<linearGradient id="loin" x1="0" y1="276" x2="0" y2="372" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4a4860"/><stop offset=".55" stop-color="#3a3a4f"/><stop offset="1" stop-color="#5d5852"/></linearGradient>`,
    `<linearGradient id="crete" x1="0" y1="228" x2="0" y2="470" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b4a486"/><stop offset=".5" stop-color="#9e927c"/><stop offset="1" stop-color="#8f8676"/></linearGradient>`,
    `<linearGradient id="arete" x1="0" y1="0" x2="760" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ead5a6"/><stop offset=".45" stop-color="#d8c294"/><stop offset="1" stop-color="#a39478"/></linearGradient>`,
    `<linearGradient id="ombre-crete" x1="330" y1="250" x2="620" y2="400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1e1d29" stop-opacity=".42"/><stop offset=".45" stop-color="#1e1d29" stop-opacity=".66"/><stop offset="1" stop-color="#1e1d29" stop-opacity=".74"/></linearGradient>`,
    `<linearGradient id="sol" x1="0" y1="350" x2="0" y2="655" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8c8476"/><stop offset=".3" stop-color="#9f957f"/><stop offset="1" stop-color="#6c665d"/></linearGradient>`,
    `<radialGradient id="flaque"><stop offset="0" stop-color="#e2cea2" stop-opacity=".38"/><stop offset="1" stop-color="#e2cea2" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="panneau" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7077bd"/><stop offset=".38" stop-color="#40468c"/><stop offset="1" stop-color="#1b1c40"/></linearGradient>`,
    `<linearGradient id="levre" x1="30" y1="0" x2="510" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#dcc79c"/><stop offset=".42" stop-color="#a89b80"/><stop offset="1" stop-color="#55525b"/></linearGradient>`,
    `<linearGradient id="paroi" x1="440" y1="512" x2="392" y2="552" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b3a588"/><stop offset=".5" stop-color="#5b554c"/><stop offset="1" stop-color="#16151a"/></linearGradient>`,
    `<linearGradient id="faisceau" x1="${n(G.phare[0])}" y1="${n(G.phare[1])}" x2="${n(G.phare[0] - 66)}" y2="${n(G.phare[1] + 52)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe6ad" stop-opacity=".62"/><stop offset="1" stop-color="#ffe6ad" stop-opacity="0"/></linearGradient>`,
    `<clipPath id="c-cuvette"><ellipse cx="${G.cratere.cx}" cy="${G.cratere.cy}" rx="${G.cratere.rx - 2}" ry="${G.cratere.ry - 2}"/></clipPath>`,
    `<linearGradient id="rover" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1e8d3"/><stop offset=".55" stop-color="#beb39c"/><stop offset="1" stop-color="#7f786c"/></linearGradient>`,
    `<linearGradient id="cyl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2e9d4"/><stop offset=".42" stop-color="#d9cdb2"/><stop offset=".78" stop-color="#9b9282"/><stop offset="1" stop-color="#6c675e"/></linearGradient>`,
    `<linearGradient id="dome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0d2b2"/><stop offset=".36" stop-color="#bbae92"/><stop offset=".72" stop-color="#6e6a69"/><stop offset="1" stop-color="#3d3b46"/></linearGradient>`,
    `<radialGradient id="halo"><stop offset="0" stop-color="#ffcf80" stop-opacity=".6"/><stop offset=".42" stop-color="#ffb860" stop-opacity=".22"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="vitre" cx=".42" cy=".38" r=".62"><stop offset="0" stop-color="#fff7dc"/><stop offset=".45" stop-color="#ffd17a"/><stop offset="1" stop-color="#d08a30"/></radialGradient>`,
    `<linearGradient id="parabole" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4ecd8"/><stop offset=".6" stop-color="#bdb39e"/><stop offset="1" stop-color="#66615a"/></linearGradient>`,
    `<radialGradient id="vignette" cx=".5" cy=".46" r=".72"><stop offset=".62" stop-color="#050509" stop-opacity="0"/><stop offset="1" stop-color="#050509" stop-opacity=".42"/></radialGradient>`,
  );

  /* ── Ciel noir-indigo, lueur du Soleil rasant à gauche, étoiles ── */
  add(`<rect width="${W}" height="${H}" fill="url(#ciel)"/>`, `<rect width="${W}" height="360" fill="url(#soleil)"/>`);
  const petites = G.etoiles.filter((e) => e.r < 1.05);
  const moyennes = G.etoiles.filter((e) => e.r >= 1.05 && e.r < 1.5);
  const grandes = G.etoiles.filter((e) => e.r >= 1.5);
  const points = (liste) => liste.map((e) => `M${n(e.x)} ${n(e.y)}h.01`).join("");
  add(
    P(points(petites), { stroke: "#efe7d6", "stroke-width": "1.5", "stroke-linecap": "round", opacity: ".6" }),
    P(points(moyennes), { stroke: "#f6efdf", "stroke-width": "2.3", "stroke-linecap": "round", opacity: ".8" }),
    P(points(grandes), { stroke: "#fffaf0", "stroke-width": "3", "stroke-linecap": "round" }),
    P(grandes.map((e) => `M${n(e.x - 5)} ${n(e.y)}h10M${n(e.x)} ${n(e.y - 5)}v10`).join(""), { stroke: "#fffaf0", "stroke-width": ".7", opacity: ".55" }),
  );

  /* ── La Terre qui se lève : bleu indigo et blanc, éclairée à gauche ── */
  const T = G.terre;
  add(`<circle cx="${T.cx}" cy="${T.cy}" r="${T.r + 12}" fill="url(#halo-terre)"/>`, `<circle cx="${T.cx}" cy="${T.cy}" r="${T.r}" fill="url(#terre)"/>`);
  const tx = (dx) => n(T.cx + dx);
  const ty = (dy) => n(T.cy + dy);
  add(
    `<g clip-path="url(#c-terre)">`,
    // terres émergées, à peine
    P(`M${tx(-30)} ${ty(-2)}q6 -9 15 -7q9 2 10 11q-1 10 -8 17q-7 5 -11 -2q-2 -9 -6 -11z M${tx(-6)} ${ty(-30)}q8 -3 14 1q2 6 -4 8q-7 0 -10 -9z`, { fill: "#c9b28a", opacity: ".55" }),
    // nuages (lavis blanc)
    P(`M${tx(-44)} ${ty(-22)}q14 -10 30 -6t26 4M${tx(-48)} ${ty(4)}q18 -7 34 2M${tx(-34)} ${ty(25)}q12 -6 26 -1t20 2M${tx(-14)} ${ty(-41)}q10 -4 22 0M${tx(-20)} ${ty(40)}q10 -3 20 1`, { stroke: "#f8f4ea", "stroke-width": "3", "stroke-linecap": "round", fill: "none", opacity: ".85" }),
    `<ellipse cx="${tx(-25)}" cy="${ty(-11)}" rx="10" ry="4" fill="#f6f1e6" opacity=".7"/><ellipse cx="${tx(-6)}" cy="${ty(13)}" rx="8" ry="3.4" fill="#f6f1e6" opacity=".6"/><ellipse cx="${tx(-38)}" cy="${ty(14)}" rx="6" ry="2.6" fill="#f6f1e6" opacity=".55"/>`,
    // face de nuit : du limbe droit au terminateur
    P(`M${tx(0)} ${ty(-T.r - 2)}A${T.r + 2} ${T.r + 2} 0 0 1 ${tx(0)} ${ty(T.r + 2)}A${n(T.r * 0.34)} ${T.r + 2} 0 0 0 ${tx(0)} ${ty(-T.r - 2)}Z`, { fill: "#101129", opacity: ".55" }),
    P(`M${tx(0)} ${ty(-T.r - 2)}A${T.r + 2} ${T.r + 2} 0 0 1 ${tx(0)} ${ty(T.r + 2)}A${n(T.r * 0.16)} ${T.r + 2} 0 0 0 ${tx(0)} ${ty(-T.r - 2)}Z`, { fill: "#0d0e24", opacity: ".9" }),
    `</g>`,
    // limbe éclairé (atmosphère) et trait d'encre léger
    P(`M${tx(4)} ${ty(-T.r + 0.6)}A${T.r - 0.6} ${T.r - 0.6} 0 0 0 ${tx(4)} ${ty(T.r - 0.6)}`, { stroke: "#d6dfff", "stroke-width": "1.6", fill: "none", opacity: ".6" }),
  );

  /* ── Massifs lointains : versants tournés vers le Soleil éclairés ── */
  add(P(courbe(G.loin) + `L1290 ${H}L-10 ${H}Z`, { fill: "url(#loin)" }));
  const bandeLoin = G.loin.map(([x, y], i) => {
    const a = G.loin[Math.max(0, i - 1)];
    const c = G.loin[Math.min(G.loin.length - 1, i + 1)];
    const pente = (c[1] - a[1]) / (c[0] - a[0]);
    return [x, y + borne(-pente * 46, 1.6, 15)];
  });
  add(P(courbe(G.loin) + courbe([...bandeLoin].reverse(), false, "L") + "Z", { fill: "#cdb994", opacity: ".72" }));
  add(P(courbe(G.loin), { stroke: "#e4d3ad", "stroke-width": "1", fill: "none", opacity: ".55" }));
  // reliefs lointains, à peine
  add(P("M712 318q30 -6 58 2q24 6 46 2M842 330q36 -8 70 0M960 322q40 -9 84 -2q30 5 52 1M1150 330q40 -8 90 -2", { stroke: "#c4b38f", "stroke-width": "1", fill: "none", opacity: ".35" }));
  add(P("M716 322q30 -4 58 3M964 327q40 -6 82 0", { stroke: ENCRE, "stroke-width": "1", fill: "none", opacity: ".3" }));

  /* ── La crête : face éclairée, arête dorée, versant à l'ombre ── */
  add(P(courbe(G.crete) + "L760 420L-10 470Z", { fill: "url(#crete)" }));
  const arete = G.crete.map(([x, y]) => [x, y + lerp(26, 5, borne(x / 720, 0, 1))]);
  add(P(courbe(G.crete) + courbe([...arete].reverse(), false, "L") + "Z", { fill: "url(#arete)", opacity: ".92" }));
  const areteLarge = G.crete.map(([x, y]) => [x, y + lerp(48, 10, borne(x / 720, 0, 1))]);
  add(P(courbe(arete) + courbe([...areteLarge].reverse(), false, "L") + "Z", { fill: "#d8c294", opacity: ".28" }));
  defs.push(`<clipPath id="c-ombre"><path d="${courbe(G.ombreCrete, true)}"/></clipPath>`);
  add(P(courbe(G.ombreCrete, true), { fill: "url(#ombre-crete)" }));
  add(P(hachures({ x0: 300, y0: 226, x1: 770, y1: 445, angle: 62, pas: 6.5, R }), { stroke: ENCRE, "stroke-width": ".8", opacity: ".42", "clip-path": "url(#c-ombre)" }));
  for (const r of G.ravines) {
    const d = courbe(secoue(r, 1.2, R));
    add(P(d, { stroke: "#2a2935", "stroke-width": "5", opacity: ".14", fill: "none", transform: "translate(3 0)" }), P(d, { stroke: ENCRE, "stroke-width": "1", opacity: ".5", fill: "none" }));
  }
  // liseré de lumière sur l'arête (côté Soleil), puis plus discret au-delà du sommet
  add(P(courbe(morceau(G.crete, -10, 520)), { stroke: "#f6e7bf", "stroke-width": "1.4", fill: "none", opacity: ".9" }));
  add(P(courbe(morceau(G.crete, 500, 760)), { stroke: "#e9d7ab", "stroke-width": "1", fill: "none", opacity: ".45" }));

  /* ── Mâts de panneaux : éclairés de côté, ombres longues sur l'arête ── */
  for (const m of G.mats) {
    const haut = m.y - m.h;
    const bas = m.y - m.h * 0.3;
    const L = m.h * 2.1;
    const x2 = m.x + L;
    const y2 = yProfil(G.crete, x2) + 6;
    add(P(ligne([[m.x + 2, m.y + 0.5], [x2, y2], [x2 + 2, y2 + 3.5], [m.x + 2, m.y + 5]], true), { fill: ENCRE, opacity: ".5" }));
    add(P(`M${n(m.x - 10)} ${n(m.y + 3)}L${n(m.x)} ${n(m.y - 13)}L${n(m.x + 10)} ${n(m.y + 3)}`, { fill: "none", stroke: ENCRE, "stroke-width": "1.7", "stroke-linejoin": "round" }));
    add(P(`M${n(m.x)} ${n(m.y)}V${n(haut - 7)}`, { stroke: ENCRE, "stroke-width": "3.2" }), P(`M${n(m.x - 1.2)} ${n(m.y - 2)}V${n(haut - 5)}`, { stroke: "#ead8a8", "stroke-width": "1", opacity: ".85" }));
    const w = 12;
    const pan = [[m.x - w, haut + 3], [m.x + w, haut - 2], [m.x + w, bas - 2], [m.x - w, bas + 3]];
    add(P(ligne(pan, true), { fill: "url(#panneau)", stroke: ENCRE, "stroke-width": "1.4", "stroke-linejoin": "round" }));
    let g = `M${n(m.x)} ${n(haut + 0.5)}L${n(m.x)} ${n(bas + 0.5)}`;
    for (let yy = haut + 12; yy < bas - 4; yy += 10) g += `M${n(m.x - w)} ${n(yy + 2.5)}L${n(m.x + w)} ${n(yy - 2.5)}`;
    add(P(g, { stroke: "#a6abe0", "stroke-width": ".6", opacity: ".55" }));
    add(P(`M${n(m.x - w)} ${n(haut + 3)}L${n(m.x - w)} ${n(bas + 3)}`, { stroke: "#f5e2ab", "stroke-width": "2" }));
    add(P(`M${n(m.x - w + 2)} ${n(haut + 6)}l7 -1.5`, { stroke: "#f5e2ab", "stroke-width": "1.2", opacity: ".7" }));
  }

  /* ── La plaine : régolithe gris-sable, lumière rasante ── */
  add(P(courbe(G.plaine) + `L1290 ${H}L-10 ${H}Z`, { fill: "url(#sol)" }));
  add(`<ellipse cx="420" cy="476" rx="660" ry="190" fill="url(#flaque)"/>`);
  add(P(courbe(morceau(G.plaine, -10, 760)), { stroke: "#2a2833", "stroke-width": "14", opacity: ".13", fill: "none" }));
  add(P(courbe(morceau(G.plaine, 760, 1290)), { stroke: "#d9c8a4", "stroke-width": "1.1", fill: "none", opacity: ".6" }));
  add(P(courbe(morceau(G.plaine, 760, 1290).map(([x, y]) => [x, y + 2])), { stroke: ENCRE, "stroke-width": "1", fill: "none", opacity: ".35" }));
  // granulation du lavis
  let grainSombre = "";
  let grainClair = "";
  for (let i = 0; i < 260; i++) {
    const x = R() * W;
    const y = 360 + R() * 295;
    if (y < yProfil(G.plaine, x) + 4) continue;
    if (((x - G.cratere.cx) / G.cratere.rx) ** 2 + ((y - G.cratere.cy) / G.cratere.ry) ** 2 < 1.05) continue;
    if (R() < 0.55) grainSombre += `M${n(x)} ${n(y)}h${n(1 + R() * 3)}`;
    else grainClair += `M${n(x)} ${n(y)}h${n(1 + R() * 3)}`;
  }
  add(P(grainSombre, { stroke: "#3b3731", "stroke-width": "1.1", "stroke-linecap": "round", opacity: ".3" }), P(grainClair, { stroke: "#ead9b4", "stroke-width": "1.1", "stroke-linecap": "round", opacity: ".35" }));
  // petits cratères : creux à l'ombre à gauche, bord éclairé à droite
  for (const c of G.crateres) {
    const e = (dx, rx, ry) => courbe(secoue(ellipseFermee(c.x + dx, c.y, rx, ry, 18), Math.min(1.2, c.rx * 0.08), R), true);
    add(P(e(0, c.rx, c.ry), { fill: "#3d3a44", opacity: ".5" }), P(e(c.rx * 0.22, c.rx * 0.78, c.ry * 0.8), { fill: "#cbb995", opacity: ".55" }));
    add(P(e(0, c.rx, c.ry), { fill: "none", stroke: ENCRE, "stroke-width": n(borne(c.rx / 18, 0.6, 1.2)), opacity: ".45" }));
  }

  /* ── Câble d'énergie : des panneaux aux modules ── */
  const dCable = courbe(secoue(G.cable, 1, R));
  add(P(dCable, { fill: "none", stroke: ENCRE, "stroke-width": "3", opacity: ".5" }), P(dCable, { fill: "none", stroke: "#cdb47c", "stroke-width": "1.2" }));
  add(P(G.cable.slice(1, -1).map(([x, y]) => `M${n(x)} ${n(y + 1)}v-6`).join(""), { stroke: ENCRE, "stroke-width": "1.4" }));

  /* ── Traces de roues et rover ── */
  for (const dy of [0, 7]) add(P(courbe(G.traces.map(([x, y]) => [x, y + dy])), { fill: "none", stroke: "#4a463f", "stroke-width": "1.3", "stroke-dasharray": "1.5 3.2", opacity: ".55" }));
  {
    const { x, y } = G.rover;
    add(P(ligne([[x + 26, y - 2], [x + 160, y + 1], [x + 160, y + 6], [x - 24, y + 4]], true), { fill: ENCRE, opacity: ".45" }));
    add(
      `<g transform="translate(${x} ${y})">`,
      P("M-32 -11V-22Q-32 -30 -24 -30H22Q30 -30 32 -22V-11Z", { fill: "url(#rover)", stroke: ENCRE, "stroke-width": "1.4", "stroke-linejoin": "round" }),
      P("M17 -26H26Q29 -26 29 -22V-17H17Z", { fill: "#ffcf7a", stroke: ENCRE, "stroke-width": ".9" }),
      P("M-32 -15H32M-10 -30V-11", { stroke: ENCRE, "stroke-width": ".7", opacity: ".55" }),
      P(hachures({ x0: 8, y0: -30, x1: 32, y1: -11, angle: 70, pas: 3.2, R }), { stroke: ENCRE, "stroke-width": ".6", opacity: ".4", "clip-path": "url(#c-rover)" }),
      `<g fill="#26252b" stroke="${ENCRE}" stroke-width="1"><circle cx="-22" cy="-6" r="6.5"/><circle cx="0" cy="-6" r="6.5"/><circle cx="22" cy="-6" r="6.5"/></g>`,
      `<g fill="#a39a82"><circle cx="-22" cy="-6" r="1.8"/><circle cx="0" cy="-6" r="1.8"/><circle cx="22" cy="-6" r="1.8"/></g>`,
      P("M-24 -30V-40", { stroke: ENCRE, "stroke-width": "1.2" }),
      `<circle cx="-24" cy="-41" r="2.2" fill="#efe6d0" stroke="${ENCRE}" stroke-width=".8"/>`,
      `</g>`,
    );
    defs.push(`<clipPath id="c-rover"><path d="M-32 -11V-22Q-32 -30 -24 -30H22Q30 -30 32 -22V-11Z"/></clipPath>`);
  }

  /* ── Le grand cratère : lèvre éclairée, fond noir, la glace et le robot ── */
  const K = G.cratere;
  add(P(courbe(secoue(ellipseFermee(K.cx, K.cy - 3, K.rx + 18, K.ry + 11, 40), 1.6, R), true), { fill: "url(#levre)" }));
  add(P(courbe(secoue(ellipse(K.cx, K.cy - 3, K.rx + 18, K.ry + 11, Math.PI * 0.95, Math.PI * 1.62, 16), 1, R)), { fill: "none", stroke: "#f3e3ba", "stroke-width": "1.3", opacity: ".8" }));
  add(P(courbe(secoue(ellipseFermee(K.cx, K.cy, K.rx, K.ry, 40), 1, R), true), { fill: "#07070b" }));
  const arcParoi = ellipse(K.cx, K.cy, K.rx, K.ry, -1.75, 0.32, 24);
  const dedans = arcParoi.map(([x, y], i) => {
    const u = i / (arcParoi.length - 1);
    const k = 0.3 * Math.sin(Math.PI * u);
    return [x + (K.cx - x) * k, y + (K.cy - y) * k * 1.4];
  });
  add(P(courbe(arcParoi) + courbe([...dedans].reverse(), false, "L") + "Z", { fill: "url(#paroi)" }));
  add(P(hachures({ x0: 300, y0: 520, x1: 500, y1: 600, angle: 115, pas: 5, R }), { stroke: ENCRE, "stroke-width": ".8", opacity: ".5", "clip-path": "url(#c-paroi)" }));
  defs.push(`<clipPath id="c-paroi"><path d="${courbe(arcParoi) + courbe([...dedans].reverse(), false, "L")}Z"/></clipPath>`);
  // faisceau du phare et éclats de glace
  add(P(ligne(G.faisceau, true), { fill: "url(#faisceau)", "clip-path": "url(#c-cuvette)" }));
  add(P(G.glaceNoire.map(([x, y, r]) => `M${n(x)} ${n(y)}h${n(r)}`).join(""), { stroke: "#8ea2df", "stroke-width": "1.2", "stroke-linecap": "round", opacity: ".4" }));
  add(P(G.glace.map(([x, y, r]) => `M${n(x)} ${n(y - r * 1.6)}l${n(r * 0.7)} ${n(r * 1.6)}l${n(-r * 0.7)} ${n(r * 1.6)}l${n(-r * 0.7)} ${n(-r * 1.6)}z`).join(""), { fill: "#f1f6ff", opacity: ".9" }));
  // conduite de l'eau, dans le noir puis sur la plaine
  const dConduite = courbe(secoue(G.conduite, 0.8, R));
  add(P(dConduite, { fill: "none", stroke: "#5a5143", "stroke-width": "1.8" }));
  const dehors = courbe(secoue(G.conduite.slice(5), 0.8, R));
  add(P(dehors, { fill: "none", stroke: ENCRE, "stroke-width": "3.2", opacity: ".5" }), P(dehors, { fill: "none", stroke: "#cfb98a", "stroke-width": "1.4" }));
  // le robot récolteur
  {
    const { x, y, s: k } = G.robot;
    add(
      `<g transform="translate(${x} ${y}) scale(${k})">`,
      `<rect x="-17" y="-8" width="34" height="8" rx="4" fill="#232227" stroke="#7d7260" stroke-width=".8"/>`,
      P("M-12 -4h.01M-6 -4h.01M0 -4h.01M6 -4h.01M12 -4h.01", { stroke: "#6b6152", "stroke-width": "2.2", "stroke-linecap": "round" }),
      P("M-13 -8V-19H12L14 -8Z", { fill: "#46423c", stroke: "#0a0a0d", "stroke-width": "1" }),
      P("M-13 -19H12", { stroke: "#cdb68b", "stroke-width": "1.1" }),
      `<circle cx="-21" cy="-6" r="7" fill="#29282a" stroke="#ad9c7b" stroke-width="1.2"/>`,
      P("M-21 -13V1M-28 -6H-14M-26 -11L-16 -1M-26 -1L-16 -11", { stroke: "#8a7b63", "stroke-width": ".8" }),
      P("M-13 -14L-19 -10", { stroke: "#ad9c7b", "stroke-width": "1.6" }),
      P("M-9 -19V-25", { stroke: "#8a7b63", "stroke-width": "1.4" }),
      `<circle cx="-10.5" cy="-25.5" r="2.4" fill="#fff4d2"/>`,
      `<circle cx="8" cy="-15" r="1.3" fill="#ffb24d"/>`,
      P("M10 -19L13 -28", { stroke: "#8a7b63", "stroke-width": ".9" }),
      `</g>`,
    );
  }
  add(P(courbe(secoue(ellipseFermee(K.cx, K.cy, K.rx, K.ry, 40), 1, R), true), { fill: "none", stroke: ENCRE, "stroke-width": "2" }));

  /* ── La base : ombres longues, modules reliés, hublots chauds, antenne tournée vers la Terre ── */
  const B = G.base;
  // lumière des hublots posée sur le sol, devant la base
  add(`<ellipse cx="862" cy="471" rx="48" ry="6.5" fill="url(#halo)" opacity=".75"/><ellipse cx="1012" cy="478" rx="66" ry="8" fill="url(#halo)" opacity=".85"/><ellipse cx="1163" cy="471" rx="46" ry="6.5" fill="url(#halo)" opacity=".75"/>`);
  // ombres portées, très longues vers la droite
  add(P(ligne([[1080, 456], [1290, 459], [1290, 474], [1080, 469]], true), { fill: ENCRE, opacity: ".5" }));
  add(P(ligne([[912, 459], [1000, 462], [1000, 470], [912, 467]], true), { fill: ENCRE, opacity: ".4" }));

  const cylindre = ({ x0, x1, cy, r }) => {
    const haut = cy - r;
    const bas = cy + r;
    const rc = r * 0.34;
    const corps = `M${n(x0)} ${n(haut)}H${n(x1)}A${n(rc)} ${n(r)} 0 0 1 ${n(x1)} ${n(bas)}H${n(x0)}Z`;
    let o = P(corps, { fill: "url(#cyl)", stroke: ENCRE, "stroke-width": "1.6", "stroke-linejoin": "round" });
    let nerv = "";
    for (let x = x0 + 24; x < x1 - 6; x += 26) nerv += `M${n(x)} ${n(haut + 1)}Q${n(x + rc * 0.9)} ${n(cy)} ${n(x)} ${n(bas - 1)}`;
    o += P(nerv, { fill: "none", stroke: ENCRE, "stroke-width": ".8", opacity: ".32" });
    o += P(`M${n(x0)} ${n(bas - r * 0.3)}H${n(x1 + rc * 0.7)}`, { stroke: ENCRE, "stroke-width": ".7", opacity: ".25" });
    o += `<ellipse cx="${n(x0)}" cy="${n(cy)}" rx="${n(rc)}" ry="${n(r)}" fill="#f5ecd8" stroke="${ENCRE}" stroke-width="1.6"/>`;
    o += `<ellipse cx="${n(x0)}" cy="${n(cy)}" rx="${n(rc * 0.55)}" ry="${n(r * 0.62)}" fill="none" stroke="${ENCRE}" stroke-width=".8" opacity=".45"/>`;
    return o;
  };
  const talus = (x0, x1, y) => {
    const d = `M${n(x0 - 8)} ${n(y + 2)}Q${n(x0 - 2)} ${n(y - 12)} ${n(x0 + 14)} ${n(y - 13)}H${n(x1 - 12)}Q${n(x1 + 4)} ${n(y - 12)} ${n(x1 + 10)} ${n(y + 2)}Z`;
    let sacs = "";
    for (let x = x0 + 6; x < x1 - 4; x += 11) sacs += `M${n(x)} ${n(y - 6)}q5 -3 10 0`;
    return P(d, { fill: "#9a917f", stroke: ENCRE, "stroke-width": "1.1", opacity: ".98" }) + P(sacs, { fill: "none", stroke: ENCRE, "stroke-width": ".7", opacity: ".4" });
  };
  add(cylindre(B.D));
  {
    const { cx, sol, rx, h } = B.B;
    const dome = `M${cx - rx} ${sol}A${rx} ${h} 0 0 1 ${cx + rx} ${sol}Z`;
    add(P(dome, { fill: "url(#dome)" }));
    let couches = "";
    for (let k = 1; k <= 6; k++) {
      const yk = sol - k * 13;
      const dx = rx * Math.sqrt(Math.max(0, 1 - ((sol - yk) / h) ** 2));
      couches += `M${n(cx - dx + 1.5)} ${n(yk)}Q${n(cx)} ${n(yk + 5)} ${n(cx + dx - 1.5)} ${n(yk)}`;
    }
    add(P(couches, { fill: "none", stroke: ENCRE, "stroke-width": ".8", opacity: ".3" }));
    defs.push(`<clipPath id="c-dome"><path d="${dome}"/></clipPath>`);
    add(P(hachures({ x0: cx + 10, y0: sol - h, x1: cx + rx, y1: sol, angle: 72, pas: 4.5, R }), { stroke: ENCRE, "stroke-width": ".7", opacity: ".35", "clip-path": "url(#c-dome)" }));
    add(P(`M${cx - rx + 3} ${sol - 8}A${rx - 3} ${h - 8} 0 0 1 ${cx - 16} ${sol - h + 1}`, { fill: "none", stroke: "#f6e9c4", "stroke-width": "1.5", opacity: ".7" }));
    add(P(dome, { fill: "none", stroke: ENCRE, "stroke-width": "2" }));
  }
  for (const c of [B.ab, B.bc]) add(cylindre(c));
  add(cylindre(B.A), cylindre(B.C));
  add(talus(B.A.x0, B.A.x1, B.sol), talus(B.C.x0, B.C.x1 + 8, B.sol + 1));
  // sas du dôme, éclairé
  {
    const { x, sol, l, h } = G.porte;
    add(P(`M${x - l / 2 - 3} ${sol}V${sol - h + l / 2}A${l / 2 + 3} ${l / 2 + 3} 0 0 1 ${x + l / 2 + 3} ${sol - h + l / 2}V${sol}Z`, { fill: "#2b2a30", stroke: ENCRE, "stroke-width": "1.3" }));
    add(P(`M${x - l / 2} ${sol}V${sol - h + l / 2}A${l / 2} ${l / 2} 0 0 1 ${x + l / 2} ${sol - h + l / 2}V${sol}Z`, { fill: "url(#vitre)" }));
    add(P(`M${x} ${sol}V${sol - h + 2}`, { stroke: "#8a5b22", "stroke-width": ".8", opacity: ".6" }));
  }
  // halos puis hublots
  add(...G.hublots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${n(r * 3.6)}" fill="url(#halo)"/>`));
  for (const [x, y, r] of G.hublots) {
    add(`<circle cx="${x}" cy="${y}" r="${n(r + 1.9)}" fill="#2b2a30" stroke="${ENCRE}" stroke-width="1.2"/>`, `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#vitre)"/>`);
    add(P(`M${n(x - r * 0.55)} ${n(y - r * 0.1)}A${n(r * 0.62)} ${n(r * 0.62)} 0 0 1 ${n(x + r * 0.05)} ${n(y - r * 0.6)}`, { stroke: "#fffaf0", "stroke-width": ".9", fill: "none", opacity: ".8" }));
  }
  // antenne, tournée vers la Terre
  {
    const A = G.antenne;
    const p = A.plat;
    add(P(ligne([[A.x + 1, A.sol - 1], [1290, A.sol + 1], [1290, A.sol + 4], [A.x + 1, A.sol + 3]], true), { fill: ENCRE, opacity: ".5" }));
    add(P(`M${A.x - 11} ${A.sol}L${A.x} ${A.sol - 18}L${A.x + 11} ${A.sol}`, { fill: "none", stroke: ENCRE, "stroke-width": "1.6", "stroke-linejoin": "round" }));
    add(P(`M${A.x} ${A.sol}V${A.haut}L${p.cx} ${p.cy}`, { fill: "none", stroke: ENCRE, "stroke-width": "2.6", "stroke-linejoin": "round" }), P(`M${A.x - 1} ${A.sol - 3}V${A.haut + 2}`, { stroke: "#ead8a8", "stroke-width": ".9", opacity: ".8" }));
    add(
      `<g transform="rotate(${p.rot} ${p.cx} ${p.cy})">`,
      `<ellipse cx="${p.cx}" cy="${p.cy}" rx="${p.rx}" ry="${p.ry}" fill="url(#parabole)" stroke="${ENCRE}" stroke-width="1.4"/>`,
      `<ellipse cx="${p.cx}" cy="${p.cy - 1.5}" rx="${p.rx - 6}" ry="${p.ry - 4}" fill="none" stroke="${ENCRE}" stroke-width=".7" opacity=".45"/>`,
      P(`M${p.cx - p.rx + 3} ${p.cy - 2}L${p.cx} ${p.cy - 22}L${p.cx + p.rx - 3} ${p.cy - 2}M${p.cx} ${p.cy}V${p.cy - 22}`, { fill: "none", stroke: ENCRE, "stroke-width": "1", "stroke-linejoin": "round" }),
      `<circle cx="${p.cx}" cy="${p.cy - 23}" r="2" fill="${ENCRE}"/>`,
      `</g>`,
    );
  }

  /* ── Rochers : face éclairée à gauche, ombre longue à droite ── */
  for (const k of G.rochers) {
    add(P(ligne([[k.x + k.w * 0.3, k.y - 1], [k.x + k.w * 0.5 + k.ombre, k.y + 1], [k.x + k.w * 0.5 + k.ombre * 0.9, k.y + 3.5], [k.x - k.w * 0.25, k.y + 2.5]], true), { fill: ENCRE, opacity: ".45" }));
    add(P(ligne(k.pts, true), { fill: "#6e675d" }), P(ligne(k.lumiere, true), { fill: "#d6c29b" }), P(ligne(k.pts, true), { fill: "none", stroke: ENCRE, "stroke-width": n(borne(k.w / 16, 0.8, 1.5)), "stroke-linejoin": "round" }));
  }

  add(`<rect width="${W}" height="${H}" fill="url(#vignette)"/>`);
  return { defs, corps: s };
}

/* ═════════════════════════ Version « croquis » : crayon graphite sur papier ivoire ═════════════════════════ */

function dessinCrayon(G) {
  const R = alea(2026);
  const defs = [];
  const det = []; // le dessin : s'efface vers la droite (masque de fondu)
  const cons = []; // traits de construction et pointillés : ce qui reste à droite

  defs.push(
    `<radialGradient id="papier" cx=".42" cy=".44" r=".78"><stop offset="0" stop-color="#f5eddd"/><stop offset=".7" stop-color="#efe5d0"/><stop offset="1" stop-color="#e1d3b6"/></radialGradient>`,
    `<linearGradient id="fondu" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop offset=".43" stop-color="#fff"/><stop offset=".53" stop-color="#b4b4b4"/><stop offset=".63" stop-color="#4a4a4a"/><stop offset=".72" stop-color="#000"/></linearGradient>`,
    `<mask id="m-fondu" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#fondu)"/></mask>`,
  );
  const style =
    ".g{fill:none;stroke:#36342f;stroke-linecap:round;stroke-linejoin:round}" +
    ".f{stroke-width:.6;opacity:.5}.m{stroke-width:.95;opacity:.72}.e{stroke-width:1.45;opacity:.88}" +
    ".c{fill:none;stroke:#5d5950;stroke-width:.7;stroke-linecap:round;opacity:.42}" +
    ".p{stroke-dasharray:1.5 5}.t{stroke-dasharray:9 7}";

  /** Un trait de crayon : 1 à 3 passages légèrement décalés, qui débordent un peu aux extrémités. */
  const trait = (pts, cls, { ferme = false, amp = 1.1, passes = 2, deborde = 3, droit = false } = {}) => {
    let base = pts;
    if (!ferme && deborde && pts.length >= 2) {
      const a = pts[0];
      const b = pts[1];
      const y = pts[pts.length - 2];
      const z = pts[pts.length - 1];
      const la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const lz = Math.hypot(z[0] - y[0], z[1] - y[1]) || 1;
      const debut = [a[0] - ((b[0] - a[0]) / la) * deborde, a[1] - ((b[1] - a[1]) / la) * deborde];
      const fin = [z[0] + ((z[0] - y[0]) / lz) * deborde, z[1] + ((z[1] - y[1]) / lz) * deborde];
      base = [debut, ...pts.slice(1, -1), fin];
    }
    let d = "";
    for (let p = 0; p < passes; p++) d += droit ? ligne(secoue(base, amp, R), ferme) : courbe(secoue(base, amp, R), ferme);
    return `<path class="g ${cls}" d="${d}"/>`;
  };
  const droite = (x1, y1, x2, y2, cls, o = {}) => trait([[x1, y1], [x2, y2]], cls, o);
  /** Opacité propre (l'attribut `opacity` serait écrasé par les classes). */
  const op = (v) => `style="opacity:${v}"`;

  /* ── Étoiles, à gauche seulement : petites croix de crayon ── */
  det.push(`<path class="g f" d="${G.etoiles.filter((e) => e.x < 760).map((e) => `M${n(e.x - 1.6 - e.r)} ${n(e.y)}h${n(3.2 + 2 * e.r)}M${n(e.x)} ${n(e.y - 1.6 - e.r)}v${n(3.2 + 2 * e.r)}`).join("")}"/>`);
  // un voile de graphite très léger sur le ciel, en haut à gauche
  defs.push(`<clipPath id="c-ciel"><path d="M0 0H760${courbe([...G.crete].reverse(), false, "L")}V0Z"/></clipPath>`);
  det.push(`<path class="g f" clip-path="url(#c-ciel)" ${op(0.13)} d="${hachures({ x0: 0, y0: 0, x1: 560, y1: 230, angle: 24, pas: 11, R, jeu: 0.5, manque: 0.4, coupe: 420, coupeJ: 200 })}"/>`);

  /* ── Massifs lointains ── */
  det.push(trait(morceau(G.loin, 548, 900), "m", { amp: 1 }));
  defs.push(`<clipPath id="c-loin"><path d="${courbe(morceau(G.loin, 548, 1290))}L1290 360L548 360Z"/></clipPath>`);
  det.push(`<path class="g f" clip-path="url(#c-loin)" d="${hachures({ x0: 600, y0: 270, x1: 900, y1: 360, angle: 70, pas: 4.2, R, jeu: 0.4, coupe: 840, coupeJ: 80 })}"/>`);
  cons.push(trait(morceau(G.loin, 760, 1290), "c t", { amp: 0.6, passes: 1 }));
  cons.push(`<path class="c" ${op(0.3)} d="M560 300H1280"/>`);

  /* ── La crête : arête appuyée, versant à l'ombre hachuré ── */
  det.push(trait(G.crete, "e", { amp: 1.2 }));
  det.push(trait(G.crete.map(([x, y]) => [x, y + lerp(24, 6, borne(x / 720, 0, 1))]), "f", { amp: 2, passes: 1 }));
  defs.push(`<clipPath id="c-ombre"><path d="${courbe(G.ombreCrete, true)}"/></clipPath>`);
  det.push(`<path class="g m" clip-path="url(#c-ombre)" d="${hachures({ x0: 300, y0: 226, x1: 780, y1: 450, angle: 62, pas: 5, R, jeu: 0.45, coupe: 700, coupeJ: 120 })}"/>`);
  det.push(`<path class="g f" clip-path="url(#c-ombre)" d="${hachures({ x0: 380, y0: 250, x1: 780, y1: 450, angle: -28, pas: 6.5, R, jeu: 0.5, coupe: 620, coupeJ: 140 })}"/>`);
  for (const r of G.ravines) {
    det.push(trait(r, "m", { amp: 1.4, passes: 1 }));
    let h = "";
    for (let i = 0; i < r.length - 1; i++) {
      const [x0, y0] = r[i];
      const [x1, y1] = r[i + 1];
      for (let t = 0.1; t < 1; t += 0.22) {
        const x = lerp(x0, x1, t) + 2;
        const y = lerp(y0, y1, t);
        h += `M${n(x)} ${n(y)}l${n(5 + R() * 4)} ${n(3 + R() * 2)}`;
      }
    }
    det.push(`<path class="g f" d="${h}"/>`);
  }
  // pied de la crête, à peine
  det.push(trait(morceau(G.plaine, -10, 760), "f", { amp: 2.4, passes: 1 }));

  /* ── Mâts de panneaux ── */
  for (const m of G.mats) {
    const haut = m.y - m.h;
    const bas = m.y - m.h * 0.3;
    const w = 12;
    det.push(droite(m.x, m.y, m.x, haut - 7, "e", { amp: 0.7 }));
    det.push(trait([[m.x - 10, m.y + 3], [m.x, m.y - 13], [m.x + 10, m.y + 3]], "m", { amp: 0.8, passes: 1, deborde: 2, droit: true }));
    det.push(trait([[m.x - w, haut + 3], [m.x + w, haut - 2], [m.x + w, bas - 2], [m.x - w, bas + 3]], "e", { ferme: true, amp: 0.9, droit: true }));
    let g = `M${n(m.x)} ${n(haut + 0.5)}L${n(m.x)} ${n(bas + 0.5)}`;
    for (let yy = haut + 12; yy < bas - 4; yy += 10) g += `M${n(m.x - w)} ${n(yy + 2.5)}L${n(m.x + w)} ${n(yy - 2.5)}`;
    det.push(`<path class="g f" d="${g}"/>`);
    let ombre = "";
    for (let x = m.x + 1.5; x < m.x + w - 0.5; x += 2.4) {
      const t = (x - (m.x - w)) / (2 * w);
      ombre += `M${n(x)} ${n(haut + 3 - 5 * t + 1)}L${n(x)} ${n(bas + 3 - 5 * t - 1)}`;
    }
    det.push(`<path class="g f" d="${ombre}"/>`);
    // ombre portée : hachures serrées le long de l'arête
    const L = m.h * 2.1;
    let o = "";
    for (let t = 0; t < 1; t += 0.035) {
      const x = m.x + 3 + L * t;
      const y = lerp(m.y, yProfil(G.crete, m.x + L) + 6, t) + 1;
      o += `M${n(x)} ${n(y)}l${n(3)} ${n(3.5 - t * 1.5)}`;
    }
    det.push(`<path class="g m" d="${o}"/>`);
  }

  /* ── La plaine : traits de sol, petits cratères, rochers ── */
  let sol = "";
  for (let i = 0; i < 170; i++) {
    const x = R() * 900;
    const y = 372 + R() * 283;
    if (y < yProfil(G.plaine, x) + 8) continue;
    if (((x - G.cratere.cx) / (G.cratere.rx + 22)) ** 2 + ((y - G.cratere.cy) / (G.cratere.ry + 12)) ** 2 < 1) continue;
    if (x > 690 && x < 790 && y > 450 && y < 500) continue;
    const l = 6 + R() * 22 * (0.4 + (y - 360) / 400);
    sol += `M${n(x)} ${n(y)}l${n(l)} ${n((R() - 0.5) * 2)}`;
  }
  det.push(`<path class="g f" d="${sol}"/>`);
  for (const c of G.crateres) {
    if (c.x > 980) continue;
    det.push(trait(ellipseFermee(c.x, c.y, c.rx, c.ry, 16), "m", { ferme: true, amp: Math.min(1, c.rx * 0.07), passes: 1 }));
    let h = "";
    for (let a = Math.PI * 0.62; a < Math.PI * 1.4; a += 0.2) {
      const x = c.x + Math.cos(a) * c.rx * 0.86;
      const y = c.y + Math.sin(a) * c.ry * 0.8;
      h += `M${n(x)} ${n(y)}l${n(c.rx * 0.28)} ${n(c.ry * 0.1)}`;
    }
    det.push(`<path class="g f" d="${h}"/>`);
  }
  for (const k of G.rochers) {
    const loinADroite = k.x > 860;
    if (loinADroite) {
      cons.push(`<path class="c p" d="${ligne(k.pts, true)}"/>`);
      continue;
    }
    det.push(trait(k.pts, "e", { ferme: true, amp: 0.6, passes: 1, droit: true }));
    let h = "";
    for (let x = k.x + k.w * 0.05; x < k.x + k.w * 0.45; x += 2.4) h += `M${n(x)} ${n(k.y - k.h * 0.55)}l${n(1.5)} ${n(k.h * 0.5)}`;
    for (let x = k.x + k.w * 0.4; x < k.x + k.w * 0.5 + k.ombre; x += 3) h += `M${n(x)} ${n(k.y + 0.5)}l${n(2.6)} ${n(2.2)}`;
    det.push(`<path class="g f" d="${h}"/>`);
  }

  /* ── Câble, conduite, traces : le crayon les abandonne en chemin ── */
  det.push(trait(G.cable, "m t", { amp: 0.8, passes: 1 }));
  det.push(trait(G.conduite.slice(4), "f t", { amp: 0.8, passes: 1 }));
  for (const dy of [0, 7]) det.push(trait(G.traces.map(([x, y]) => [x, y + dy]), "f p", { amp: 0.6, passes: 1 }));

  /* ── Le grand cratère : fond noir de graphite, hachures croisées, le robot ── */
  const K = G.cratere;
  defs.push(`<clipPath id="c-cuvette"><ellipse cx="${K.cx}" cy="${K.cy}" rx="${K.rx}" ry="${K.ry}"/></clipPath>`);
  det.push(`<ellipse cx="${K.cx}" cy="${K.cy}" rx="${K.rx}" ry="${K.ry}" fill="#3b3935" opacity=".36"/>`);
  det.push(`<path class="g m" clip-path="url(#c-cuvette)" d="${hachures({ x0: 28, y0: 492, x1: 496, y1: 640, angle: 32, pas: 3.6, R, jeu: 0.5 })}"/>`);
  det.push(`<path class="g m" clip-path="url(#c-cuvette)" d="${hachures({ x0: 28, y0: 492, x1: 496, y1: 640, angle: -38, pas: 4.4, R, jeu: 0.5 })}"/>`);
  const arcParoi = ellipse(K.cx, K.cy, K.rx, K.ry, -1.75, 0.32, 24);
  const dedans = arcParoi.map(([x, y], i) => {
    const u = i / (arcParoi.length - 1);
    const k = 0.3 * Math.sin(Math.PI * u);
    return [x + (K.cx - x) * k, y + (K.cy - y) * k * 1.4];
  });
  const paroi = courbe(arcParoi) + courbe([...dedans].reverse(), false, "L") + "Z";
  det.push(P(paroi, { fill: "#efe6d2", opacity: ".8" }));
  defs.push(`<clipPath id="c-paroi"><path d="${paroi}"/></clipPath>`);
  det.push(`<path class="g f" clip-path="url(#c-paroi)" d="${hachures({ x0: 300, y0: 500, x1: 500, y1: 600, angle: 110, pas: 3.4, R, jeu: 0.4 })}"/>`);
  det.push(trait(dedans, "f", { amp: 1.5, passes: 1 }));
  det.push(trait(ellipseFermee(K.cx, K.cy, K.rx, K.ry, 40), "e", { ferme: true, amp: 1.6, passes: 3 }));
  det.push(trait(ellipse(K.cx, K.cy - 3, K.rx + 18, K.ry + 11, Math.PI * 0.9, Math.PI * 2.05, 30), "m", { amp: 1.8, passes: 1 }));
  // le faisceau du phare : on le devine, rayons en pointillés ; éclats de glace en petites étoiles
  const [ph, f1, f2] = G.faisceau;
  det.push(P(ligne(G.faisceau, true), { fill: "#f4ecda", opacity: ".72", "clip-path": "url(#c-cuvette)" }));
  det.push(`<path class="g f p" d="${ligne([f1, ph, f2])}M${pt(ph)}L${n((f1[0] + f2[0]) / 2)} ${n((f1[1] + f2[1]) / 2)}"/>`);
  det.push(`<path class="g f" d="${G.glace.map(([x, y, r]) => `M${n(x - r - 1)} ${n(y)}h${n(2 * r + 2)}M${n(x)} ${n(y - r - 1)}v${n(2 * r + 2)}`).join("")}"/>`);
  {
    const { x, y, s: k } = G.robot;
    det.push(
      `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="#f1e8d6" stroke-linecap="round" stroke-linejoin="round">`,
      `<rect x="-17" y="-8" width="34" height="8" rx="4" fill="#2f2d2a" stroke-width=".9"/>`,
      `<path d="M-13 -8V-19H12L14 -8Z" fill="#3c3a35" stroke-width=".9"/>`,
      `<circle cx="-21" cy="-6" r="7" fill="#2f2d2a" stroke-width=".9"/>`,
      `<path d="M-21 -13V1M-28 -6H-14M-13 -14L-19 -10M-9 -19V-25M10 -19L13 -28" stroke-width=".7"/>`,
      `<circle cx="-10.5" cy="-25.5" r="2.2" fill="#f4ecda" stroke="#36342f" stroke-width=".6"/>`,
      `</g>`,
    );
  }

  /* ── Le rover : quelques traits, déjà incertains ── */
  {
    const { x, y } = G.rover;
    det.push(
      `<g transform="translate(${x} ${y})">`,
      trait([[-32, -11], [-32, -24], [-26, -30], [24, -30], [32, -22], [32, -11], [-32, -11]], "m", { amp: 0.8, passes: 1, deborde: 0, droit: true }),
      `<path class="g f" d="M17 -26H26Q29 -26 29 -22V-17H17ZM-24 -30V-40"/>`,
      `<g class="g m"><circle cx="-22" cy="-6" r="6.5"/><circle cx="0" cy="-6" r="6.5"/><circle cx="22" cy="-6" r="6.5"/></g>`,
      `</g>`,
    );
    cons.push(`<path class="c t" d="M${x - 38} ${y + 2}H${x + 40}M${x + 34} ${y + 2}V${y - 34}"/>`);
  }

  /* ── À droite : la base n'est plus que construction ── */
  const B = G.base;
  // fuyantes vers un point de l'horizon
  cons.push(`<path class="c" ${op(0.24)} d="M640 300L1280 476M640 300L1280 424M640 300L1280 382M700 300L1280 560"/>`);
  cons.push(`<path class="c t" d="M780 ${B.sol + 2}H1280M900 540H1280"/>`);
  const cylCons = ({ x0, x1, cy, r }, cls = "c t") => {
    const rc = r * 0.34;
    return `<path class="${cls}" d="M${n(x0)} ${n(cy - r)}H${n(x1)}A${n(rc)} ${n(r)} 0 0 1 ${n(x1)} ${n(cy + r)}H${n(x0)}"/><ellipse class="${cls}" cx="${n(x0)}" cy="${n(cy)}" rx="${n(rc)}" ry="${n(r)}"/><path class="c" ${op(0.22)} d="M${n(x0 - 14)} ${n(cy)}H${n(x1 + 18)}"/>`;
  };
  cons.push(cylCons(B.A), cylCons(B.C), cylCons(B.D, "c p"), cylCons(B.ab, "c p"), cylCons(B.bc, "c p"));
  {
    const { cx, sol, rx, h } = B.B;
    cons.push(`<path class="c t" d="M${cx - rx} ${sol}A${rx} ${h} 0 0 1 ${cx + rx} ${sol}"/>`);
    cons.push(`<path class="c" d="M${cx - rx - 26} ${sol}H${cx + rx + 26}M${cx} ${sol + 10}V${sol - h - 16}M${cx - 6} ${sol - h}h12"/>`);
    cons.push(`<path class="c p" d="M${cx - rx + 8} ${sol - 40}Q${cx} ${sol - 34} ${cx + rx - 8} ${sol - 40}"/>`);
  }
  cons.push(`<g class="c" ${op(0.34)}>${G.hublots.slice(0, 7).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`);
  {
    const A = G.antenne;
    const p = A.plat;
    cons.push(`<path class="c" d="M${A.x} ${A.sol + 6}V${A.haut - 4}"/>`);
    cons.push(`<ellipse class="c t" cx="${p.cx}" cy="${p.cy}" rx="${p.rx}" ry="${p.ry}" transform="rotate(${p.rot} ${p.cx} ${p.cy})"/>`);
  }
  // la Terre : un cercle de construction, son centre, le terminateur en pointillés
  {
    const T = G.terre;
    cons.push(`<circle class="c" cx="${T.cx}" cy="${T.cy}" r="${T.r}"/>`);
    cons.push(`<circle class="c" ${op(0.2)} cx="${T.cx + 1.5}" cy="${T.cy - 1}" r="${T.r + 1.2}"/>`);
    cons.push(`<path class="c" d="M${T.cx - 7} ${T.cy}h14M${T.cx} ${T.cy - 7}v14"/>`);
    cons.push(`<path class="c p" d="M${T.cx} ${T.cy - T.r}A${n(T.r * 0.25)} ${T.r} 0 0 1 ${T.cx} ${T.cy + T.r}"/>`);
  }
  // traînées de graphite de la main qui passe, là où le dessin s'arrête
  det.push(`<ellipse cx="700" cy="520" rx="120" ry="26" fill="#6d685d" opacity=".07" transform="rotate(-8 700 520)"/><ellipse cx="640" cy="350" rx="80" ry="18" fill="#6d685d" opacity=".06"/>`);

  return { defs, style, corps: [`<rect width="${W}" height="${H}" fill="url(#papier)"/>`, `<g mask="url(#m-fondu)">`, ...det, `</g>`, `<g>`, ...cons, `</g>`] };
}

/* ═════════════════════════ Écriture ═════════════════════════ */

const svg = ({ defs, style = "", corps }, legende) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
  `<!-- Mémoires de 2046 · souvenir de 2046 (scénario imaginé) · ${legende} · généré par scripts/dessins/souvenir-lune.mjs -->` +
  (style ? `<style>${style}</style>` : "") +
  `<defs>${defs.join("")}</defs>` +
  corps.join("") +
  `</svg>\n`;

fs.mkdirSync(SORTIE, { recursive: true });
const fichiers = [
  ["souvenir-lune.svg", svg(dessinEncre(GEO), "encre et lavis")],
  ["souvenir-lune-trait.svg", svg(dessinCrayon(GEO), "croquis au crayon")],
];
for (const [nom, contenu] of fichiers) {
  fs.writeFileSync(path.join(SORTIE, nom), contenu);
  console.log(`${nom.padEnd(26)} ${(Buffer.byteLength(contenu) / 1024).toFixed(1)} Ko`);
}

/* Repères utiles aux données (src/data/souvenir.ts) et au zoom final (PhotoStage.module.css). */
const pc = (v, max) => `${((v / max) * 100).toFixed(1)}%`;
const hub = GEO.hublots.slice(0, 7);
const centreHublots = [hub.reduce((a, h) => a + h[0], 0) / hub.length, hub.reduce((a, h) => a + h[1], 0) / hub.length];
console.log("\nTRAJET a (câble)    :", courbe(GEO.cable));
console.log("TRAJET b (conduite) :", courbe(GEO.conduite));
console.log("Glace (ancre 2)     :", GEO.glace.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join("  "));
console.log("Centre des hublots  :", centreHublots.map(Math.round).join(","), `→ ${pc(centreHublots[0], W)} ${pc(centreHublots[1], H)}`);
console.log("Terre               :", `${GEO.terre.cx},${GEO.terre.cy} r${GEO.terre.r} → ${pc(GEO.terre.cx, W)} ${pc(GEO.terre.cy, H)}`);

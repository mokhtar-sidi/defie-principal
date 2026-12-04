#!/usr/bin/env node
/**
 * Sonde de performance d'une page (une aile du musée) : octets transférés (JS, total), puis défilement de toute la page
 * pendant --seconds secondes en mesurant la durée de chaque image et les tâches longues (> 50 ms).
 *
 *   node scripts/perf.mjs --url http://localhost:3046/sante [--runs 3] [--seconds 10] [--mobile] [--attente 1000]
 * --attente : délai (ms) entre le chargement et le début de la mesure.
 * --vsync   : mesure à la cadence réelle de l'écran (sinon : débit maximal, synchronisation coupée).
 * --detail  : liste chaque tâche longue (instant, durée, position du défilement en hauteurs d'écran).
 *
 * Rendu par le GPU par défaut du système (ANGLE/OpenGL ; sur le poste de mesure, Radeon 780M intégrée).
 * Chaque passage part d'un profil vierge (cache froid).
 */
import puppeteer from "puppeteer-core";

const opt = { runs: "3", seconds: "10" };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith("--")) continue;
  const k = argv[i].slice(2);
  opt[k] = k === "mobile" || k === "vsync" || k === "detail" ? true : argv[++i];
}
if (!opt.url) {
  console.error("--url est obligatoire");
  process.exit(1);
}
const pct = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return +s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))].toFixed(2);
};

const res = [];
for (let r = 0; r < +opt.runs; r++) {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
    headless: true,
    // --vsync : cadence réelle d'un écran (60 Hz), le critère de fluidité ressenti par le visiteur ;
    // sans : le navigateur pousse un maximum d'images (débit), au risque de saturer la file du GPU.
    args: ["--no-sandbox", "--use-angle=gl", "--ignore-gpu-blocklist", ...(opt.vsync ? [] : ["--disable-frame-rate-limit", "--disable-gpu-vsync"])],
  });
  const page = await browser.newPage();
  // compte les appels de dessin WebGL : prouve que la scène 3D est bien rendue pendant la mesure
  await page.evaluateOnNewDocument(() => {
    window.__draws = 0;
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!C) continue;
      for (const m of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
        const f = C.prototype[m];
        if (!f) continue;
        C.prototype[m] = function (...a) {
          window.__draws++;
          return f.apply(this, a);
        };
      }
    }
  });
  if (opt.mobile) await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  else await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  const types = new Map();
  let js = 0;
  let total = 0;
  cdp.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
  cdp.on("Network.loadingFinished", (e) => {
    total += e.encodedDataLength;
    if (types.get(e.requestId) === "Script") js += e.encodedDataLength;
  });
  await page.goto(opt.url, { waitUntil: "load", timeout: 60000 });
  await new Promise((r) => setTimeout(r, +(opt.attente ?? 1000)));
  const m = await page.evaluate(async (sec) => {
    const longues = [];
    const ou = [];
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => {
        longues.push(e.duration);
        ou.push([Math.round(e.startTime - t0debut), Math.round(e.duration), +(scrollY / innerHeight).toFixed(1)]);
      }),
    ).observe({ type: "longtask", buffered: false });
    const t0debut = performance.now();
    // défilement instantané : avec « scroll-behavior: smooth », chaque scrollTo lancerait une animation
    // aussitôt annulée par la suivante, et la page ne bougerait pas (défaut constaté sur cette sonde)
    document.documentElement.style.scrollBehavior = "auto";
    const max = document.documentElement.scrollHeight - innerHeight;
    const frames = [];
    const d0 = window.__draws;
    let last = performance.now();
    const t0 = last;
    await new Promise((done) => {
      const tick = (t) => {
        frames.push(t - last);
        last = t;
        const k = Math.min(1, (t - t0) / (sec * 1000));
        window.scrollTo(0, k * max);
        if (k < 1) requestAnimationFrame(tick);
        else done();
      };
      requestAnimationFrame(tick);
    });
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null;
    return { frames, longues, ou, fcp, dom: document.getElementsByTagName("*").length, draws: window.__draws - d0 };
  }, +opt.seconds);
  await browser.close();
  res.push({
    run: r + 1,
    fcpMs: m.fcp && Math.round(m.fcp),
    jsKo: Math.round(js / 1024),
    totalKo: Math.round(total / 1024),
    noeudsDom: m.dom,
    images: m.frames.length,
    fps: +(m.frames.length / +opt.seconds).toFixed(1),
    p50: pct(m.frames, 50),
    p95: pct(m.frames, 95),
    p99: pct(m.frames, 99),
    dessinsParImage: m.frames.length ? Math.round(m.draws / m.frames.length) : 0,
    tachesLongues: m.longues.length,
    tacheMaxMs: m.longues.length ? Math.round(Math.max(...m.longues)) : 0,
    ...(opt.detail ? { longuesOu: m.ou } : {}),
  });
}
console.log(JSON.stringify({ url: opt.url, mobile: !!opt.mobile, res }, null, 1));

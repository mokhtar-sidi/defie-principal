#!/usr/bin/env node
/**
 * Capture d'écran + diagnostic d'une page (Chrome headless avec WebGL logiciel SwiftShader).
 *
 * Exemples :
 *   node scripts/shot.mjs --url http://localhost:3000/plan --out .shots/plan.png
 *   node scripts/shot.mjs --url http://localhost:3000/ --mobile --scroll 0%,50%,100% --out .shots/home-m.png
 *   node scripts/shot.mjs --url http://localhost:3000/carnet --press Tab,Tab,Enter --out .shots/kbd.png
 *   node scripts/shot.mjs --url "http://localhost:3000/plan?mode=light" --reduced-motion --out .shots/plan-light.png
 *
 * Options :
 *   --url         (obligatoire)
 *   --out         fichier PNG (défaut .shots/shot.png) ; avec plusieurs --scroll : out-1.png, out-2.png…
 *   --w --h       viewport (défaut 1440×900 ; 390×844 avec --mobile)
 *   --mobile      émulation téléphone (tactile, 390 px)
 *   --dpr         device pixel ratio (défaut 1)
 *   --wait        ms d'attente après chargement (défaut 3000, la 3D logicielle est lente)
 *   --scroll      liste de positions : "0%,50%,100%" (fraction du scroll max) ou "0,800,1600" (px)
 *   --settle      ms d'attente après chaque scroll (défaut 1800 : caméras amorties)
 *   --click       sélecteur CSS à cliquer avant la capture (puis --click-wait ms, défaut 1500)
 *   --press       touches à presser, ex. "Tab,Tab,Enter"
 *   --eval        JavaScript exécuté dans la page, résultat imprimé
 *   --reduced-motion   émule prefers-reduced-motion: reduce
 *   --full        capture de page entière
 *   --timeout     ms de timeout de navigation (défaut 120000)
 *
 * Sortie : JSON de diagnostic (erreurs console, débordement horizontal, canvas, WebGL…).
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const FLAGS = new Set(["mobile", "reduced-motion", "full"]);
const opt = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith("--")) continue;
  const k = argv[i].slice(2);
  opt[k] = FLAGS.has(k) ? true : argv[++i];
}
if (!opt.url) {
  console.error("Erreur : --url est obligatoire (voir l'en-tête du script).");
  process.exit(1);
}

const mobile = !!opt.mobile;
const W = +(opt.w ?? (mobile ? 390 : 1440));
const H = +(opt.h ?? (mobile ? 844 : 900));
const wait = +(opt.wait ?? 3000);
const settle = +(opt.settle ?? 1800);
const out = opt.out ?? ".shots/shot.png";
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-angle=swiftshader",
    "--use-gl=angle",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--enable-webgl",
    "--hide-scrollbars",
    "--force-color-profile=srgb",
    "--autoplay-policy=no-user-gesture-required",
  ],
});

const report = { url: opt.url, viewport: `${W}x${H}`, errors: [], warnings: [], failedRequests: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: +(opt.dpr ?? 1), isMobile: mobile, hasTouch: mobile });
  if (mobile) {
    await page.setUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    );
  }
  if (opt["reduced-motion"]) {
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  }
  page.on("console", (m) => {
    const t = m.type();
    const txt = m.text();
    if (/favicon|Download the React DevTools|\[HMR\]|\[Fast Refresh\]/i.test(txt)) return;
    if (t === "error") report.errors.push(txt.slice(0, 400));
    else if (t === "warning") report.warnings.push(txt.slice(0, 300));
  });
  page.on("pageerror", (e) => report.errors.push("PAGEERROR: " + String(e.message || e).slice(0, 400)));
  page.on("requestfailed", (r) => {
    const u = r.url();
    if (!/favicon|_next\/webpack-hmr|hot-update/.test(u)) report.failedRequests.push(`${r.failure()?.errorText} ${u}`.slice(0, 200));
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && !/favicon/.test(r.url())) report.failedRequests.push(`HTTP ${r.status()} ${r.url()}`.slice(0, 200));
  });

  const resp = await page.goto(opt.url, { waitUntil: "load", timeout: +(opt.timeout ?? 120000) });
  report.status = resp?.status();
  await new Promise((r) => setTimeout(r, wait));

  if (opt.press) {
    for (const key of String(opt.press).split(",")) {
      await page.keyboard.press(key.trim());
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  if (opt.click) {
    await page.click(String(opt.click));
    await new Promise((r) => setTimeout(r, +(opt["click-wait"] ?? 1500)));
  }
  if (opt.eval) {
    report.eval = await page.evaluate(`(async()=>{ return (${opt.eval}); })()`);
  }

  const info = await page.evaluate(() => {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    let renderer = null;
    if (gl) {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "webgl";
    }
    const de = document.documentElement;
    return {
      title: document.title,
      h1: document.querySelector("h1")?.textContent?.trim().slice(0, 120) ?? null,
      webgl: renderer,
      canvases: document.querySelectorAll("canvas").length,
      scrollHeight: de.scrollHeight,
      overflowX: de.scrollWidth > window.innerWidth + 1,
      scrollWidth: de.scrollWidth,
      sceneState: document.querySelector("[data-scene]")?.getAttribute("data-scene") ?? null,
    };
  });
  Object.assign(report, info);

  const scrolls = opt.scroll ? String(opt.scroll).split(",").map((s) => s.trim()) : [null];
  const files = [];
  for (let i = 0; i < scrolls.length; i++) {
    const s = scrolls[i];
    if (s !== null) {
      await page.evaluate((s) => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const y = s.endsWith("%") ? (parseFloat(s) / 100) * max : parseFloat(s);
        window.scrollTo({ top: y, behavior: "instant" });
      }, s);
      await new Promise((r) => setTimeout(r, settle));
    }
    const file = scrolls.length > 1 ? out.replace(/(\.png)?$/, `-${i + 1}.png`) : out;
    await page.screenshot({ path: file, fullPage: !!opt.full });
    files.push(file);
  }
  report.screenshots = files.map((f) => path.resolve(f));
} catch (e) {
  report.fatal = String(e?.message ?? e);
} finally {
  await browser.close();
}

report.errors = [...new Set(report.errors)].slice(0, 12);
report.warnings = [...new Set(report.warnings)].slice(0, 6);
report.failedRequests = [...new Set(report.failedRequests)].slice(0, 8);
console.log(JSON.stringify(report, null, 2));
process.exit(report.fatal ? 1 : 0);

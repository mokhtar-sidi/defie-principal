/**
 * Page de RÉFÉRENCE autonome de la spécification OpenAPI (« curl-moi ça ») : une seule page HTML écrite ici,
 * sans Swagger UI et sans AUCUNE ressource tierce ni réseau (ni police, ni image, ni feuille de style, ni script
 * externes : CSS et JavaScript en ligne, polices système).
 *
 *   pageReference(spec, descriptionMarkdown, { ecrans, galerie }) → document HTML complet (chaîne)
 *
 *   spec                 objet OpenAPI 3.0.x (seules les $ref internes « #/… » sont suivies)
 *   descriptionMarkdown  description générale en Markdown (à défaut : spec.info.description)
 *   ecrans               facultatif, { nom: texte brut } : un exemple identique à un écran renvoie à sa version
 *                        en couleurs (galerie#nom) et à ecrans/<nom>.txt
 *   galerie              facultatif, adresse de la galerie des écrans (défaut « ./ecrans.html »)
 *
 * Sûreté : tout texte venu de la spécification est échappé. Le mini-convertisseur Markdown (titres, paragraphes,
 * citations, listes imbriquées, tableaux, `code`, blocs ```, **gras**, *italique*, liens) n'accepte aucune balise
 * HTML brute ; les liens ne gardent que http(s), mailto et les adresses relatives.
 */
const METHODES = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];
const RAISONS = { 200: "OK", 201: "Created", 202: "Accepted", 204: "No Content", 301: "Moved Permanently", 302: "Found", 303: "See Other", 304: "Not Modified", 307: "Temporary Redirect", 308: "Permanent Redirect", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 409: "Conflict", 413: "Payload Too Large", 415: "Unsupported Media Type", 422: "Unprocessable Entity", 429: "Too Many Requests", 500: "Internal Server Error", 503: "Service Unavailable" };
const OU = { path: "chemin", query: "query", header: "en-tête", cookie: "cookie" };

const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const valeur = (x) => (typeof x === "string" ? x : JSON.stringify(x));
const nettoyer = (s) => String(s).replace(/[^A-Za-z0-9_-]+/g, "-");
const slugifier = (s) =>
  String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
const texteBrut = (s) => String(s).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*_]/g, "");

/* ───────────── mini-Markdown (sûr : tout est échappé) ───────────── */
const RE_CLOTURE = /^ {0,3}(`{3,}|~{3,})[ \t]*([^`\s]*)[^`]*$/;
const RE_TITRE = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const RE_FILET = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const RE_ITEM = /^( *)([-*+]|\d{1,9}[.)])(?:[ \t]+(.*))?$/;
const RE_CITATION = /^ {0,3}>/;
const RE_SEPARATEUR = /^ *\|? *:?-+:? *(?:\| *:?-+:? *)*\|? *$/;
const vide = (l) => /^\s*$/.test(l);
const retrait = (l) => /^ */.exec(l)[0].length;
const debutTableau = (l, suivante) => l.includes("|") && suivante !== undefined && suivante.includes("-") && RE_SEPARATEUR.test(suivante);
const debutBloc = (l) => RE_CLOTURE.test(l) || RE_TITRE.test(l) || RE_FILET.test(l) || RE_CITATION.test(l) || RE_ITEM.test(l);
const interrompt = (l, suivante) => {
  if (RE_CLOTURE.test(l) || RE_TITRE.test(l) || RE_FILET.test(l) || RE_CITATION.test(l) || debutTableau(l, suivante)) return true;
  const m = RE_ITEM.exec(l);
  return !!m && !!m[3] && (!/\d/.test(m[2]) || parseInt(m[2], 10) === 1);
};
const emphase = (s) =>
  s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>").replace(/(^|[^\w*])\*(?=[^\s*])([^*]*?[^\s*])\*(?![\w*])/g, "$1<em>$2</em>");
function urlSure(u) {
  const t = String(u).trim();
  if (/^(?:https?:\/\/|mailto:)/i.test(t)) return t;
  if (/^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith("//") || t.startsWith("\\")) return null; // javascript:, data:, //hôte…
  return t;
}
function cellules(l) {
  let s = l.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const out = [];
  let cur = "";
  let code = false;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (c === "\\" && s[k + 1] === "|") {
      cur += "|";
      k++;
      continue;
    }
    if (c === "`") code = !code;
    if (c === "|" && !code) {
      out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += c;
  }
  out.push(cur.trim());
  return out;
}

function creerMarkdown({ idUnique, lien }) {
  function ligne(src) {
    const jetons = [];
    const garder = (html) => `\u0000${jetons.push(html) - 1}\u0000`;
    let s = String(src ?? "").replace(/\u0000/g, "");
    s = s.replace(/(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g, (_, _m, code) => garder(`<code>${esc(code.replace(/\n/g, " "))}</code>`));
    s = s.replace(/<((?:https?:\/\/|mailto:)[^\s<>]+)>/gi, (_, u) => garder(`<a href="${esc(lien(u))}">${esc(u)}</a>`));
    s = s.replace(/\[([^\]\n]+)\]\(\s*<?([^()\s<>]+)>?(?:\s+"[^"]*")?\s*\)/g, (_, texte, u) => {
      const sur = urlSure(u);
      return sur === null ? texte : garder(`<a href="${esc(lien(sur))}">${emphase(esc(texte))}</a>`);
    });
    s = emphase(esc(s));
    for (let k = 0; k < 4 && s.includes("\u0000"); k++) s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => jetons[+n]);
    return s;
  }
  const blocCode = (code, langue) =>
    `<div class="bloc-code"><pre tabindex="0" data-copie${langue ? ` data-langue="${esc(langue)}"` : ""}><code>${esc(code)}</code></pre></div>`;

  function liste(L, i, base) {
    const m0 = RE_ITEM.exec(L[i]);
    const ind0 = m0[1].length;
    const ordonnee = /\d/.test(m0[2]);
    const meme = (l) => {
      const m = l !== undefined && RE_ITEM.exec(l);
      return !!m && m[1].length === ind0 && /\d/.test(m[2]) === ordonnee;
    };
    const items = [];
    while (i < L.length && meme(L[i])) {
      const m = RE_ITEM.exec(L[i]);
      const dec = m[1].length + m[2].length + 1;
      const contenu = [m[3] ?? ""];
      for (i++; i < L.length; i++) {
        const l = L[i];
        if (vide(l)) {
          let j = i + 1;
          while (j < L.length && vide(L[j])) j++;
          if (j < L.length && retrait(L[j]) >= dec) {
            contenu.push("");
            continue;
          }
          break;
        }
        if (retrait(l) >= dec) {
          contenu.push(l.slice(dec));
          continue;
        }
        if (debutBloc(l)) break;
        contenu.push(l.trim()); // continuation paresseuse
      }
      items.push(contenu);
      let j = i;
      while (j < L.length && vide(L[j])) j++;
      if (j > i && meme(L[j])) i = j;
    }
    const lis = items.map((c) => {
      let k = 0;
      const texte = [];
      while (k < c.length && !vide(c[k]) && !(k > 0 && debutBloc(c[k]))) texte.push(c[k++]);
      const reste = c.slice(k).join("\n");
      return `<li>${ligne(texte.join("\n"))}${vide(reste) ? "" : "\n" + blocs(reste, base)}</li>`;
    });
    const debut = ordonnee ? parseInt(m0[2], 10) : 1;
    return [ordonnee ? `<ol${debut !== 1 ? ` start="${debut}"` : ""}>${lis.join("")}</ol>` : `<ul>${lis.join("")}</ul>`, i];
  }

  /** base : niveau HTML d'un titre Markdown « # » (« ## » → base + 1…) ; titres : collecte des « ## » pour le sommaire */
  function blocs(src, base = 2, titres = null) {
    const L = String(src ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
    const out = [];
    let i = 0;
    while (i < L.length) {
      const l = L[i];
      let m;
      if (vide(l)) {
        i++;
        continue;
      }
      if ((m = RE_CLOTURE.exec(l))) {
        const marque = m[1];
        const ind = retrait(l);
        const fin = new RegExp(`^ {0,3}\\${marque[0]}{${marque.length},}[ \\t]*$`);
        const corps = [];
        for (i++; i < L.length && !fin.test(L[i]); i++) corps.push(L[i].slice(Math.min(ind, retrait(L[i]))));
        i++;
        out.push(blocCode(corps.join("\n"), m[2]));
        continue;
      }
      if ((m = RE_TITRE.exec(l))) {
        const niveau = Math.min(6, base + m[1].length - 1);
        const id = idUnique(slugifier(texteBrut(m[2])));
        if (titres && m[1].length === 2) titres.push({ id, texte: texteBrut(m[2]) });
        out.push(`<h${niveau} id="${id}">${ligne(m[2])}</h${niveau}>`);
        i++;
        continue;
      }
      if (RE_FILET.test(l)) {
        out.push("<hr>");
        i++;
        continue;
      }
      if (RE_CITATION.test(l)) {
        const q = [];
        for (; i < L.length && RE_CITATION.test(L[i]); i++) q.push(L[i].replace(/^ {0,3}> ?/, ""));
        out.push(`<blockquote>${blocs(q.join("\n"), base)}</blockquote>`);
        continue;
      }
      if (debutTableau(l, L[i + 1])) {
        const tetes = cellules(l);
        const rangees = [];
        for (i += 2; i < L.length && !vide(L[i]) && L[i].includes("|"); i++) rangees.push(cellules(L[i]));
        out.push(
          `<div class="tableau"><table><thead><tr>${tetes.map((c) => `<th scope="col">${ligne(c)}</th>`).join("")}</tr></thead><tbody>${rangees
            .map((r) => `<tr>${tetes.map((_, k) => `<td>${ligne(r[k] ?? "")}</td>`).join("")}</tr>`)
            .join("\n")}</tbody></table></div>`,
        );
        continue;
      }
      if (RE_ITEM.test(l)) {
        const [html, j] = liste(L, i, base);
        out.push(html);
        i = j;
        continue;
      }
      const para = [l.trim()];
      for (i++; i < L.length && !vide(L[i]) && !interrompt(L[i], L[i + 1]); i++) para.push(L[i].trim());
      out.push(`<p>${ligne(para.join("\n"))}</p>`);
    }
    return out.join("\n");
  }
  return { ligne, blocs };
}

/* ───────────── styles et script (en ligne) ───────────── */
const CSS = `:root{color-scheme:light;--ivoire:#f3ebd8;--papier:#fbf8f0;--encre:#14141b;--doux:#4a4739;--indigo:#4a4f9a;--indigo-f:#2a2b5c;--laiton:#c79d48;--filet:#d6c59f;--code:#e6dabd;--focus:#bef264;--mono:"DejaVu Sans Mono","Cascadia Mono",Menlo,Consolas,"Liberation Mono",monospace}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-padding-top:12px}
body{margin:0;background:var(--ivoire);color:var(--encre);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",Arial,sans-serif;overflow-wrap:break-word}
a{color:var(--indigo);text-underline-offset:.15em}
a:hover{color:var(--indigo-f);text-decoration-thickness:2px}
:focus-visible{outline:2px solid #0b0b0f;outline-offset:2px;box-shadow:0 0 0 5px var(--focus);border-radius:3px}
main:focus{outline:none;box-shadow:none}
::selection{background:#dcbd70;color:var(--encre)}
.evitement{position:absolute;left:12px;top:-100px;z-index:9;background:var(--encre);color:var(--ivoire);padding:8px 14px;border-radius:4px}
.evitement:focus{top:12px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
code,pre{font-family:var(--mono)}
code{font-size:.88em;background:var(--code);color:var(--encre);padding:.08em .36em;border-radius:3px;overflow-wrap:anywhere}
.entete{background:var(--encre);color:var(--ivoire);border-bottom:4px solid var(--laiton)}
.entete-in{max-width:1320px;margin:0 auto;padding:26px 20px 22px}
.surtitre{margin:0 0 6px;font-size:.78rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:#d9c48f}
h1{margin:0;font:600 clamp(1.55rem,3.6vw,2.35rem)/1.15 Georgia,"Times New Roman",serif;text-wrap:balance}
.infos{margin:10px 0 0;color:#d8d0bd;font-size:.92rem}
.version{display:inline-block;background:var(--laiton);color:var(--encre);font-weight:700;border-radius:999px;padding:1px 10px;margin-right:6px}
.fichiers ul{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px 10px}
.fichiers a{display:inline-block;color:var(--ivoire);border:1px solid #8a8168;border-radius:4px;padding:5px 11px;text-decoration:none;font-weight:600;font-size:.92rem}
.fichiers a:hover{border-color:var(--laiton);color:#efdba0}
.page{max-width:1320px;margin:0 auto;padding:8px 20px 56px}
main{min-width:0;max-width:980px}
@media (min-width:1100px){.page{display:grid;grid-template-columns:272px minmax(0,1fr);gap:44px}.sommaire{position:sticky;top:0;align-self:start;max-height:100vh;overflow-y:auto;padding:8px 4px 24px 0}}
.sommaire{font-size:.9rem;line-height:1.4}
.sommaire summary{font-weight:700;font-size:.78rem;letter-spacing:.09em;text-transform:uppercase;color:var(--doux);padding:12px 0 8px;cursor:pointer}
.sommaire ul{list-style:none;margin:0;padding:0}
.sommaire a{display:block;padding:3px 6px;border-radius:3px;text-decoration:none;color:var(--encre)}
.sommaire a:hover{background:#e9dec4}
.sommaire .groupe{margin-top:10px}
.sommaire .groupe>a{font-weight:700}
.sommaire ul ul{margin:2px 0 0;padding-left:8px;border-left:2px solid var(--filet)}
.sommaire ul ul a{color:var(--doux)}
.sommaire .liste-schemas{display:flex;flex-wrap:wrap;gap:0 2px}
.m{display:inline-block;min-width:3.4em;margin-right:6px;padding:0 4px;font:700 .68rem/1.6 system-ui,sans-serif;text-align:center;color:#fff;background:var(--mc);border-radius:3px;vertical-align:1px}
.chemin{font-family:var(--mono);font-size:.92em;overflow-wrap:anywhere}
.get{--mc:#4a4f9a}.post{--mc:#41725f}.put{--mc:#7a5a25}.delete{--mc:#9c3d2e}.patch{--mc:#5c4b8a}.head,.options,.trace{--mc:#4a4739}
main h2{margin:44px 0 14px;padding-bottom:8px;border-bottom:2px solid var(--laiton);font:600 1.7rem/1.2 Georgia,"Times New Roman",serif}
main h3{margin:30px 0 10px;font:600 1.25rem/1.3 Georgia,"Times New Roman",serif}
main h4{margin:22px 0 8px;font-size:1.02rem;font-weight:700}
main h5{margin:18px 0 6px;font-size:.98rem;font-weight:700;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
main p,main ul,main ol{margin:0 0 12px}
main ul,main ol{padding-left:1.4em}
main li{margin:3px 0}
blockquote{margin:16px 0;padding:10px 16px;background:var(--papier);border-left:4px solid var(--indigo);border-radius:0 6px 6px 0}
blockquote p:last-child{margin-bottom:0}
hr{border:0;border-top:1px solid var(--filet);margin:24px 0}
.tableau{overflow-x:auto;margin:12px 0 18px}
table{border-collapse:collapse;width:100%;background:var(--papier);font-size:.93rem}
th,td{text-align:left;vertical-align:top;padding:7px 10px;border:1px solid var(--filet)}
th{background:#e9dec4}
pre{margin:8px 0 12px;padding:14px 16px;background:#14141b;color:#f3ebd8;border-radius:6px;overflow-x:auto;font-size:13.5px;line-height:1.45;tab-size:2}
pre code{background:none;color:inherit;padding:0;font-size:inherit;overflow-wrap:normal}
pre.ecran{white-space:pre;line-height:1.24;max-width:calc(80ch + 34px)}
pre.texte{white-space:pre-wrap;overflow-wrap:anywhere}
.bloc-code{position:relative}
.copiable pre{padding-top:40px}
.copier{position:absolute;top:7px;right:7px;font:600 .8rem/1 system-ui,sans-serif;background:var(--laiton);color:var(--encre);border:0;border-radius:4px;padding:6px 10px;cursor:pointer}
.copier:hover{background:#dcbd70}
.op{margin:26px 0 34px;background:var(--papier);border:1px solid var(--filet);border-left:6px solid var(--mc);border-radius:6px;padding:2px 22px 18px}
main .op>h3{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:18px 0 6px;font:600 1.12rem/1.35 var(--mono)}
.methode{font:700 .78rem/1 system-ui,sans-serif;letter-spacing:.05em;color:#fff;background:var(--mc);border-radius:4px;padding:6px 9px}
.var{color:var(--indigo)}
.resume{font-size:1.06rem;font-weight:600}
main .meta{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px;font-size:.82rem;color:var(--doux)}
main .meta li{margin:0;border:1px solid var(--filet);border-radius:999px;padding:1px 9px;background:var(--ivoire)}
main .champs{list-style:none;margin:6px 0 14px;padding:0;border-top:1px solid var(--filet)}
main .champs>li{display:grid;grid-template-columns:minmax(150px,230px) minmax(0,1fr);gap:4px 18px;padding:9px 0;margin:0;border-bottom:1px solid var(--filet)}
.champ-nom>code{font-weight:700;background:none;padding:0;font-size:.95em}
.champ-nom .type{display:block;font-size:.82rem;color:var(--doux)}
.requis{color:#7a2418;font-weight:700;font-size:.82rem}
.option{color:var(--doux);font-size:.82rem}
.champ-detail p{margin:0 0 6px}
.note,.contraintes{font-size:.88rem;color:var(--doux)}
.reponse{margin:12px 0 18px}
.http{font:700 .85rem/1 var(--mono);padding:5px 8px;border-radius:4px;border:1px solid}
.c2{background:#dcebe1;color:#1f3b31;border-color:#a3cbb6}.c3{background:#e1e2f2;color:#2a2b5c;border-color:#9aa0dc}.c4,.c5,.cx{background:#f4ddd6;color:#7a2418;border-color:#e0a89a}
.media{margin:10px 0 6px;font-size:.9rem;color:var(--doux)}
.etiquette{margin:10px 0 4px;font-size:.78rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--doux)}
.exemples{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:6px;margin:6px 0 12px}
.exemples>details[open]{grid-column:1/-1}
details{border:1px solid var(--filet);border-radius:6px;background:#fffdf8;margin:6px 0}
.exemples>details{margin:0}
summary{cursor:pointer;padding:7px 11px;font-size:.9rem;font-weight:600;line-height:1.35}
summary:hover{background:#f3ead6}
details[open]>summary{border-bottom:1px solid var(--filet)}
details>.corps{padding:10px 12px 2px}
.liste-enum{padding:8px 12px;margin:0;display:flex;flex-wrap:wrap;gap:4px}
.ex-pied{font-size:.82rem;color:var(--doux)}
.aussi{font-style:italic}
.pied{max-width:1320px;margin:0 auto;padding:18px 20px 40px;border-top:1px solid var(--filet);color:var(--doux);font-size:.85rem}
@media (max-width:640px){main .champs>li{grid-template-columns:minmax(0,1fr)}.op{padding:2px 14px 14px}pre{font-size:12.5px}main h2{font-size:1.45rem}}`;

const JS = `(function(){
var annonce=document.getElementById("annonce");
document.querySelectorAll("pre[data-copie]").forEach(function(pre){
  var b=document.createElement("button");b.type="button";b.className="copier";b.textContent="Copier";
  b.addEventListener("click",function(){
    var fin=function(msg,lib){b.textContent=lib;annonce.textContent=msg;setTimeout(function(){b.textContent="Copier";},1600);};
    var choisir=function(){var r=document.createRange();r.selectNodeContents(pre);var s=getSelection();s.removeAllRanges();s.addRange(r);fin("Commande sélectionnée : Ctrl+C pour la copier.","Sélectionnée");};
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(pre.textContent).then(function(){fin("Commande copiée.","Copiée");},choisir);else choisir();
  });
  pre.parentNode.classList.add("copiable");pre.parentNode.insertBefore(b,pre);
});
var s=document.querySelector("#sommaire details");
if(s&&window.matchMedia("(max-width: 1099px)").matches)s.open=false;
})();`;

/* ───────────── la page ───────────── */
export function pageReference(spec, descriptionMarkdown, { ecrans = {}, galerie = "./ecrans.html" } = {}) {
  const ids = new Set(["contenu", "sommaire", "presentation", "schemas", "annonce"]);
  const idUnique = (base) => {
    let id = base;
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id);
    return id;
  };
  const lien = (u) => (galerie !== "./ecrans.html" && /^(\.\/)?ecrans\.html(?=$|[#?])/.test(u) ? galerie + u.replace(/^(\.\/)?ecrans\.html/, "") : u);
  const md = creerMarkdown({ idUnique, lien });

  const lireRef = (r) => r.slice(2).split("/").map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~")).reduce((o, k) => o?.[k], spec);
  const resoudre = (o) => {
    const vus = new Set();
    while (o && typeof o === "object" && typeof o.$ref === "string") {
      if (!o.$ref.startsWith("#/") || vus.has(o.$ref)) throw new Error(`reference.mjs : $ref non suivie ou circulaire : ${o.$ref}`);
      vus.add(o.$ref);
      const cible = lireRef(o.$ref);
      if (cible === undefined) throw new Error(`reference.mjs : $ref introuvable : ${o.$ref}`);
      o = cible;
    }
    return o;
  };
  const nomRef = (o) => o.$ref.split("/").pop();
  const aplatir = (schema) => {
    if (!schema) return {};
    if (schema.$ref) return aplatir(resoudre(schema));
    if (schema.allOf?.length === 1) {
      const { allOf, ...propre } = schema;
      return { ...aplatir(allOf[0]), ...propre };
    }
    return schema;
  };

  const parTexte = new Map();
  for (const [nom, texte] of Object.entries(ecrans)) if (!parTexte.has(texte)) parTexte.set(texte, nom);

  /* identifiants réservés avant le rendu de la description (aucune collision possible) */
  const operations = [];
  for (const [chemin, item] of Object.entries(spec.paths ?? {})) {
    for (const methode of Object.keys(item)) {
      if (!METHODES.includes(methode)) continue;
      const o = item[methode];
      const communs = (item.parameters ?? []).filter((p) => !(o.parameters ?? []).some((q) => resoudre(q).name === resoudre(p).name && resoudre(q).in === resoudre(p).in));
      operations.push({ chemin, methode, o, params: [...communs, ...(o.parameters ?? [])].map(resoudre), id: idUnique(`op-${nettoyer(o.operationId ?? `${methode}-${chemin}`)}`) });
    }
  }
  const SANS_TAG = "Autres opérations";
  const tags = (spec.tags ?? []).map((t) => ({ ...t }));
  for (const op of operations) for (const t of op.o.tags ?? []) if (!tags.some((x) => x.name === t)) tags.push({ name: t });
  if (operations.some((op) => !op.o.tags?.length)) tags.push({ name: SANS_TAG });
  for (const t of tags) t.id = idUnique(`tag-${slugifier(t.name)}`);
  const tagsDe = (op) => (op.o.tags?.length ? op.o.tags : [SANS_TAG]);
  const idSchemas = new Map(Object.keys(spec.components?.schemas ?? {}).map((n) => [n, idUnique(`schema-${nettoyer(n)}`)]));

  /* ── types, contraintes, champs ── */
  function libelleType(schema) {
    if (!schema) return "";
    if (schema.$ref) {
      const nom = nomRef(schema);
      const cible = resoudre(schema);
      const lienNom = idSchemas.has(nom) && schema.$ref.startsWith("#/components/schemas/") ? `<a href="#${idSchemas.get(nom)}">${esc(nom)}</a>` : esc(nom);
      const base = cible.type === "array" ? `tableau de ${libelleType(cible.items)}` : cible.type && cible.type !== "object" ? esc(cible.type) : "";
      return base ? `${base} (${lienNom})` : lienNom;
    }
    if (schema.allOf?.length === 1) return libelleType(schema.allOf[0]);
    if (schema.type === "array") return `tableau de ${libelleType(schema.items) || "valeurs"}`;
    return esc(schema.type ?? (schema.properties ? "object" : "")) + (schema.format ? ` (${esc(schema.format)})` : "");
  }
  const v = (x) => `<code>${esc(valeur(x))}</code>`;
  function contraintes(s) {
    const c = [];
    if (s.default !== undefined) c.push(`défaut ${v(s.default)}`);
    if (s.minimum !== undefined && s.maximum !== undefined) c.push(`de ${v(s.minimum)} à ${v(s.maximum)}`);
    else if (s.minimum !== undefined) c.push(`≥ ${v(s.minimum)}`);
    else if (s.maximum !== undefined) c.push(`≤ ${v(s.maximum)}`);
    if (s.minLength !== undefined && s.maxLength !== undefined) c.push(`${esc(s.minLength)} à ${esc(s.maxLength)} caractères`);
    else if (s.maxLength !== undefined) c.push(`≤ ${esc(s.maxLength)} caractères`);
    else if (s.minLength !== undefined) c.push(`≥ ${esc(s.minLength)} caractères`);
    if (s.maxItems !== undefined) c.push(`≤ ${esc(s.maxItems)} éléments`);
    if (s.pattern) c.push(`motif ${v(s.pattern)}`);
    if (s.nullable) c.push(`peut valoir ${v(null)}`);
    if (s.example !== undefined && (s.example === null || typeof s.example !== "object")) c.push(`exemple ${v(s.example)}`);
    return c;
  }
  function enumHtml(valeurs) {
    const items = valeurs.map(v);
    if (valeurs.length <= 8) return `<p class="contraintes">valeurs : ${items.join(" · ")}</p>`;
    return `<details><summary>${valeurs.length} valeurs possibles</summary><p class="liste-enum">${items.join(" ")}</p></details>`;
  }
  function champ({ nom, schema, requis, ou, description }) {
    const s = aplatir(schema);
    const principale = description ?? s.description;
    const note = description && s.description && s.description !== description ? s.description : null;
    const type = [libelleType(schema), ou && esc(ou)].filter(Boolean).join(" · ");
    const etat = requis === true ? ' <span class="requis">requis</span>' : requis === false ? ' <span class="option">facultatif</span>' : "";
    const c = contraintes(s);
    return `<li><div class="champ-nom"><code>${esc(nom)}</code>${etat}${type ? `<span class="type">${type}</span>` : ""}</div><div class="champ-detail">${principale ? md.blocs(principale, 6) : ""}${note ? `<div class="note">${md.blocs(note, 6)}</div>` : ""}${c.length ? `<p class="contraintes">${c.join(" · ")}</p>` : ""}${s.enum ? enumHtml(s.enum) : ""}</div></li>`;
  }
  const listeChamps = (s) => {
    const requis = new Set(s.required ?? []);
    return `<ul class="champs">${Object.entries(s.properties).map(([nom, p]) => champ({ nom, schema: p, requis: requis.has(nom) })).join("")}</ul>`;
  };

  /* ── exemples ── */
  function blocExemple(ex, type, avecCle) {
    const val = ex.valeur;
    const texte = typeof val === "string" ? val : JSON.stringify(val, null, 2);
    const ecran = typeof val === "string" && /^text\/plain/.test(type);
    const nom = typeof val === "string" ? parTexte.get(val) : undefined;
    const pied = [];
    if (avecCle && ex.cle) pied.push(`exemple ${v(ex.cle)}`);
    if (nom) pied.push(`<a href="${esc(lien("./ecrans.html") + "#" + nom)}">voir en couleurs</a>`, `<a href="ecrans/${esc(encodeURIComponent(nom))}.txt">${esc(nom)}.txt</a>`);
    return `<pre class="${ecran ? "ecran" : "texte"}" tabindex="0">${esc(texte)}</pre>${pied.length ? `<p class="ex-pied">${pied.join(" · ")}</p>` : ""}`;
  }
  function rendreExemples(mt, type) {
    const liste = mt.examples
      ? Object.entries(mt.examples).map(([cle, e0]) => {
          const e = resoudre(e0);
          return { cle, titre: e.summary ?? cle, description: e.description, valeur: e.value };
        })
      : mt.example !== undefined
        ? [{ cle: null, titre: null, valeur: mt.example }]
        : [];
    if (!liste.length) return "";
    if (liste.length === 1) return (liste[0].titre ? `<p class="etiquette">Exemple : ${esc(liste[0].titre)}</p>` : "") + blocExemple(liste[0], type, false);
    return `<p class="etiquette">${liste.length} exemples</p><div class="exemples">${liste
      .map((e, k) => `<details${k === 0 ? " open" : ""}><summary>${esc(e.titre)}</summary><div class="corps">${e.description ? md.blocs(e.description, 6) : ""}${blocExemple(e, type, true)}</div></details>`)
      .join("\n")}</div>`;
  }
  const media = (type, mt) => `<p class="media"><code>${esc(type)}</code>${mt.schema ? ` · ${libelleType(mt.schema)}` : ""}</p>`;

  /* ── opérations ── */
  function rendreCorps(rb0) {
    if (!rb0) return "";
    const rb = resoudre(rb0);
    let html = `<h4>Corps de la requête</h4><p class="contraintes">${rb.required ? '<span class="requis">requis</span>' : "facultatif"}</p>${rb.description ? md.blocs(rb.description, 5) : ""}`;
    const vus = new Set();
    for (const [type, mt] of Object.entries(rb.content ?? {})) {
      html += media(type, mt);
      const s = aplatir(mt.schema);
      const cle = mt.schema?.$ref ?? JSON.stringify(mt.schema ?? null);
      if (s.properties) html += vus.has(cle) ? '<p class="contraintes">Mêmes champs que ci-dessus.</p>' : listeChamps(s);
      vus.add(cle);
      html += rendreExemples(mt, type);
    }
    return html;
  }
  function rendreReponse(code, r0) {
    const r = resoudre(r0);
    const classe = /^[1-5]/.test(code) ? `c${code[0]}` : "cx";
    const raison = RAISONS[code] ?? (code === "default" ? "par défaut" : "");
    let html = `<div class="reponse"><h5><span class="http ${classe}">${esc(code)}</span>${raison ? ` <span>${esc(raison)}</span>` : ""}</h5>${r.description ? md.blocs(r.description, 6) : ""}`;
    const entetes = Object.entries(r.headers ?? {});
    if (entetes.length)
      html += `<p class="etiquette">En-têtes</p><ul class="champs">${entetes
        .map(([nom, h0]) => {
          const h = resoudre(h0);
          return champ({ nom, schema: h.schema, description: h.description, requis: h.required ? true : null });
        })
        .join("")}</ul>`;
    for (const [type, mt] of Object.entries(r.content ?? {})) html += media(type, mt) + rendreExemples(mt, type);
    return html + "</div>";
  }
  function rendreOperation(op) {
    const { o, methode, chemin } = op;
    const meta = [
      o["x-palier"] && `palier : ${esc(o["x-palier"])}`,
      o["x-statut"] && esc(o["x-statut"]),
      o.operationId && `operationId : ${v(o.operationId)}`,
      o.tags?.length > 1 && `tags : ${o.tags.map(esc).join(", ")}`,
      o.deprecated && "obsolète",
    ].filter(Boolean);
    const params = op.params.length
      ? `<h4>Paramètres</h4><ul class="champs">${op.params.map((p) => champ({ nom: p.name, schema: p.schema, requis: !!p.required, ou: OU[p.in] ?? p.in, description: p.description })).join("")}</ul>`
      : "";
    const reponses = Object.entries(o.responses ?? {});
    return `<article class="op ${methode}" id="${op.id}">
<h3><span class="methode">${methode.toUpperCase()}</span> <span class="chemin">${esc(chemin).replace(/\{([^}]+)\}/g, '<span class="var">{$1}</span>')}</span></h3>
${o.summary ? `<p class="resume">${md.ligne(o.summary)}</p>` : ""}
${meta.length ? `<ul class="meta">${meta.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
${o.description ? md.blocs(o.description, 4) : ""}
${params}
${rendreCorps(o.requestBody)}
${reponses.length ? `<h4>Réponses</h4>${reponses.map(([c, r]) => rendreReponse(c, r)).join("\n")}` : ""}
</article>`;
  }

  /* ── description, tags, schémas ── */
  const titresDescription = [];
  const description = md.blocs(descriptionMarkdown ?? spec.info?.description ?? "", 2, titresDescription);
  const sectionsTags = tags
    .map((t) => {
      const propres = operations.filter((op) => tagsDe(op)[0] === t.name);
      const aussi = operations.filter((op) => tagsDe(op)[0] !== t.name && tagsDe(op).includes(t.name));
      if (!propres.length && !aussi.length) return "";
      return `<section>
<h2 id="${t.id}">${esc(t.name)}</h2>
${t.description ? md.blocs(t.description, 3) : ""}
${propres.map(rendreOperation).join("\n")}
${aussi.length ? `<p class="aussi">Aussi dans « ${esc(t.name)} » : ${aussi.map((op) => `<a href="#${op.id}">${esc(op.methode.toUpperCase())} ${esc(op.chemin)}</a> (décrite dans « ${esc(tagsDe(op)[0])} »)`).join(", ")}.</p>` : ""}
</section>`;
    })
    .join("\n");
  const schemas = Object.entries(spec.components?.schemas ?? {});
  const sectionSchemas = schemas.length
    ? `<section>
<h2 id="schemas">Schémas</h2>
<p>Modèles des données JSON et des corps de requête.</p>
${schemas
  .map(([nom, s0]) => {
    const s = aplatir(s0);
    const c = contraintes(s);
    const exemple = s.example !== undefined && s.example !== null && typeof s.example === "object";
    return `<article class="schema" id="${idSchemas.get(nom)}"><h3><code>${esc(nom)}</code> <small class="contraintes">${libelleType(s0) || "object"}</small></h3>
${s.description ? md.blocs(s.description, 4) : ""}${c.length ? `<p class="contraintes">${c.join(" · ")}</p>` : ""}${s.enum ? enumHtml(s.enum) : ""}${s.properties ? listeChamps(s) : ""}${exemple ? `<details><summary>Exemple</summary><div class="corps"><pre class="texte" tabindex="0">${esc(JSON.stringify(s.example, null, 2))}</pre></div></details>` : ""}</article>`;
  })
  .join("\n")}
</section>`
    : "";

  /* ── sommaire ── */
  const lienOp = (op) => `<li><a href="#${op.id}"><span class="m ${op.methode}">${op.methode.toUpperCase()}</span><span class="chemin">${esc(op.chemin)}</span></a></li>`;
  const sommaire = `<nav id="sommaire" class="sommaire" aria-label="Sommaire"><details open><summary>Sommaire</summary><ul>
<li class="groupe"><a href="#presentation">Présentation</a>${titresDescription.length ? `<ul>${titresDescription.map((t) => `<li><a href="#${t.id}">${esc(t.texte)}</a></li>`).join("")}</ul>` : ""}</li>
${tags
  .map((t) => {
    const ops = operations.filter((op) => tagsDe(op).includes(t.name));
    return ops.length ? `<li class="groupe"><a href="#${t.id}">${esc(t.name)}</a><ul>${ops.map(lienOp).join("")}</ul></li>` : "";
  })
  .join("\n")}
${schemas.length ? `<li class="groupe"><a href="#schemas">Schémas</a><ul class="liste-schemas">${schemas.map(([n]) => `<li><a class="chemin" href="#${idSchemas.get(n)}">${esc(n)}</a></li>`).join("")}</ul></li>` : ""}
</ul></details></nav>`;

  /* ── en-tête ── */
  const info = spec.info ?? {};
  const defi = spec["x-defi"];
  const infos = [`OpenAPI ${esc(spec.openapi ?? "3")}`, info.contact?.name && esc(info.contact.name), defi?.nom && `défi « ${esc(defi.nom)} »${defi.organisateur ? ` (${esc(defi.organisateur)})` : ""}`].filter(Boolean);
  const titre = info.title ?? "API";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Référence de l'API — ${esc(titre)}</title>
<style>
${CSS}
</style>
</head>
<body>
<a class="evitement" href="#contenu">Aller au contenu</a>
<header class="entete"><div class="entete-in">
<p class="surtitre">Référence de l'API · page autonome, sans script tiers</p>
<h1>${esc(titre)}</h1>
<p class="infos"><span class="version">version ${esc(info.version ?? "")}</span> ${infos.join(" · ")}</p>
<nav class="fichiers" aria-label="Fichiers de la documentation"><ul>
<li><a href="${esc(lien("./ecrans.html"))}">Galerie des écrans (couleurs)</a></li>
<li><a href="./openapi.yaml">openapi.yaml</a></li>
<li><a href="./openapi.json">openapi.json</a></li>
</ul></nav>
</div></header>
<div class="page">
${sommaire}
<main id="contenu" tabindex="-1">
<section>
<h2 id="presentation">Présentation</h2>
${description}
</section>
${sectionsTags}
${sectionSchemas}
</main>
</div>
<footer class="pied"><p>Page générée par <code>scripts/openapi-build.mjs</code> à partir de <code>src/data/*.ts</code>. Autonome : aucune police, image, feuille de style ni script externe.</p></footer>
<p id="annonce" class="sr" aria-live="polite"></p>
<script>
${JS}
</script>
</body>
</html>
`;
}

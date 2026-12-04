/**
 * Scènes du passé (2006 → 2024) : chaque animation montre le principe de l'invention avant tout texte.
 * Toile 640 × 360. Le style de base de chaque élément est son état final (voir anim.module.css).
 */
import type { SceneProps } from "./types";
import { Etoiles, Toile, a, c, cx, v } from "./kit";

/* 2006 — le nuage : les fichiers montent de l'ordinateur vers des serveurs, puis redescendent vers les téléphones */
export function Cloud({ accroche }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      {/* ordinateur portable */}
      <g className={a.in} style={v({ t: 0 })}>
        <rect x={70} y={210} width={120} height={78} rx={6} className={c.l2} />
        <rect x={80} y={220} width={100} height={58} className={c.voile} />
        <path d="M52 300 h156 l-12 -12 h-132 z" className={c.l2} />
      </g>
      {/* nuage */}
      <path
        pathLength={1}
        d="M235 130 a42 42 0 0 1 40 -52 a56 56 0 0 1 104 -6 a44 44 0 0 1 52 54 a30 30 0 0 1 -12 58 h-170 a28 28 0 0 1 -14 -54 z"
        className={cx(c.l1, c.epais, a.draw)}
        style={v({ t: 0.3, d: 1.4 })}
      />
      {/* baies de serveurs dans le nuage */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={284 + i * 30} y={112} width={22} height={60} rx={3} className={cx(c.f3, a.grow)} style={v({ t: 1.3 + i * 0.15 })} />
          {[0, 1, 2].map((j) => (
            <circle key={j} cx={290 + i * 30} cy={124 + j * 16} r={2.4} className={cx(c.f1, a.blink)} style={v({ t: 1.8 + i * 0.2 + j * 0.13, d: 0.9 })} />
          ))}
        </g>
      ))}
      {/* fichiers qui montent */}
      <path d="M150 205 C 170 150, 220 140, 262 150" className={cx(c.l3, c.tirets)} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform="translate(120 230)">
          <rect width={16} height={20} rx={2} className={cx(c.f2, a.leave)} style={v({ t: 1.8 + i * 0.45, d: 1, x: 130, y: -88 })} />
        </g>
      ))}
      {/* téléphones qui reçoivent */}
      <path pathLength={1} d="M430 160 C 470 170, 500 190, 510 220" className={cx(c.l3, c.tirets, a.draw)} style={v({ t: 3.4, d: 0.7 })} />
      {[0, 1].map((i) => (
        <g key={i} className={a.in} style={v({ t: 3.2 + i * 0.2 })}>
          <rect x={490 + i * 62} y={222 + i * 10} width={44} height={78} rx={8} className={c.l2} />
        </g>
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${468 + i * 46} ${190 - (i % 2) * 18})`}>
          <g className={a.pop} style={v({ t: 3.9 + i * 0.35 })}>
            <path d="M0 0 h38 a6 6 0 0 1 6 6 v14 a6 6 0 0 1 -6 6 h-26 l-8 8 v-8 h-4 a6 6 0 0 1 -6 -6 v-14 a6 6 0 0 1 6 -6 z" className={c.f1} />
            <path d="M10 10 h22 M10 16 h14" className={c.lf} />
          </g>
        </g>
      ))}
    </Toile>
  );
}

/* 2007 — le téléphone à touches s'efface ; l'écran tactile apparaît, un doigt ouvre une application */
export function Smartphone({ accroche }: SceneProps) {
  const icones = Array.from({ length: 12 }, (_, i) => ({ x: 284 + (i % 3) * 28, y: 108 + Math.floor(i / 3) * 34 }));
  return (
    <Toile accroche={accroche}>
      {/* ancien téléphone */}
      <g className={a.out} style={v({ t: 1.6, d: 0.6 })}>
        <g className={a.shake} style={v({ t: 1, d: 0.5 })}>
          <rect x={120} y={90} width={70} height={190} rx={12} className={c.l3} />
          <rect x={130} y={104} width={50} height={40} className={c.voile} />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={133 + (i % 3) * 16} y={160 + Math.floor(i / 3) * 24} width={10} height={14} rx={2} className={c.f3} />
          ))}
        </g>
      </g>
      {/* smartphone */}
      <g className={a.pop} style={v({ t: 1.9, d: 0.7, s: 0.6 })}>
        <rect x={262} y={60} width={116} height={240} rx={18} className={cx(c.l2, c.epais)} />
        <rect x={272} y={78} width={96} height={200} rx={6} className={c.voile} />
      </g>
      {icones.map((p, i) => (
        <rect key={i} x={p.x} y={p.y} width={18} height={18} rx={5} className={cx(i === 4 ? c.f1 : c.f3, a.pop)} style={v({ t: 2.5 + i * 0.07 })} />
      ))}
      {/* doigt : arrive, touche, se retire */}
      <g className={a.out} style={v({ t: 4.7, d: 0.4 })}>
        <g className={a.move} style={v({ t: 3.4, d: 0.9, x: 160, y: 120 })}>
          <circle cx={321} cy={159} r={13} className={c.l2} />
          <path d="M321 172 v60" className={cx(c.l2, c.epais)} />
        </g>
      </g>
      <circle cx={321} cy={159} r={22} className={cx(c.l1, a.flash)} style={v({ t: 4.3 })} />
      {/* l'application s'ouvre */}
      <rect x={272} y={78} width={96} height={200} rx={6} className={cx(c.f1, a.pop)} style={v({ t: 4.6, d: 0.5, s: 0.15 })} opacity={0.9} />
      <path pathLength={1} d="M290 120 h60 M290 140 h44 M290 160 h52" className={cx(c.lf, c.epais, a.draw)} style={v({ t: 5, d: 0.6 })} />
    </Toile>
  );
}

/* 2008 — un téléphone, puis des milliers sur tout le globe */
export function Android({ accroche, t }: SceneProps) {
  const pts = [
    [250, 120], [300, 100], [360, 112], [400, 150], [230, 170], [280, 160], [340, 150], [410, 200], [250, 220], [300, 210],
    [360, 200], [390, 250], [280, 260], [330, 255], [230, 240], [420, 170], [320, 70], [270, 300], [360, 295], [215, 200],
  ];
  return (
    <Toile accroche={accroche}>
      <circle pathLength={1} cx={320} cy={185} r={120} className={cx(c.l3, a.draw)} style={v({ t: 0, d: 1.2 })} />
      {[-60, 0, 60].map((dx, i) => (
        <ellipse key={i} pathLength={1} cx={320} cy={185} rx={Math.abs(dx) || 40} ry={120} className={cx(c.l3, c.fin, a.draw)} style={v({ t: 0.4 + i * 0.15 })} />
      ))}
      {[-60, 0, 60].map((dy, i) => (
        <path key={i} pathLength={1} d={`M${320 - Math.sqrt(120 * 120 - dy * dy)} ${185 + dy} H${320 + Math.sqrt(120 * 120 - dy * dy)}`} className={cx(c.l3, c.fin, a.draw)} style={v({ t: 0.6 + i * 0.15 })} />
      ))}
      {/* premier téléphone, au centre */}
      <g className={a.pop} style={v({ t: 1.4, d: 0.6 })}>
        <rect x={304} y={150} width={32} height={58} rx={6} className={c.f1} />
        <rect x={309} y={157} width={22} height={40} rx={2} className={c.ff} />
      </g>
      {/* puis partout */}
      {pts.map(([x, y], i) => (
        <rect key={i} x={x - 6} y={y - 10} width={12} height={20} rx={3} className={cx(c.f2, a.pop)} style={v({ t: 2.2 + i * 0.12 })} />
      ))}
      <text x={320} y={345} className={cx(c.txt, c.petit, c.milieu, a.in)} style={v({ t: 4.6 })}>
        {t.android}
      </text>
    </Toile>
  );
}

/* 2009 — chaque paiement est scellé dans un bloc enchaîné ; tous les ordinateurs en gardent une copie */
export function Blockchain({ accroche }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          {i > 0 && <path pathLength={1} d={`M${100 + i * 120 - 30} 150 h30`} className={cx(c.l1, c.epais, a.draw)} style={v({ t: 0.5 + i * 0.7, d: 0.3 })} />}
          <g className={a.pop} style={v({ t: 0.2 + i * 0.7 })}>
            <rect x={100 + i * 120} y={110} width={90} height={80} rx={8} className={c.l2} />
            <circle cx={145 + i * 120} cy={140} r={13} className={c.f1} />
            <path d={`M${120 + i * 120} 170 h50`} className={c.l3} />
          </g>
        </g>
      ))}
      {/* le réseau garde une copie : chaque nœud s'allume */}
      {Array.from({ length: 9 }, (_, i) => {
        const x = 90 + i * 58;
        return (
          <g key={i}>
            <path pathLength={1} d={`M${x} 290 L${Math.min(Math.max(x, 145), 505)} 196`} className={cx(c.l3, c.fin, a.draw)} style={v({ t: 3.2 + i * 0.05, d: 0.5 })} />
            <circle cx={x} cy={295} r={10} className={c.l2} />
            <circle cx={x} cy={295} r={5} className={cx(c.f1, a.pop)} style={v({ t: 3.6 + i * 0.1 })} />
          </g>
        );
      })}
    </Toile>
  );
}

/* 2010 — la pompe s'efface ; un câble se branche ; la batterie se remplit */
export function Electrique({ accroche }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      <path d="M40 290 H600" className={c.l3} />
      {/* pompe à essence */}
      <g className={a.out} style={v({ t: 1, d: 0.7 })}>
        <rect x={70} y={170} width={50} height={120} rx={4} className={c.l3} />
        <path d="M120 200 q20 0 20 30 v30" className={c.l3} />
      </g>
      {/* borne */}
      <g className={a.in} style={v({ t: 1.4 })}>
        <rect x={74} y={180} width={42} height={110} rx={6} className={c.l2} />
        <path d="M95 200 l-8 16 h14 l-8 16" className={c.l1} />
      </g>
      {/* voiture */}
      <path
        pathLength={1}
        d="M220 280 v-36 l40 -40 h150 l50 40 h40 v36 z"
        className={cx(c.l2, c.epais, a.draw)}
        style={v({ t: 0, d: 1.2 })}
      />
      <circle cx={280} cy={282} r={20} className={cx(c.ff, c.l2)} />
      <circle cx={450} cy={282} r={20} className={cx(c.ff, c.l2)} />
      {/* câble */}
      <path pathLength={1} d="M116 230 C 160 300, 200 260, 222 252" className={cx(c.l1, c.epais, a.draw)} style={v({ t: 1.8, d: 0.8 })} />
      {/* fumée qui disparaît */}
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={530 + i * 22} cy={262 - i * 10} r={9 + i * 4} className={cx(c.f3, a.out)} style={v({ t: 1.2 + i * 0.1 })} />
      ))}
      {/* jauge de batterie */}
      <rect x={300} y={130} width={120} height={46} rx={6} className={c.l2} />
      <rect x={420} y={144} width={8} height={18} rx={2} className={c.f2} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={308 + i * 22} y={138} width={18} height={30} rx={3} className={cx(c.f1, a.grow)} style={v({ t: 2.7 + i * 0.4, d: 0.35 })} />
      ))}
    </Toile>
  );
}

/* 2012 — une image traverse des couches de neurones ; la sortie reconnaît un chat */
export function Vision({ accroche, t }: SceneProps) {
  const couches = [
    { x: 300, n: 5 },
    { x: 390, n: 4 },
    { x: 470, n: 2 },
  ];
  const y0 = (n: number, i: number) => 180 + (i - (n - 1) / 2) * 46;
  return (
    <Toile accroche={accroche}>
      {/* image : un chat en pixels */}
      <g className={a.in} style={v({ t: 0 })}>
        <rect x={70} y={110} width={140} height={140} className={c.l3} />
        {[
          [3, 1], [8, 1], [3, 2], [4, 2], [7, 2], [8, 2], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [3, 4], [5, 4], [6, 4], [8, 4],
          [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [4, 6], [5, 6], [6, 6], [7, 6], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7],
          [2, 8], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8],
        ].map(([x, y], i) => (
          <rect key={i} x={70 + x * 12.7} y={110 + y * 13} width={12} height={12} className={c.f2} opacity={0.85} />
        ))}
      </g>
      {/* liaisons */}
      {couches.slice(0, -1).map((L, li) => {
        const N = couches[li + 1];
        return Array.from({ length: L.n }, (_, i) =>
          Array.from({ length: N.n }, (_, j) => (
            <path
              key={`${li}-${i}-${j}`}
              pathLength={1}
              d={`M${L.x} ${y0(L.n, i)} L${N.x} ${y0(N.n, j)}`}
              className={cx(c.l3, c.fin, a.draw)}
              style={v({ t: 1.2 + li * 0.9, d: 0.6 })}
            />
          )),
        );
      })}
      {Array.from({ length: 5 }, (_, i) => (
        <path key={i} pathLength={1} d={`M210 180 L300 ${y0(5, i)}`} className={cx(c.l3, c.fin, a.draw)} style={v({ t: 0.7, d: 0.5 })} />
      ))}
      {/* neurones : s'allument couche après couche */}
      {couches.map((L, li) =>
        Array.from({ length: L.n }, (_, i) => (
          <g key={`${li}-${i}`}>
            <circle cx={L.x} cy={y0(L.n, i)} r={11} className={cx(c.ff, c.l2)} />
            <circle cx={L.x} cy={y0(L.n, i)} r={6} className={cx(c.f1, a.pop)} style={v({ t: 1 + li * 0.9 + i * 0.08 })} opacity={li === 2 && i === 1 ? 0.25 : 1} />
          </g>
        )),
      )}
      <g className={a.in} style={v({ t: 3.6, y: 0 })}>
        <path d={`M482 ${y0(2, 0)} H530`} className={c.l1} />
        <text x={540} y={y0(2, 0) + 6} className={cx(c.txt, c.txt1)} style={{ fontSize: 22 }}>
          {t.chat}
        </text>
        <text x={540} y={y0(2, 1) + 6} className={c.txt} opacity={0.35} style={{ fontSize: 16 }}>
          {t.chien}
        </text>
      </g>
      <path pathLength={1} d={`M592 ${y0(2, 0) - 8} l6 7 l12 -16`} className={cx(c.l1, c.epais, a.draw)} style={v({ t: 4.1, d: 0.4 })} />
    </Toile>
  );
}

/* 2014 — la sonde arrive, largue un petit robot qui se pose sur la comète */
export function Comete({ accroche, t }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      <Etoiles n={50} seed={3} />
      {/* comète et sa queue */}
      <path d="M470 250 C 560 220, 620 160, 640 120 L640 200 C 600 230, 560 260, 490 270 z" className={c.voile} />
      <path
        d="M420 240 c-10 -30 20 -60 50 -50 c25 -20 60 0 55 28 c20 20 0 55 -30 50 c-20 22 -60 15 -66 -8 c-20 -2 -22 -14 -9 -20 z"
        className={cx(c.f3, a.in)}
        style={v({ t: 0 })}
      />
      {/* sonde */}
      <g className={a.move} style={v({ t: 0.3, d: 2, x: -260, y: -40 })}>
        <rect x={250} y={100} width={30} height={26} rx={3} className={c.f2} />
        <path d="M200 113 h50 M280 113 h50" className={cx(c.l1, c.epais)} />
        <rect x={196} y={104} width={40} height={18} className={c.voile} />
        <rect x={294} y={104} width={40} height={18} className={c.voile} />
      </g>
      {/* trajet de Philae */}
      <path pathLength={1} d="M265 128 C 300 180, 380 200, 440 205" className={cx(c.l2, c.tirets, c.fin, a.draw)} style={v({ t: 2.5, d: 1.6 })} />
      <g className={a.move} style={v({ t: 2.5, d: 1.6, x: -175, y: -78 })}>
        <rect x={432} y={196} width={16} height={12} rx={2} className={c.f1} />
        <path d="M434 208 l-4 6 M446 208 l4 6" className={c.l1} />
      </g>
      <circle cx={440} cy={212} r={20} className={cx(c.l1, a.flash)} style={v({ t: 4.1 })} />
      <text x={440} y={320} className={cx(c.txt, c.petit, c.milieu, a.in)} style={v({ t: 4.4 })}>
        {t.comete}
      </text>
    </Toile>
  );
}

/* 2015 — la fusée monte, puis son premier étage redescend se poser debout */
export function Fusee({ accroche, t }: SceneProps) {
  const etage = (
    <>
      <rect x={-12} y={-90} width={24} height={90} rx={3} className={c.f2} />
      <path d="M-12 -4 l-12 10 M12 -4 l12 10" className={cx(c.l2, c.epais)} />
    </>
  );
  return (
    <Toile accroche={accroche}>
      <Etoiles n={24} seed={11} />
      <path d="M0 300 H640" className={c.l3} />
      <rect x={280} y={296} width={80} height={8} className={c.f3} />
      {/* décollage : fusée complète qui s'en va */}
      <g transform="translate(320 296)">
        <g className={a.leave} style={v({ t: 0.4, d: 1.6, y: -420 })}>
          {etage}
          <rect x={-10} y={-150} width={20} height={60} rx={3} className={c.f2} />
          <path d="M-10 -150 l10 -22 l10 22 z" className={c.f2} />
          <path d="M-8 4 l8 30 l8 -30 z" className={c.f1} />
        </g>
      </g>
      {/* retour : le premier étage se pose */}
      <g transform="translate(320 296)">
        <g className={a.move} style={v({ t: 2.8, d: 2.2, y: -380 })}>
          {etage}
        </g>
        <path d="M-8 6 l8 26 l8 -26 z" className={cx(c.f1, a.out)} style={v({ t: 4.6, d: 0.5 })} />
        <ellipse cx={0} cy={4} rx={60} ry={10} className={cx(c.voile, a.flash)} style={v({ t: 4.9, d: 1 })} />
      </g>
      {/* le trajet : monter, puis revenir se poser au même endroit */}
      <path pathLength={1} d="M296 270 V60 M288 72 L296 58 L304 72" className={cx(c.l3, c.tirets, a.draw)} style={v({ t: 0.5, d: 1.4 })} />
      <path pathLength={1} d="M344 60 C 430 60, 430 250, 352 280 M362 268 L352 280 L368 284" className={cx(c.l1, c.tirets, a.draw)} style={v({ t: 2.8, d: 2.2 })} />
      <text x={430} y={170} className={cx(c.txt, c.petit, a.in)} style={v({ t: 5.2 })}>
        {t.fusee}
      </text>
    </Toile>
  );
}

/* 2016 — sur le plateau de go, la machine joue un coup inattendu */
export function Go({ accroche }: SceneProps) {
  const N = 9;
  const S = 30;
  const x0 = 200;
  const y0 = 60;
  const pierres: [number, number, boolean][] = [
    [2, 2, true], [6, 6, false], [2, 6, true], [6, 2, false], [3, 4, true], [5, 4, false], [4, 3, true], [4, 5, false], [3, 6, true], [5, 2, false],
  ];
  return (
    <Toile accroche={accroche}>
      <rect x={x0 - 18} y={y0 - 18} width={(N - 1) * S + 36} height={(N - 1) * S + 36} rx={6} className={c.voile} />
      {Array.from({ length: N }, (_, i) => (
        <g key={i}>
          <path pathLength={1} d={`M${x0} ${y0 + i * S} h${(N - 1) * S}`} className={cx(c.l3, c.fin, a.draw)} style={v({ t: i * 0.05, d: 0.6 })} />
          <path pathLength={1} d={`M${x0 + i * S} ${y0} v${(N - 1) * S}`} className={cx(c.l3, c.fin, a.draw)} style={v({ t: i * 0.05, d: 0.6 })} />
        </g>
      ))}
      {pierres.map(([x, y, noir], i) => (
        <circle key={i} cx={x0 + x * S} cy={y0 + y * S} r={12} className={cx(noir ? c.f3 : c.f2, a.pop)} style={v({ t: 0.8 + i * 0.22 })} />
      ))}
      {/* le coup inattendu */}
      <circle cx={x0 + 7 * S} cy={y0 + 4 * S} r={12} className={cx(c.f1, c.halo, a.pop)} style={v({ t: 3.4 })} />
      <circle cx={x0 + 7 * S} cy={y0 + 4 * S} r={22} className={cx(c.l1, a.pulse)} style={v({ t: 3.8, s: 1.25 })} />
      <text x={x0 + 7 * S + 30} y={y0 + 4 * S + 5} className={cx(c.txt, c.txt1, a.in)} style={v({ t: 4 })}>
        ?!
      </text>
    </Toile>
  );
}

/* 2017 — les mots d'une phrase tissent des liens entre eux */
export function Attention({ accroche, t }: SceneProps) {
  const mots = t.attention;
  const xs = [80, 150, 235, 315, 380, 455, 545];
  const liens: [number, number, number][] = [
    [2, 1, 1], [2, 5, 0.8], [6, 5, 1], [1, 0, 0.5], [5, 4, 0.5], [3, 5, 0.6], [2, 6, 0.35], [1, 6, 0.25],
  ];
  return (
    <Toile accroche={accroche}>
      {mots.map((m, i) => (
        <g key={i} className={a.in} style={v({ t: i * 0.15 })}>
          <rect x={xs[i] - 32} y={230} width={64} height={34} rx={17} className={i === 2 ? c.f1 : c.l2} />
          <text x={xs[i]} y={252} className={cx(c.txt, c.milieu)} style={i === 2 ? { fill: "var(--fond)" } : undefined}>
            {m}
          </text>
        </g>
      ))}
      {liens.map(([i, j, w], k) => {
        const x1 = xs[i];
        const x2 = xs[j];
        const h = 40 + Math.abs(x2 - x1) * 0.45;
        return (
          <path
            key={k}
            pathLength={1}
            d={`M${x1} 226 C ${x1} ${226 - h}, ${x2} ${226 - h}, ${x2} 226`}
            className={cx(c.l1, a.draw)}
            style={{ ...v({ t: 1.4 + k * 0.3, d: 0.8 }), strokeWidth: 1 + w * 3, opacity: 0.35 + w * 0.65 }}
          />
        );
      })}
    </Toile>
  );
}

/* 2019 — des télescopes sur toute la Terre deviennent un seul œil ; l'anneau du trou noir apparaît */
export function TrouNoir({ accroche, t }: SceneProps) {
  const angles = [200, 230, 260, 290, 320, 160, 130, 100];
  return (
    <Toile accroche={accroche}>
      <defs>
        <radialGradient id="anneau">
          <stop offset="0.42" stopColor="#000" />
          <stop offset="0.55" stopColor="#ffb347" />
          <stop offset="0.7" stopColor="#c2411c" stopOpacity="0.8" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Etoiles n={30} seed={5} />
      <circle cx={170} cy={190} r={90} className={cx(c.l2, a.in)} />
      {angles.map((deg, i) => {
        const r = (deg * Math.PI) / 180;
        const x = 170 + Math.cos(r) * 90;
        const y = 190 + Math.sin(r) * 90;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={5} className={cx(c.f1, a.pop)} style={v({ t: 0.5 + i * 0.15 })} />
            <path pathLength={1} d={`M${x} ${y} L${430} 175`} className={cx(c.l3, c.fin, a.draw)} style={v({ t: 1.9 + i * 0.06, d: 0.7 })} />
          </g>
        );
      })}
      <circle cx={170} cy={190} r={96} className={cx(c.l1, a.pop)} style={v({ t: 1.6, s: 0.9 })} strokeDasharray="2 6" />
      <circle cx={470} cy={175} r={82} fill="url(#anneau)" className={a.pop} style={v({ t: 3.2, d: 1.4, s: 0.3 })} />
      <text x={470} y={300} className={cx(c.txt, c.petit, c.milieu, a.in)} style={v({ t: 4.6 })}>
        {t.trouNoir}
      </text>
    </Toile>
  );
}

/* 2020 — l'ARN entre dans la cellule, la cellule montre la protéine du virus, les anticorps apprennent */
export function Arn({ accroche, t }: SceneProps) {
  const pointes = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  return (
    <Toile accroche={accroche}>
      <circle cx={320} cy={185} r={110} className={cx(c.l2, a.in)} />
      <circle cx={320} cy={185} r={40} className={c.voile} />
      {/* brin d'ARN */}
      <path
        pathLength={1}
        d="M40 120 q15 -14 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0"
        className={cx(c.l1, c.epais, a.draw)}
        style={v({ t: 0.4, d: 1.6 })}
      />
      <g className={a.move} style={v({ t: 2, d: 1, x: -150, y: -40 })}>
        <path d="M250 160 q8 -8 16 0 t16 0 t16 0" className={cx(c.l1, c.epais)} />
      </g>
      {/* protéines « spike » montrées à la surface */}
      {pointes.map((t, i) => {
        const x = 320 + Math.cos(t) * 110;
        const y = 185 + Math.sin(t) * 110;
        const x2 = 320 + Math.cos(t) * 128;
        const y2 = 185 + Math.sin(t) * 128;
        return (
          <g key={i} className={a.pop} style={v({ t: 3 + i * 0.08 })}>
            <path d={`M${x} ${y} L${x2} ${y2}`} className={c.l1} />
            <circle cx={x2} cy={y2} r={5} className={c.f1} />
          </g>
        );
      })}
      {/* anticorps (Y) */}
      {[
        [520, 90],
        [540, 250],
        [110, 280],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className={a.pop} style={v({ t: 4.4 + i * 0.25 })}>
            <path d="M0 18 v-14 l-10 -12 M0 4 l10 -12" className={cx(c.l2, c.epais)} />
          </g>
        </g>
      ))}
      <text x={320} y={345} className={cx(c.txt, c.petit, c.milieu, a.in)} style={v({ t: 5.2 })}>
        {t.arn}
      </text>
    </Toile>
  );
}

/* 2021 — le miroir du télescope se déplie dans l'espace */
export function Webb({ accroche }: SceneProps) {
  const R = 22;
  const hex = (cx0: number, cy0: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const t = (Math.PI / 3) * k + Math.PI / 6;
      return `${cx0 + Math.cos(t) * R},${cy0 + Math.sin(t) * R}`;
    }).join(" ");
  const dx = R * Math.sqrt(3);
  const centre = [
    [320, 100], [320, 166], [320, 232], [320 - dx / 2 * 1, 133], [320 + dx / 2, 133], [320 - dx / 2, 199], [320 + dx / 2, 199],
  ];
  const aile = (s: 1 | -1) => [
    [320 + s * dx, 100 + 33 * 0 + 33], [320 + s * dx, 166 + 33 * 0 + 33 - 33], [320 + s * dx * 1.5, 133 + 33], [320 + s * dx, 232 - 33 * 0],
  ];
  return (
    <Toile accroche={accroche}>
      <Etoiles n={60} seed={21} />
      {/* pare-soleil */}
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${170 - i * 4} ${300 - i * 6} L320 ${268 - i * 6} L${470 + i * 4} ${300 - i * 6} L320 ${330 - i * 6} z`} className={cx(c.voile, a.growX)} style={v({ t: 0.2 + i * 0.2 })} />
      ))}
      {centre.map(([x, y], i) => (
        <polygon key={i} points={hex(x, y)} className={cx(c.f1, a.pop)} style={v({ t: 1.2 + i * 0.1 })} opacity={0.9} />
      ))}
      {([-1, 1] as const).map((s) => (
        <g key={s} transform={`translate(${320 + s * dx * 0.5} 166)`}>
          <g className={a.spin} style={v({ t: 2.4, d: 1.4, r: s * 170 })}>
            <g transform={`translate(${-(320 + s * dx * 0.5)} -166)`}>
              {aile(s).map(([x, y], i) => (
                <polygon key={i} points={hex(x, y)} className={c.f1} opacity={0.9} />
              ))}
            </g>
          </g>
        </g>
      ))}
      <path pathLength={1} d="M320 70 V28 M300 50 L320 28 L340 50" className={cx(c.l2, a.draw)} style={v({ t: 4, d: 0.6 })} />
      <circle cx={320} cy={20} r={4} className={cx(c.f2, a.pulse)} style={v({ t: 4.4 })} />
    </Toile>
  );
}

/* 2022 — une question, et la réponse s'écrit mot après mot */
export function Chat({ accroche, t }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      <rect x={110} y={40} width={420} height={280} rx={16} className={cx(c.l3, a.in)} />
      <g className={a.pop} style={v({ t: 0.5, s: 0.7 })}>
        <rect x={300} y={70} width={210} height={44} rx={14} className={c.f3} />
        <text x={316} y={97} className={c.txt}>
          {t.question}
        </text>
      </g>
      <rect x={130} y={136} width={340} height={150} rx={14} className={cx(c.voile, a.fade)} style={v({ t: 1.4 })} />
      {[300, 250, 320, 180].map((w, i) => (
        <rect key={i} x={146} y={154 + i * 30} width={w} height={12} rx={6} className={cx(c.f2, a.growX)} style={v({ t: 1.8 + i * 0.8, d: 0.75 })} opacity={0.85} />
      ))}
      <rect x={334} y={244} width={3} height={16} className={cx(c.f1, a.blink)} style={v({ t: 5, d: 0.8 })} />
    </Toile>
  );
}

/* 2023 — l'atterrisseur descend vers le pôle Sud de la Lune, un petit robot en sort */
export function Lune({ accroche, t }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      <Etoiles n={45} seed={9} />
      <circle cx={560} cy={70} r={26} className={c.voile} />
      <path d="M-20 360 Q 320 230 660 360 z" className={c.f3} opacity={0.6} />
      <ellipse cx={180} cy={318} rx={40} ry={8} className={c.ff} opacity={0.6} />
      <ellipse cx={470} cy={325} rx={28} ry={6} className={c.ff} opacity={0.6} />
      <g transform="translate(320 282)">
        <g className={a.move} style={v({ t: 0.3, d: 3, y: -260 })}>
          <rect x={-26} y={-40} width={52} height={30} rx={4} className={c.f2} />
          <path d="M-22 -10 l-14 22 M22 -10 l14 22 M-40 12 h12 M28 12 h12" className={cx(c.l2, c.epais)} />
          <path d="M-6 -8 l6 18 l6 -18 z" className={cx(c.f1, a.out)} style={v({ t: 3.2, d: 0.4 })} />
        </g>
        <ellipse cx={0} cy={12} rx={80} ry={12} className={cx(c.voile, a.flash)} style={v({ t: 3.3, d: 1.2 })} />
      </g>
      <g transform="translate(350 290)">
        <g className={a.move} style={v({ t: 4.4, d: 1.4, x: -40 })}>
          <rect x={0} y={-14} width={28} height={12} rx={2} className={c.f1} />
          <circle cx={5} cy={0} r={4} className={c.f2} />
          <circle cx={23} cy={0} r={4} className={c.f2} />
        </g>
      </g>
      <text x={320} y={40} className={cx(c.txt, c.petit, c.milieu, a.in)} style={v({ t: 5.2 })}>
        {t.lune}
      </text>
    </Toile>
  );
}

/* 2024 — une pensée devient un signal ; le curseur bouge seul */
export function Implant({ accroche }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      {/* profil */}
      <path
        pathLength={1}
        d="M120 300 v-40 c-30 -10 -40 -40 -30 -60 l-10 -10 l14 -14 c-2 -50 40 -90 90 -90 c60 0 96 44 90 100 c-4 34 -24 52 -34 64 v50"
        className={cx(c.l2, c.epais, a.draw)}
        style={v({ t: 0, d: 1.4 })}
      />
      <path d="M150 140 c10 -30 70 -36 90 0 c16 26 -8 54 -40 50 c-30 10 -60 -10 -50 -50" className={cx(c.voile, a.fade)} style={v({ t: 1 })} />
      <rect x={180} y={108} width={20} height={14} rx={3} className={cx(c.f1, c.halo, a.pop)} style={v({ t: 1.5 })} />
      {/* signal */}
      <path pathLength={1} d="M200 115 C 260 80, 330 90, 380 130" className={cx(c.l1, c.tirets, a.draw)} style={v({ t: 2, d: 0.9 })} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={190} cy={115} r={14 + i * 12} className={cx(c.l1, c.fin, a.flash)} style={v({ t: 1.8 + i * 0.25, d: 0.9 })} />
      ))}
      {/* écran */}
      <rect x={380} y={110} width={200} height={130} rx={8} className={cx(c.l2, a.in)} style={v({ t: 0.6 })} />
      <rect x={520} y={186} width={34} height={34} rx={6} className={cx(c.f3, a.in)} style={v({ t: 0.8 })} />
      <g className={a.move} style={v({ t: 3, d: 1.4, x: -110, y: -50 })}>
        <path d="M534 200 l0 22 l6 -6 l5 10 l4 -2 l-5 -10 l8 0 z" className={c.f2} />
      </g>
      <rect x={520} y={186} width={34} height={34} rx={6} className={cx(c.l1, c.epais, a.flash)} style={v({ t: 4.5, d: 0.8 })} />
      <rect x={520} y={186} width={34} height={34} rx={6} className={cx(c.f1, a.fade)} style={v({ t: 4.7 })} />
    </Toile>
  );
}

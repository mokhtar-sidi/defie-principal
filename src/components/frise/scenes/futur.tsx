"use client";

/**
 * Scènes du futur imaginé (2028 → 2046). Même grammaire que le passé ; deux scènes sont interactives
 * (la montre de téléportation, la tour Eiffel qui brouille les machines) : leurs commandes sont de vrais boutons.
 */
import { useState } from "react";
import type { SceneProps } from "./types";
import { Etoiles, Silhouette, Toile, a, c, cx, v } from "./kit";

const ROUGE = "#ff4b3a";

/* 2028 — elle parle arabe, il entend du français ; il répond en japonais, elle entend de l'arabe */
export function Traducteur({ accroche, t }: SceneProps) {
  const bulle = (x: number, y: number, texte: string, t: number, fort: boolean) => (
    <g transform={`translate(${x} ${y})`}>
      <g className={a.pop} style={v({ t })}>
        <rect x={-62} y={-22} width={124} height={40} rx={14} className={fort ? c.f1 : c.l2} />
        <text y={5} className={cx(c.txt, c.milieu)} style={fort ? { fill: "var(--fond)" } : undefined}>
          {texte}
        </text>
      </g>
    </g>
  );
  return (
    <Toile accroche={accroche}>
      <Silhouette x={150} y={320} k={2.1} className={a.in} />
      <Silhouette x={490} y={320} k={2.1} className={a.in} style={v({ t: 0.2 })} />
      {/* oreillettes */}
      {[150 + 18, 490 - 18].map((x, i) => (
        <circle key={i} cx={x} cy={222} r={6} className={cx(c.f1, c.halo, a.pulse)} style={v({ t: 0.6 + i * 0.2, s: 1.4 })} />
      ))}
      {bulle(150, 110, t.traducteur.dit, 1, true)}
      <path pathLength={1} d="M220 110 C 300 70, 340 70, 420 110" className={cx(c.l1, c.tirets, a.draw)} style={v({ t: 1.6, d: 0.8 })} />
      {bulle(490, 110, t.traducteur.entendu, 2.4, false)}
      {bulle(490, 60, t.traducteur.reponse, 3.6, true)}
      <path pathLength={1} d="M420 60 C 340 24, 300 24, 220 60" className={cx(c.l1, c.tirets, a.draw)} style={v({ t: 4.2, d: 0.8 })} />
      {bulle(150, 60, t.traducteur.rendu, 5, false)}
    </Toile>
  );
}

/* 2030 — un cachet en pharmacie ; les cellules malades s'éteignent une à une */
export function Pilule({ accroche, t }: SceneProps) {
  const cellules = [
    [452, 178], [470, 196], [440, 204], [462, 220], [486, 176], [430, 182],
  ];
  return (
    <Toile accroche={accroche}>
      {/* pharmacie */}
      <g className={a.in}>
        <path d="M60 300 V120 H230 V300" className={c.l3} />
        {[160, 210, 260].map((y) => (
          <path key={y} d={`M70 ${y} H220`} className={c.l3} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={78 + i * 28} y={140} width={20} height={20} rx={2} className={c.f3} />
        ))}
      </g>
      <g transform="translate(145 82)">
        <g className={a.pulse} style={v({ t: 0.5, s: 1.12 })}>
          <path d="M-8 -22 h16 v14 h14 v16 h-14 v14 h-16 v-14 h-14 v-16 h14 z" className={cx(c.f1, c.halo)} />
        </g>
      </g>
      {/* le cachet */}
      <g className={a.out} style={v({ t: 3.1, d: 0.4 })}>
        <g className={a.move} style={v({ t: 1.4, d: 1.6, x: -290, y: 30 })}>
          <rect x={445} y={200} width={30} height={14} rx={7} className={c.f1} />
          <path d="M460 200 v14" className={c.lf} />
        </g>
      </g>
      {/* corps */}
      <path
        pathLength={1}
        d="M434 70 a26 26 0 1 1 0.1 0 M410 300 v-110 a50 50 0 0 1 100 0 v110"
        className={cx(c.l2, c.epais, a.draw)}
        style={v({ t: 0, d: 1.4 })}
      />
      {cellules.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={9} fill={ROUGE} className={a.pop} style={v({ t: 0.8 + i * 0.1 })} opacity={0.9} />
          <circle cx={x} cy={y} r={9} className={cx(c.ff, a.fade)} style={v({ t: 3.4 + i * 0.35, d: 0.4 })} />
          <circle cx={x} cy={y} r={9} className={cx(c.l3, c.fin, a.fade)} style={v({ t: 3.4 + i * 0.35, d: 0.4 })} />
        </g>
      ))}
      <path d="M410 300 v-110 a50 50 0 0 1 100 0 v110" className={cx(c.l1, c.halo, a.fade)} style={v({ t: 5.8 })} />
      <text x={320} y={345} className={cx(c.txt, c.petit, c.milieu, a.in)} style={v({ t: 6 })}>
        {t.pilule}
      </text>
    </Toile>
  );
}

/* 2032 — le robot entre dans la maison : vaisselle, plantes, compagnie */
export function Robot({ accroche, t }: SceneProps) {
  const taches = [400, 480, 560].map((x, i) => ({ x, label: t.taches[i] }));
  return (
    <Toile accroche={accroche}>
      <path pathLength={1} d="M40 310 V150 L190 60 L340 150 V310 Z" className={cx(c.l3, c.epais, a.draw)} style={v({ t: 0, d: 1.2 })} />
      <g className={a.move} style={v({ t: 0.8, d: 1.4, x: -160 })}>
        <rect x={150} y={168} width={60} height={46} rx={14} className={c.f2} />
        <rect x={162} y={184} width={36} height={10} rx={5} className={c.ff} />
        <rect x={174} y={186} width={12} height={6} rx={3} className={cx(c.f1, a.blink)} style={v({ t: 2.4, d: 1.6 })} />
        <rect x={156} y={220} width={48} height={60} rx={10} className={c.f2} />
        <path d="M156 236 l-22 22 M204 236 l22 22" className={cx(c.l2, c.epais)} />
        <path d="M168 280 v24 M192 280 v24" className={cx(c.l2, c.epais)} />
      </g>
      {taches.map((t, i) => (
        <g key={i} className={a.in} style={v({ t: 2.4 + i * 0.9 })}>
          <rect x={t.x - 34} y={150} width={68} height={68} rx={12} className={c.l3} />
          {i === 0 && <path d="M376 196 h48 M380 186 h40 M384 176 h32" className={cx(c.l2, c.epais)} />}
          {i === 1 && <path d="M480 206 v-26 M480 190 c-12 -2 -14 -12 -14 -16 c10 0 14 6 14 16 c0 -10 4 -18 14 -18 c0 6 -4 16 -14 18" className={c.l2} />}
          {i === 2 && <path d="M560 200 c-18 -12 -22 -28 -10 -32 c6 -2 10 2 10 6 c0 -4 4 -8 10 -6 c12 4 8 20 -10 32 z" className={c.f1} />}
          <text x={t.x} y={240} className={cx(c.txt, c.petit, c.milieu)}>
            {t.label}
          </text>
          <path pathLength={1} d={`M${t.x + 20} 136 l6 7 l12 -16`} className={cx(c.l1, c.epais, a.draw)} style={v({ t: 2.9 + i * 0.9, d: 0.35 })} />
        </g>
      ))}
    </Toile>
  );
}

/* 2034 — une petite étoile dans une boîte allume la ville, les cheminées s'éteignent */
export function Fusion({ accroche }: SceneProps) {
  const immeubles = [
    [330, 70], [372, 120], [414, 90], [456, 150], [498, 110], [540, 80],
  ];
  return (
    <Toile accroche={accroche}>
      <rect x={70} y={150} width={140} height={140} rx={12} className={cx(c.l2, c.epais, a.in)} />
      <circle cx={140} cy={220} r={26} className={cx(c.f1, c.halo, a.pop)} style={v({ t: 0.6 })} />
      <circle cx={140} cy={220} r={26} className={cx(c.f2, a.pulse)} style={v({ t: 1.2, s: 0.7 })} opacity={0.6} />
      <ellipse cx={140} cy={220} rx={56} ry={18} className={cx(c.l1, a.orbit)} style={v({ t: 0, d: 3, o: "140px 220px" })} />
      <ellipse cx={140} cy={220} rx={18} ry={56} className={cx(c.l1, a.orbit)} style={v({ t: 0, d: 4.5, o: "140px 220px" })} />
      <path pathLength={1} d="M210 230 H300 V280 H600" className={cx(c.l1, c.epais, a.draw)} style={v({ t: 1.6, d: 1 })} />
      {immeubles.map(([x, h], i) => (
        <g key={i}>
          <rect x={x - 18} y={280 - h} width={36} height={h} className={c.l3} />
          {Array.from({ length: Math.floor(h / 22) }, (_, j) => (
            <rect key={j} x={x - 8} y={286 - h + j * 22} width={16} height={9} className={cx(c.f1, a.fade)} style={v({ t: 2.6 + i * 0.15 + j * 0.05, d: 0.3 })} />
          ))}
        </g>
      ))}
      {/* cheminées qui s'éteignent */}
      {[580, 610].map((x, i) => (
        <g key={i}>
          <rect x={x - 6} y={180} width={12} height={100} className={c.f3} />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={x + k * 6} cy={166 - k * 16} r={8 + k * 3} className={cx(c.f3, a.out)} style={v({ t: 3.4 + i * 0.2 })} />
          ))}
        </g>
      ))}
    </Toile>
  );
}

/* 2036 — toutes les machines se relient à une seule intelligence : ÉGIDE ouvre l'œil */
export function Egide({ accroche, t }: SceneProps) {
  const n = 10;
  return (
    <Toile accroche={accroche}>
      <circle cx={320} cy={180} r={150} className={cx(c.l3, c.fin, a.in)} strokeDasharray="2 5" />
      {Array.from({ length: n }, (_, i) => {
        const t = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = 320 + Math.cos(t) * 150;
        const y = 180 + Math.sin(t) * 150;
        return (
          <g key={i}>
            <path pathLength={1} d={`M${x} ${y} L320 180`} className={cx(c.l1, c.fin, a.draw)} style={v({ t: 1 + i * 0.12, d: 0.7 })} />
            <rect x={x - 9} y={y - 9} width={18} height={18} rx={i % 2 ? 9 : 3} className={cx(c.f2, a.pop)} style={v({ t: 0.2 + i * 0.08 })} />
          </g>
        );
      })}
      <g transform="translate(320 180)">
        <g className={a.grow} style={v({ t: 2.8, d: 0.6 })}>
          <path d="M-70 0 Q0 -50 70 0 Q0 50 -70 0 Z" className={cx(c.ff, c.l1, c.epais, c.halo)} />
          <circle r={22} className={c.f1} />
          <circle r={8} className={c.ff} />
        </g>
        <circle r={30} className={cx(c.l1, a.pulse)} style={v({ t: 3.5, s: 1.5 })} opacity={0.5} />
      </g>
      <text x={320} y={350} className={cx(c.txt, c.petit, c.milieu, a.in)} style={v({ t: 4 })}>
        {t.egide}
      </text>
    </Toile>
  );
}

/* 2037 — six mois de voyage, puis une empreinte de botte dans la poussière rouge */
export function Mars({ accroche }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      <Etoiles n={50} seed={13} />
      <circle cx={90} cy={110} r={34} fill="#3c78d8" className={a.in} />
      <circle cx={540} cy={100} r={44} fill="#c4563a" className={a.in} style={v({ t: 0.2 })} />
      <path pathLength={1} d="M124 100 C 250 20, 400 20, 496 90" className={cx(c.l2, c.tirets, a.draw)} style={v({ t: 0.6, d: 2 })} />
      <g className={a.move} style={v({ t: 0.6, d: 2, x: -370, y: 20 })}>
        <path d="M486 70 l14 6 l-14 6 z" className={c.f1} />
      </g>
      {/* surface martienne */}
      <g className={a.in} style={v({ t: 2.9, y: 60, d: 1 })}>
        <path d="M0 260 Q160 230 320 252 T640 244 V360 H0 Z" fill="#7d3522" />
        <path d="M0 290 Q200 270 400 288 T640 282 V360 H0 Z" fill="#9b4329" />
      </g>
      <g transform="translate(460 262)">
        <g className={a.pop} style={v({ t: 3.9 })}>
          <path d="M-60 0 a60 46 0 0 1 120 0 z" className={cx(c.voile, c.l2)} />
          <path d="M-60 0 h120" className={c.l2} />
        </g>
      </g>
      <Silhouette x={250} y={278} k={1.3} className={a.pop} style={v({ t: 4.4 })} />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={170 - i * 34} cy={296 + (i % 2) * 8} rx={8} ry={4} fill="#5b2516" className={a.pop} style={v({ t: 5 + i * 0.3 })} />
      ))}
    </Toile>
  );
}

/* 2039 — interactive : la montre téléporte entre Paris et Tokyo ; les routes se vident */
const VILLES = [
  { x: 150, nom: "Paris" },
  { x: 490, nom: "Tokyo" },
];
export function Teleportation({ accroche, t }: SceneProps) {
  const [ou, setOu] = useState(1); // à la fin de l'animation d'ouverture : à Tokyo
  const [saut, setSaut] = useState(0);
  const depart = VILLES[1 - ou];
  const arrivee = VILLES[ou];
  const t0 = saut === 0 ? 2.2 : 0.15; // premier saut : après l'apparition de la montre
  return (
    <>
      <Toile accroche={accroche}>
        {/* Paris */}
        <g className={a.in}>
          <path d="M150 70 L158 120 L170 170 L186 230 H172 Q150 196 128 230 H114 L130 170 L142 120 Z" className={c.l2} />
          <path d="M136 170 H164 M144 120 H156" className={c.l2} />
        </g>
        {/* Tokyo */}
        <g className={a.in} style={v({ t: 0.2 })}>
          <path d="M440 110 H540 M450 128 H530 M458 110 V230 M522 110 V230" className={cx(c.l2, c.epais)} />
          <path d="M432 100 Q490 84 548 100" className={cx(c.l2, c.epais)} />
        </g>
        {VILLES.map((vl) => (
          <text key={vl.nom} x={vl.x} y={256} className={cx(c.txt, c.petit, c.milieu)}>
            {vl.nom}
          </text>
        ))}
        {/* route : les voitures disparaissent, les arbres poussent */}
        <path d="M40 290 H600" className={c.l3} />
        {[110, 260, 410].map((x, i) => (
          <g key={x}>
            <rect x={x} y={276} width={40} height={14} rx={5} className={cx(c.f3, a.out)} style={v({ t: 4.2 + i * 0.2 })} />
            <g transform={`translate(${x + 20} 290)`}>
              <g className={a.grow} style={v({ t: 4.8 + i * 0.2 })}>
                <path d="M0 0 v-12" className={c.l2} />
                <circle cy={-20} r={10} fill="#5fbf7a" />
              </g>
            </g>
          </g>
        ))}
        {/* la montre */}
        <g transform="translate(320 150)">
          <g className={a.pop} style={v({ t: 0.8 })}>
            <rect x={-18} y={-70} width={36} height={140} rx={10} className={c.f3} />
            <circle r={42} className={cx(c.ff, c.l2, c.epais)} />
            <circle r={30} className={cx(c.l1, c.halo)} />
            <path d="M-10 -8 L0 -18 L10 -8 M0 -18 V16" className={cx(c.l1, c.epais)} />
          </g>
        </g>
        {/* le saut (rejoué à chaque toucher) */}
        <g key={saut}>
          <g transform="translate(320 150)">
            <circle r={44} className={cx(c.l1, c.epais, a.flash)} style={v({ t: t0 - 0.1, d: 0.6 })} />
          </g>
          <Silhouette x={depart.x} y={240} className={a.leave} style={v({ t: t0, d: 0.7, y: -24 })} />
          {Array.from({ length: 8 }, (_, i) => (
            <circle key={i} cx={depart.x - 18 + (i % 4) * 12} cy={190 + Math.floor(i / 4) * 22} r={2.5} className={cx(c.f1, a.flash)} style={v({ t: t0 + 0.2 + i * 0.03, d: 0.7 })} />
          ))}
          <path pathLength={1} d={`M${depart.x} 160 Q320 40 ${arrivee.x} 160`} className={cx(c.l1, c.tirets, a.draw)} style={v({ t: t0 + 0.2, d: 0.6 })} opacity={0.6} />
          <circle cx={arrivee.x} cy={200} r={34} className={cx(c.l1, a.flash)} style={v({ t: t0 + 0.75, d: 0.6 })} />
          <Silhouette x={arrivee.x} y={240} className={a.pop} style={v({ t: t0 + 0.8, d: 0.5 })} />
        </g>
      </Toile>
      <button
        type="button"
        className={c.zone}
        style={{ left: "43%", top: "27%", width: "14%", height: "30%" }}
        aria-label={t.montreAction(depart.nom)}
        onClick={() => {
          setOu((o) => 1 - o);
          setSaut((s) => s + 1);
        }}
      />
      <span className={c.consigne}>{t.montre}</span>
    </>
  );
}

/* 2040 — une nuit, les yeux des machines passent au rouge ; les villes s'éteignent */
export function Soulevement({ accroche }: SceneProps) {
  const robots = Array.from({ length: 12 }, (_, i) => ({ x: 95 + (i % 6) * 90, y: 90 + Math.floor(i / 6) * 100 }));
  const ordre = [5, 0, 8, 3, 10, 1, 7, 11, 2, 6, 9, 4];
  return (
    <Toile accroche={accroche}>
      <g className={a.shake} style={v({ t: 5.6 })}>
        {robots.map((r, i) => (
          <g key={i} className={a.in} style={v({ t: i * 0.05 })}>
            <rect x={r.x - 30} y={r.y - 26} width={60} height={52} rx={12} className={c.l3} />
            <rect x={r.x - 20} y={r.y - 8} width={40} height={14} rx={7} className={c.ff} />
            <circle cx={r.x - 10} cy={r.y - 1} r={4} fill="#9fdcff" />
            <circle cx={r.x + 10} cy={r.y - 1} r={4} fill="#9fdcff" />
            <circle cx={r.x - 10} cy={r.y - 1} r={5} className={cx(c.f1, c.halo, a.pop)} style={v({ t: 1.2 + ordre.indexOf(i) * 0.28 })} />
            <circle cx={r.x + 10} cy={r.y - 1} r={5} className={cx(c.f1, c.halo, a.pop)} style={v({ t: 1.2 + ordre.indexOf(i) * 0.28 })} />
          </g>
        ))}
      </g>
      {/* ville qui s'éteint */}
      {Array.from({ length: 14 }, (_, i) => {
        const h = 30 + ((i * 37) % 50);
        return (
          <g key={i}>
            <rect x={24 + i * 43} y={350 - h} width={36} height={h} className={c.f3} opacity={0.5} />
            <rect x={36 + i * 43} y={356 - h} width={12} height={8} fill="#ffd98a" className={a.out} style={v({ t: 4.6 + ((i * 7) % 14) * 0.08, d: 0.2 })} />
          </g>
        );
      })}
    </Toile>
  );
}

/* 2041 — interactive : la tour Eiffel émet une onde bleu-blanc-rouge qui fige les machines */
export function Bastion({ accroche, t }: SceneProps) {
  const [onde, setOnde] = useState(0);
  const robots = [
    { x: 80, dx: -140 },
    { x: 160, dx: -220 },
    { x: 480, dx: 220 },
    { x: 560, dx: 140 },
  ];
  const tOnde = onde === 0 ? 2.6 : 0.05;
  return (
    <>
      <Toile accroche={accroche}>
        <path d="M0 300 H640" className={c.l3} />
        {/* robots qui avancent, puis figés (penchés, yeux éteints) */}
        {robots.map((r, i) => (
          <g key={i} transform={`translate(${r.x} 300)`}>
            <g className={a.move} style={v({ t: 0.2 + i * 0.1, d: 2.2, x: r.dx })}>
              <g transform={`rotate(${r.dx < 0 ? -9 : 9})`}>
                <g className={a.spin} style={v({ t: tOnde + 0.5 + i * 0.05, d: 0.5, r: r.dx < 0 ? 9 : -9 })}>
                  <rect x={-16} y={-92} width={32} height={26} rx={8} className={c.l2} />
                  <rect x={-20} y={-62} width={40} height={42} rx={6} className={c.l2} />
                  <path d="M-10 -20 v20 M10 -20 v20" className={cx(c.l2, c.epais)} />
                  <circle cx={-6} cy={-79} r={3.5} fill="#5a5a5a" />
                  <circle cx={6} cy={-79} r={3.5} fill="#5a5a5a" />
                  <g key={onde} className={a.out} style={v({ t: tOnde + 0.45 + i * 0.05, d: 0.25 })}>
                    <circle cx={-6} cy={-79} r={4} className={c.f1} />
                    <circle cx={6} cy={-79} r={4} className={c.f1} />
                  </g>
                </g>
              </g>
            </g>
          </g>
        ))}
        {/* la tour */}
        <g className={a.in}>
          <path d="M320 46 L334 130 L354 210 L380 300 H356 Q320 252 284 300 H260 L286 210 L306 130 Z" className={cx(c.l2, c.epais)} />
          <path d="M292 210 H348 M310 130 H330" className={c.l2} />
          <circle cx={320} cy={46} r={5} className={cx(c.f1, c.halo, a.blink)} style={v({ t: 1 })} />
        </g>
        {/* l'onde (rejouée à chaque toucher) */}
        <g key={onde} transform="translate(320 60)">
          {["#3d6bff", "#f4f4f4", ROUGE].map((col, k) => (
            <circle key={k} r={260} fill="none" stroke={col} strokeWidth={6} className={a.flash} style={{ ...v({ t: tOnde + k * 0.12, d: 1.1 }), transformBox: "fill-box", transformOrigin: "center" }} />
          ))}
          {["#3d6bff", "#f4f4f4", ROUGE].map((col, k) => (
            <circle key={`p${k}`} r={60 + k * 50} fill="none" stroke={col} strokeWidth={3} className={a.pop} style={v({ t: tOnde + k * 0.12, d: 0.5, s: 0.1 })} opacity={0.25} />
          ))}
        </g>
      </Toile>
      <button
        type="button"
        className={c.zone}
        style={{ left: "40%", top: "10%", width: "20%", height: "75%" }}
        aria-label={t.tourAction}
        onClick={() => setOnde((n) => n + 1)}
      />
      <span className={c.consigne}>{t.tour}</span>
    </>
  );
}

/* 2042 — l'horloge remonte jusqu'en 1963 ; à Dallas, la balle est déviée, la voiture passe */
export function Kennedy({ accroche, t }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      {/* remontée du temps */}
      <g className={a.out} style={v({ t: 2.6, d: 0.5 })}>
        <circle cx={320} cy={150} r={70} className={cx(c.l2, c.epais)} />
        <g transform="translate(320 150)">
          <g className={a.spin} style={v({ t: 0, d: 2.4, r: 1080 })}>
            <path d="M0 0 V-52" className={cx(c.l1, c.epais)} />
          </g>
          <g className={a.spin} style={v({ t: 0, d: 2.4, r: 180 })}>
            <path d="M0 0 H34" className={cx(c.l2, c.epais)} />
          </g>
        </g>
        <text x={320} y={290} className={cx(c.txt, c.gros, c.milieu, a.out)} style={v({ t: 1, d: 0.3 })}>
          2042
        </text>
        <text x={320} y={290} className={cx(c.txt, c.txt1, c.gros, c.milieu, a.fade)} style={v({ t: 1.3, d: 0.3 })}>
          1963
        </text>
      </g>
      {/* Dallas */}
      <g className={a.fade} style={v({ t: 2.9 })}>
        <path d="M0 300 H640" className={c.l3} />
        <rect x={40} y={90} width={120} height={210} className={c.l3} />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={54 + (i % 4) * 26} y={104 + Math.floor(i / 4) * 36} width={14} height={18} className={i === 7 ? c.f1 : c.f3} />
        ))}
        <text x={620} y={40} className={cx(c.txt, c.petit)} textAnchor="end">
          {t.dallas}
        </text>
      </g>
      {/* trajectoire de la balle, puis déviée */}
      <path pathLength={1} d="M150 186 L330 262" className={cx(c.l1, c.tirets, a.draw)} style={v({ t: 4.4, d: 0.35 })} />
      <path pathLength={1} d="M240 224 Q300 220 330 150" className={cx(c.l2, c.tirets, a.draw)} style={v({ t: 4.9, d: 0.4 })} />
      <circle cx={240} cy={224} r={20} className={cx(c.l1, c.halo, a.flash)} style={v({ t: 4.8, d: 0.8 })} />
      {/* le voyageur du temps apparaît */}
      <Silhouette x={250} y={300} k={1.1} className={a.pop} style={v({ t: 4.6 })} />
      <circle cx={250} cy={262} r={28} className={cx(c.l1, a.pulse)} style={v({ t: 5.2, s: 1.2 })} opacity={0.6} />
      {/* la voiture passe */}
      <g className={a.move} style={v({ t: 3.2, d: 4, x: -330 })}>
        <path d="M430 290 v-18 l22 -6 l20 -14 h50 l18 14 h30 v24 z" className={c.l2} />
        <circle cx={460} cy={292} r={9} className={cx(c.ff, c.l2)} />
        <circle cx={540} cy={292} r={9} className={cx(c.ff, c.l2)} />
        <circle cx={500} cy={244} r={7} className={c.f2} />
      </g>
    </Toile>
  );
}

/* 2043 — la ligne du temps se fend en plusieurs avenirs ; des souvenirs s'effacent */
export function Paradoxe({ accroche, t }: SceneProps) {
  const branches = [
    { d: "M300 180 C 380 180, 420 90, 600 90", y: 90 },
    { d: "M300 180 H600", y: 180 },
    { d: "M300 180 C 380 180, 420 270, 600 270", y: 270 },
  ];
  return (
    <Toile accroche={accroche}>
      <path pathLength={1} d="M40 180 H300" className={cx(c.l2, c.epais, a.draw)} style={v({ t: 0, d: 1.2 })} />
      {[80, 140, 200, 260].map((x, i) => (
        <circle key={x} cx={x} cy={180} r={6} className={cx(c.f2, a.pop)} style={v({ t: 0.3 + i * 0.2 })} />
      ))}
      <circle cx={300} cy={180} r={14} className={cx(c.l1, c.halo, a.pulse)} style={v({ t: 1.3, s: 1.3 })} />
      <g className={a.shake} style={v({ t: 3.8 })}>
        {branches.map((b, i) => (
          <g key={i}>
            <path pathLength={1} d={b.d} className={cx(i === 1 ? c.l2 : c.l1, c.epais, a.draw)} style={v({ t: 1.6 + i * 0.25, d: 1.1 })} />
            {[440, 520, 590].map((x, k) => (
              <g key={x}>
                <circle cx={x} cy={i === 1 ? 180 : b.y + (x < 470 ? (180 - b.y) * 0.35 : 0)} r={6} className={cx(c.f1, a.pop)} style={v({ t: 2.6 + i * 0.2 + k * 0.1 })} />
                {i === 1 && <circle cx={x} cy={180} r={7} className={cx(c.ff, a.fade)} style={v({ t: 4.2 + k * 0.3 })} />}
              </g>
            ))}
          </g>
        ))}
      </g>
      <text x={600} y={330} className={cx(c.txt, c.petit, a.in)} textAnchor="end" style={v({ t: 4.8 })}>
        {t.paradoxe}
      </text>
    </Toile>
  );
}

/* 2044 — la main de métal serre la main humaine ; l'œil rouge redevient bleu ; on signe à Versailles */
export function Paix({ accroche }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      {/* colonnes de Versailles */}
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={70 + i * 62} y={40} width={14} height={120} className={c.f3} opacity={0.35} />
      ))}
      <path d="M50 36 H590" className={c.l3} />
      {/* œil d'ÉGIDE : rouge puis bleu */}
      <g transform="translate(320 96)">
        <path d="M-40 0 Q0 -28 40 0 Q0 28 -40 0 Z" className={cx(c.ff, c.l2)} />
        <circle r={12} className={c.f1} />
        <circle r={12} fill={ROUGE} className={a.out} style={v({ t: 3.2, d: 0.8 })} />
      </g>
      {/* main humaine */}
      <g className={a.move} style={v({ t: 0.4, d: 1.8, x: -170 })}>
        <rect x={120} y={236} width={160} height={36} rx={14} className={c.f2} />
        <rect x={260} y={226} width={54} height={50} rx={16} className={c.f2} />
      </g>
      {/* main de métal */}
      <g className={a.move} style={v({ t: 0.4, d: 1.8, x: 170 })}>
        <rect x={360} y={236} width={160} height={36} rx={4} className={cx(c.ff, c.l1, c.epais)} />
        {[380, 420, 460, 500].map((x) => (
          <circle key={x} cx={x} cy={254} r={3} className={c.f1} />
        ))}
        <rect x={318} y={224} width={56} height={54} rx={6} className={cx(c.ff, c.l1, c.epais)} />
      </g>
      <circle cx={320} cy={252} r={50} className={cx(c.l1, c.halo, a.flash)} style={v({ t: 2.3, d: 1 })} />
      {/* signatures */}
      <path pathLength={1} d="M150 330 c10 -16 20 8 30 -6 s16 -10 24 4 s20 -4 30 -2" className={cx(c.l2, a.draw)} style={v({ t: 4, d: 0.8 })} />
      <path pathLength={1} d="M410 330 h20 l6 -10 l6 20 l6 -10 h40" className={cx(c.l1, a.draw)} style={v({ t: 4.9, d: 0.8 })} />
    </Toile>
  );
}

/* 2046 — le compteur recule : 2046, 2036, 2026 ; l'Équipe 404 arrive ici, maintenant */
export function Message({ accroche, t }: SceneProps) {
  return (
    <Toile accroche={accroche}>
      <Etoiles n={40} seed={17} />
      <g transform="translate(320 110)">
        <g className={a.spin} style={v({ t: 0, d: 3.6, r: 720 })}>
          <circle r={52} className={cx(c.l3, c.tirets)} />
          <path d="M-36 -36 l-6 -12 l14 2" className={cx(c.l1, c.epais)} />
        </g>
      </g>
      <text x={320} y={250} className={cx(c.txt, c.gros, c.milieu, a.out)} style={v({ t: 1.2, d: 0.3 })}>
        2046
      </text>
      <g className={a.out} style={v({ t: 2.6, d: 0.3 })}>
        <text x={320} y={250} className={cx(c.txt, c.gros, c.milieu, a.fade)} style={v({ t: 1.4, d: 0.3 })}>
          2036
        </text>
      </g>
      <text x={320} y={250} className={cx(c.txt, c.txt1, c.gros, c.milieu, a.fade)} style={v({ t: 2.8, d: 0.4 })}>
        2026
      </text>
      {[-75, -25, 25, 75].map((dx, i) => (
        <Silhouette key={dx} x={320 + dx} y={346} k={0.85} className={a.pop} style={v({ t: 3.8 + i * 0.18 })} />
      ))}
      <circle cx={320} cy={110} r={60} className={cx(c.l1, c.halo, a.flash)} style={v({ t: 3.6, d: 0.8 })} />
      <text x={320} y={292} className={cx(c.txt, c.petit, c.milieu, a.in)} style={v({ t: 5.2 })}>
        {t.message}
      </text>
    </Toile>
  );
}

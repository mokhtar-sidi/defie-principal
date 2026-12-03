/**
 * Lissage de voilure (« loft ») : une pile de sections de profil, chacune avec son repère propre
 * (point du bord d'attaque, direction de corde, direction d'épaisseur, corde), reliées en une surface fermée.
 * Sert à l'aile volante, aux ailerons de bout d'aile et aux pales d'hélice.
 * Groupes de la géométrie : 0 = extrados, 1 = intrados, 2 = bord de fuite + bouts fermés.
 */
import * as THREE from "three";
import { chordSpan } from "../shared/airfoil";

export interface Station {
  /** point du bord d'attaque (m) */
  P: THREE.Vector3;
  /** direction de la corde, du bord d'attaque vers le bord de fuite (unitaire) */
  cdir: THREE.Vector3;
  /** direction d'épaisseur, côté extrados (unitaire, ⟂ cdir) */
  udir: THREE.Vector3;
  chord: number;
  /** paramètre libre passé à la fonction de profil (ex. envergure normalisée) */
  s: number;
}

/** Ordonnée relative (fraction de corde) du profil : c ∈ [0,1], côté extrados (+1) ou intrados (−1). */
export type FoilFn = (c: number, side: 1 | -1, s: number) => number;

export interface LoftOpts {
  /** nombre de segments de corde par face (répartition cosinus) */
  nc?: number;
  /** UV d'un sommet (position dans le repère de la pièce) */
  uv?: (p: THREE.Vector3, side: 1 | -1, c: number, s: number) => [number, number];
  /** ferme les deux extrémités (défaut : oui) */
  caps?: boolean;
}

type Tri = number[];

/** Retourne l'orientation de la liste de triangles si sa première face ne regarde pas vers `expect`. */
function orient(tris: Tri, pos: number[], expect: THREE.Vector3) {
  if (tris.length < 3) return;
  const A = new THREE.Vector3().fromArray(pos, tris[0] * 3);
  const B = new THREE.Vector3().fromArray(pos, tris[1] * 3);
  const C = new THREE.Vector3().fromArray(pos, tris[2] * 3);
  const n = B.sub(A).cross(C.sub(A));
  if (n.dot(expect) < 0) for (let i = 0; i < tris.length; i += 3) [tris[i + 1], tris[i + 2]] = [tris[i + 2], tris[i + 1]];
}

export function loft(st: Station[], foil: FoilFn, o: LoftOpts = {}): THREE.BufferGeometry {
  const nc = o.nc ?? 16;
  const cs = chordSpan(nc, 0, 1);
  const ring: { c: number; side: 1 | -1 }[] = [];
  for (let k = nc; k >= 0; k--) ring.push({ c: cs[k], side: 1 });
  for (let k = 1; k <= nc; k++) ring.push({ c: cs[k], side: -1 });
  const R = ring.length;
  const N = st.length;

  const pos: number[] = [];
  const uv: number[] = [];
  const P = new THREE.Vector3();
  const point = (i: number, j: number) => {
    const s = st[i];
    const { c, side } = ring[j];
    const y = foil(c, side, s.s) * s.chord;
    P.copy(s.P).addScaledVector(s.cdir, c * s.chord).addScaledVector(s.udir, y);
    return P;
  };
  const push = (i: number, j: number) => {
    const p = point(i, j);
    pos.push(p.x, p.y, p.z);
    const [u, v] = o.uv ? o.uv(p, ring[j].side, ring[j].c, st[i].s) : [ring[j].c, st[i].s];
    uv.push(u, v);
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) push(i, j);

  const top: Tri = [];
  const bot: Tri = [];
  const rest: Tri = [];
  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < R - 1; j++) {
      const a = i * R + j;
      const b = a + 1;
      const c2 = (i + 1) * R + j + 1;
      const d = (i + 1) * R + j;
      (j < nc ? top : bot).push(a, b, c2, a, c2, d);
    }
    // bord de fuite : bande entre l'extrados et l'intrados
    const a = i * R;
    const b = i * R + R - 1;
    const c2 = (i + 1) * R + R - 1;
    const d = (i + 1) * R;
    rest.push(a, b, c2, a, c2, d);
  }
  const mid = Math.min(N - 2, Math.floor(N / 2));
  orient(top, pos, st[mid].udir);
  orient(bot, pos, st[mid].udir.clone().negate());
  orient(rest, pos, st[mid].cdir);

  if (o.caps !== false && N >= 2) {
    const cap = (i: number, outward: THREE.Vector3) => {
      const base = pos.length / 3;
      const cen = new THREE.Vector3();
      for (let j = 0; j < R; j++) {
        push(i, j);
        cen.add(P);
      }
      cen.divideScalar(R);
      pos.push(cen.x, cen.y, cen.z);
      uv.push(0.5, 0.5);
      const ctr = base + R;
      const t: Tri = [];
      for (let j = 0; j < R; j++) t.push(ctr, base + j, base + ((j + 1) % R));
      orient(t, pos, outward);
      rest.push(...t);
    };
    cap(0, st[0].P.clone().sub(st[1].P).normalize());
    cap(N - 1, st[N - 1].P.clone().sub(st[N - 2].P).normalize());
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...top, ...bot, ...rest]);
  g.addGroup(0, top.length, 0);
  g.addGroup(top.length, bot.length, 1);
  g.addGroup(top.length + bot.length, rest.length, 2);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** Lissage cubique 0..1. */
export const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Surface de révolution autour de l'axe Y d'un profil [rayon, hauteur] (sens anti-horaire dans le plan r–y : normales sortantes). */
export function lathe(profile: [number, number][], seg = 40): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );
  return g;
}

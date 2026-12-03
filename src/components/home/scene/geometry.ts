import * as THREE from "three";

/** Une ouverture en arc plein cintre : centre, largeur, hauteur du départ d'arc (le sommet est à spring + w/2). */
export interface Opening {
  cx: number;
  w: number;
  spring: number;
}

/**
 * Mur plein avec des ouvertures en arc qui descendent jusqu'au sol (contour simple, sans « trou » :
 * la triangulation reste robuste). Repère local : x le long du mur, y vers le haut, épaisseur sur +z.
 */
export function wallGeometry(x0: number, x1: number, height: number, depth: number, openings: Opening[]): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(x0, 0);
  for (const o of [...openings].sort((a, b) => a.cx - b.cx)) {
    const r = o.w / 2;
    s.lineTo(o.cx - r, 0);
    s.lineTo(o.cx - r, o.spring);
    s.absarc(o.cx, o.spring, r, Math.PI, 0, true);
    s.lineTo(o.cx + r, 0);
  }
  s.lineTo(x1, 0);
  s.lineTo(x1, height);
  s.lineTo(x0, height);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 18 });
}

/** Chambranle d'une arche (bande de largeur `band` autour de l'ouverture, ouverte en bas), épaisseur sur +z. */
export function archFrameGeometry(o: Opening, band: number, depth: number): THREE.ExtrudeGeometry {
  const r = o.w / 2;
  const s = new THREE.Shape();
  s.moveTo(o.cx - r - band, 0);
  s.lineTo(o.cx - r - band, o.spring);
  s.absarc(o.cx, o.spring, r + band, Math.PI, 0, true);
  s.lineTo(o.cx + r + band, 0);
  s.lineTo(o.cx + r, 0);
  s.lineTo(o.cx + r, o.spring);
  s.absarc(o.cx, o.spring, r, 0, Math.PI, false);
  s.lineTo(o.cx - r, 0);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 18 });
}

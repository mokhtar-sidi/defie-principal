/**
 * Braille français à 6 points : alphabet, chiffres, ponctuation usuelle.
 * Points numérotés 1-2-3 (colonne gauche, de haut en bas) et 4-5-6 (colonne droite).
 */

const LETTERS: Record<string, number[]> = {
  a: [1],
  b: [1, 2],
  c: [1, 4],
  d: [1, 4, 5],
  e: [1, 5],
  f: [1, 2, 4],
  g: [1, 2, 4, 5],
  h: [1, 2, 5],
  i: [2, 4],
  j: [2, 4, 5],
  k: [1, 3],
  l: [1, 2, 3],
  m: [1, 3, 4],
  n: [1, 3, 4, 5],
  o: [1, 3, 5],
  p: [1, 2, 3, 4],
  q: [1, 2, 3, 4, 5],
  r: [1, 2, 3, 5],
  s: [2, 3, 4],
  t: [2, 3, 4, 5],
  u: [1, 3, 6],
  v: [1, 2, 3, 6],
  w: [2, 4, 5, 6],
  x: [1, 3, 4, 6],
  y: [1, 3, 4, 5, 6],
  z: [1, 3, 5, 6],
  é: [1, 2, 3, 4, 5, 6],
  è: [2, 3, 4, 6],
  à: [1, 2, 3, 5, 6],
  ç: [1, 2, 3, 4, 6],
  ",": [2],
  ".": [2, 5, 6],
  ";": [2, 3],
  ":": [2, 5],
  "-": [3, 6],
};

/** Chiffres : 1..9 = a..i, 0 = j, précédés du signe du nombre (points 3-4-5-6). */
const DIGIT_LETTER = "jabcdefghi";
const NUMBER_SIGN = [3, 4, 5, 6];

/** Une cellule = liste de points levés (1..6), ou `null` pour une espace. */
export type Cell = number[] | null;

export function encode(text: string): Cell[] {
  const cells: Cell[] = [];
  let inNumber = false;
  for (const raw of text.toLowerCase()) {
    if (raw === " ") {
      cells.push(null);
      inNumber = false;
      continue;
    }
    if (raw >= "0" && raw <= "9") {
      if (!inNumber) cells.push(NUMBER_SIGN);
      inNumber = true;
      cells.push(LETTERS[DIGIT_LETTER[Number(raw)]]);
      continue;
    }
    inNumber = false;
    cells.push(LETTERS[raw] ?? null);
  }
  return cells;
}

export interface BrailleDot {
  /** Indice de cellule dans la ligne, indice de ligne. */
  cell: number;
  line: number;
  /** Colonne (0 gauche, 1 droite) et rang (0 haut, 1 milieu, 2 bas) du point dans la cellule. */
  col: 0 | 1;
  row: 0 | 1 | 2;
}

export interface BrailleLine {
  text: string;
  /** Centrer sur la largeur de la page. */
  center?: boolean;
  /** Alignement à droite (numéro de page). */
  right?: boolean;
}

/** Dispose un texte en lignes de `cells` cellules maximum. Les lignes vides laissent un blanc. */
export function layoutBraille(lines: BrailleLine[], cells: number): BrailleDot[] {
  const out: BrailleDot[] = [];
  lines.forEach((ln, line) => {
    const enc = encode(ln.text);
    const len = Math.min(enc.length, cells);
    const start = ln.center ? Math.floor((cells - len) / 2) : ln.right ? cells - len : 0;
    for (let i = 0; i < len; i++) {
      const cell = enc[i];
      if (!cell) continue;
      for (const d of cell) {
        out.push({ cell: start + i, line, col: d <= 3 ? 0 : 1, row: ((d - 1) % 3) as 0 | 1 | 2 });
      }
    }
  });
  return out;
}

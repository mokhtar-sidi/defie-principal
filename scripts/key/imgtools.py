"""
Outils d'image pour la reconstitution de la clé — uniquement Python 3 + numpy + PIL.
(flou gaussien FFT, morphologie, composantes connexes, marching squares, Douglas-Peucker,
lissage de Taubin, ajustement de cercle / d'ellipse, enveloppe convexe.)
"""
from __future__ import annotations

import math

import numpy as np
from PIL import Image, ImageDraw

# ───────────────────────────── filtres ─────────────────────────────


def gblur(a: np.ndarray, sigma: float) -> np.ndarray:
    """Flou gaussien par FFT, bords réfléchis. `a` : 2D (ou 3D : appliqué par canal)."""
    if a.ndim == 3:
        return np.stack([gblur(a[..., c], sigma) for c in range(a.shape[2])], axis=-1)
    if sigma <= 0:
        return a.astype(np.float32)
    pad = int(math.ceil(3 * sigma))
    ap = np.pad(a.astype(np.float32), pad, mode="reflect")
    h, w = ap.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    g = np.exp(-2.0 * (math.pi**2) * sigma**2 * (fx**2 + fy**2))
    out = np.fft.irfft2(np.fft.rfft2(ap) * g, s=ap.shape)
    return out[pad:-pad, pad:-pad].astype(np.float32)


def masked_blur(a: np.ndarray, m: np.ndarray, sigma: float) -> np.ndarray:
    """Flou normalisé : ne moyenne que les pixels où le masque vaut 1 (pas de fuite du fond)."""
    mf = m.astype(np.float32)
    if a.ndim == 3:
        num = gblur(a * mf[..., None], sigma)
        den = np.maximum(gblur(mf, sigma), 1e-4)[..., None]
    else:
        num = gblur(a * mf, sigma)
        den = np.maximum(gblur(mf, sigma), 1e-4)
    return num / den


def disc(r: float) -> np.ndarray:
    n = int(math.ceil(r))
    yy, xx = np.mgrid[-n : n + 1, -n : n + 1]
    return (xx * xx + yy * yy <= r * r + 0.25).astype(np.float32)


def _conv_fft(a: np.ndarray, k: np.ndarray) -> np.ndarray:
    ph, pw = k.shape[0] // 2, k.shape[1] // 2
    ap = np.pad(a.astype(np.float32), ((ph, ph), (pw, pw)), mode="constant")
    h, w = ap.shape
    kp = np.zeros_like(ap)
    kp[: k.shape[0], : k.shape[1]] = k
    kp = np.roll(kp, (-ph, -pw), axis=(0, 1))
    out = np.fft.irfft2(np.fft.rfft2(ap) * np.fft.rfft2(kp), s=ap.shape)
    return out[ph : ph + a.shape[0], pw : pw + a.shape[1]]


def dilate(m: np.ndarray, r: float) -> np.ndarray:
    if r <= 0:
        return m.copy()
    return _conv_fft(m, disc(r)) > 0.5


def erode(m: np.ndarray, r: float) -> np.ndarray:
    if r <= 0:
        return m.copy()
    return ~dilate(~m, r)


def opening(m, r):
    return dilate(erode(m, r), r)


def closing(m, r):
    return erode(dilate(m, r), r)


def label(mask: np.ndarray):
    """Composantes connexes (4-voisinage). Retourne (étiquettes int32, nombre)."""
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32)
    n = 0
    ys, xs = np.nonzero(mask)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if lab[y0, x0]:
            continue
        n += 1
        lab[y0, x0] = n
        stack = [(y0, x0)]
        while stack:
            y, x = stack.pop()
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n
                    stack.append((yy, xx))
    return lab, n


def largest_component(mask: np.ndarray) -> np.ndarray:
    lab, n = label(mask)
    if n == 0:
        return mask.copy()
    counts = np.bincount(lab.ravel())
    counts[0] = 0
    return lab == counts.argmax()


def fill_small_holes(mask: np.ndarray, max_area: int) -> np.ndarray:
    """Comble les trous (fond enclavé) de moins de `max_area` pixels."""
    lab, n = label(~mask)
    out = mask.copy()
    if n == 0:
        return out
    counts = np.bincount(lab.ravel())
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist())
    for i in range(1, n + 1):
        if i not in border and counts[i] <= max_area:
            out[lab == i] = True
    return out


def rasterize(poly, shape, holes=()) -> np.ndarray:
    """Remplit un polygone (liste de (x, y) en px, centre de pixel à +0.5) dans un masque booléen."""
    img = Image.new("L", (shape[1], shape[0]), 0)
    d = ImageDraw.Draw(img)
    d.polygon([(float(x) - 0.5, float(y) - 0.5) for x, y in poly], fill=255)
    for h in holes:
        d.polygon([(float(x) - 0.5, float(y) - 0.5) for x, y in h], fill=0)
    return np.asarray(img) > 0


# ───────────────────────────── contours ─────────────────────────────


def marching_squares(field: np.ndarray, level: float):
    """
    Contours d'iso-niveau d'un champ 2D (marching squares, interpolation linéaire).
    Retourne une liste de polylignes fermées (N×2, colonnes x, y), coordonnées en px
    où le pixel k couvre [k, k+1] (le centre du pixel est à k + 0.5).
    """
    f = np.pad(field.astype(np.float64), 1, mode="constant", constant_values=float(np.min(field)) - 1.0)
    b = f >= level
    tl, tr, br, bl = b[:-1, :-1], b[:-1, 1:], b[1:, 1:], b[1:, :-1]
    idx = tl * 8 + tr * 4 + br * 2 + bl * 1
    cases = {
        1: [("L", "B")], 2: [("B", "R")], 3: [("L", "R")], 4: [("T", "R")],
        6: [("T", "B")], 7: [("T", "L")], 8: [("T", "L")], 9: [("T", "B")],
        11: [("T", "R")], 12: [("L", "R")], 13: [("B", "R")], 14: [("L", "B")],
    }
    adj: dict = {}
    pts: dict = {}

    def edge(cell_i, cell_j, side):
        if side == "T":
            return (0, cell_i, cell_j)
        if side == "B":
            return (0, cell_i + 1, cell_j)
        if side == "L":
            return (1, cell_i, cell_j)
        return (1, cell_i, cell_j + 1)

    def point(e):
        p = pts.get(e)
        if p is None:
            k, i, j = e
            if k == 0:
                a0, a1 = f[i, j], f[i, j + 1]
                t = (level - a0) / (a1 - a0) if a1 != a0 else 0.5
                p = (j + t - 1.0, i - 1.0)
            else:
                a0, a1 = f[i, j], f[i + 1, j]
                t = (level - a0) / (a1 - a0) if a1 != a0 else 0.5
                p = (j - 1.0, i + t - 1.0)
            pts[e] = p
        return p

    ii, jj = np.nonzero((idx != 0) & (idx != 15))
    for i, j in zip(ii.tolist(), jj.tolist()):
        c = int(idx[i, j])
        if c in (5, 10):
            center = 0.25 * (f[i, j] + f[i, j + 1] + f[i + 1, j + 1] + f[i + 1, j])
            inside = center >= level
            if c == 5:  # TR + BL
                segs = [("T", "L"), ("B", "R")] if inside else [("T", "R"), ("L", "B")]
            else:  # TL + BR
                segs = [("T", "R"), ("L", "B")] if inside else [("T", "L"), ("B", "R")]
        else:
            segs = cases[c]
        for s0, s1 in segs:
            e0, e1 = edge(i, j, s0), edge(i, j, s1)
            adj.setdefault(e0, []).append(e1)
            adj.setdefault(e1, []).append(e0)

    seen = set()
    loops = []
    for start in list(adj.keys()):
        if start in seen:
            continue
        loop = [start]
        seen.add(start)
        prev, cur = None, start
        while True:
            nxt = None
            for n in adj[cur]:
                if n != prev and n not in seen:
                    nxt = n
                    break
            if nxt is None:
                break
            seen.add(nxt)
            loop.append(nxt)
            prev, cur = cur, nxt
        if len(loop) >= 4:
            # +0.5 : centre de pixel → coordonnées image
            loops.append(np.array([point(e) for e in loop], dtype=np.float64) + 0.5)
    return loops


def polygon_area(p: np.ndarray) -> float:
    x, y = p[:, 0], p[:, 1]
    return 0.5 * float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))


def point_in_poly(pt, poly: np.ndarray) -> bool:
    x, y = pt
    px, py = poly[:, 0], poly[:, 1]
    qx, qy = np.roll(px, -1), np.roll(py, -1)
    cond = (py > y) != (qy > y)
    with np.errstate(divide="ignore", invalid="ignore"):
        xint = (qx - px) * (y - py) / (qy - py) + px
    return bool(np.count_nonzero(cond & (x < xint)) % 2)


def resample_closed(p: np.ndarray, step: float) -> np.ndarray:
    q = np.vstack([p, p[:1]])
    seg = np.hypot(*(np.diff(q, axis=0).T))
    s = np.concatenate([[0], np.cumsum(seg)])
    total = s[-1]
    n = max(16, int(round(total / step)))
    t = np.linspace(0, total, n, endpoint=False)
    return np.column_stack([np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])])


def taubin(p: np.ndarray, iterations: int = 5, lam: float = 0.5, mu: float = -0.53) -> np.ndarray:
    """Lissage de Taubin d'un polygone fermé (lisse sans rétrécir)."""
    p = p.copy()
    for _ in range(iterations):
        for k in (lam, mu):
            lap = 0.5 * (np.roll(p, 1, axis=0) + np.roll(p, -1, axis=0)) - p
            p = p + k * lap
    return p


def douglas_peucker_closed(p: np.ndarray, eps: float) -> np.ndarray:
    n = len(p)
    if n < 8:
        return p
    # ancre : point le plus éloigné du premier, puis du précédent (deux ancres bien réparties)
    d0 = np.hypot(*(p - p[0]).T)
    i1 = int(d0.argmax())
    chains = [(0, i1), (i1, n)]
    pe = np.vstack([p, p[:1]])
    keep = np.zeros(n + 1, bool)
    keep[0] = keep[i1] = keep[n] = True
    stack = list(chains)
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        A, B = pe[a], pe[b]
        seg = pe[a + 1 : b]
        ab = B - A
        L = math.hypot(*ab)
        if L < 1e-9:
            d = np.hypot(*(seg - A).T)
        else:
            d = np.abs(ab[0] * (seg[:, 1] - A[1]) - ab[1] * (seg[:, 0] - A[0])) / L
        k = int(d.argmax())
        if d[k] > eps:
            m = a + 1 + k
            keep[m] = True
            stack.append((a, m))
            stack.append((m, b))
    return pe[:-1][keep[:-1]]


def convex_hull(points: np.ndarray) -> np.ndarray:
    pts = sorted(set(map(tuple, np.round(points, 3).tolist())))
    if len(pts) <= 2:
        return np.array(pts)

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return np.array(lower[:-1] + upper[:-1], dtype=np.float64)


# ───────────────────────────── ajustements ─────────────────────────────


def fit_circle(pts: np.ndarray, trim: int = 4, keep: float = 0.85):
    """Cercle moyen (Kåsa) avec rejet itératif des points aberrants. Retourne (cx, cy, r)."""
    p = pts.astype(np.float64)
    for _ in range(trim + 1):
        x, y = p[:, 0], p[:, 1]
        A = np.column_stack([x, y, np.ones_like(x)])
        b = -(x * x + y * y)
        sol, *_ = np.linalg.lstsq(A, b, rcond=None)
        cx, cy = -sol[0] / 2, -sol[1] / 2
        r = math.sqrt(max(cx * cx + cy * cy - sol[2], 1e-9))
        res = np.abs(np.hypot(x - cx, y - cy) - r)
        thr = np.quantile(res, keep)
        p = p[res <= max(thr, 0.3)]
        if len(p) < 8:
            break
    return float(cx), float(cy), float(r)


def fit_ellipse(pts: np.ndarray):
    """Ellipse aux moindres carrés (Halir & Flusser). Retourne (cx, cy, a, b, theta) avec a ≥ b, theta (rad) = angle du grand axe."""
    p = pts.astype(np.float64)
    mx, my = p[:, 0].mean(), p[:, 1].mean()
    sc = max(p[:, 0].std(), p[:, 1].std(), 1e-6)
    x, y = (p[:, 0] - mx) / sc, (p[:, 1] - my) / sc
    D1 = np.column_stack([x * x, x * y, y * y])
    D2 = np.column_stack([x, y, np.ones_like(x)])
    S1, S2, S3 = D1.T @ D1, D1.T @ D2, D2.T @ D2
    T = -np.linalg.solve(S3, S2.T)
    M = S1 + S2 @ T
    M = np.array([M[2] / 2, -M[1], M[0] / 2])
    ev, evec = np.linalg.eig(M)
    cond = 4 * evec[0] * evec[2] - evec[1] ** 2
    a1 = np.real(evec[:, np.argmax(cond > 0)])
    a2 = T @ a1
    A, B, C, D, E, F = a1[0], a1[1], a1[2], a2[0], a2[1], a2[2]
    den = B * B - 4 * A * C
    x0 = (2 * C * D - B * E) / den
    y0 = (2 * A * E - B * D) / den
    num = 2 * (A * E * E + C * D * D - B * D * E + den * F)
    s = math.sqrt((A - C) ** 2 + B * B)
    r1 = -math.sqrt(abs(num * (A + C + s))) / den
    r2 = -math.sqrt(abs(num * (A + C - s))) / den
    theta = 0.5 * math.atan2(-B, C - A)
    a, b = max(r1, r2), min(r1, r2)
    if r1 < r2:
        theta += math.pi / 2
    theta = (theta + math.pi / 2) % math.pi - math.pi / 2
    return (x0 * sc + mx, y0 * sc + my, a * sc, b * sc, theta)


def save_gray(arr: np.ndarray, path):
    Image.fromarray(np.clip(arr * 255, 0, 255).astype(np.uint8)).save(path)

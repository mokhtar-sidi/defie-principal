"""
Étape 1 — segmentation de la photographie `public/images/cle.jpg` (1280×720).

Produit, en coordonnées PIXEL de la photo (origine en haut à gauche, pixel k = [k, k+1]) :
  - le polygone extérieur de la clé (laiton) + le trou de la tête ;
  - le polygone du porte-clés (ivoire) + son trou ;
  - l'ellipse de l'anneau (ligne médiane des deux spires), rotation en degrés ;
  - quelques mesures (axe de la clé, tête, rainure, raccourcissement vertical dû à la perspective).
"""
from __future__ import annotations

import math

import numpy as np
from PIL import Image

from imgtools import (
    closing, convex_hull, dilate, douglas_peucker_closed, erode, fill_small_holes, fit_circle,
    fit_ellipse, gblur, largest_component, marching_squares, opening, polygon_area, rasterize,
    resample_closed, taubin,
)

W, H = 1280, 720
# Repères a priori relevés à l'œil sur la photo (affinés automatiquement ensuite).
KEY_HEAD_GUESS = (524.0, 312.0, 104.5)   # cx, cy, r (px)
KEY_HOLE_GUESS = (562.0, 283.0, 30.0)
TAG_HOLE_GUESS = (771.0, 191.0, 24.0)
RING_GUESS = (658.0, 214.0)               # centre approximatif de l'anneau
KEY_LENGTH_MM = 70.0                      # consigne : clé ≈ 7 cm


def load_photo(path):
    im = Image.open(path).convert("RGB")
    rgb = np.asarray(im).astype(np.float32) / 255.0
    hsv = np.asarray(im.convert("HSV")).astype(np.float32)
    return im, rgb, hsv[..., 0] * 360.0 / 255.0, hsv[..., 1] / 255.0, hsv[..., 2] / 255.0


def _ell_dist(shape, cx, cy, a, b, th):
    yy, xx = np.mgrid[0 : shape[0], 0 : shape[1]]
    c, s = math.cos(th), math.sin(th)
    u = (xx + 0.5 - cx) * c + (yy + 0.5 - cy) * s
    v = -(xx + 0.5 - cx) * s + (yy + 0.5 - cy) * c
    return (np.sqrt((u / a) ** 2 + (v / b) ** 2) - 1.0) * 0.5 * (a + b)


def _bil(img, x, y):
    h, w = img.shape
    x0 = np.clip(np.floor(x).astype(int), 0, w - 2)
    y0 = np.clip(np.floor(y).astype(int), 0, h - 2)
    fx, fy = x - x0, y - y0
    return img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy


def radial_edge_points(V, cx, cy, fy, r0, r1, thr=0.45, n=240):
    """Bord d'un trou rond : pour chaque direction, premier rayon où la luminosité dépasse `thr` (le trou est sombre).
    Les directions traversées par le fil de l'anneau donnent des points aberrants, écartés ensuite par l'ajustement."""
    pts = []
    rs = np.arange(r0, r1, 0.5)
    for t in np.linspace(0, 2 * math.pi, n, endpoint=False):
        x, y = cx + rs * math.cos(t), cy + rs * math.sin(t) * fy
        prof = _bil(gblur(V, 0.8) if not hasattr(radial_edge_points, "_v") else radial_edge_points._v, x, y)
        k = np.nonzero(prof > thr)[0]
        if len(k):
            r = rs[k[0]]
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t) * fy))
    return np.array(pts)


def segment_brass(H_, S, V):
    """
    Laiton de la FACE SUPÉRIEURE : saturé, chaud et éclairé. L'épaisseur de la clé se voit en bas (parois sombres
    + ombre de contact, V < 0.3) : le seuil de luminosité écarte ces parois, car l'extrusion les recrée elle-même.
    Hystérésis : le « fort » grandit dans le « faible » (arêtes brillantes, un peu désaturées).
    """
    strong = (S > 0.40) & (V > 0.34) & (H_ > 22) & (H_ < 48)
    weak = (S > 0.26) & (V > 0.30) & (H_ > 18) & (H_ < 52)
    strong[:, 660:] = False  # la clé est à gauche de x = 660 (le porte-clés à droite de 690)
    weak[:, 660:] = False
    m = largest_component(opening(strong, 1.5))
    for _ in range(6):
        m = (dilate(m, 1.5) & weak) | m
    return largest_component(fill_small_holes(closing(m, 2.5), 150))


def segment_tag(H_, S, V):
    """Ivoire de la face supérieure : clair, teinte chaude ; même logique de seuil que le laiton."""
    yy, xx = np.mgrid[0:H, 0:W]
    reg = (xx >= 690) & (xx <= 1130) & (yy >= 120) & (yy <= 530)
    core = (V > 0.40) & (S > 0.15) & (S < 0.50) & (H_ > 24) & (H_ < 50) & reg
    core = largest_component(opening(core, 2))
    weak = (S > 0.16) & (V > 0.34) & (H_ > 20) & (H_ < 55) & reg
    m = core.copy()
    for _ in range(8):
        m = (dilate(m, 1.5) & weak) | m
    return largest_component(fill_small_holes(closing(m, 3), 200))


def fit_ring(rgb, brass, tag):
    """
    Ellipse de l'anneau : on lit, pour chaque rayon issu d'un centre approximatif, la bande lumineuse
    des deux spires (zone plus claire que le lin) et on prend son milieu = ligne médiane du fil.
    Les secteurs masqués par la clé ou le porte-clés sont ignorés.
    """
    L = gblur(rgb.mean(-1), 1.0)
    cx, cy = RING_GUESS
    rs = np.arange(60, 135, 0.5)
    pts, widths = [], []
    for deg in list(np.arange(-178, -64, 2.0)) + list(np.arange(52, 86, 2.0)):
        t = math.radians(deg)
        x, y = cx + rs * math.cos(t), cy + rs * math.sin(t)
        prof = _bil(L, x, y)
        idx = np.nonzero(prof > 0.30)[0]
        if len(idx) == 0:
            continue
        clusters, cur = [], [idx[0]]
        for i in idx[1:]:
            if i - cur[-1] <= 10:
                cur.append(i)
            else:
                clusters.append(cur)
                cur = [i]
        clusters.append(cur)
        c = max(clusters, key=len)
        r0, r1 = rs[c[0]], rs[c[-1]]
        if 11 <= r1 - r0 <= 26:
            rc = 0.5 * (r0 + r1)
            pts.append((cx + rc * math.cos(t), cy + rc * math.sin(t)))
            widths.append(r1 - r0)
    pts = np.array(pts)
    ex, ey, a, b, th = fit_ellipse(pts)
    c, s = math.cos(th), math.sin(th)
    u = (pts[:, 0] - ex) * c + (pts[:, 1] - ey) * s
    v = -(pts[:, 0] - ex) * s + (pts[:, 1] - ey) * c
    res = (np.sqrt((u / a) ** 2 + (v / b) ** 2) - 1) * 0.5 * (a + b)
    return {
        "center": [round(ex, 2), round(ey, 2)],
        "rx": round(a, 2),
        "ry": round(b, 2),
        "rotationDeg": round(math.degrees(th), 2),
        "bandPx": round(float(np.mean(widths)), 2),   # largeur des deux spires côte à côte
        # deux spires empilées le long de la normale : bande = d × (1 + sin Θ), Θ = angle entre la normale et la visée
        "wireDiameterPx": round(float(np.mean(widths)) / (1.0 + math.sqrt(max(0.0, 1.0 - (b / a) ** 2))), 2),
        "fitRmsPx": round(float(np.sqrt((res**2).mean())), 3),
        "samples": int(len(pts)),
    }


def clean_polygon(loop, step=1.0, taubin_iter=3, eps=0.35):
    p = resample_closed(loop, step)
    p = taubin(p, taubin_iter)
    return douglas_peucker_closed(p, eps)


def ellipse_polygon(cx, cy, a, b, th, n=56):
    t = np.linspace(0, 2 * math.pi, n, endpoint=False)
    c, s = math.cos(th), math.sin(th)
    return np.column_stack([cx + a * np.cos(t) * c - b * np.sin(t) * s, cy + a * np.cos(t) * s + b * np.sin(t) * c])


def contour_of(mask, sigma=1.0):
    loops = marching_squares(gblur(mask.astype(np.float32), sigma), 0.5)
    loops.sort(key=lambda p: -abs(polygon_area(p)))
    return loops


def analyse(photo_path):
    im, rgb, H_, S, V = load_photo(photo_path)
    brass = segment_brass(H_, S, V)
    tag = segment_tag(H_, S, V)
    ring = fit_ring(rgb, brass, tag)

    # zone de l'anneau (pixels du fil), utile pour réparer les contours qu'il masque
    rdist = _ell_dist((H, W), ring["center"][0], ring["center"][1], ring["rx"], ring["ry"], math.radians(ring["rotationDeg"]))
    ring_zone = np.abs(rdist) < ring["bandPx"] * 0.5 + 5

    # ───────── tête de la clé ─────────
    loops = contour_of(brass)
    outer = loops[0]
    hx, hy, hr = KEY_HEAD_GUESS
    for _ in range(3):
        d = np.hypot(outer[:, 0] - hx, outer[:, 1] - hy)
        ang = np.degrees(np.arctan2(outer[:, 1] - hy, outer[:, 0] - hx))
        sel = (np.abs(d - hr) < 6) & ~((ang > 95) & (ang < 235)) & ~((ang > -140) & (ang < -55))
        hx, hy, hr = fit_circle(outer[sel])
    head_ell = fit_ellipse(outer[sel])   # (cx, cy, a, b, θ) : aplatissement vertical dû à la prise de vue
    # Raccourcissement vertical : le cercle de la tête est vu comme une ellipse de grand axe quasi horizontal
    fy = float(head_ell[3] / head_ell[2])
    fy = min(1.0, max(0.8, fy))

    # trou de la tête (cercle vu en ellipse) — on n'utilise que le bord net, loin du fil de l'anneau
    kx, ky, kr = KEY_HOLE_GUESS
    key_hole_pts = outer
    for _ in range(3):
        d = np.hypot(outer[:, 0] - kx, (outer[:, 1] - ky) / fy)
        sel = np.abs(d - kr) < 5
        hx2, hy2, hr2 = fit_circle(np.column_stack([outer[sel, 0], outer[sel, 1] / fy]), keep=0.8)
        kx, ky, kr = hx2, hy2 * fy, hr2
    key_hole = {"center": [kx, ky], "rx": kr, "ry": kr * fy}

    # réparation : le fil de l'anneau masque un peu de laiton là où il franchit le bord de la tête. On comble avec
    # un cercle ajusté LOCALEMENT sur le bord net de part et d'autre (sans marche avec le contour réel).
    yy, xx = np.mgrid[0:H, 0:W]
    ang_all = np.degrees(np.arctan2((outer[:, 1] - hy) / fy, outer[:, 0] - hx))
    d_all = np.hypot(outer[:, 0] - hx, (outer[:, 1] - hy) / fy)
    ref = (np.abs(d_all - hr) < 5) & (((ang_all > -125) & (ang_all < -88)) | ((ang_all > -33) & (ang_all < 0)))
    lx, ly, lr = fit_circle(np.column_stack([outer[ref, 0], outer[ref, 1] / fy]), keep=0.85)
    ly *= fy
    ang_img = np.degrees(np.arctan2((yy + 0.5 - hy) / fy, xx + 0.5 - hx))
    local_disc = ((xx + 0.5 - lx) / lr) ** 2 + ((yy + 0.5 - ly) / (lr * fy)) ** 2 <= 1.0
    hole_disc = ((xx + 0.5 - kx) / kr) ** 2 + ((yy + 0.5 - ky) / (kr * fy)) ** 2 <= 1.0
    # (le fil projette aussi son ombre sur le laiton : on comble donc tout le secteur, pas seulement la bande du fil)
    patch = local_disc & ~hole_disc & (ang_img > -88) & (ang_img < -33)
    repaired = brass | patch
    repaired &= ~hole_disc
    repaired = fill_small_holes(closing(repaired, 2), 400)
    key_outer = clean_polygon(contour_of(repaired)[0], step=1.0, taubin_iter=3, eps=0.2)

    # axe de la clé : du centre de la tête vers l'extrémité la plus éloignée
    ys, xs = np.nonzero(brass)
    bp = np.column_stack([xs + 0.5, ys + 0.5])
    d = np.hypot(bp[:, 0] - hx, bp[:, 1] - hy)
    tip = bp[d.argmax()]
    ax = (tip - np.array([hx, hy])) / np.linalg.norm(tip - np.array([hx, hy]))
    proj = (bp - np.array([hx, hy])) @ ax
    key_len_px = float(proj.max() - proj.min())
    mm_per_px = KEY_LENGTH_MM / key_len_px
    axis_deg = math.degrees(math.atan2(ax[1], ax[0]))

    # rainure longue (profil de la tige), mesurée sur le profil de luminance en travers de la tige redressée —
    # repère (u le long de l'axe depuis le centre de la tête, v perpendiculaire, côté « bord lisse ») :
    # fond sombre à v ≈ 17 (parois à 13 et 22), de u = 106 (épaulement) à u = 398 (près de la pointe).
    perp = np.array([-ax[1], ax[0]])  # vers le bord lisse (haut-gauche sur la photo)
    # (u, v) → image
    def uv_to_img(u, v):
        return np.array([hx, hy]) + u * ax + v * perp
    groove = {
        "u": [106.0, 398.0],
        "v": [13.0, 22.0],
        "polygon": [uv_to_img(u, v).round(2).tolist() for (u, v) in ((106, 13), (398, 13), (398, 22), (106, 22))],
    }

    # ───────── porte-clés ─────────
    tx, ty, tr = TAG_HOLE_GUESS
    Vs = gblur(V, 0.8)
    radial_edge_points._v = Vs
    for _ in range(3):
        ep = radial_edge_points(V, tx, ty, fy, 8, tr + 14, thr=0.50)
        cxx, cyy, rr = fit_circle(np.column_stack([ep[:, 0], ep[:, 1] / fy]), keep=0.6, trim=6)
        tx, ty, tr = cxx, cyy * fy, rr
    tag_hole = {"center": [tx, ty], "rx": tr, "ry": tr * fy}
    # contour extérieur : enveloppe convexe (le porte-clés est convexe) de la silhouette privée de la zone du fil
    tag_pts_mask = largest_component(opening(tag, 5))   # retire les languettes de fil rattachées au bord
    tloop_all = contour_of(tag_pts_mask)[0]
    hull = convex_hull(tloop_all)
    tag_outer = clean_polygon(resample_closed(hull, 1.0), step=1.0, taubin_iter=6, eps=0.07)

    return {
        "rgb": rgb, "H": H_, "S": S, "V": V,
        "brass": brass, "repaired": repaired, "tag": tag,
        "ring": ring, "ring_zone": ring_zone,
        "key_outer": key_outer, "key_hole": key_hole,
        "tag_outer": tag_outer, "tag_hole": tag_hole,
        "head": {"center": [hx, hy], "radius": hr, "ellipse": [float(v) for v in head_ell]},
        "fy": fy, "tip": tip.tolist(), "axis_deg": axis_deg, "axis": ax.tolist(),
        "key_len_px": key_len_px, "mm_per_px": mm_per_px, "groove": groove,
    }

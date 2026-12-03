"""
Étape 3 — pose 3D de l'anneau (bague fendue à deux spires) d'après son ellipse sur la photographie.

La photo est une projection quasi orthographique prise à l'élévation β (sin β = yScale) : un point du modèle
(X, Y, Z) — X vers la droite, Y vers le haut, Z vers le spectateur, en mm — tombe au pixel
    x = X / mm_per_px        y = (yScale · Z − cos β · Y) / mm_per_px
Un cercle de rayon R vu ainsi donne une ellipse de demi-grand axe R/mm_per_px (le grand axe est l'axe d'inclinaison,
non raccourci) et de rapport ry/rx = |n · c|, c = (0, sin β, cos β) étant la direction du spectateur.
Le rapport et la direction du petit axe fixent la normale n à deux solutions près (anneau penché vers l'arrière ou
vers l'avant) ; on retient celle où l'anneau « se dresse » (n_z > 0), seule compatible avec l'ordre des spires visible.
La hauteur du centre Yc reste libre (glisser le long du rayon de vue ne change pas l'image) : on la choisit pour que le
fil traverse les deux trous.
"""
from __future__ import annotations

import math

import numpy as np


def solve_ring_pose(ring: dict, fy: float, mm_per_px: float, yc_mm: float, gap_px: tuple[float, float] | None = None) -> dict:
    cb = math.sqrt(1.0 - fy * fy)
    cx, cy, rx, ry = ring["center"][0], ring["center"][1], ring["rx"], ring["ry"]
    th = math.radians(ring["rotationDeg"])
    a_img = np.array([math.cos(th), math.sin(th)])          # grand axe (image, y vers le bas)
    b_img = np.array([-math.sin(th), math.cos(th)])         # petit axe
    k = ry / rx                                             # n · c
    qmag = math.sqrt(max(0.0, 1.0 - k * k))                 # |projection de n sur l'image|
    best = None
    for sb in (+1.0, -1.0):
        nimg = sb * qmag * b_img
        nx = nimg[0]
        q = nimg[1]
        ny = fy * k - cb * q
        nz = cb * k + fy * q
        n = np.array([nx, ny, nz])
        if best is None or n[2] > best[2]:
            best = n
    n = best / np.linalg.norm(best)
    cam = np.array([0.0, fy, cb])

    def img(vec):
        return np.array([vec[0], fy * vec[2] - cb * vec[1]])

    u = np.cross(n, cam)
    u /= np.linalg.norm(u)
    if np.dot(img(u), a_img) < 0:
        u = -u
    v = np.cross(n, u)
    # sens de l'angle : image(v) doit pointer du côté du petit axe pour que s image == s 3D
    flip_sense = np.dot(img(v), b_img) < 0

    R = rx * mm_per_px
    wire = ring["wireDiameterPx"] * mm_per_px
    C = np.array([cx * mm_per_px, yc_mm, (cy * mm_per_px + cb * yc_mm) / fy])

    pose = {
        "center": C.tolist(),
        "u": u.tolist(),
        "v": v.tolist(),
        "n": n.tolist(),
        "radius": R,
        "wire": wire,
        "senseFlipped": bool(flip_sense),
    }
    if gap_px is not None:
        dx, dy = gap_px[0] - cx, gap_px[1] - cy
        xp = dx * math.cos(th) + dy * math.sin(th)
        yp = -dx * math.sin(th) + dy * math.cos(th)
        s_img = math.atan2(yp / ry, xp / rx)
        pose["gapAngle"] = -s_img if flip_sense else s_img
    return pose


def ring_points(pose: dict, n: int = 720, turns: float = 1.0, with_pitch: bool = False) -> np.ndarray:
    C = np.array(pose["center"])
    u, v, nn = (np.array(pose[k]) for k in ("u", "v", "n"))
    s = np.linspace(0, 2 * math.pi * turns, n, endpoint=False)
    pts = C + pose["radius"] * (np.cos(s)[:, None] * u + np.sin(s)[:, None] * v)
    if with_pitch:
        pts = pts + (s / (2 * math.pi) - turns / 2)[:, None] * pose["wire"] * nn
    return pts


def project(pts: np.ndarray, fy: float, mm_per_px: float) -> np.ndarray:
    cb = math.sqrt(1.0 - fy * fy)
    return np.column_stack([pts[:, 0] / mm_per_px, (fy * pts[:, 2] - cb * pts[:, 1]) / mm_per_px])


def flatten_on_table(pts: np.ndarray, fy: float, floor_y: float, soft: float = 0.6) -> np.ndarray:
    """Remonte les points enfouis sous la table le long du rayon de vue (l'image ne change pas)."""
    cb = math.sqrt(1.0 - fy * fy)
    x = (floor_y - pts[:, 1]) / fy
    t = 0.5 * (x + np.sqrt(x * x + soft * soft))
    return pts + t[:, None] * np.array([0.0, fy, cb])


def hole_axis(hole: dict, fy: float, mm_per_px: float, top_mm: float) -> tuple[float, float]:
    """(X, Z) de l'axe vertical d'un trou (centre mesuré sur la face supérieure, à la hauteur `top_mm`)."""
    cb = math.sqrt(1.0 - fy * fy)
    return hole["center"][0] * mm_per_px, (hole["center"][1] * mm_per_px + cb * top_mm) / fy

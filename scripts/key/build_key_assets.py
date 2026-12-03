#!/usr/bin/env python3
"""
Reconstitution de la clé d'après la photographie `public/images/cle.jpg`.

    python3 scripts/key/build_key_assets.py            # écrit public/key/*
    python3 scripts/key/build_key_assets.py --debug D  # + planches de contrôle (PNG) dans le dossier D

Dépendances : Python 3, numpy, PIL (rien d'autre). Voir README.md.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import ring as ringmod  # noqa: E402
import segment as sg  # noqa: E402
import textures as tx  # noqa: E402

ROOT = HERE.parents[1]
PHOTO = ROOT / "public" / "images" / "cle.jpg"
OUT = ROOT / "public" / "key"

KEY_THICKNESS_MM = 3.2
TAG_THICKNESS_MM = 3.0
RING_CENTER_HEIGHT_MM = 4.6      # hauteur du centre de l'anneau : le fil traverse alors les deux trous à mi-épaisseur
RING_GAP_PX = (722.0, 133.0)     # bout du fil (le « cran » en haut à droite de l'anneau, sur la photo)


def r2(a):
    return np.round(np.asarray(a, dtype=float), 2).tolist()


def stadium(u0, u1, v0, v1, uv_to_img, cap_pts=10):
    """Rainure à bouts arrondis dans le repère (u, v) de la tige → polygone en pixels de la photo."""
    r = (v1 - v0) / 2.0
    vc = (v0 + v1) / 2.0
    pts = []
    for t in np.linspace(-math.pi / 2, math.pi / 2, cap_pts):          # bout côté pointe (u grand)
        pts.append((u1 - r + r * math.cos(t), vc + r * math.sin(t)))
    for t in np.linspace(math.pi / 2, 3 * math.pi / 2, cap_pts):       # bout côté tête (u petit)
        pts.append((u0 + r + r * math.cos(t), vc + r * math.sin(t)))
    return [uv_to_img(u, v) for u, v in pts]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--debug", default=None, help="dossier des planches de contrôle")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)

    print("1/3 segmentation …")
    r = sg.analyse(PHOTO)
    fy = r["fy"]
    ax_img = np.array(r["axis"])
    head_c = np.array(r["head"]["center"])

    # ── échelle réelle : la clé mesure 70 mm de long, mesurée dans le plan de la table (y étiré de 1/fy)
    ys, xs = np.nonzero(r["brass"])
    bp = np.column_stack([xs + 0.5, (ys + 0.5) / fy])
    hc_t = np.array([head_c[0], head_c[1] / fy])
    tip_t = np.array([r["tip"][0], r["tip"][1] / fy])
    ax_t = (tip_t - hc_t) / np.linalg.norm(tip_t - hc_t)
    proj = (bp - hc_t) @ ax_t
    key_len_px = float(proj.max() - proj.min())
    mm_per_px = sg.KEY_LENGTH_MM / key_len_px

    # rainure longue : repère (u, v) → image (comme dans segment.analyse, avec perp vers le bord lisse)
    perp = np.array([-ax_img[1], ax_img[0]])
    uv_to_img = lambda u, v: (head_c + u * ax_img + v * perp).round(2).tolist()  # noqa: E731
    g = r["groove"]
    groove_poly = stadium(g["u"][0], g["u"][1], g["v"][0], g["v"][1], uv_to_img)

    key_outer = r["key_outer"]
    tag_outer = r["tag_outer"]
    kh, th = r["key_hole"], r["tag_hole"]

    def hole_poly(h):
        return sg.ellipse_polygon(h["center"][0], h["center"][1], h["rx"], h["ry"], 0.0, 56)

    kb = (float(key_outer[:, 0].min()), float(key_outer[:, 1].min()), float(key_outer[:, 0].max()), float(key_outer[:, 1].max()))
    tb = (float(tag_outer[:, 0].min()), float(tag_outer[:, 1].min()), float(tag_outer[:, 0].max()), float(tag_outer[:, 1].max()))
    hr = r["head"]["radius"]
    focus_pad = 1.22

    print("2/3 textures …")
    rgb = r["rgb"]
    brass_mask = r["repaired"]
    tag_mask = r["tag"]
    axis_rad = math.atan2(ax_img[1], ax_img[0])
    t_brass = tx.brass_textures(rgb, brass_mask, key_outer, axis_rad, OUT)
    t_ivory = tx.ivory_textures(rgb, tag_mask, tag_outer, OUT)
    t_linen = tx.linen_texture(rgb, OUT)
    # pas de la trame du lin sur la photo : ≈ 5,3 px → en mm
    t_linen["pitchMm"] = round(5.3 * mm_per_px, 3)

    # pose 3D de l'anneau (repère du modèle : X droite, Y haut, Z vers le spectateur, mm)
    pose = ringmod.solve_ring_pose(r["ring"], fy, mm_per_px, RING_CENTER_HEIGHT_MM, gap_px=RING_GAP_PX)
    ring3d = {k: (np.round(v, 4).tolist() if isinstance(v, (list, np.ndarray)) else (round(v, 4) if isinstance(v, float) else v)) for k, v in pose.items()}
    ka = ringmod.hole_axis(kh, fy, mm_per_px, KEY_THICKNESS_MM)
    ta = ringmod.hole_axis(th, fy, mm_per_px, TAG_THICKNESS_MM)
    pts = ringmod.ring_points(pose, 1440)
    for name, ax_ in (("clé", ka), ("porte-clés", ta)):
        dh = np.hypot(pts[:, 0] - ax_[0], pts[:, 2] - ax_[1])
        i = int(dh.argmin())
        print(f"   anneau × trou {name:10s} : écart horizontal {dh[i]:.2f} mm, hauteur du fil {pts[i, 1]:.2f} mm")

    sil = {
        "version": 1,
        "source": "/images/cle.jpg",
        "image": {"width": sg.W, "height": sg.H},
        "note": "Coordonnées en pixels de la photo (origine en haut à gauche, y vers le bas). UV = (x − crop.x) / crop.width, 1 − (y − crop.y) / crop.height.",
        "perspective": {
            "yScale": round(fy, 4),
            "elevationDeg": round(math.degrees(math.asin(fy)), 1),
            "comment": "La tête est ronde : vue en ellipse de rapport yScale. On étire y de 1/yScale pour retrouver le plan de la table.",
        },
        "scale": {"keyLengthMm": sg.KEY_LENGTH_MM, "mmPerPx": round(mm_per_px, 5)},
        "key": {
            "thicknessMm": KEY_THICKNESS_MM,
            "outer": r2(key_outer),
            "holes": [r2(hole_poly(kh))],
            "grooves": [r2(groove_poly)],
            "head": {"center": r2(head_c), "radius": round(hr, 2)},
            "axis": {"tip": r2(r["tip"]), "angleDeg": round(math.degrees(axis_rad), 2), "dir": r2(ax_img)},
            "bbox": r2(kb),
        },
        "tag": {
            "thicknessMm": TAG_THICKNESS_MM,
            "outer": r2(tag_outer),
            "holes": [r2(hole_poly(th))],
            "bbox": r2(tb),
        },
        "ring": {
            "center": r["ring"]["center"],
            "rx": r["ring"]["rx"],
            "ry": r["ring"]["ry"],
            "rotationDeg": r["ring"]["rotationDeg"],
            "wireDiameterPx": r["ring"]["wireDiameterPx"],
            "bandPx": r["ring"]["bandPx"],
        },
        "ring3d": ring3d,
        "textures": {"brass": t_brass, "ivory": t_ivory, "linen": t_linen},
        "focus": {
            "laiton": {"x": round(head_c[0] - hr * focus_pad, 1), "y": round(head_c[1] - hr * focus_pad, 1), "width": round(2 * hr * focus_pad, 1), "height": round(2 * hr * focus_pad, 1)},
            "ivoire": {"x": round(tb[0] - 24, 1), "y": round(tb[1] - 24, 1), "width": round(tb[2] - tb[0] + 48, 1), "height": round(tb[3] - tb[1] + 48, 1)},
        },
    }
    (OUT / "silhouette.json").write_text(json.dumps(sil, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("3/3 écrit :", OUT)
    for f in sorted(OUT.iterdir()):
        print(f"   {f.name:24s} {f.stat().st_size / 1024:7.1f} Ko")
    print(f"   échelle : {mm_per_px:.4f} mm/px · clé {key_len_px:.0f} px = {sg.KEY_LENGTH_MM} mm · yScale {fy:.3f} ({math.degrees(math.asin(fy)):.1f}°)")

    if args.debug:
        dbg = Path(args.debug)
        dbg.mkdir(parents=True, exist_ok=True)
        im = Image.fromarray((rgb * 255).astype(np.uint8))
        d = ImageDraw.Draw(im)

        def poly(p, col):
            pts = [(float(x), float(y)) for x, y in p]
            d.line(pts + [pts[0]], fill=col, width=1)

        poly(key_outer, (255, 40, 40))
        poly(tag_outer, (255, 60, 255))
        poly(hole_poly(kh), (60, 255, 60))
        poly(hole_poly(th), (60, 255, 60))
        poly(groove_poly, (255, 255, 0))
        rg = r["ring"]
        poly(sg.ellipse_polygon(rg["center"][0], rg["center"][1], rg["rx"], rg["ry"], math.radians(rg["rotationDeg"]), 240), (0, 255, 255))
        im.save(dbg / "silhouettes.png")
        # planche des textures
        sheet = []
        for name in ("brass-albedo", "brass-normal", "brass-orm", "ivory-albedo", "ivory-normal", "ivory-orm", "linen-albedo", "linen-normal"):
            sheet.append(Image.open(OUT / f"{name}.webp").convert("RGB"))
        wmax = 900
        rows = []
        for a, b in zip(sheet[0::2], sheet[1::2]):
            def fit(x):
                s = min(wmax / 2 / x.width, 420 / x.height)
                return x.resize((int(x.width * s), int(x.height * s)), Image.LANCZOS)
            a, b = fit(a), fit(b)
            row = Image.new("RGB", (a.width + b.width + 8, max(a.height, b.height)), (30, 30, 30))
            row.paste(a, (0, 0))
            row.paste(b, (a.width + 8, 0))
            rows.append(row)
        W = max(r_.width for r_ in rows)
        Hh = sum(r_.height + 8 for r_ in rows)
        canvas = Image.new("RGB", (W, Hh), (30, 30, 30))
        y = 0
        for row in rows:
            canvas.paste(row, (0, y))
            y += row.height + 8
        canvas.save(dbg / "textures.png")
        print("planches de contrôle :", dbg)


if __name__ == "__main__":
    main()

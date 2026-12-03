"""
Étape 2 — textures dérivées de la photographie (laiton, ivoire, lin).

Pour chaque matière :
  - `*-albedo.webp`  : couleur « aplatie » (l'éclairage basse fréquence de la photo est retiré, les reflets écrêtés),
                       prolongée au-delà de la silhouette (pas de liseré sombre sur les chanfreins) ;
  - `*-normal.webp`  : relief tangent (OpenGL) = filtre passe-haut de la luminance (rayures, fissures) + micro-stries
                       procédurales (laiton brossé le long de l'axe de la clé) ;
  - `*-orm.webp`     : R = cavité (occlusion), G = rugosité, B = métallicité (laiton ; 0 pour l'ivoire).
Les images sont des recadrages de la photo, sur-échantillonnés ×2 : UV = (x − x0) / largeur, 1 − (y − y0) / hauteur
(x, y en pixels de la photo ; x0, y0, largeur et hauteur sont dans silhouette.json → textures.<matiere>.crop).
"""
from __future__ import annotations

import math

import numpy as np
from PIL import Image

from imgtools import dilate, erode, gblur, masked_blur

SCALE = 2  # sur-échantillonnage des textures par rapport à la photo


def _smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def crop_box(poly: np.ndarray, margin=12, shape=(720, 1280)):
    x0 = max(0, int(math.floor(poly[:, 0].min())) - margin)
    y0 = max(0, int(math.floor(poly[:, 1].min())) - margin)
    x1 = min(shape[1], int(math.ceil(poly[:, 0].max())) + margin)
    y1 = min(shape[0], int(math.ceil(poly[:, 1].max())) + margin)
    return x0, y0, x1 - x0, y1 - y0


def flatten_and_extend(rgb, mask, sigma_lf, clip=(0.6, 1.45), erode_px=2.0):
    """
    Albédo aplati : on divise par la luminance basse fréquence (flou normalisé dans le masque) puis on prolonge
    les couleurs hors du masque par « push-pull » (flous masqués de plus en plus larges).
    Retourne (rgb aplati prolongé, luminance basse fréquence).
    """
    core = erode(mask, erode_px)
    lum = rgb.mean(-1)
    lf = masked_blur(lum, core, sigma_lf)
    mean_lum = float(lum[core].mean())
    gain = np.clip(mean_lum / np.maximum(lf, 1e-3), clip[0], clip[1])
    flat = rgb * gain[..., None]
    # écrêtage doux des reflets : luminance max ≈ 1.6 × la moyenne
    fl = flat.mean(-1, keepdims=True)
    cap = mean_lum * 1.7
    flat = flat * np.minimum(1.0, cap / np.maximum(fl, 1e-3))
    # prolongement au-delà du masque (le fond de lin n'a rien à faire dans l'albédo)
    out = extend_outside(flat, core)
    far = ~(gblur(core.astype(np.float32), 48) > 0.02)
    out[far] = flat[core].mean(0)
    # transition douce dans l'anneau du bord (la partie éclairée du masque est conservée telle quelle)
    return np.clip(out, 0, 1), lf


def extend_outside(a, known, sigmas=(1.5, 3, 6, 12, 24, 48)):
    """Prolonge un champ (2D ou 3D) hors de `known` par « push-pull » (flous masqués de plus en plus larges)."""
    out = a.copy()
    known = known.copy()
    for sig in sigmas:
        est = masked_blur(out * (known[..., None] if a.ndim == 3 else known), known, sig)
        w = gblur(known.astype(np.float32), sig)
        fill = (~known) & (w > 0.02)
        out[fill] = est[fill]
        known = known | fill
    return out


def interior_weight(mask, inset=3.0, soft=1.6):
    """Poids ≈ 1 à l'intérieur, 0 sur le bord : le relief du bord est porté par le chanfrein, pas par la texture."""
    return np.clip(gblur(erode(mask, inset).astype(np.float32), soft) * 1.25, 0, 1)


def highpass(lum, sigma):
    return lum - gblur(lum, sigma)


def oriented_noise(shape, angle_rad, sig_along, sig_across, seed):
    """Bruit blanc filtré par un noyau très allongé le long de `angle_rad` : micro-stries d'un laiton brossé."""
    rng = np.random.default_rng(seed)
    n = rng.standard_normal(shape).astype(np.float32)
    h, w = shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    # filtre gaussien anisotrope dans le domaine fréquentiel
    c, s = math.cos(angle_rad), math.sin(angle_rad)
    fa = fx * c + fy * s       # composante le long de l'axe
    fc = -fx * s + fy * c      # composante en travers
    g = np.exp(-2 * math.pi**2 * ((sig_along * fa) ** 2 + (sig_across * fc) ** 2))
    out = np.fft.irfft2(np.fft.rfft2(n) * g, s=shape)
    out -= out.mean()
    out /= out.std() + 1e-6
    return out.astype(np.float32)


def normal_from_height(h, strength):
    """Carte de normales tangentes (OpenGL, v vers le haut) depuis une hauteur H(x, y_image)."""
    gy, gx = np.gradient(h)
    nx = -strength * gx
    ny = strength * gy       # v = −y_image → ∂h/∂v = −∂h/∂y ; n_y = −k ∂h/∂v = +k ∂h/∂y
    nz = np.ones_like(h)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx * inv * 0.5 + 0.5, ny * inv * 0.5 + 0.5, nz * inv * 0.5 + 0.5], axis=-1)


def upscale(arr, scale, resample=Image.LANCZOS):
    im = Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8))
    return np.asarray(im.resize((im.width * scale, im.height * scale), resample)).astype(np.float32) / 255.0


def save_webp(arr, path, quality=88):
    im = Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8))
    im.save(path, "WEBP", quality=quality, method=6)
    return path.stat().st_size


# ───────────────────────────── laiton ─────────────────────────────


def brass_textures(rgb, mask, poly, axis_rad, out_dir):
    x0, y0, w, h = crop_box(poly)
    sl = (slice(y0, y0 + h), slice(x0, x0 + w))
    c_rgb, c_mask = rgb[sl], mask[sl]
    albedo, lf = flatten_and_extend(c_rgb, c_mask, sigma_lf=42, clip=(0.55, 1.6))
    lum = extend_outside(c_rgb.mean(-1), erode(c_mask, 1.5))   # pas de marche fond/laiton dans le passe-haut
    wint = interior_weight(c_mask)

    # luminance locale (patine = zones plus sombres et ternes que la moyenne locale large)
    rel = gblur(lum, 5) / np.maximum(lf, 1e-3)
    core = erode(c_mask, 2)
    patina = 1.0 - _smoothstep(0.78, 1.18, rel)           # 1 = patiné (sombre), 0 = poli (clair)
    fine = highpass(lum, 1.6) / np.maximum(lf, 1e-3) * wint   # rayures fines (traits clairs = métal mis à nu)
    mid = highpass(lum, 6.0) / np.maximum(lf, 1e-3) * wint
    scratch = np.clip(fine * 6.0, 0, 1)                   # trait clair → poli, donc plus lisse
    scratch_dark = np.clip(-fine * 6.0, 0, 1)

    # ---- passage ×2, puis détails procéduraux à haute fréquence
    up = lambda a: upscale(np.clip(a, 0, 1), SCALE)  # noqa: E731
    H2, W2 = h * SCALE, w * SCALE
    albedo2 = np.stack([upscale(albedo[..., k], SCALE) for k in range(3)], axis=-1)
    patina2 = up(patina)
    fine2 = np.asarray(Image.fromarray(((np.clip(fine, -0.5, 0.5) + 0.5) * 255).astype(np.uint8)).resize((W2, H2), Image.LANCZOS)).astype(np.float32) / 255 - 0.5
    mid2 = np.asarray(Image.fromarray(((np.clip(mid, -0.5, 0.5) + 0.5) * 255).astype(np.uint8)).resize((W2, H2), Image.LANCZOS)).astype(np.float32) / 255 - 0.5
    wint2 = np.asarray(Image.fromarray((wint * 255).astype(np.uint8)).resize((W2, H2), Image.BILINEAR)).astype(np.float32) / 255

    stries = oriented_noise((H2, W2), axis_rad, sig_along=9.0, sig_across=0.55, seed=7)
    stries2 = oriented_noise((H2, W2), axis_rad, sig_along=28.0, sig_across=1.3, seed=11)
    grain = oriented_noise((H2, W2), axis_rad, sig_along=2.0, sig_across=1.0, seed=3)

    # hauteur : rayures du clip (traits clairs = creux), stries brossées, relief doux de la patine
    height = -fine2 * 5.0 - mid2 * 0.8 + (stries * 0.16 + stries2 * 0.20 + grain * 0.05) * np.maximum(wint2, 0.0)
    normal = normal_from_height(height, strength=1.15)

    rough = 0.40 + 0.26 * patina2 + 0.10 * np.clip(stries2 * 0.5 + 0.5, 0, 1) - 0.12 * np.clip(fine2 * 8, 0, 1) + 0.06 * np.clip(-fine2 * 8, 0, 1)
    rough = np.clip(rough, 0.22, 0.86)
    metal = np.clip(1.0 - 0.32 * patina2, 0.6, 1.0)
    cavity = np.clip(1.0 - np.clip(-mid2 * 3.2, 0, 0.6) - 0.15 * patina2, 0.35, 1.0)
    orm = np.stack([cavity, rough, metal], axis=-1)

    sizes = {
        "brass-albedo.webp": save_webp(albedo2, out_dir / "brass-albedo.webp", 90),
        "brass-normal.webp": save_webp(normal, out_dir / "brass-normal.webp", 93),
        "brass-orm.webp": save_webp(orm, out_dir / "brass-orm.webp", 88),
    }
    return {"crop": {"x": x0, "y": y0, "width": w, "height": h}, "scale": SCALE, "size": [W2, H2], "bytes": sizes}


# ───────────────────────────── ivoire ─────────────────────────────


def ivory_textures(rgb, mask, poly, out_dir):
    x0, y0, w, h = crop_box(poly)
    sl = (slice(y0, y0 + h), slice(x0, x0 + w))
    c_rgb, c_mask = rgb[sl], mask[sl]
    albedo, lf = flatten_and_extend(c_rgb, c_mask, sigma_lf=70, clip=(0.6, 1.5), erode_px=2.5)
    lum = extend_outside(c_rgb.mean(-1), erode(c_mask, 2.5))
    wint = interior_weight(c_mask, inset=5.0, soft=2.5)   # le bord ombré/arrondi est porté par le chanfrein
    fine = highpass(lum, 1.4) / np.maximum(lf, 1e-3) * wint
    mid = highpass(lum, 5.0) / np.maximum(lf, 1e-3) * wint
    H2, W2 = h * SCALE, w * SCALE
    albedo2 = np.stack([upscale(albedo[..., k], SCALE) for k in range(3)], axis=-1)

    def up_signed(a, lim=0.5):
        return np.asarray(Image.fromarray(((np.clip(a, -lim, lim) / lim * 0.5 + 0.5) * 255).astype(np.uint8)).resize((W2, H2), Image.LANCZOS)).astype(np.float32) / 255 * 2 * lim - lim

    fine2, mid2 = up_signed(fine), up_signed(mid)
    grain = oriented_noise((H2, W2), 0.0, 1.6, 1.6, seed=5) * np.asarray(Image.fromarray((wint * 255).astype(np.uint8)).resize((W2, H2), Image.BILINEAR)).astype(np.float32) / 255
    # fissures = traits sombres → creux ; léger grain d'os
    height = fine2 * 4.0 + mid2 * 0.8 + grain * 0.05
    normal = normal_from_height(height, strength=1.0)
    crack = np.clip(-fine2 * 8, 0, 1)
    rough = np.clip(0.52 + 0.20 * crack + 0.05 * grain, 0.3, 0.85)
    cavity = np.clip(1.0 - 0.5 * crack - np.clip(-mid2 * 2.5, 0, 0.3), 0.4, 1.0)
    orm = np.stack([cavity, rough, np.zeros_like(rough)], axis=-1)
    sizes = {
        "ivory-albedo.webp": save_webp(albedo2, out_dir / "ivory-albedo.webp", 90),
        "ivory-normal.webp": save_webp(normal, out_dir / "ivory-normal.webp", 93),
        "ivory-orm.webp": save_webp(orm, out_dir / "ivory-orm.webp", 88),
    }
    return {"crop": {"x": x0, "y": y0, "width": w, "height": h}, "scale": SCALE, "size": [W2, H2], "bytes": sizes}


# ───────────────────────────── lin ─────────────────────────────


def periodic_component(img):
    """Décomposition périodique + lisse (Moisan 2011) : la composante périodique se répète sans couture."""
    h, w = img.shape
    # saut aux bords → composante lisse
    bnd = np.zeros_like(img)
    d = img[:, 0] - img[:, -1]
    bnd[:, 0] += d
    bnd[:, -1] -= d
    d = img[0, :] - img[-1, :]
    bnd[0, :] += d
    bnd[-1, :] -= d
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    den = 2 * np.cos(2 * np.pi * fx) + 2 * np.cos(2 * np.pi * fy) - 4
    den[0, 0] = 1
    s = np.fft.fft2(bnd) / den
    s[0, 0] = 0
    return img - np.real(np.fft.ifft2(s))


def linen_texture(rgb, out_dir, box=(120, 100, 376, 356)):
    """Tuile de lin sans couture, prélevée sur un coin du tissu libre d'objets (aplatie, puis rendue périodique)."""
    x0, y0, x1, y1 = box
    patch = rgb[y0:y1, x0:x1].mean(-1)
    lf = gblur(patch, 22)
    flat = patch - lf
    tile = np.stack([periodic_component(flat)], axis=0)[0]
    tile = tile / (tile.std() + 1e-6)
    # albédo : gris chaud très sombre modulé par la trame
    base = np.array([0.215, 0.200, 0.190])
    alb = np.clip(base[None, None, :] * (1.0 + 0.30 * tile[..., None]), 0, 1)
    height = tile
    normal = normal_from_height(gblur(height, 0.6), strength=0.9)
    sizes = {
        "linen-albedo.webp": save_webp(alb, out_dir / "linen-albedo.webp", 88),
        "linen-normal.webp": save_webp(normal, out_dir / "linen-normal.webp", 92),
    }
    return {"size": [x1 - x0, y1 - y0], "bytes": sizes, "pitchMm": None}

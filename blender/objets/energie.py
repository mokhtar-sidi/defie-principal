"""Famille énergie et sécurité : quinze objets réels du musée (isolateur, batterie, éolienne, panneau, pile à
combustible, plant, bobine de fusion, voiture, train, avion solaire, cadenas, clé de sécurité, pare-feu, bouée DART,
sirène). Tout est modélisé ici, en mètres, Z en haut, face avant = -Y."""
import math

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

import kit
from kit import *


# ─────────── outils privés ───────────

def _avant():
    return set(bpy.context.scene.objects)


def _depuis(av):
    return [o for o in bpy.context.scene.objects if o not in av]


def _tourner(objs, rot=(0, 0, 0), pivot=(0, 0, 0), deplace=(0, 0, 0)):
    """Rotation (Euler XYZ) autour de pivot puis translation, sur un groupe d'objets sans parent."""
    bpy.context.view_layer.update()
    T = Matrix.Translation(pivot)
    M = Matrix.Translation(deplace) @ T @ Euler(rot, "XYZ").to_matrix().to_4x4() @ T.inverted()
    for o in objs:
        o.matrix_world = M @ o.matrix_world


def _boites(liste, m, chanfrein=0.0):
    """Plusieurs boîtes (x, y, z, dx, dy, dz) fusionnées en un seul maillage."""
    me = bpy.data.meshes.new("lot")
    bm = bmesh.new()
    for x, y, z, dx, dy, dz in liste:
        bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((x, y, z)) @ Matrix.Diagonal((dx, dy, dz, 1.0)))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("lot", me)
    bpy.context.collection.objects.link(o)
    return kit._finir(o, m, chanfrein)


def _loft(anneaux, m, ferme=False, cap=True, pos=(0, 0, 0), rot=(0, 0, 0), chanfrein=0.0, subdiv=0):
    """Surface passant par une suite d'anneaux de même nombre de points (ferme : boucle, cap : bouche les bouts)."""
    me = bpy.data.meshes.new("loft")
    bm = bmesh.new()
    V = [[bm.verts.new(tuple(p)) for p in r] for r in anneaux]
    n, k = len(V[0]), len(V)
    for i in range(k if ferme else k - 1):
        a, b = V[i], V[(i + 1) % k]
        for j in range(n):
            try:
                bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
            except ValueError:
                pass
    if cap and not ferme:
        for r in (V[0], V[-1]):
            try:
                bm.faces.new(r)
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("loft", me)
    bpy.context.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = rot
    if subdiv:
        s = o.modifiers.new("sub", "SUBSURF")
        s.levels = s.render_levels = subdiv
    return kit._finir(o, m, chanfrein)


def _barre(p1, p2, r, m, n=12, chanfrein=0.0):
    a, b = Vector(p1), Vector(p2)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
    return cylindre(r, d.length, tuple((a + b) / 2), m, n=n, chanfrein=chanfrein, rot=tuple(rot))


def _rev(profil, m, pos=(0, 0, 0), rot=(0, 0, 0), n=48):
    o = revolution(profil, m, n=n, pos=pos)
    o.rotation_euler = rot
    return o


X90 = (0, math.pi / 2, 0)   # cylindre d'axe X
Y90 = (math.pi / 2, 0, 0)   # cylindre d'axe Y


# ─────────── 1. isolateur haute tension ───────────

def eclair():
    verre = VERRE((0.74, 0.92, 0.80), "verre_isolateur")
    gal = mat("acier_galva", (0.6, 0.62, 0.63), 1.0, 0.5)
    cond = mat("conducteur", (0.72, 0.74, 0.76), 1.0, 0.42)
    px, zt = -0.17, 0.52
    boite((0.2, 0.2, 0.012), (px, 0, 0.006), gal, 0.002)
    for sx in (-1, 1):
        for sy in (-1, 1):
            _barre((px + sx * 0.045, sy * 0.045, 0.012), (px + sx * 0.02, sy * 0.02, zt), 0.0035, gal, 8)
    niv = [0.012 + k * (zt - 0.012) / 4 for k in range(5)]
    hw = lambda z: 0.045 - 0.025 * (z - 0.012) / (zt - 0.012)
    for k, z in enumerate(niv):
        h = hw(z)
        for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            _barre((px + a[0] * h, a[1] * h, z), (px + b[0] * h, b[1] * h, z), 0.002, gal, 6)
        if k < 4:
            z2 = niv[k + 1]
            h2 = hw(z2)
            for (a, b) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
                _barre((px + a[0] * h, a[1] * h, z), (px + b[0] * h2, b[1] * h2, z2), 0.0018, gal, 6)
    # traverse treillis (deux plans)
    for y in (-0.014, 0.014):
        _barre((px, y, zt), (0.14, y, zt), 0.003, gal, 8)
        _barre((px, y, zt - 0.06), (0.14, y, zt - 0.014), 0.003, gal, 8)
        xs = [px + i * (0.14 - px) / 7 for i in range(8)]
        for i in range(7):
            za = zt - 0.06 + 0.046 * (xs[i] - px) / (0.14 - px)
            zb = zt - 0.06 + 0.046 * (xs[i + 1] - px) / (0.14 - px)
            if i % 2 == 0:
                _barre((xs[i], y, za), (xs[i + 1], y, zt), 0.0018, gal, 6)
            else:
                _barre((xs[i], y, zt), (xs[i + 1], y, zb), 0.0018, gal, 6)
    _barre((0.14, -0.014, zt - 0.014), (0.14, 0.014, zt), 0.003, gal, 8)
    # chaîne d'isolateurs
    xs = 0.12
    boite((0.034, 0.04, 0.012), (xs, 0, zt - 0.03), gal, 0.002)
    _barre((xs, 0, zt - 0.03), (xs, 0, 0.462), 0.004, gal, 8)
    pas = 0.042
    for i in range(8):
        zc = 0.43 - pas * i
        _rev([(0, zc - 0.014), (0.03, zc - 0.014), (0.03, zc - 0.009), (0.048, zc - 0.009), (0.048, zc - 0.005),
              (0.064, zc - 0.001), (0.07, zc + 0.004), (0.06, zc + 0.006), (0.03, zc + 0.01), (0.016, zc + 0.016),
              (0, zc + 0.016)], verre, pos=(xs, 0, 0), n=40)
        cylindre(0.0165, 0.024, (xs, 0, zc + 0.018), gal, n=20, chanfrein=0.002)
        cylindre(0.0065, 0.024, (xs, 0, zc - 0.018), gal, n=12, chanfrein=0.001)
        sphere(0.0085, (xs, 0, zc - 0.03), gal, n=16)
    zl = 0.43 - pas * 7 - 0.048
    boite((0.028, 0.03, 0.026), (xs, 0, zl), gal, 0.003)
    boite((0.05, 0.042, 0.018), (xs, 0, zl - 0.028), gal, 0.004)
    for sx in (-1, 1):
        cylindre(0.004, 0.03, (xs + sx * 0.016, 0, zl - 0.03), gal, n=8, chanfrein=0.001)
        cylindre(0.007, 0.004, (xs + sx * 0.016, 0, zl - 0.018), gal, n=6, chanfrein=0.0005)
    # conducteur
    cylindre(0.0125, 0.5, (xs, 0, zl - 0.054), cond, n=28, chanfrein=0.0008, rot=Y90)
    for y in (-0.025, 0.025):
        cylindre(0.015, 0.016, (xs, y, zl - 0.054), gal, n=20, chanfrein=0.002, rot=Y90)


# ─────────── 2. module de batterie lithium-ion ───────────

def batterie():
    bleu = PEINT((0.1, 0.32, 0.7), 0.35, "gaine_bleue")
    acier = ACIER()
    nickel = mat("nickel", (0.78, 0.78, 0.76), 1.0, 0.3)
    noir = PLASTIQUE((0.05, 0.05, 0.055), 0.55, "support_noir")
    pcb = mat("pcb", (0.04, 0.35, 0.18), 0.0, 0.4, vernis=0.5)
    rouge = PLASTIQUE((0.75, 0.05, 0.05), 0.5, "fil_rouge")
    p, cols, rangs = 0.0192, 6, 4
    W, D = cols * p, rangs * p
    z0, hc = 0.012, 0.065
    boite((W + 0.012, D + 0.012, z0), (0, 0, z0 / 2), noir, 0.0025)
    # cadre et nervures du support
    for zc, h in ((z0 + 0.009, 0.018), (z0 + hc - 0.01, 0.014)):
        liste = [(0, 0, zc, W + 0.012, 0.004, h), (0, 0, zc, 0.004, D + 0.012, h)]
        liste = [(0, -D / 2 - 0.004, zc, W + 0.012, 0.004, h), (0, D / 2 + 0.004, zc, W + 0.012, 0.004, h),
                 (-W / 2 - 0.004, 0, zc, 0.004, D + 0.012, h), (W / 2 + 0.004, 0, zc, 0.004, D + 0.012, h)]
        for i in range(1, cols):
            liste.append((-W / 2 + i * p, 0, zc, 0.0026, D, h))
        for j in range(1, rangs):
            liste.append((0, -D / 2 + j * p, zc, W, 0.0026, h))
        _boites(liste, noir)
    cx = lambda i: -W / 2 + p * (i + 0.5)
    cy = lambda j: -D / 2 + p * (j + 0.5)
    for i in range(cols):
        for j in range(rangs):
            cylindre(0.009, hc, (cx(i), cy(j), z0 + hc / 2), bleu, n=18, chanfrein=0)
            cylindre(0.0088, 0.0016, (cx(i), cy(j), z0 + hc + 0.0006), acier, n=18, chanfrein=0)
            cylindre(0.0032, 0.0012, (cx(i), cy(j), z0 + hc + 0.0018), acier, n=10, chanfrein=0)
    # bandes de nickel et soudures
    zb = z0 + hc + 0.0026
    bandes, soud = [], []
    for i in range(cols):
        for j0 in (0, 2):
            y0 = (cy(j0) + cy(j0 + 1)) / 2
            bandes.append((cx(i), y0, zb, 0.0145, p + 0.012, 0.0004))
            for j in (j0, j0 + 1):
                soud.append((cx(i), cy(j), zb + 0.0004, 0.0035, 0.0035, 0.0006))
                soud.append((cx(i) + 0.0045, cy(j), zb + 0.0004, 0.0025, 0.0025, 0.0006))
    _boites(bandes, nickel)
    _boites(soud, acier)
    # carte BMS
    bx = W / 2 + 0.05
    cote = [(bx + sx * 0.02, sy * 0.032, z0 + 0.004, 0.005, 0.005, 0.008) for sx in (-1, 1) for sy in (-1, 1)]
    _boites(cote, noir, 0.001)
    boite((0.05, 0.08, 0.0016), (bx, 0, z0 + 0.0094), pcb, 0.0004)
    boite((0.06, 0.09, 0.006), (bx - 0.002, 0, z0 / 2 - 0.003 + 0.0008), noir, 0.002)
    zp = z0 + 0.0102
    puces = [(bx - 0.008, 0.02, zp + 0.0008, 0.012, 0.012, 0.0016), (bx + 0.008, 0.016, zp + 0.0006, 0.007, 0.005, 0.0012),
             (bx + 0.008, 0.026, zp + 0.0006, 0.007, 0.005, 0.0012), (bx - 0.01, -0.012, zp + 0.0005, 0.009, 0.006, 0.001),
             (bx + 0.01, -0.01, zp + 0.0005, 0.009, 0.006, 0.001), (bx, -0.028, zp + 0.003, 0.03, 0.006, 0.006),
             (bx + 0.012, 0.0, zp + 0.0004, 0.004, 0.003, 0.0008), (bx - 0.015, 0.0, zp + 0.0004, 0.004, 0.003, 0.0008)]
    _boites(puces, noir, 0.0003)
    for k in range(3):
        cylindre(0.0028, 0.007, (bx - 0.016 + k * 0.016, 0.034, zp + 0.0035), acier, n=14, chanfrein=0.0004)
    # fils de mesure et de puissance
    for j in range(rangs):
        y = cy(j)
        tube([(W / 2 - 0.002, y, zb + 0.001), (W / 2 + 0.012, y + 0.002, zb + 0.012), (bx - 0.025, y * 0.8, zp + 0.012),
              (bx - 0.02, y * 0.8, zp + 0.001)], 0.0008, rouge if j % 2 == 0 else noir)
    tube([(bx + 0.024, -0.03, zp), (bx + 0.045, -0.05, 0.03), (bx + 0.06, -0.075, 0.016)], 0.0022, rouge)
    tube([(bx + 0.024, -0.036, zp), (bx + 0.05, -0.06, 0.028), (bx + 0.075, -0.085, 0.014)], 0.0022, noir)


# ─────────── 3. éolienne (maquette) ───────────

def _pale(L, c0, c1, tors0, tors1, m, pos, rot):
    prof = [(0.5, 0.0), (0.25, 0.5), (-0.2, 0.6), (-0.45, 0.3), (-0.5, 0.0), (-0.4, -0.2), (-0.05, -0.28), (0.3, -0.12)]
    an = []
    for i in range(11):
        t = i / 10
        c = c0 + (c1 - c0) * (t ** 0.8)
        ep = c * (0.16 - 0.08 * t)
        tw = math.radians(tors0 + (tors1 - tors0) * t)
        r = 0.012 + (L - 0.012) * t
        ring = []
        for u, v in prof:
            x, y = u * c, v * ep * 2
            ring.append((x * math.cos(tw) - y * math.sin(tw), x * math.sin(tw) + y * math.cos(tw), r))
        an.append(ring)
    return _loft(an, m, pos=pos, rot=rot, chanfrein=0.0)


def eolienne():
    blanc = PEINT((0.94, 0.95, 0.96), 0.3, "blanc_eolienne")
    gris = mat("gris_eol", (0.55, 0.57, 0.6), 0.9, 0.4)
    socle = PLASTIQUE((0.1, 0.11, 0.13), 0.5, "socle_eol")
    rouge = LUMIERE((1.0, 0.1, 0.05), 3.0)
    cylindre(0.14, 0.014, (0, 0, 0.007), socle, n=64, chanfrein=0.003)
    cylindre(0.09, 0.006, (0, 0, 0.017), gris, n=48, chanfrein=0.002)
    ht = 0.42
    cylindre(0.026, ht, (0, 0, 0.02 + ht / 2), blanc, n=40, chanfrein=0.0005, r2=0.0125)
    cylindre(0.032, 0.008, (0, 0, 0.024), blanc, n=40, chanfrein=0.002)
    for k in range(18):
        cylindre(0.0035, 0.004, (0.0295 * math.cos(k / 18 * math.tau), 0.0295 * math.sin(k / 18 * math.tau), 0.0295), gris, n=6, chanfrein=0.0004) if False else None
    for z in (0.12, 0.22, 0.32):
        r = 0.026 - (0.026 - 0.0125) * (z - 0.02) / ht
        tore(r, 0.0007, (0, 0, z), gris, n=40)
    boite((0.009, 0.004, 0.026), (0, -0.0225, 0.05), gris, 0.001)
    zt = 0.02 + ht + 0.016
    boite((0.034, 0.1, 0.034), (0, 0.008, zt), blanc, 0.009)
    boite((0.02, 0.034, 0.006), (0, 0.045, zt + 0.019), blanc, 0.002)
    boite((0.004, 0.004, 0.004), (0.006, 0.058, zt + 0.0215), rouge, 0.0005)
    cylindre(0.002, 0.03, (-0.008, 0.045, zt + 0.034), gris, n=8, chanfrein=0.0003)
    boite((0.012, 0.0006, 0.018), (0.012, 0.045, zt + 0.034), gris, 0.0002)
    cylindre(0.016, 0.014, (0, -0.05, zt), blanc, n=36, chanfrein=0.003, rot=Y90)
    _rev([(0, 0), (0.0155, 0), (0.0185, 0.016), (0.0145, 0.036), (0.007, 0.05), (0, 0.054)], blanc,
         pos=(0, -0.056, zt), rot=(-math.pi / 2, 0, 0), n=32)
    for k in range(3):
        a = k * math.tau / 3 + 0.35
        _pale(0.2, 0.034, 0.008, 22, 1, blanc, (0, -0.062, zt), (0, a, 0))
        _tourner([], (0, 0, 0))
        cylindre(0.0105, 0.016, (0.014 * math.sin(a), -0.062, zt + 0.014 * math.cos(a)), blanc, n=20, chanfrein=0.002,
                 rot=(0, a, 0))


# ─────────── 4. panneau solaire ───────────

def panneau():
    cell = PEINT((0.05, 0.10, 0.30), 0.22, "cellule_bleue")
    alu = ALU()
    arg = mat("argent_bus", (0.88, 0.89, 0.9), 1.0, 0.25)
    fond = PLASTIQUE((0.9, 0.9, 0.9), 0.5, "fond_blanc")
    noir = CAOUTCHOUC()
    nx, ny, pitch, c = 10, 6, 0.0545, 0.0505
    Wp, Hp = nx * pitch + 0.01, ny * pitch + 0.01
    av = _avant()
    fr, hf = 0.014, 0.024
    _boites([(0, -Hp / 2 - fr / 2 + 0.0005, 0, Wp + 2 * fr, fr, hf), (0, Hp / 2 + fr / 2 - 0.0005, 0, Wp + 2 * fr, fr, hf),
             (-Wp / 2 - fr / 2 + 0.0005, 0, 0, fr, Hp, hf), (Wp / 2 + fr / 2 - 0.0005, 0, 0, fr, Hp, hf)], alu, 0.0015)
    boite((Wp, Hp, 0.004), (0, 0, 0.0), fond, 0.0003)
    cells, bus = [], []
    for i in range(nx):
        for j in range(ny):
            x = -nx * pitch / 2 + pitch * (i + 0.5)
            y = -ny * pitch / 2 + pitch * (j + 0.5)
            cells.append((x, y, 0.0027, c, c, 0.0014))
            for s in (-1, 1):
                bus.append((x + s * 0.0125, y, 0.0036, 0.0013, c, 0.0007))
            bus.append((x, y, 0.00345, c * 0.9, 0.0008, 0.0004))
    _boites(cells, cell)
    _boites(bus, arg)
    # boîte de jonction et câbles au dos
    boite((0.07, 0.045, 0.016), (0.0, Hp / 2 - 0.06, -0.012), noir, 0.003)
    tube([(-0.02, Hp / 2 - 0.085, -0.012), (-0.03, -0.05, -0.016), (-0.03, -Hp / 2 - 0.03, -0.016), (-0.03, -Hp / 2 - 0.07, -0.03)], 0.0028, noir)
    tube([(0.02, Hp / 2 - 0.085, -0.012), (0.03, -0.05, -0.016), (0.03, -Hp / 2 - 0.03, -0.016), (0.03, -Hp / 2 - 0.07, -0.03)], 0.0028, noir)
    for sx in (-1, 1):
        cylindre(0.0042, 0.026, (sx * 0.03, -Hp / 2 - 0.082, -0.032), noir, n=14, chanfrein=0.0006, rot=Y90)
    objs = _depuis(av)
    a = math.radians(52)
    zc = 0.075 + Hp / 2 * math.sin(a)
    _tourner(objs, (a, 0, 0), deplace=(0, 0, zc))
    # châssis aluminium
    yb = -Hp / 2 * math.cos(a)
    yh = Hp / 2 * math.cos(a)
    zb = zc - Hp / 2 * math.sin(a)
    zh = zc + Hp / 2 * math.sin(a)
    nrm = (0, math.sin(a), -math.cos(a))
    for sx in (-1, 1):
        x = sx * (Wp / 2 - 0.05)
        boite((0.022, yh - yb + 0.2, 0.014), (x, (yh + yb) / 2 + 0.03, 0.007), alu, 0.002)
        _barre((x, yb - 0.01, 0.014), (x + 0.0, yb + 0.012, zb - 0.012 * math.cos(a)), 0.006, alu, 12, 0.001)
        _barre((x, yh + 0.115, 0.014), (x, yh - 0.01, zh - 0.02), 0.0065, alu, 12, 0.001)
        boite((0.03, 0.014, 0.02), (x, yb + 0.012, zb - 0.014), alu, 0.002)
        boite((0.03, 0.014, 0.026), (x, yh - 0.008, zh - 0.026), alu, 0.002)
    _barre((-Wp / 2 + 0.05, yh + 0.115, 0.04), (Wp / 2 - 0.05, yh + 0.115, 0.04), 0.0045, alu, 10, 0.0008)


# ─────────── 5. pile à combustible + réservoir H2 ───────────

def goutte():
    alu = ALU()
    graph = PLASTIQUE((0.08, 0.085, 0.09), 0.4, "graphite")
    joint = CAOUTCHOUC()
    acier = ACIER()
    laiton = LAITON()
    carbone = PEINT((0.07, 0.075, 0.085), 0.3, "carbone")
    zc = 0.088
    cylindre(0.001, 0.001, (0, 0, -1), acier) if False else None
    for sx in (-0.062, 0.062):
        boite((0.034, 0.13, 0.012), (sx, 0.0, 0.006), acier, 0.002)
    plaques, joints = [], []
    pitch = 0.0042
    n = 38
    x0 = -n * pitch / 2
    for i in range(n):
        x = x0 + pitch * (i + 0.5)
        plaques.append((x, 0, zc, 0.0027, 0.092, 0.112))
        joints.append((x + 0.0021, 0, zc, 0.0013, 0.097, 0.117))
    _boites(plaques, graph, 0.0003)
    _boites(joints, joint)
    xe = n * pitch / 2 + 0.011
    for s in (-1, 1):
        boite((0.022, 0.13, 0.15), (s * xe, 0, zc), alu, 0.004)
        boite((0.0035, 0.1, 0.12), (s * (xe - 0.0125), 0, zc), laiton, 0.0007)   # plaque collectrice
        for sy in (-1, 1):
            for sz in (-1, 1):
                y, z = sy * 0.059, zc + sz * 0.064
                cylindre(0.0042, 2 * xe + 0.034, (0, y, z), acier, n=14, chanfrein=0.0004, rot=X90)
                for e in (-1, 1):
                    xx = e * (xe + 0.011)
                    cylindre(0.0075, 0.002, (xx, y, z), acier, n=20, chanfrein=0.0004, rot=X90)
                    cylindre(0.0072, 0.007, (xx + e * 0.0045, y, z), acier, n=6, chanfrein=0.0007, rot=X90)
    # raccords de gaz sur la plaque de droite
    ports = [(0.03, 0.03), (-0.03, -0.035), (0.03, -0.035), (-0.03, 0.035)]
    for (py, pz) in ports:
        cylindre(0.0105, 0.012, (xe + 0.017, py, zc + pz), laiton, n=6, chanfrein=0.0008, rot=X90)
        cylindre(0.0065, 0.026, (xe + 0.03, py, zc + pz), laiton, n=18, chanfrein=0.0008, rot=X90)
    cylindre(0.0105, 0.012, (-xe - 0.017, 0.0, zc), laiton, n=6, chanfrein=0.0008, rot=X90)
    cylindre(0.0045, 0.03, (-xe - 0.034, 0.0, zc), laiton, n=14, chanfrein=0.0006, rot=X90)
    # réservoir H2 composite à côté
    yt, zt, rt = -0.17, 0.056, 0.047
    for sx in (-0.07, 0.07):
        boite((0.03, 0.085, 0.024), (sx, yt, 0.012), acier, 0.003)
    _rev([(0, 0), (0.02, 0.002), (0.037, 0.012), (0.0455, 0.032), (rt, 0.06), (rt, 0.2), (0.0455, 0.228), (0.037, 0.248),
          (0.02, 0.258), (0, 0.26)], carbone, pos=(-0.135, yt, zt), rot=X90, n=48)
    for xs in (-0.075, 0.075):
        cylindre(rt + 0.0012, 0.012, (xs, yt, zt), acier, n=48, chanfrein=0.001, rot=X90)
        boite((0.014, 0.01, 0.016), (xs, yt, zt - rt - 0.002), acier, 0.001)
    cylindre(0.014, 0.018, (0.1285, yt, zt), alu, n=24, chanfrein=0.002, rot=X90)
    cylindre(0.011, 0.02, (0.146, yt, zt), laiton, n=6, chanfrein=0.001, rot=X90)
    cylindre(0.0035, 0.03, (0.14, yt, zt + 0.016), acier, n=8, chanfrein=0.0003)
    cylindre(0.016, 0.004, (0.14, yt, zt + 0.032), acier, n=24, chanfrein=0.0008)
    cylindre(0.0055, 0.03, (0.14, yt - 0.016, zt), laiton, n=14, chanfrein=0.0006, rot=Y90)
    tube([(0.152, yt, zt), (0.17, yt + 0.02, zt + 0.03), (xe + 0.05, 0.06, zc + 0.05), (xe + 0.035, 0.03, zc + 0.032)], 0.0045, acier)


# ─────────── 6. plant dans son pot (reboisement) ───────────

def _feuille(L, W, pos, rot, m, courbe=0.015, creux=0.005):
    an = []
    ep = 0.0007
    N = 12
    for i in range(N + 1):
        t = i / N
        w = max(W / 2 * math.sin(math.pi * t ** 0.7) ** 0.85, 0.0003)
        zc = -courbe * t * t
        haut = []
        bas = []
        for s in (-1, -0.5, 0, 0.5, 1):
            z = zc + creux * s * s * (w / (W / 2)) + (0.0008 if s == 0 else 0)
            haut.append((L * t, s * w, z + ep / 2))
            bas.append((L * t, s * w, z - ep / 2))
        an.append(haut + bas[::-1])
    return _loft(an, m, pos=pos, rot=rot)


def feuille():
    terre = PLASTIQUE((0.72, 0.35, 0.2), 0.85, "terre_cuite")
    sol = PLASTIQUE((0.1, 0.065, 0.04), 1.0, "terreau")
    vert = PLASTIQUE((0.16, 0.5, 0.14), 0.45, "feuille_verte")
    tige = PLASTIQUE((0.3, 0.42, 0.14), 0.5, "tige_verte")
    bois = PLASTIQUE((0.75, 0.6, 0.4), 0.7, "etiquette_bois")
    _rev([(0, 0), (0.07, 0), (0.075, 0.003), (0.07, 0.012), (0.0, 0.012)], terre, n=64)
    _rev([(0, 0.0125), (0.04, 0.0125), (0.043, 0.012), (0.0575, 0.09), (0.0585, 0.092), (0.0645, 0.093), (0.0655, 0.101),
          (0.0645, 0.108), (0.059, 0.108), (0.0575, 0.1), (0.056, 0.098), (0, 0.098)], terre, n=64)
    cylindre(0.0555, 0.004, (0, 0, 0.094), sol, n=64, chanfrein=0.001)
    for (x, y, r) in ((0.025, 0.02, 0.006), (-0.03, 0.01, 0.005), (0.01, -0.035, 0.0045), (-0.015, 0.03, 0.004)):
        sphere(r, (x, y, 0.097), PLASTIQUE((0.45, 0.42, 0.4), 0.9, "gravier"), n=12, echelle=(1, 1, 0.6))
    pts = [(0, 0, 0.094), (0.003, 0.002, 0.16), (-0.004, 0.0, 0.23), (0.002, -0.002, 0.29), (0.0, 0.0, 0.33)]
    tube(pts, 0.0024, tige)
    noeuds = [(0.17, 0.5, 0.12, 0.05), (0.2, 3.65, 0.115, 0.048), (0.245, 1.9, 0.105, 0.044), (0.27, 5.0, 0.1, 0.04),
              (0.305, 3.0, 0.075, 0.034), (0.3, 0.2, 0.07, 0.032)]
    for z, az, L, W in noeuds:
        _feuille(L, W, (0.001 * math.cos(az), 0.001 * math.sin(az), z), (0, -math.radians(22), az), vert,
                 courbe=L * 0.35, creux=W * 0.18)
    _feuille(0.045, 0.02, (0, 0, 0.332), (0, -math.radians(75), 0.9), vert, courbe=0.01, creux=0.003)
    boite((0.014, 0.0015, 0.05), (0.04, -0.03, 0.12), bois, 0.0006, rot=(0, 0, 0.1))
    boite((0.003, 0.002, 0.04), (0.04, -0.0293, 0.1), bois, 0.0005)



# ─────────── 7. aimant supraconducteur de fusion (bobine en D) ───────────

def _chemin_d(H, Wd, n=56):
    pts = []
    for i in range(n + 1):
        u = i / n
        pts.append((Wd * math.sin(math.pi * u) ** 0.75, H / 2 * math.cos(math.pi * u)))
    for i in range(1, 20):
        pts.append((0.0, -H / 2 + H * i / 20))
    for _ in range(5):
        k = len(pts)
        pts = [tuple((pts[(i - 1) % k][c] + 2 * pts[i][c] + pts[(i + 1) % k][c]) / 4 for c in range(2)) for i in range(k)]
    return pts


def plasma():
    cuivre = CUIVRE()
    acier = ACIER()
    base = PEINT((0.13, 0.19, 0.3), 0.4, "bati_bleu")
    chrome = CHROME()
    H, Wd = 0.42, 0.26
    P = _chemin_d(H, Wd)
    k = len(P)
    nor, tan = [], []
    for i in range(k):
        a, b = P[(i - 1) % k], P[(i + 1) % k]
        tx, tz = b[0] - a[0], b[1] - a[1]
        l = math.hypot(tx, tz)
        tan.append((tx / l, tz / l))
        nor.append((-tz / l, tx / l))

    def anneau(i, a, b, t0=0.0):
        x, z = P[i]
        nx, nz = nor[i]
        out = []
        for (da, db) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            r = t0 + da * a
            out.append((x + nx * r, db * b, z + nz * r))
        return out

    zc = 0.02 + 0.07 + H / 2 - 0.01
    pos = (0, 0, zc)
    _loft([anneau(i, 0.02, 0.025) for i in range(k)], cuivre, ferme=True, pos=pos, chanfrein=0.0015)
    _loft([anneau(i, 0.029, 0.0255) for i in range(k)][:0] or [anneau(i, 0.0285, 0.0265, 0.0) for i in range(k)], acier, ferme=True, pos=pos) if False else None
    # parois du caisson : extérieur et intérieur (continues), flancs par sangles
    _loft([anneau(i, 0.0035, 0.0295, 0.0265) for i in range(k)], acier, ferme=True, pos=pos, chanfrein=0.001)
    _loft([anneau(i, 0.0035, 0.0295, -0.0265) for i in range(k)], acier, ferme=True, pos=pos, chanfrein=0.001)
    pas = 4
    for i0 in range(0, k, 9):
        idx = [(i0 + j) % k for j in range(pas)]
        for sy in (-1, 1):
            an = []
            for i in idx:
                x, z = P[i]
                nx, nz = nor[i]
                ring = []
                for da, db in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    ring.append((x + nx * da * 0.0305, sy * (0.0265 + 0.0035 * (db + 1) / 2 * 0 + 0.0015 * (db + 1) + 0.0) if False else sy * (0.0258 + 0.0035 * (db > 0)), z + nz * da * 0.0305))
                an.append(ring)
            _loft(an, acier, pos=pos, chanfrein=0.0006)
    # cadre de supports
    boite((0.4, 0.2, 0.02), (0.1, 0, 0.01), base, 0.004)
    zmin = lambda x: min((p[1] for p in P if abs(p[0] - x) < 0.025), default=-H / 2)
    for x in (0.02, 0.13):
        zb = zc + zmin(x) - 0.026 + 0.004
        h = zb - 0.02
        boite((0.06, 0.1, h), (x, 0, 0.02 + h / 2), base, 0.004)
        boite((0.07, 0.11, 0.008), (x, 0, 0.02 + 0.004), acier, 0.002)
    for sy in (-1, 1):
        _barre((0.3, sy * 0.03, 0.02), (0.22, sy * 0.03, zc - 0.07), 0.007, base, 14, 0.001)
    # bride intercoil en haut
    boite((0.07, 0.07, 0.014), (0.02, 0, zc + H / 2 + 0.02), base, 0.003)
    # tuyauterie cryogénique le long de la face extérieure
    for sy in (-1, 1):
        pts = []
        for i in range(8, 44, 2):
            x, z = P[i]
            nx, nz = nor[i]
            sg = 1 if nx > 0 or True else 1
            pts.append((x + nx * 0.0365, sy * 0.012, zc + z + nz * 0.0365))
        pts = pts[::-1]
        tube(pts + [(pts[-1][0], sy * 0.012, zc + H / 2 + 0.01), (0.02, sy * 0.014, zc + H / 2 + 0.05)], 0.0045, chrome)
    cylindre(0.026, 0.05, (0.02, 0, zc + H / 2 + 0.07), acier, n=28, chanfrein=0.002)
    cylindre(0.035, 0.008, (0.02, 0, zc + H / 2 + 0.098), acier, n=28, chanfrein=0.002)
    for a in range(6):
        cylindre(0.003, 0.012, (0.02 + 0.029 * math.cos(a * math.pi / 3), 0.029 * math.sin(a * math.pi / 3), zc + H / 2 + 0.106), acier, n=6, chanfrein=0.0004)
    # bornes de courant en cuivre
    for sy in (-1, 1):
        boite((0.012, 0.012, 0.04), (0.0, sy * 0.022, zc + H / 2 + 0.005), cuivre, 0.002)


# ─────────── 8. voiture électrique + borne ───────────

def voiture():
    carro = PEINT((0.1, 0.3, 0.55), 0.25, "carrosserie_bleue")
    vitre = VERRE((0.55, 0.65, 0.7), "vitre_sombre")
    noir = CAOUTCHOUC()
    alu = ALU()
    blanc = PEINT((0.92, 0.93, 0.94), 0.4, "borne_blanche")
    led = LUMIERE((0.2, 0.95, 0.4), 3.0)
    st = [(0.135, 0.040, 0.020, 0.040, 0.040), (0.12, 0.054, 0.016, 0.050, 0.052), (0.09, 0.0585, 0.012, 0.058, 0.060),
          (0.04, 0.0585, 0.012, 0.062, 0.064), (-0.05, 0.0585, 0.012, 0.064, 0.064), (-0.10, 0.0585, 0.012, 0.066, 0.066),
          (-0.125, 0.056, 0.014, 0.064, 0.064), (-0.135, 0.048, 0.020, 0.056, 0.056)]
    an = []
    for x, hw, zb, zt, zc_ in st:
        zm = zb + 0.45 * (zt - zb)
        an.append([(x, -hw * 0.85, zb), (x, hw * 0.85, zb), (x, hw, zm), (x, hw * 0.92, zt), (x, 0, zc_), (x, -hw * 0.92, zt), (x, -hw, zm)])
    corps = _loft(an, carro, subdiv=2)
    for x in (0.088, -0.085):
        for sy in (-1, 1):
            c = bpy.data.objects.new("coupe", None)
            bpy.ops.mesh.primitive_cylinder_add(radius=0.0275, depth=0.045, vertices=32, location=(x, sy * 0.0585, 0.0215), rotation=Y90)
            cut = bpy.context.active_object
            bm_ = corps.modifiers.new("bool", "BOOLEAN")
            bm_.operation = "DIFFERENCE"
            bm_.object = cut
            bm_.solver = "EXACT"
            cut.hide_render = True
            cut.display_type = "WIRE"
            _cutters.append(cut)
    # habitacle vitré
    gh = [(0.05, 0.052, 0.062, 0.045, 0.066), (0.01, 0.052, 0.062, 0.04, 0.097), (-0.07, 0.052, 0.062, 0.038, 0.098),
          (-0.125, 0.05, 0.064, 0.034, 0.075)]
    _loft([[(x, -hb, zb), (x, hb, zb), (x, ht, zt), (x, -ht, zt)] for x, hb, zb, ht, zt in gh], vitre, chanfrein=0.0012)
    boite((0.09, 0.083, 0.003), (-0.03, 0, 0.0985), carro, 0.0015)
    boite((0.012, 0.075, 0.004), (-0.131, 0, 0.0715), carro, 0.0015, rot=(0, 0.25, 0))
    for sy in (-1, 1):
        _barre((0.05, sy * 0.0522, 0.062), (0.011, sy * 0.0415, 0.0965), 0.0022, carro, 8)
        _barre((-0.025, sy * 0.0525, 0.062), (-0.025, sy * 0.0415, 0.097), 0.0022, carro, 8)
        _barre((-0.07, sy * 0.0405, 0.0975), (-0.125, sy * 0.0515, 0.065), 0.003, carro, 8)
        boite((0.2, 0.0012, 0.002), (-0.01, sy * 0.0592, 0.062), noir, 0.0003)
        boite((0.0012, 0.0008, 0.05), (0.075, sy * 0.0587, 0.038), noir, 0.0002) if False else None
        for x in (0.0, -0.09):   # joints de portes et poignées
            boite((0.0007, 0.0012, 0.04), (x + 0.03, sy * 0.0592, 0.044), noir, 0.0002)
        for x in (0.012, -0.065):
            boite((0.014, 0.0025, 0.0032), (x, sy * 0.0598, 0.0555), alu, 0.0008)
        boite((0.012, 0.012, 0.007), (0.043, sy * 0.058, 0.07), carro, 0.002)
        # phares et feux
        boite((0.008, 0.024, 0.0075), (0.124, sy * 0.032, 0.049), vitre, 0.002, rot=(0, 0, sy * 0.15))
        boite((0.003, 0.016, 0.007), (-0.132, sy * 0.036, 0.058), noir, 0.0012)
    boite((0.004, 0.092, 0.004), (-0.133, 0, 0.0585), noir, 0.0014)
    boite((0.006, 0.05, 0.009), (0.131, 0, 0.026), noir, 0.0015)
    # roues
    for x in (0.088, -0.085):
        for sy in (-1, 1):
            y = sy * 0.05
            cylindre(0.0215, 0.017, (x, y, 0.0215), noir, n=36, chanfrein=0.0045, rot=Y90)
            cylindre(0.0148, 0.0172, (x, y, 0.0215), alu, n=28, chanfrein=0.001, rot=Y90)
            for k in range(5):
                a = k * math.tau / 5
                boite((0.0045, 0.0004, 0.0075), (x + 0.0097 * math.sin(a), y + sy * 0.0087, 0.0215 + 0.0097 * math.cos(a)), noir, 0.0001, rot=(0, a, 0))
            cylindre(0.0035, 0.0012, (x, y + sy * 0.0088, 0.0215), alu, n=14, chanfrein=0.0004, rot=Y90)
            cylindre(0.012, 0.014, (x, sy * 0.0415, 0.0215), noir, n=18, chanfrein=0.0005, rot=Y90)
    # prise de charge ouverte (aile avant gauche, côté spectateur)
    cylindre(0.0065, 0.003, (0.1, -0.0578, 0.047), noir, n=24, chanfrein=0.0004, rot=Y90)
    cylindre(0.0042, 0.0016, (0.1, -0.0598, 0.047), alu, n=18, chanfrein=0.0003, rot=Y90)
    boite((0.014, 0.0012, 0.014), (0.1 + 0.012, -0.066, 0.047), carro, 0.0005, rot=(0, 0, 0.9))
    # borne de recharge, câble et socle
    boite((0.34, 0.27, 0.008), (0.0, -0.01, -0.004), blanc, 0.003)
    bx, by = 0.108, -0.115
    boite((0.036, 0.022, 0.13), (bx, by, 0.065), blanc, 0.004)
    boite((0.026, 0.002, 0.04), (bx, by - 0.0115, 0.093), noir, 0.001)
    boite((0.026, 0.0015, 0.02), (bx, by - 0.0118, 0.092), vitre, 0.0004) if False else None
    cylindre(0.003, 0.0016, (bx, by - 0.0125, 0.068), led, n=14, chanfrein=0.0003, rot=Y90)
    boite((0.03, 0.026, 0.01), (bx, by, 0.135), blanc, 0.003)
    boite((0.016, 0.012, 0.03), (bx + 0.0235, by - 0.002, 0.075), noir, 0.003)
    tube([(bx + 0.025, by - 0.002, 0.07), (bx + 0.04, by + 0.01, 0.012), (0.12, -0.085, 0.006), (0.108, -0.068, 0.03), (0.1, -0.06, 0.047)], 0.0027, noir)
    for c in _cutters:
        bpy.data.objects.remove(c)
    _cutters.clear()


_cutters = []


# ─────────── 9. train à hydrogène (maquette) ───────────

def train():
    blanc = PEINT((0.93, 0.94, 0.95), 0.3, "train_blanc")
    bleu = PEINT((0.05, 0.4, 0.55), 0.3, "train_bandeau")
    vitre = ECRAN()
    alu_ = ALU()
    acier = ACIER()
    beton = PLASTIQUE((0.55, 0.55, 0.52), 0.9, "ballast")
    ring = [(-0.034, 0.0), (0.034, 0.0), (0.0375, 0.01), (0.0375, 0.062), (0.032, 0.078), (0.016, 0.085),
            (-0.016, 0.085), (-0.032, 0.078), (-0.0375, 0.062), (-0.0375, 0.01)]
    z0 = 0.05
    stn = [(-0.25, 0.96, 1.0), (-0.24, 1.0, 1.0), (0.17, 1.0, 1.0), (0.215, 0.99, 0.93), (0.24, 0.92, 0.78), (0.25, 0.82, 0.62)]
    an = [[(x, y * sw, z0 + z * kz) for (y, z) in ring] for x, sw, kz in stn]
    _loft(an, blanc, chanfrein=0.0008, subdiv=1)
    L = 0.25
    # bandeau, fenêtres, portes
    for sy in (-1, 1):
        yy = sy * 0.0378
        boite((0.43, 0.0012, 0.012), (-0.04, yy, z0 + 0.016), bleu, 0.0003)
        fen = [-0.215, -0.105, -0.063, -0.021, 0.085, 0.127]
        _boites([(x, yy, z0 + 0.047, 0.032, 0.0012, 0.027) for x in fen], vitre, 0.0005)
        for x in (-0.15, 0.04):
            boite((0.042, 0.0015, 0.065), (x, yy, z0 + 0.04), bleu, 0.0007)
            boite((0.028, 0.0017, 0.034), (x, yy, z0 + 0.048), vitre, 0.0005)
            boite((0.0015, 0.0022, 0.012), (x + 0.015, yy, z0 + 0.032), acier, 0.0003)
        _boites([(0.17, yy * 0.99, z0 + 0.047, 0.03, 0.0012, 0.025)], vitre, 0.0005)
    # pare-brise
    boite((0.004, 0.058, 0.034), (0.231, 0, z0 + 0.052), vitre, 0.0015, rot=(0, 0.62, 0))
    boite((0.004, 0.014, 0.004), (0.249, 0, z0 + 0.016), vitre, 0.001)
    # toit : réservoirs d'hydrogène
    zt = z0 + 0.085 + 0.0085
    for x in (-0.115, 0.035):
        for y in (-0.0095, 0.0095):
            cylindre(0.0085, 0.14, (x, y, zt), alu_, n=24, chanfrein=0.004, rot=X90)
        for dx in (-0.045, 0.0, 0.045):
            boite((0.004, 0.032, 0.0035), (x + dx, 0, zt + 0.0105), acier, 0.0006)
            _boites([(x + dx, 0, zt - 0.0018, 0.004, 0.028, 0.0045)], acier)
    boite((0.1, 0.03, 0.006), (-0.165, 0, z0 + 0.088), bleu, 0.002) if False else None
    boite((0.07, 0.035, 0.006), (0.14, 0, z0 + 0.088), acier, 0.002)
    # dessous, bogies et voie
    boite((0.1, 0.05, 0.02), (-0.03, 0, z0 - 0.009), acier, 0.003)
    for bx in (-0.15, 0.12):
        boite((0.07, 0.05, 0.007), (bx, 0, 0.044), acier, 0.002)
        for dx in (-0.02, 0.02):
            cylindre(0.0025, 0.046, (bx + dx, 0, 0.036), acier, n=10, chanfrein=0.0004, rot=Y90)
            for sy in (-1, 1):
                cylindre(0.011, 0.004, (bx + dx, sy * 0.0205, 0.036), acier, n=28, chanfrein=0.0006, rot=Y90)
                cylindre(0.0125, 0.0012, (bx + dx, sy * 0.0183, 0.036), acier, n=28, chanfrein=0.0003, rot=Y90)
    boite((0.62, 0.11, 0.008), (0, 0, 0.004), beton, 0.002)
    _boites([(x, 0, 0.0115, 0.012, 0.1, 0.007) for x in [-0.285 + i * 0.03 for i in range(20)]], beton, 0.001)
    for sy in (-1, 1):
        boite((0.62, 0.005, 0.0095), (0, sy * 0.0205, 0.02), acier, 0.0008)
        boite((0.62, 0.0085, 0.0015), (0, sy * 0.0205, 0.0148), acier, 0.0003)


# ─────────── 10. avion solaire (maquette) ───────────

def avion():
    blanc = PEINT((0.95, 0.95, 0.96), 0.3, "avion_blanc")
    cell = PEINT((0.04, 0.08, 0.26), 0.2, "avion_cellule")
    verre = VERRE((0.75, 0.85, 0.95), "verre_cockpit")
    noir = CAOUTCHOUC()
    acier = ACIER()
    zc = 0.19
    zw = zc + 0.008
    av = _avant()
    prof = [(0.5, 0.0), (0.3, 0.5), (-0.2, 0.5), (-0.42, 0.35), (-0.5, 0.0), (-0.42, -0.3), (-0.1, -0.5), (0.3, -0.25)]
    sections = []
    nx = 9
    xs = [-0.3 + 0.6 * i / (nx - 1) for i in range(nx)]
    def corde(x):
        return 0.07 - 0.028 * abs(x) / 0.3
    def ep(x):
        return 0.017 - 0.008 * abs(x) / 0.3
    for x in xs:
        c, e = corde(x), ep(x)
        sections.append([(x, u * c, zw + v * e) for u, v in prof])
    _loft(sections, blanc)
    cel = []
    for i in range(30):
        x = -0.295 + i * 0.0197
        c = corde(x)
        for (u0, u1) in ((-0.2, 0.04), (0.05, 0.3)):
            cel.append((x + 0.0098, (u0 + u1) / 2 * c, zw + 0.5 * ep(x) + 0.0003, 0.0186, (u1 - u0) * c * 0.93, 0.0006))
    _boites(cel, cell)
    # fuselage
    _rev([(0, 0), (0.003, 0.01), (0.0045, 0.05), (0.0075, 0.1), (0.0105, 0.15), (0.0125, 0.178), (0.0118, 0.2),
          (0.0085, 0.216), (0, 0.226)], blanc, pos=(0, 0.12, zc), rot=Y90, n=32)
    sphere(0.011, (0, -0.058, zc + 0.006), verre, n=24, echelle=(0.62, 1.7, 0.65))
    # empennage
    _boites([(0, 0.108, zc + 0.003, 0.11, 0.022, 0.0025)], blanc, 0.001)
    boite((0.004, 0.034, 0.055), (0, 0.098, zc + 0.032), blanc, 0.0015, rot=(0.0, 0, 0))
    # moteurs
    for x in (-0.2, -0.1, 0.1, 0.2):
        zm = zw - 0.017
        boite((0.003, 0.04, 0.014), (x, -0.005, zw - 0.007), blanc, 0.0008)
        cylindre(0.0065, 0.07, (x, -0.012, zm), blanc, n=20, chanfrein=0.002, rot=Y90)
        cylindre(0.006, 0.014, (x, -0.054, zm), blanc, n=20, chanfrein=0.001, rot=Y90, r2=0.0018)
        for a in (0.5, 0.5 + math.pi / 2):
            boite((0.006, 0.0009, 0.05), (x, -0.058, zm), noir, 0.0003, rot=(0, a, 0))
    objs = _depuis(av)
    # socle d'exposition
    cylindre(0.09, 0.012, (0, 0.02, 0.006), noir, n=48, chanfrein=0.003)
    cylindre(0.0045, zc - 0.025, (0, 0.02, 0.012 + (zc - 0.025) / 2), acier, n=14, chanfrein=0.0005)
    boite((0.03, 0.06, 0.008), (0, 0.02, zc - 0.018), noir, 0.002)
    _tourner(objs, (0, 0, math.radians(28)), pivot=(0, 0.02, 0))



# ─────────── 11. cadenas en acier trempé et sa clé ───────────

def cadenas():
    trempe = mat("acier_trempe", (0.3, 0.31, 0.33), 1.0, 0.42)
    poli = mat("acier_poli", (0.82, 0.83, 0.85), 1.0, 0.16)
    laiton = LAITON()
    noir = CAOUTCHOUC()
    H, W = 0.062, 0.082
    ys = [-0.0125 + 0.00625 * k for k in range(5)]
    for k, y in enumerate(ys):
        w = W if k in (0, 4) else W - 0.003
        boite((w, 0.0058, H if k in (0, 4) else H - 0.002), (0, y, H / 2), trempe, 0.0016)
    for sx in (-1, 1):
        for sz in (0.012, 0.05):
            cylindre(0.0032, 0.002, (sx * 0.033, -0.0165, sz), poli, n=14, chanfrein=0.0004, rot=Y90)
    cylindre(0.0098, 0.004, (0, -0.0155, 0.022), poli, n=28, chanfrein=0.0008, rot=Y90)
    cylindre(0.0082, 0.004, (0, -0.0168, 0.022), laiton, n=28, chanfrein=0.0006, rot=Y90)
    boite((0.0024, 0.0008, 0.011), (0, -0.0189, 0.0215), noir, 0.0002)
    cylindre(0.0025, 0.0008, (0, -0.0189, 0.0285), noir, n=10, chanfrein=0) 
    boite((0.084, 0.036, 0.006), (0, 0, -0.003), noir, 0.002)
    zc, R, xl = 0.082, 0.026, 0.026
    pts = [(-xl, 0, 0.046), (-xl, 0, 0.07)]
    for a in range(180, -1, -15):
        pts.append((R * math.cos(math.radians(a)), 0, zc + R * math.sin(math.radians(a)) if a not in (180, 0) else zc))
    pts += [(xl, 0, 0.07), (xl, 0, 0.046)]
    pts = [pts[0]] + pts[2:-2] + [pts[-1]]
    pts = [(-xl, 0, 0.046), (-xl, 0, 0.066)] + [(R * math.cos(math.radians(a)), 0, zc + R * math.sin(math.radians(a))) for a in range(165, 14, -15)] + [(xl, 0, 0.066), (xl, 0, 0.046)]
    tube(pts, 0.0058, poli, n=12)
    for sx in (-1, 1):
        cylindre(0.0088, 0.004, (sx * xl, 0, H + 0.002), poli, n=24, chanfrein=0.0008)
    # clé posée devant
    ky = -0.06
    kz = 0.0012
    tore(0.0115, 0.0035, (-0.04, ky, 0.0035), laiton, n=36)
    boite((0.011, 0.008, 0.0038), (-0.024, ky, 0.0019), laiton, 0.001)
    boite((0.05, 0.0072, 0.0026), (0.007, ky, 0.0013), laiton, 0.0004)
    for i, h in enumerate((0.0, 0.0012, 0.0004, 0.0018, 0.0008)):
        boite((0.0032, 0.0015 + h, 0.0026), (-0.011 + i * 0.0068 + 0.0123, ky + 0.0036 + 0.0007 + h / 2, 0.0013), laiton, 0.0003) if i > 0 else None
    boite((0.044, 0.0006, 0.0028), (0.009, ky - 0.0008, 0.0016), noir, 0.0001)


# ─────────── 12. clé de sécurité matérielle USB-C et anneau ───────────

def cle():
    alu = ALU()
    acier = ACIER()
    corps = PLASTIQUE((0.1, 0.12, 0.17), 0.4, "cle_boitier")
    ora = OR()
    noir = CAOUTCHOUC()
    a = math.radians(26)
    av = _avant()
    boite((0.1, 0.16, 0.006), (0, 0, 0), alu, 0.002)
    boite((0.1, 0.006, 0.01), (0, -0.075, 0.004), alu, 0.0015)
    cx, cy = 0.012, 0.015
    # contour arrondi du boîtier
    L, Wk, r = 0.0225, 0.009, 0.0035
    pts = []
    for (ox, oy, a0) in ((L - r, Wk - r, 0), (-L + r, Wk - r, 90), (-L + r, -Wk + r, 180), (L - r, -Wk + r, 270)):
        for k in range(7):
            t = math.radians(a0 + k * 15)
            pts.append((ox + r * math.cos(t), oy + r * math.sin(t)))
    extrusion(pts, 0.0036, corps, pos=(cx, cy, 0.0048), chanfrein=0.0007)
    boite((0.0124, 0.0084, 0.0031), (cx + L + 0.0058, cy, 0.0048), alu, 0.0011)
    boite((0.0006, 0.0064, 0.0013), (cx + L + 0.0119, cy, 0.0048), noir, 0.0002)
    boite((0.0024, 0.0075, 0.0034), (cx + L - 0.0004, cy, 0.0048), acier, 0.0006)
    cylindre(0.0058, 0.0007, (cx - 0.002, cy, 0.0069), ora, n=36, chanfrein=0.0002)
    tore(0.0062, 0.0003, (cx - 0.002, cy, 0.0072), noir, n=36)
    ex = cx - L - 0.0012
    boite((0.005, 0.0068, 0.0036), (ex + 0.0008, cy, 0.0048), corps, 0.001)
    tore(0.0033, 0.0014, (ex - 0.0016, cy, 0.0048), corps, rot=(math.pi / 2, 0, 0), n=24)
    # anneau passé dans l'œillet, posé presque à plat
    Rr = 0.0135
    anneau = tore(Rr, 0.0008, (ex - 0.0016 - Rr + 0.0004, cy, 0.0048), acier, n=64)
    tore(Rr - 0.0003, 0.0007, (ex - 0.0016 - Rr + 0.0004, cy + 0.0009, 0.0042), acier, n=64)
    _tourner([anneau], (0, math.radians(-10), 0), pivot=(ex - 0.0016, cy, 0.0048))
    objs = _depuis(av)[2:]
    bpy.context.view_layer.update()
    S = Matrix.Translation((cx - 0.02, cy, 0)) @ Matrix.Scale(1.7, 4) @ Matrix.Translation((-(cx - 0.02), -cy, 0))
    for o in objs:
        o.matrix_world = S @ o.matrix_world
    objs = _depuis(av)
    _tourner(objs, (a, 0, 0), deplace=(0, -0.0, 0.0345 + 0.003 * math.cos(a)))
    # cale inclinée
    wedge = extrusion([(-0.075, 0.0), (0.075, 0.0), (0.075, 0.075), (-0.075, 0.0)], 0.1,
                      PEINT((0.1, 0.11, 0.13), 0.4, "cale_noire"), pos=(0, 0, 0), rot=(math.pi / 2, 0, math.pi / 2), chanfrein=0.002)
    wedge.location = (0, 0, 0.0)
    # ajuster : triangle (y,z) -> le plan haut passe à z = 0.0345 au centre
    wedge.location.z = 0.0


# ─────────── 13. pare-feu réseau ───────────

def bouclier():
    chassis = PEINT((0.17, 0.18, 0.2), 0.4, "chassis_gris")
    noir = CAOUTCHOUC()
    chrome = CHROME()
    ecr = ECRAN()
    vert = LUMIERE((0.2, 1.0, 0.35), 4.0)
    amb = LUMIERE((1.0, 0.6, 0.1), 4.0)
    W, D, H = 0.24, 0.15, 0.038
    boite((W, D, H), (0, 0, H / 2), chassis, 0.003)
    boite((W + 0.0015, D + 0.0015, 0.0012), (0, 0, H - 0.009), noir, 0.0003)
    yf = -D / 2 - 0.002
    boite((W - 0.004, 0.004, H - 0.004), (0, yf, H / 2), noir, 0.0015)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cylindre(0.009, 0.005, (sx * 0.1, sy * 0.055, -0.0025), noir, n=20, chanfrein=0.0012)
    fentes = []
    for gx in (-0.075, 0.075):
        for i in range(10):
            fentes.append((gx + (i - 4.5) * 0.0063, 0.0, H + 0.0001, 0.0028, 0.085, 0.0004))
    _boites(fentes, ecr)
    lat = []
    for sx in (-1, 1):
        for i in range(3):
            for j in range(7):
                lat.append((sx * (W / 2 + 0.0001), -0.04 + j * 0.0125, 0.012 + i * 0.007, 0.0004, 0.008, 0.0028))
    _boites(lat, ecr)
    yp = yf - 0.0035
    boite((0.034, 0.0015, 0.02), (-0.1, yp + 0.0004, 0.022), chassis, 0.0005)
    for i, (m_, dz) in enumerate(((vert, 0.0075), (vert, 0.0), (amb, -0.0075))):
        boite((0.0045, 0.0012, 0.0025), (-0.105, yp - 0.0003, 0.0215 + dz), m_, 0.0003)
        boite((0.012, 0.0006, 0.0012), (-0.093, yp - 0.0002, 0.0215 + dz), noir, 0.0002) if False else None
    for i in range(8):
        x = -0.052 + i * 0.0165
        boite((0.0146, 0.003, 0.0125), (x, yp - 0.0002, 0.016), chrome, 0.0006)
        boite((0.0115, 0.0016, 0.0092), (x, yp - 0.0016, 0.0158), ecr, 0.0004)
        boite((0.0042, 0.0012, 0.0025), (x - 0.0045, yp - 0.0004, 0.0275), vert if i % 3 else amb, 0.0003)
        boite((0.0042, 0.0012, 0.0025), (x + 0.0045, yp - 0.0004, 0.0275), amb if i % 3 else vert, 0.0003)
        boite((0.0095, 0.0006, 0.0012), (x, yp - 0.0023, 0.0105), chrome, 0.0001)
    for x in (0.085, 0.1):
        boite((0.012, 0.003, 0.0058), (x, yp - 0.0002, 0.016), chrome, 0.0005)
        boite((0.0095, 0.0012, 0.0038), (x, yp - 0.0016, 0.016), ecr, 0.0003)
    boite((0.0146, 0.003, 0.0125), (0.119, yp - 0.0002, 0.016), chrome, 0.0006)
    boite((0.0115, 0.0016, 0.0092), (0.119, yp - 0.0016, 0.0158), ecr, 0.0004)
    cylindre(0.0042, 0.0016, (0.0, yp - 0.0008, 0.032), chrome, n=16, chanfrein=0.0004, rot=Y90) if False else None
    cylindre(0.0035, 0.0018, (0.103, yp - 0.0008, 0.0295), chrome, n=16, chanfrein=0.0004, rot=Y90)
    boite((0.04, 0.0008, 0.0035), (0.0, yp - 0.0004, 0.032), chassis, 0.0004) if False else None


# ─────────── 14. bouée de tsunami type DART ───────────

def vague():
    orange = PEINT((0.95, 0.38, 0.05), 0.35, "bouee_orange")
    blanc = PEINT((0.94, 0.94, 0.92), 0.35, "bouee_blanc")
    acier = ACIER()
    solaire = PEINT((0.04, 0.08, 0.25), 0.22, "bouee_solaire")
    eau = PEINT((0.42, 0.52, 0.58), 0.12, "eau_gris_bleu")
    lum = LUMIERE((1.0, 0.7, 0.2), 6.0)
    cylindre(0.27, 0.06, (0, 0, -0.03), eau, n=72, chanfrein=0.002)
    for R in (0.19, 0.225):
        tore(R, 0.0025, (0, 0, 0.0005), eau, n=72)
    _rev([(0, -0.05), (0.095, -0.05), (0.13, -0.035), (0.148, -0.01), (0.153, 0.012), (0.153, 0.022), (0, 0.022)], orange, n=64)
    _rev([(0, 0.022), (0.155, 0.022), (0.155, 0.03), (0.15, 0.04), (0.1, 0.048), (0.07, 0.048), (0.052, 0.06), (0, 0.06)], blanc, n=64)
    for k in range(3):
        a = k * math.tau / 3 + 0.3
        tore(0.007, 0.0016, (0.14 * math.cos(a), 0.14 * math.sin(a), 0.033), acier, rot=(math.pi / 2, 0, a), n=16)
    for k in range(8):
        a = k * math.tau / 8
        _barre((0.128 * math.cos(a), 0.128 * math.sin(a), 0.045), (0.128 * math.cos(a), 0.128 * math.sin(a), 0.085), 0.0022, acier, 8)
    tore(0.128, 0.0016, (0, 0, 0.085), acier, n=64)
    tore(0.128, 0.0016, (0, 0, 0.065), acier, n=64)
    # mât en treillis
    for k in range(3):
        a = k * math.tau / 3 + 0.5
        _barre((0.05 * math.cos(a), 0.05 * math.sin(a), 0.06), (0.012 * math.cos(a), 0.012 * math.sin(a), 0.27), 0.0035, acier, 10)
    for z, r in ((0.12, 0.0385), (0.18, 0.0285), (0.24, 0.0176)):
        tore(r, 0.0013, (0, 0, z), acier, n=3 * 6)
    cylindre(0.0145, 0.008, (0, 0, 0.274), blanc, n=24, chanfrein=0.0015)
    cylindre(0.0085, 0.012, (0, 0, 0.284), lum, n=24, chanfrein=0.001)
    cylindre(0.0092, 0.002, (0, 0, 0.291), acier, n=24, chanfrein=0.0003)
    _barre((0.008, 0.006, 0.278), (0.012, 0.01, 0.37), 0.0015, acier, 8)
    sphere(0.009, (-0.016, 0.01, 0.282), blanc, n=16, echelle=(1, 1, 0.6))
    # panneaux solaires
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        av = _avant()
        boite((0.075, 0.05, 0.004), (0, 0, 0), blanc, 0.0012)
        boite((0.067, 0.042, 0.0012), (0, 0, 0.0024), solaire, 0.0003)
        _boites([(i * 0.0165 - 0.0248, 0, 0.0031, 0.0006, 0.042, 0.0005) for i in range(4)], acier)
        _tourner(_depuis(av), (0, math.radians(-35), a), deplace=(0.1 * math.cos(a), 0.1 * math.sin(a), 0.108))
        _barre((0.12 * math.cos(a), 0.12 * math.sin(a), 0.087), (0.1 * math.cos(a), 0.1 * math.sin(a), 0.098), 0.0025, acier, 8)


# ─────────── 15. sirène d'alerte extérieure sur poteau ───────────

def alerte():
    gal = mat("acier_galva", (0.6, 0.62, 0.63), 1.0, 0.5)
    gris = PEINT((0.82, 0.84, 0.84), 0.35, "sirene_grise")
    boitier = PEINT((0.36, 0.44, 0.4), 0.4, "coffret_vert")
    noir = CAOUTCHOUC()
    boite((0.11, 0.11, 0.01), (0, 0, 0.005), gal, 0.002)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cylindre(0.006, 0.006, (sx * 0.042, sy * 0.042, 0.013), gal, n=6, chanfrein=0.0008)
    for a in range(4):
        av = _avant()
        boite((0.003, 0.03, 0.04), (0, 0.025, 0.03), gal, 0.0005)
        _tourner(_depuis(av), (0, 0, a * math.pi / 2))
    cylindre(0.03, 0.01, (0, 0, 0.015), gal, n=28, chanfrein=0.002)
    ht = 0.4
    cylindre(0.0235, ht, (0, 0, 0.01 + ht / 2), gal, n=32, chanfrein=0.0006, r2=0.016)
    zt = 0.01 + ht
    # coffret de commande
    for z in (0.17, 0.25):
        tore(0.0225, 0.0022, (0, 0, z), gal, n=32)
    boite((0.012, 0.016, 0.1), (0, -0.026, 0.21), gal, 0.002)
    boite((0.07, 0.04, 0.11), (0, -0.04, 0.21), boitier, 0.004)
    boite((0.0005, 0.0005, 0.0005), (0, 0, 0), noir, 0) if False else None
    boite((0.062, 0.0012, 0.102), (0, -0.0607, 0.21), noir, 0.0003)
    boite((0.06, 0.0015, 0.1), (0, -0.0612, 0.21), boitier, 0.003)
    cylindre(0.004, 0.006, (0.022, -0.0645, 0.21), gal, n=16, chanfrein=0.001, rot=Y90)
    boite((0.012, 0.004, 0.003), (0.022, -0.0668, 0.21), gal, 0.0008)
    for x in (-0.02, 0.0, 0.02):
        cylindre(0.0065, 0.014, (x, -0.04, 0.147), noir, n=16, chanfrein=0.0015)
    boite((0.076, 0.046, 0.006), (0, -0.04, 0.268), boitier, 0.002)
    tube([(0.02, -0.04, 0.16), (0.03, -0.045, 0.14), (0.03, -0.03, 0.1), (0.03, -0.015, 0.08)], 0.004, noir)
    tube([(0.0, -0.04, 0.275), (0.0, -0.03, 0.3), (0.0, -0.024, 0.34), (0.0, -0.02, zt - 0.005)], 0.0032, noir)
    for z in (0.3, 0.36):
        boite((0.008, 0.004, 0.006), (0, -0.0235, z), gal, 0.001)
    # tête : moteur, tambour persienné, quatre cornes
    zh = zt + 0.04
    cylindre(0.0215, 0.02, (0, 0, zt + 0.004), gal, n=28, chanfrein=0.002, r2=0.03)
    cylindre(0.036, 0.05, (0, 0, zh + 0.01), gris, n=36, chanfrein=0.003)
    _boites([(0.0368 * math.cos(k * math.tau / 24), 0.0368 * math.sin(k * math.tau / 24), zh + 0.01, 0.0012, 0.0012, 0.032) for k in range(24)], noir) if False else None
    for k in range(18):
        a = k * math.tau / 18
        av = _avant()
        boite((0.001, 0.007, 0.03), (0, 0.0364, zh + 0.0), noir, 0.0003)
        _tourner(_depuis(av), (0, 0, a))
    cylindre(0.038, 0.006, (0, 0, zh + 0.038), gal, n=36, chanfrein=0.002)
    cylindre(0.0024, 0.03, (0, 0, zh + 0.06), gal, n=10, chanfrein=0.0004)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        zc = zh + 0.01
        pts = []
        for i in range(0, 11):
            t = i / 10
            pts.append((0.011 + 0.034 * t ** 2.2, 0.09 * t))
        prof = [(0, 0)] + [(r, z) for r, z in pts] + [(0, 0.09)]
        h = _rev(prof, gris, pos=(0.03 * math.cos(a), 0.03 * math.sin(a), zc), n=32)
        h.rotation_euler = (0, math.pi / 2, a)
        xm, rm = 0.12, 0.044
        px, py = (0.03 + 0.09) * math.cos(a), (0.03 + 0.09) * math.sin(a)
        d = cylindre(rm - 0.0035, 0.0025, (px + 0.0013 * math.cos(a), py + 0.0013 * math.sin(a), zc), noir, n=32, chanfrein=0.0005)
        d.rotation_euler = (0, math.pi / 2, a)
        av = _avant()
        for j in (-0.024, -0.008, 0.008, 0.024):
            boite((0.0015, 0.0018, 0.08), (px + 0.0034, py + 0.0, zc + 0.0) if False else (0.1215, j, 0.0), gal, 0.0004) if False else None
        for j in (-0.028, -0.014, 0.0, 0.014, 0.028):
            boite((0.0016, 0.0016, 0.078), (0.1218, j, 0.0), gal, 0.0004)
        _tourner(_depuis(av), (0, 0, a), deplace=(0, 0, zc)) if False else None
        for o in _depuis(av):
            o.rotation_euler = (0, 0, 0)
        _tourner(_depuis(av), (0, 0, a), deplace=(0, 0, zc))
        rim = tore(rm, 0.0028, (0, 0, 0), gris, rot=(0, math.pi / 2, 0), n=40)
        _tourner([rim], (0, 0, a), deplace=(0.1204 * math.cos(a) * 0 + (0.03 + 0.0905) * math.cos(a) - 0, (0.03 + 0.0905) * math.sin(a), zc))
        rim.matrix_world = Matrix.Translation(((0.03 + 0.09) * math.cos(a), (0.03 + 0.09) * math.sin(a), zc)) @ Euler((0, math.pi / 2, a), "XYZ").to_matrix().to_4x4() @ Matrix.Identity(4) if False else rim.matrix_world


OBJETS = {"eclair": eclair, "batterie": batterie, "eolienne": eolienne, "panneau": panneau, "goutte": goutte,
          "feuille": feuille, "plasma": plasma, "voiture": voiture, "train": train, "avion": avion,
          "cadenas": cadenas, "cle": cle, "bouclier": bouclier, "vague": vague, "alerte": alerte}

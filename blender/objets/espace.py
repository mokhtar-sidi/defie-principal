"""Famille espace : maquettes de musée (fusée, satellite, globes, télescope, rover, comète, radiotélescope...)."""
import math
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector, noise

from kit import *  # noqa: F401,F403
from kit import _finir
import kit as _kit


def _leger(o):
    for md in o.modifiers:
        if md.type == "BEVEL":
            md.segments = 2
    return o


def boite(dim, pos=(0, 0, 0), m=None, chanfrein=0.002, rot=(0, 0, 0)):
    return _leger(_kit.boite(dim, pos, m, chanfrein if chanfrein >= 0.0009 else 0.0, rot))


def cylindre(r, h, pos=(0, 0, 0), m=None, n=48, chanfrein=0.0015, rot=(0, 0, 0), r2=None):
    n = min(n, 40)
    return _leger(_kit.cylindre(r, h, pos, m, n, chanfrein if chanfrein >= 0.0009 else 0.0, rot, r2))


# ─────────── outils privés ───────────

def _avant():
    return set(bpy.context.scene.objects)


def _depuis(avant):
    return [o for o in bpy.context.scene.objects if o not in avant]


def _placer(objs, pos=(0, 0, 0), rot=(0, 0, 0)):
    """Applique rotation (autour de l'origine) puis translation à un groupe d'objets."""
    M = Matrix.Translation(pos) @ Euler(rot).to_matrix().to_4x4()
    for o in objs:
        o.matrix_world = M @ o.matrix_world


def _tourner(objs, rot, pivot):
    T = Matrix.Translation(pivot)
    M = T @ Euler(rot).to_matrix().to_4x4() @ T.inverted()
    for o in objs:
        o.matrix_world = M @ o.matrix_world


def _eul(a, b):
    return tuple((Vector(b) - Vector(a)).to_track_quat("Z", "Y").to_euler())


def barre(p1, p2, r, m, n=16, ch=0.0):
    a, b = Vector(p1), Vector(p2)
    return cylindre(r, (b - a).length, tuple((a + b) / 2), m, n, ch, rot=_eul(a, b))


def barre_box(p1, p2, w, h, m, ch=0.0008):
    a, b = Vector(p1), Vector(p2)
    return boite((w, h, (b - a).length), tuple((a + b) / 2), m, ch, rot=_eul(a, b))


def _rev(profil, m=None, n=64, pos=(0, 0, 0)):
    o = revolution(profil, m, n, pos)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def _anneau(re, ri, h, m, pos=(0, 0, 0), rot=(0, 0, 0), n=48):
    pr = [(ri, -h / 2), (re, -h / 2), (re, h / 2), (ri, h / 2), (ri, -h / 2)]
    o = _rev(pr, m, n)
    _placer([o], pos, rot)
    return o


def _parabole(R, f, ep, m, n=64, pas=14):
    """Coque parabolique ouverte vers +Z, sommet à l'origine."""
    av = [(R * i / pas, (R * i / pas) ** 2 / (4 * f)) for i in range(pas + 1)]
    pr = [(r, z - ep) for r, z in av] + [(r, z) for r, z in reversed(av)]
    pr[0] = (0.0, -ep)
    pr[-1] = (0.0, 0.0)
    return _rev(pr, m, n)


def _dessus(r, h, pos, m, n=24, ch=0.0004):
    return cylindre(r, h, pos, m, n, ch)


def _vis(pos, r, m, axe=(0, 0, 1)):
    o = cylindre(r, r * 0.9, pos, m, 10, 0.0002, rot=_eul((0, 0, 0), axe))
    return o


def _froisse(dim, pos, m, cuts=7, amp=0.002, seed=1, rot=(0, 0, 0)):
    """Boîte en feuille MLI : faces subdivisées et légèrement déplacées."""
    me = bpy.data.meshes.new("mli")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bm.normal_update()
    for v in bm.verts:
        nrm = v.normal.copy()
        d = noise.noise(Vector((v.co.x * 9 + seed * 7, v.co.y * 9, v.co.z * 9))) * 0.7
        d += noise.noise(Vector((v.co.x * 23, v.co.y * 23 + seed, v.co.z * 23))) * 0.4
        v.co += nrm * d * amp / max(dim) * 1.0
    for v in bm.verts:
        v.co.x *= dim[0]
        v.co.y *= dim[1]
        v.co.z *= dim[2]
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("mli", me)
    bpy.context.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = rot
    return _finir(o, m, 0, lisse=True)


# ─────────── fusée ───────────

def fusee():
    BL = PEINT((0.93, 0.93, 0.92), 0.3, "blanc")
    NO = PEINT((0.05, 0.05, 0.055), 0.4, "noir")
    AC = ACIER()
    DAL = PLASTIQUE((0.34, 0.34, 0.33), 0.8, "beton")
    AL = ALU()
    LA = LAITON()
    R = 0.016
    z0, z1, z2, z3, z4 = 0.055, 0.245, 0.275, 0.35, 0.378
    # embase de tir
    boite((0.17, 0.17, 0.016), (0, 0, 0.008), DAL, 0.002)
    cylindre(0.062, 0.004, (0, 0, 0.018), AC, 48, 0.0008)
    boite((0.07, 0.004, 0.011), (0, -0.0845, 0.0085), LA, 0.0005)
    for i in range(4):
        a = math.radians(45 + 90 * i)
        c, s = math.cos(a), math.sin(a)
        barre_box((0.05 * c, 0.05 * s, 0.02), (0.02 * c, 0.02 * s, z0 + 0.004), 0.007, 0.004, NO)
        cylindre(0.004, 0.012, (0.05 * c, 0.05 * s, 0.022), AC, 12, 0.0004)
    cylindre(0.026, 0.006, (0, 0, 0.023), NO, 40, 0.001)
    # étages
    cylindre(R, z1 - z0, (0, 0, (z0 + z1) / 2), BL, 64, 0.0006)
    cylindre(R * 1.01, z2 - z1, (0, 0, (z1 + z2) / 2), NO, 64, 0.0005)
    cylindre(R, z3 - z2, (0, 0, (z2 + z3) / 2), BL, 64, 0.0006)
    pr = [(0, z3), (R, z3)]
    L = 0.035
    for k in range(0, 11):
        t = k / 10
        pr.append((R * (1 - t ** 2.2) ** 0.55 if t < 1 else 0.0, z3 + 0.0 + (L * 0 + t * 0.075)))
    pr = [(0, z3), (R * 1.0, z3), (R * 1.0, z3 + L)]
    for k in range(1, 12):
        t = k / 11
        pr.append((R * math.sqrt(max(0, 1 - t ** 2.0)) * (1 - 0.15 * t), z3 + L + t * 0.065))
    pr[-1] = (0.0, pr[-1][1])
    _rev(pr, BL, 64)
    # joints et nervures
    tore(R + 0.0003, 0.0007, (0, 0, z3), AC, n=48)
    for z in (0.10, 0.15, 0.20):
        tore(R + 0.0002, 0.0005, (0, 0, z), AC, n=48)
    # moteurs
    cylindre(R * 1.0, 0.008, (0, 0, z0 - 0.002), NO, 48, 0.001)
    ps = [(0, 0)] + [(0.0085 * math.cos(i * math.tau / 8), 0.0085 * math.sin(i * math.tau / 8)) for i in range(8)]
    for x, y in ps:
        cylindre(0.0032, 0.014, (x, y, z0 - 0.011), AC, 20, 0.0003, r2=0.0058)
        cylindre(0.0020, 0.016, (x, y, z0 - 0.002), NO, 12, 0.0, r2=0.002)
    # ailerons quadrillés
    for i in range(4):
        a = math.radians(45 + 90 * i)
        c, s = math.cos(a), math.sin(a)
        zc = z1 - 0.014
        rc = R + 0.008
        rot = (0, 0, a)
        boite((0.016, 0.0016, 0.0016), (c * rc, s * rc, zc + 0.008), AC, 0.0002, rot)
        boite((0.016, 0.0016, 0.0016), (c * rc, s * rc, zc - 0.008), AC, 0.0002, rot)
        for d in (-0.0075, 0.0, 0.0075):
            px = -s * d
            py = c * d
            boite((0.0014, 0.0014, 0.016), (c * rc + px, s * rc + py, zc), AC, 0.0002, rot)
        for zz in (-0.003, 0.003):
            boite((0.016, 0.017, 0.0010), (c * rc, s * rc, zc + zz), AC, 0.0002, rot)
        barre((c * R, s * R, zc), (c * (R + 0.002), s * (R + 0.002), zc), 0.0025, AC, 12)
    # jambes repliées
    for i in range(4):
        a = math.radians(i * 90)
        c, s = math.cos(a), math.sin(a)
        barre_box((c * (R + 0.002), s * (R + 0.002), z0 + 0.012), (c * (R + 0.003), s * (R + 0.003), z0 + 0.075), 0.005, 0.0035, NO)
    # tour de lancement
    tx, ty = 0.052, 0.0
    for dy in (-0.012, 0.012):
        barre((tx, ty + dy, 0.016), (tx, ty + dy, 0.40), 0.0028, AL, 10)
    zs = [0.02 + 0.037 * k for k in range(11)]
    for z in zs:
        barre((tx, -0.012, z), (tx, 0.012, z), 0.0016, AL, 8)
    for z, zn in zip(zs, zs[1:]):
        barre((tx, -0.012, z), (tx, 0.012, zn), 0.0012, AL, 8)
    for z in (0.17, 0.27, 0.33):
        barre_box((tx - 0.002, 0, z), (R + 0.003, 0, z), 0.004, 0.003, AL)
    barre((tx, 0, 0.40), (tx, 0, 0.415), 0.001, AL, 6)


# ─────────── satellite ───────────

def satellite():
    OR_ = mat("mli_or", (0.95, 0.74, 0.3), 0.85, 0.42)
    CEL = mat("cellule", (0.04, 0.07, 0.22), 0.7, 0.22)
    AL = ALU()
    AC = ACIER()
    BL = PEINT((0.93, 0.93, 0.92), 0.3, "blanc")
    NO = PEINT((0.05, 0.05, 0.055), 0.4, "noir")
    zc = 0.215
    # socle et tige
    cylindre(0.06, 0.012, (0, 0, 0.006), NO, 48, 0.0015)
    cylindre(0.012, 0.01, (0, 0, 0.016), AC, 24, 0.001)
    barre((0, 0, 0.02), (0, 0, zc - 0.07), 0.004, AL, 16)
    cylindre(0.014, 0.008, (0, 0, zc - 0.07), AC, 24, 0.0008)
    # bus froissé
    _froisse((0.10, 0.10, 0.14), (0, 0, zc), OR_, cuts=8, amp=0.0035, seed=3, rot=(0, 0, 0.15))
    # plaque radiateur blanche et équipements
    boite((0.055, 0.003, 0.055), (0.0, -0.0535, zc + 0.015), BL, 0.0005, (0, 0, 0.15))
    boite((0.012, 0.012, 0.03), (0.045, 0.0, zc + 0.085), NO, 0.001)
    cylindre(0.012, 0.03, (-0.025, -0.02, zc + 0.085), NO, 24, 0.001)
    # ailes solaires
    for sx in (-1, 1):
        barre((sx * 0.05, 0, zc), (sx * 0.345, 0.0, zc), 0.0028, AL, 12)
        barre((sx * 0.05, 0.0, zc), (sx * 0.075, 0.0, zc), 0.0045, AC, 12)
        for k, (x0, x1) in enumerate(((0.075, 0.205), (0.212, 0.342))):
            xc = sx * (x0 + x1) / 2
            w = x1 - x0
            h = 0.115
            boite((w, 0.004, h), (xc, 0.0, zc), CEL, 0.0008)
            # cadre
            boite((w + 0.004, 0.0055, 0.003), (xc, 0.0, zc + h / 2), AL, 0.0004)
            boite((w + 0.004, 0.0055, 0.003), (xc, 0.0, zc - h / 2), AL, 0.0004)
            boite((0.003, 0.0055, h), (xc - w / 2, 0.0, zc), AL, 0.0004)
            boite((0.003, 0.0055, h), (xc + w / 2, 0.0, zc), AL, 0.0004)
            for c in range(1, 4):
                boite((0.0007, 0.0052, h - 0.004), (xc - w / 2 + w * c / 4, -0.0005, zc), AL, 0.0001)
            for r in range(1, 5):
                boite((w - 0.004, 0.0052, 0.0007), (xc, -0.0005, zc - h / 2 + h * r / 5), AL, 0.0001)
    # parabole
    av = _avant()
    d = _parabole(0.055, 0.045, 0.002, BL, 48, 10)
    barre((0, 0, 0), (0, 0, 0.045), 0.0015, AC, 8)
    cylindre(0.006, 0.01, (0, 0, 0.045), NO, 20, 0.0005)
    barre((0, 0, 0.0), (0, 0, -0.012), 0.004, AC, 12)
    nv = _depuis(av)
    th = math.radians(-50)
    _placer(nv, (0.02, -0.03, zc + 0.115), (th, 0, 0))
    barre((0.02, 0.0, zc + 0.07), (0.02, -0.02, zc + 0.11), 0.004, AL, 12)
    # propulseurs
    for sx in (-1, 1):
        for sy in (-1, 1):
            cylindre(0.0055, 0.014, (sx * 0.038, sy * 0.038, zc - 0.077), NO, 16, 0.0004, r2=0.0028)
            av2 = _avant()
            cylindre(0.003, 0.012, (0, 0, 0), NO, 12, 0.0003, r2=0.0016)
            _placer(_depuis(av2), (sx * 0.0575, sy * 0.0575, zc + 0.05), (0, math.radians(sx * 90 * 0.7), 0))


# ─────────── globes ───────────

def _bois():
    return mat("bois", (0.33, 0.18, 0.09), 0.0, 0.42, vernis=0.5)


def planete():
    LA = LAITON()
    BO = _bois()
    bandes = [
        mat("b1", (0.86, 0.74, 0.55), 0.0, 0.6),
        mat("b2", (0.72, 0.5, 0.3), 0.0, 0.6),
        mat("b3", (0.55, 0.36, 0.22), 0.0, 0.6),
        mat("b4", (0.93, 0.85, 0.68), 0.0, 0.6),
    ]
    Rs = 0.07
    zc = 0.215
    # base en bois tourné
    _rev([(0, 0), (0.11, 0), (0.115, 0.004), (0.115, 0.012), (0.10, 0.02), (0.075, 0.024), (0.04, 0.03), (0.02, 0.05), (0.014, 0.075), (0, 0.075)], BO, 64)
    tore(0.04, 0.002, (0, 0, 0.03), LA, n=48)
    tore(0.113, 0.0015, (0, 0, 0.012), LA, n=64)
    # méridien en laiton
    av = _avant()
    tore(0.17, 0.004, (0, 0, 0), LA, rot=(math.pi / 2, 0, 0), n=96)
    _placer(_depuis(av), (0, 0, zc))
    for sy in (0,):
        barre((0, 0, zc - 0.17), (0, 0, 0.07), 0.007, LA, 20)
    cylindre(0.012, 0.016, (0, 0, 0.065), LA, 24, 0.001)
    # sphère rayée
    av = _avant()
    s = sphere(Rs, (0, 0, 0), None, 64)
    for b in bandes:
        s.data.materials.append(b)
    pat = [0, 3, 1, 3, 0, 2, 1, 2, 3, 0, 1, 3, 0]
    nb = len(pat)
    for p in s.data.polygons:
        z = p.center.z / Rs
        k = min(nb - 1, int((z + 1) / 2 * nb))
        p.material_index = pat[k]
    # anneaux
    for (ri, re, mi) in ((0.085, 0.100, 1), (0.103, 0.123, 3), (0.126, 0.131, 2), (0.134, 0.148, 0)):
        _anneau(re, ri, 0.0016, bandes[mi], n=96)
    # axe
    barre((0, 0, -0.145), (0, 0, 0.145), 0.0035, LA, 14)
    cylindre(0.008, 0.01, (0, 0, 0.15), LA, 16, 0.0008)
    cylindre(0.008, 0.01, (0, 0, -0.15), LA, 16, 0.0008)
    nv = _depuis(av)
    _tourner(nv, (0, math.radians(23), 0), (0, 0, 0))
    _placer(nv, (0, 0, zc))
    # le méridien est dans le plan XZ : les extrémités de l'axe y touchent
    barre((0, 0, zc - 0.17), (0, 0, zc - 0.15), 0.005, LA, 16)


def lune():
    GR = mat("regolithe", (0.62, 0.61, 0.59), 0.0, 0.92)
    MA = mat("mer", (0.47, 0.47, 0.48), 0.0, 0.95)
    LA = LAITON()
    BO = _bois()
    R = 0.08
    zc = 0.20
    rnd = random.Random(7)
    _rev([(0, 0), (0.1, 0), (0.105, 0.004), (0.105, 0.012), (0.09, 0.02), (0.06, 0.026), (0.03, 0.034), (0.016, 0.05), (0, 0.05)], BO, 64)
    tore(0.103, 0.0014, (0, 0, 0.012), LA, n=64)
    barre((0, 0, 0.04), (0, 0, zc - 0.115), 0.006, LA, 18)
    av = _avant()
    tore(0.115, 0.0035, (0, 0, 0), LA, rot=(math.pi / 2, 0, 0), n=96)
    _placer(_depuis(av), (0, 0, zc))
    av = _avant()
    s = sphere(R, (0, 0, 0), None, 128)
    s.data.materials.append(GR)
    s.data.materials.append(MA)
    craters = []
    for _ in range(95):
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        craters.append((v, rnd.uniform(0.09, 0.2) * (1 if rnd.random() > 0.15 else 1.7)))
    maria = [(Vector((0.3, -0.9, 0.3)).normalized(), 0.55), (Vector((-0.4, -0.8, 0.1)).normalized(), 0.4), (Vector((0.8, -0.5, -0.2)).normalized(), 0.35)]
    for v in s.data.vertices:
        d = v.co.normalized()
        h = 0.0
        for c, rc in craters:
            ang = math.acos(max(-1, min(1, d.dot(c))))
            if ang < rc * 1.4:
                t = ang / rc
                if t < 1:
                    h -= (1 - t * t) * rc * R * 0.38
                h += math.exp(-((t - 1.0) / 0.2) ** 2) * rc * R * 0.12
        h += noise.noise(d * 5) * 0.0008
        v.co = d * (R + h)
    for p in s.data.polygons:
        d = p.center.normalized()
        if noise.noise(d * 2.2 + Vector((3, 1, 5))) > 0.22:
            p.material_index = 1
    s.data.update()
    bpy.context.view_layer.objects.active = s
    s.select_set(True)
    bpy.ops.object.shade_smooth()
    s.select_set(False)
    # axe incliné
    barre((0, 0, -0.1), (0, 0, 0.1), 0.0025, LA, 12)
    nv = _depuis(av)
    _tourner(nv, (0, math.radians(-12), 0), (0, 0, 0))
    _placer(nv, (0, 0, zc))
    cylindre(0.007, 0.01, (0, 0, zc - 0.113), LA, 16, 0.0008)


# ─────────── télescope ───────────

def telescope():
    BL = PEINT((0.94, 0.94, 0.92), 0.3, "blanc")
    NO = PEINT((0.05, 0.05, 0.055), 0.4, "noir")
    AL = ALU()
    AC = ACIER()
    GL = VERRE()
    P = Vector((0, 0, 0.215))
    u = Vector((0, 0.707, 0.707))
    x = Vector((1, 0, 0))
    a = math.radians(-20)
    n_ = x.cross(u)
    t = (n_ * math.cos(a) + u * math.sin(a)).normalized()
    m = x.cross(t)
    if m.z < 0:
        m = -m
    # trépied
    angs = [-90, 30, 150]
    pieds = []
    for g in angs:
        c, s = math.cos(math.radians(g)), math.sin(math.radians(g))
        haut = Vector((0.03 * c, 0.03 * s, 0.205))
        bas = Vector((0.16 * c, 0.16 * s, 0.0))
        mid = haut.lerp(bas, 0.6)
        barre_box(haut, mid, 0.016, 0.011, AC, 0.001)
        barre_box(mid, bas + Vector((0, 0, 0.004)), 0.011, 0.008, AL, 0.0008)
        cylindre(0.0075, 0.008, tuple(bas + Vector((0, 0, 0.004))), NO, 16, 0.0008)
        pieds.append((c, s))
    pts = []
    for c, s in pieds:
        r = 0.03 + (0.16 - 0.03) * (0.205 - 0.075) / 0.205
        pts.append((c * r * 0.9, s * r * 0.9))
    extrusion(pts, 0.004, AC, (0, 0, 0.075), chanfrein=0.0008)
    cylindre(0.032, 0.014, (0, 0, 0.206), NO, 32, 0.002)
    # tête équatoriale
    barre(P - u * 0.01, P + u * 0.05, 0.026, NO, 36, 0.002)
    Q = P + u * 0.075
    barre(P + u * 0.05, Q + u * 0.012, 0.03, AL, 36, 0.002)
    barre(Q - x * 0.045, Q + x * 0.035, 0.019, NO, 28, 0.0015)
    cylindre(0.003, 0.01, tuple(Q - x * 0.052), AC, 12, 0.0004, rot=_eul((0, 0, 0), x))
    barre(Q - x * 0.052, Q - x * 0.062, 0.006, AC, 12)
    barre(P + u * 0.01 - x * 0.03, P + u * 0.01 - x * 0.042, 0.005, AC, 12)
    # contrepoids
    barre(Q, Q - t * 0.12, 0.005, AC, 12)
    for d in (0.07, 0.10):
        cylindre(0.019, 0.022, tuple(Q - t * d), NO, 32, 0.002, rot=_eul((0, 0, 0), t))
    cylindre(0.0075, 0.006, tuple(Q - t * 0.125), AC, 12, 0.0006, rot=_eul((0, 0, 0), t))
    # tube
    S0 = Q + t * 0.07 + m * 0.052
    A = S0 - t * 0.14
    B = S0 + t * 0.14
    barre_box(Q + m * 0.012, Q + t * 0.14 + m * 0.012, 0.032, 0.012, AL, 0.001)
    barre_box(Q + m * 0.03 + t * 0.02, Q + m * 0.03 + t * 0.12, 0.014, 0.014, AL, 0.001)
    barre(A + t * 0.02, B - t * 0.01, 0.0245, BL, 48, 0.001)
    # pare-buée
    ps = [(0.0285, -0.003), (0.0285, 0.052), (0.0262, 0.052), (0.0262, 0.0)]
    av = _avant()
    _rev([(0.0262, 0.0), (0.0295, 0.0), (0.0295, 0.05), (0.0268, 0.05), (0.0262, 0.0)], BL, 48)
    _placer(_depuis(av), B - t * 0.012, _eul((0, 0, 0), t))
    # cellule d'objectif et lentille
    cylindre(0.0258, 0.008, tuple(B - t * 0.012), AL, 48, 0.0008, rot=_eul((0, 0, 0), t))
    cylindre(0.0238, 0.004, tuple(B - t * 0.007), GL, 48, 0.0004, rot=_eul((0, 0, 0), t))
    # colliers
    for d in (0.05, -0.06):
        _anneau(0.0285, 0.0242, 0.012, AL, tuple(S0 + t * d), _eul((0, 0, 0), t), 36)
    # arrière : cellule noire, porte-oculaire
    barre(A, A + t * 0.025, 0.0215, NO, 36, 0.002)
    barre(A, A - t * 0.03, 0.0165, NO, 28, 0.0015)
    barre(A - t * 0.02, A - t * 0.07, 0.0115, AL, 24, 0.0006)
    barre(A - t * 0.07, A - t * 0.095, 0.0092, NO, 20, 0.0005)
    cylindre(0.0075, 0.003, tuple(A - t * 0.0955), GL, 24, 0.0003, rot=_eul((0, 0, 0), t))
    for sg in (-1, 1):
        cylindre(0.0075, 0.007, tuple(A - t * 0.012 + x * sg * 0.022), AC, 16, 0.0006, rot=_eul((0, 0, 0), x))
        barre(A - t * 0.012 + x * sg * 0.012, A - t * 0.012 + x * sg * 0.018, 0.002, AC, 8)
    # chercheur
    F1 = S0 + t * 0.06 + m * 0.05
    F0 = S0 - t * 0.085 + m * 0.05
    barre(F0, F1, 0.0085, NO, 24, 0.0008)
    barre(F1 - t * 0.0, F1 + t * 0.012, 0.0105, NO, 24, 0.0008)
    cylindre(0.0083, 0.003, tuple(F1 + t * 0.012), GL, 24, 0.0003, rot=_eul((0, 0, 0), t))
    barre(F0 - t * 0.006, F0 - t * 0.02, 0.0045, AL, 12)
    for d in (0.0, 0.05):
        pos = F1 - t * (0.015 + d * 1.4) if d else F0 + t * 0.012
        _anneau(0.0125, 0.008, 0.007, AL, tuple(pos), _eul((0, 0, 0), t), 24)
        barre_box(pos - m * 0.01, pos - m * 0.043, 0.006, 0.006, AL, 0.0005)


# ─────────── rover ───────────

def rover():
    AL = ALU()
    CO = PEINT((0.82, 0.80, 0.75), 0.4, "corps")
    AC = ACIER()
    NO = CAOUTCHOUC()
    GL = VERRE()
    RT = mat("rtg", (0.16, 0.16, 0.17), 0.8, 0.45)
    av0 = _avant()
    rw = 0.037
    ww = 0.03
    yw = 0.105
    xs = (0.125, -0.005, -0.125)
    for sy in (-1, 1):
        for x0 in xs:
            av = _avant()
            cylindre(rw, ww, (0, 0, 0), AL, 28, 0.0012, rot=(math.pi / 2, 0, 0))
            cylindre(rw * 0.55, ww * 1.02, (0, 0, 0), AC, 16, 0.001, rot=(math.pi / 2, 0, 0))
            cylindre(0.012, ww * 1.15, (0, 0, 0), NO, 20, 0.001, rot=(math.pi / 2, 0, 0))
            for i in range(10):
                a = i / 10 * math.tau
                boite((0.004, ww * 1.03, 0.007), (math.cos(a) * (rw + 0.001), 0, math.sin(a) * (rw + 0.001)), AL, 0.0004, (0, -a, 0))
            _placer(_depuis(av), (x0, sy * yw, rw))
            # fourche + bras
            barre((x0, sy * 0.082, rw), (x0, sy * (yw + ww / 2 + 0.002), rw), 0.0045, AC, 12)
    ya = 0.082
    for sy in (-1, 1):
        R_ = (0.035, sy * ya, 0.1)
        B_ = (-0.065, sy * ya, 0.062)
        F_ = (xs[0], sy * ya, rw)
        M_ = (xs[1], sy * ya, rw)
        Rr = (xs[2], sy * ya, rw)
        barre(R_, F_, 0.0045, AC, 14)
        barre(R_, B_, 0.0045, AC, 14)
        barre(B_, M_, 0.0042, AC, 14)
        barre(B_, Rr, 0.0042, AC, 14)
        for p in (R_, B_):
            cylindre(0.0075, 0.012, p, AL, 20, 0.0008, rot=(math.pi / 2, 0, 0))
        barre((0.035, sy * 0.058, 0.1), (0.035, sy * ya, 0.1), 0.005, AL, 14)
    # corps
    boite((0.215, 0.12, 0.05), (0, 0, 0.1), CO, 0.004)
    boite((0.20, 0.108, 0.006), (0, 0, 0.1275), AL, 0.002)
    boite((0.10, 0.06, 0.02), (-0.03, 0.0, 0.1465), CO, 0.003)
    for i in range(3):
        boite((0.0008, 0.121, 0.047), (-0.07 + i * 0.07, 0, 0.1), AC, 0.0002)
    # mât et tête caméra
    barre((0.07, -0.035, 0.13), (0.07, -0.035, 0.215), 0.0042, AC, 14)
    cylindre(0.007, 0.012, (0.07, -0.035, 0.13), AL, 16, 0.0008)
    boite((0.022, 0.05, 0.02), (0.07, -0.035, 0.222), NO, 0.002)
    for sy in (-1, 1):
        cylindre(0.0065, 0.012, (0.0865, -0.035 + sy * 0.015, 0.222), AC, 20, 0.0006, rot=(0, math.pi / 2, 0))
        cylindre(0.0048, 0.004, (0.093, -0.035 + sy * 0.015, 0.222), GL, 20, 0.0003, rot=(0, math.pi / 2, 0))
    boite((0.012, 0.012, 0.008), (0.07, -0.035, 0.232), AL, 0.001)
    # antenne
    barre((-0.05, 0.04, 0.15), (-0.05, 0.04, 0.17), 0.003, AC, 10)
    cylindre(0.022, 0.003, (-0.05, 0.04, 0.173), AL, 6, 0.0006, rot=(math.radians(15), 0, 0))
    # bras robotique
    cylindre(0.014, 0.014, (0.105, 0.04, 0.1), NO, 24, 0.001)
    barre((0.105, 0.04, 0.1), (0.17, 0.045, 0.085), 0.0042, AC, 12)
    cylindre(0.0065, 0.012, (0.17, 0.045, 0.085), AL, 16, 0.0008, rot=(math.pi / 2, 0, 0))
    barre((0.17, 0.045, 0.085), (0.205, 0.06, 0.05), 0.0038, AC, 12)
    cylindre(0.011, 0.016, (0.215, 0.06, 0.04), NO, 20, 0.001)
    barre((0.215, 0.06, 0.04), (0.235, 0.06, 0.03), 0.0025, AC, 8)
    # RTG
    for i in range(8):
        cylindre(0.021, 0.0018, (-0.126 - i * 0.0085, 0.0, 0.1), RT, 28, 0.0004, rot=(0, math.pi / 2, 0))
    barre((-0.108, 0, 0.1), (-0.2, 0, 0.1), 0.014, RT, 28, 0.001)
    cylindre(0.015, 0.01, (-0.204, 0, 0.1), AL, 28, 0.001, rot=(0, math.pi / 2, 0))
    boite((0.03, 0.04, 0.01), (-0.115, 0, 0.07), AL, 0.002)
    nv = _depuis(av0)
    _placer(nv, (0, 0, 0), (0, 0, math.radians(255)))


# ─────────── comète ───────────

def comete():
    RO = mat("roche", (0.2, 0.18, 0.16), 0.0, 0.96)
    AL = ALU()
    AC = ACIER()
    NO = PEINT((0.05, 0.05, 0.055), 0.4, "noir")
    OR_ = mat("mli_or", (0.86, 0.62, 0.22), 0.85, 0.42)
    zc = 0.17
    rnd = random.Random(5)
    # socle + tige
    cylindre(0.06, 0.01, (0, 0, 0.005), NO, 48, 0.0015)
    barre((0, 0, 0.01), (0, 0, zc - 0.03), 0.0035, AL, 14)
    # noyau : sphère déformée en deux lobes
    s = sphere(1.0, (0, 0, 0), RO, 96)
    for v in s.data.vertices:
        d = v.co.normalized()
        px, py, pz = d.x * 0.115, d.y * 0.062, d.z * 0.058
        neck = 1 - 0.38 * math.exp(-(px / 0.025) ** 2)
        lobe = 1.0 + (0.18 if px > 0 else 0.0) * min(1.0, abs(px) / 0.06)
        py *= neck * lobe
        pz *= neck * lobe
        n1 = noise.noise(Vector((px * 40, py * 40, pz * 40)))
        n2 = noise.noise(Vector((px * 110 + 4, py * 110, pz * 110)))
        k = 1.0 + 0.055 * n1 + 0.02 * n2
        v.co = Vector((px, py, pz)) * k
    s.data.update()
    _placer([s], (0, 0, zc), (0.2, 0.15, 0.4))
    # point haut du lobe droit, pour poser l'atterrisseur
    M = s.matrix_world
    cand = [M @ v.co for v in s.data.vertices if abs((M @ v.co).x - 0.045) < 0.012 and abs((M @ v.co).y) < 0.012]
    top = max(cand, key=lambda p: p.z)
    top.x, top.y = top.x, top.y
    # atterrisseur : boîte à trois jambes
    lx, ly, lz = top.x, top.y, top.z
    bz = lz + 0.032
    boite((0.026, 0.026, 0.018), (lx, ly, bz), OR_, 0.0015, (0, 0, 0.5))
    boite((0.028, 0.028, 0.002), (lx, ly, bz + 0.0095), AL, 0.0006, (0, 0, 0.5))
    for i in range(3):
        a = math.radians(90 + i * 120)
        c, s_ = math.cos(a), math.sin(a)
        barre_box((lx + c * 0.01, ly + s_ * 0.01, bz - 0.006), (lx + c * 0.027, ly + s_ * 0.027, lz + 0.001), 0.0035, 0.003, AC, 0.0004)
        cylindre(0.005, 0.0015, (lx + c * 0.027, ly + s_ * 0.027, lz + 0.0005), AL, 14, 0.0003)
        barre((lx + c * 0.0125, ly + s_ * 0.0125, bz + 0.005), (lx + c * 0.025, ly + s_ * 0.025, bz - 0.003), 0.0012, AC, 8)
    barre((lx, ly, bz + 0.01), (lx + 0.004, ly, bz + 0.035), 0.0012, AC, 8)
    cylindre(0.007, 0.002, (lx + 0.004, ly, bz + 0.036), AL, 16, 0.0003)
    # blocs de roche
    for _ in range(0):
        pass


# ─────────── radiotélescope (image du trou noir) ───────────

def trou_noir():
    BL = PEINT((0.78, 0.8, 0.82), 0.5, "blanc")
    AL = ALU()
    AC = ACIER()
    NO = PEINT((0.06, 0.06, 0.065), 0.4, "noir")
    DAL = PLASTIQUE((0.30, 0.30, 0.30), 0.8, "beton")
    R, f = 0.16, 0.1
    zp = 0.265
    th = math.radians(42)
    av = _avant()
    _parabole(R, f, 0.003, BL, 72, 16)
    for rho in (0.04, 0.08, 0.12, 0.159):
        tore(rho, 0.0007, (0, 0, rho * rho / (4 * f) + 0.0004), AL, n=72)
    rs = [R * i / 3 for i in range(4)]
    for k in range(12):
        ph = k / 12 * math.tau
        for r0, r1 in zip(rs[:-1], rs[1:]):
            p0 = (r0 * math.cos(ph), r0 * math.sin(ph), r0 * r0 / (4 * f) + 0.0004)
            p1 = (r1 * math.cos(ph), r1 * math.sin(ph), r1 * r1 / (4 * f) + 0.0004)
            barre_box(p0, p1, 0.0012, 0.0007, AL, 0.0)
    # arrière : moyeu et nervures
    cylindre(0.03, 0.03, (0, 0, -0.016), AL, 32, 0.002)
    for k in range(8):
        ph = k / 8 * math.tau + 0.2
        barre_box((0.03 * math.cos(ph), 0.03 * math.sin(ph), -0.02), (0.15 * math.cos(ph), 0.15 * math.sin(ph), R * 0 + 0.15 ** 2 / (4 * f) - 0.012), 0.006, 0.006, AL, 0.0008)
    tore(0.1, 0.0022, (0, 0, 0.1 ** 2 / (4 * f) - 0.01), AL, n=48)
    # sous-réflecteur sur trois jambes
    fz = f + 0.012
    for k in range(4):
        ph = k / 4 * math.tau + math.pi / 4
        barre((R * 0.98 * math.cos(ph), R * 0.98 * math.sin(ph), R * R / (4 * f)), (0.008 * math.cos(ph), 0.008 * math.sin(ph), fz - 0.006), 0.0024, AL, 10)
    _rev([(0, fz - 0.012), (0.016, fz - 0.004), (0.016, fz + 0.002), (0.006, fz + 0.012), (0, fz + 0.012)], NO, 40)
    cylindre(0.009, 0.006, (0, 0, fz - 0.011), AC, 20, 0.0006)
    nv = _depuis(av)
    _placer(nv, (0, 0, 0), (-th, 0, 0))
    # axe d'élévation
    pz = 0.0
    _placer(nv, (0, 0, zp))
    # chape alt-az
    boite((0.30, 0.30, 0.016), (0, 0, 0.008), DAL, 0.002)
    cylindre(0.1, 0.03, (0, 0, 0.031), NO, 48, 0.003)
    tore(0.1, 0.002, (0, 0, 0.047), AC, n=64)
    cylindre(0.05, 0.12, (0, 0, 0.1), AL, 40, 0.003)
    boite((0.44, 0.05, 0.026), (0, 0, 0.158), AL, 0.003)
    for sx in (-1, 1):
        boite((0.022, 0.05, 0.27), (sx * 0.205, 0, 0.275), AL, 0.003)
        cylindre(0.026, 0.02, (sx * 0.222, 0, zp), AC, 28, 0.002, rot=(0, math.pi / 2, 0))
        cylindre(0.012, 0.19, (sx * 0.12, 0, zp), AC, 20, 0.001, rot=(0, math.pi / 2, 0)) if False else None
        barre((sx * 0.19, 0, zp), (sx * 0.06, 0, zp), 0.011, AC, 20)
    cylindre(0.035, 0.035, (0, 0, zp), AL, 32, 0.002, rot=(0, math.pi / 2, 0))
    for k in range(6):
        ph = k / 6 * math.tau
        cylindre(0.004, 0.004, (0.07 * math.cos(ph), 0.07 * math.sin(ph), 0.0475), AC, 8, 0.0004)


# ─────────── onde gravitationnelle : masse d'épreuve suspendue ───────────

def onde():
    GL = VERRE()
    AL = ALU()
    AC = ACIER()
    NO = PEINT((0.05, 0.05, 0.055), 0.4, "noir")
    OR_ = mat("or_film", (1.0, 0.78, 0.34), 1.0, 0.18)
    r, e = 0.05, 0.03
    zc = 0.115
    top = 0.235
    # base et cadre
    boite((0.20, 0.16, 0.014), (0, 0, 0.007), NO, 0.002)
    for sx in (-1, 1):
        boite((0.014, 0.014, top - 0.014), (sx * 0.075, -0.06, (top + 0.014) / 2), AL, 0.002)
        boite((0.014, 0.014, top - 0.014), (sx * 0.075, 0.06, (top + 0.014) / 2), AL, 0.002)
        boite((0.014, 0.134, 0.014), (sx * 0.075, 0, top), AL, 0.002)
        boite((0.014, 0.134, 0.012), (sx * 0.075, 0, 0.06), AL, 0.002)
    boite((0.164, 0.014, 0.014), (0, -0.06, top), AL, 0.002)
    boite((0.164, 0.014, 0.014), (0, 0.06, top), AL, 0.002)
    boite((0.164, 0.014, 0.014), (0, 0.0, top), AL, 0.002)
    # plaque arrière avec port laser
    boite((0.164, 0.008, 0.20), (0, 0.067, 0.114), AL, 0.002)
    cylindre(0.026, 0.02, (0, 0.082, zc), AC, 36, 0.0015, rot=(math.pi / 2, 0, 0))
    cylindre(0.016, 0.022, (0, 0.082, zc), NO, 28, 0.001, rot=(math.pi / 2, 0, 0))
    cylindre(0.014, 0.003, (0, 0.092, zc), GL, 28, 0.0004, rot=(math.pi / 2, 0, 0))
    for i in range(6):
        a = i / 6 * math.tau
        cylindre(0.002, 0.004, (0.0215 * math.cos(a), 0.0925, zc + 0.0215 * math.sin(a)), AC, 8, 0.0002, rot=(math.pi / 2, 0, 0))
    # masse d'épreuve en silice fondue
    cylindre(r, e, (0, 0, zc), GL, 72, 0.0012, rot=(math.pi / 2, 0, 0))
    # bagues d'attache (ears) et fibres
    for sx in (-1, 1):
        boite((0.004, 0.004, 0.006), (sx * (r + 0.0012), 0.0, zc), GL, 0.0004)
    for y in (-0.0085, 0.0085):
        pts = [(-0.04, y, top - 0.006), (-0.056, y, zc + 0.04)]
        N = 12
        for i in range(N + 1):
            ang = math.pi - i / N * math.pi
            pts.append((r * 1.012 * math.cos(ang), y, zc - r * 1.012 * math.sin(ang)))
        pts += [(0.056, y, zc + 0.04), (0.04, y, top - 0.006)]
        tube(pts, 0.0009, AC)
    # pinces d'accrochage au cadre
    for y in (-0.0085, 0.0085):
        for sx in (-1, 1):
            cylindre(0.004, 0.006, (sx * 0.04, y, top - 0.003), AC, 12, 0.0005)
    for sx in (-1, 1):
        boite((0.004, 0.03, 0.007), (sx * 0.040, 0, top - 0.0095), AC, 0.0006)
    # contrôles de sécurité (butées)
    for sx in (-1, 1):
        barre((sx * 0.075, 0, zc), (sx * 0.062, 0, zc), 0.004, AC, 12)
        cylindre(0.006, 0.006, (sx * 0.0585, 0, zc), AL, 16, 0.0006, rot=(0, math.pi / 2, 0))
    # plaquette
    boite((0.04, 0.004, 0.01), (0, -0.06, 0.007), OR_, 0.0006)


# ─────────── hélicoptère martien ───────────

def helice():
    OR_ = mat("mli_or", (0.84, 0.62, 0.24), 0.8, 0.5)
    CA = PEINT((0.05, 0.05, 0.055), 0.45, "carbone")
    CEL = mat("cellule", (0.04, 0.07, 0.22), 0.7, 0.22)
    AL = ALU()
    GL = VERRE()
    zb = 0.12
    cb = 0.044
    av0 = _avant()
    # corps
    _froisse((cb, cb, cb), (0, 0, zb), OR_, cuts=5, amp=0.0014, seed=4)
    boite((0.018, 0.003, 0.012), (0, -cb / 2 - 0.0012, zb - 0.006), CA, 0.0006)
    cylindre(0.004, 0.003, (0.012, -cb / 2 - 0.0015, zb + 0.008), GL, 16, 0.0003, rot=(math.pi / 2, 0, 0))
    # mât
    barre((0, 0, zb + cb / 2), (0, 0, zb + 0.125), 0.0028, AL, 14)
    cylindre(0.007, 0.006, (0, 0, zb + cb / 2 + 0.003), AL, 20, 0.0006)
    # rotors coaxiaux contrarotatifs
    for k, (zr, pit) in enumerate(((zb + 0.065, math.radians(9)), (zb + 0.087, math.radians(-9)))):
        cylindre(0.0065, 0.008, (0, 0, zr), AL, 20, 0.0008)
        for sg in (-1, 1):
            a0 = k * math.radians(90)
            L = 0.13
            xm = sg * (0.0065 + L / 2)
            c, s = math.cos(a0), math.sin(a0)
            boite((L, 0.016, 0.0016), (xm * c, xm * s, zr), CA, 0.0004, (pit * sg * (1 if k else -1) * 0, 0, a0))
        # pales : vrillage léger par inclinaison
    # panneau solaire en tête
    zt = zb + 0.125
    boite((0.14, 0.05, 0.004), (0, 0, zt + 0.006), CEL, 0.0006)
    boite((0.144, 0.054, 0.002), (0, 0, zt + 0.003), AL, 0.0004)
    for c in range(1, 7):
        boite((0.0006, 0.048, 0.0012), (-0.07 + 0.14 * c / 7, 0, zt + 0.0083), AL, 0.0001)
    for r in range(1, 3):
        boite((0.138, 0.0006, 0.0012), (0, -0.025 + 0.05 * r / 3, zt + 0.0083), AL, 0.0001)
    barre((0, 0, zt - 0.003), (0, 0, zt + 0.004), 0.004, AL, 12)
    # jambes
    for sx in (-1, 1):
        for sy in (-1, 1):
            hx, hy, hz = sx * cb * 0.38, sy * cb * 0.38, zb - cb / 2 + 0.002
            fx, fy = sx * 0.095, sy * 0.095
            barre((hx, hy, hz), (fx, fy, 0.005), 0.0017, CA, 8)
            cylindre(0.0055, 0.0025, (fx, fy, 0.0013), AL, 16, 0.0004)
    nv = _depuis(av0)
    _placer(nv, (0, 0, 0), (0, 0, math.radians(20)))


# ─────────── orrery ───────────

def soleil():
    LA = LAITON()
    BO = _bois()
    SO = LUMIERE((1.0, 0.72, 0.28), 2.5)
    p1 = mat("p_beige", (0.72, 0.62, 0.45), 0.0, 0.55)
    p2 = mat("p_bleu", (0.25, 0.45, 0.8), 0.0, 0.4)
    p3 = mat("p_rouge", (0.74, 0.32, 0.2), 0.0, 0.55)
    # base en bois
    _rev([(0, 0), (0.185, 0), (0.19, 0.004), (0.19, 0.016), (0.18, 0.024), (0.15, 0.028), (0.0, 0.028)], BO, 72)
    tore(0.186, 0.002, (0, 0, 0.012), LA, n=72)
    for k in range(4):
        a = k / 4 * math.tau + math.pi / 4
        cylindre(0.012, 0.004, (0.15 * math.cos(a), 0.15 * math.sin(a), 0.03), LA, 24, 0.0008)
    # boîtier d'engrenages
    cylindre(0.065, 0.032, (0, 0, 0.044), LA, 56, 0.002)
    cylindre(0.052, 0.012, (0, 0, 0.066), LA, 56, 0.0015)
    for i in range(32):
        a = i / 32 * math.tau
        boite((0.006, 0.0045, 0.006), (0.0685 * math.cos(a), 0.0685 * math.sin(a), 0.044), LA, 0.0006, (0, 0, a))
    for i in range(24):
        a = i / 24 * math.tau
        cylindre(0.0025, 0.002, (0.058 * math.cos(a), 0.058 * math.sin(a), 0.0605), LA, 8, 0.0003)
    # colonne centrale
    barre((0, 0, 0.07), (0, 0, 0.145), 0.008, LA, 20)
    sphere(0.034, (0, 0, 0.18), SO, 56)
    cylindre(0.012, 0.01, (0, 0, 0.141), LA, 24, 0.001)
    # bras et planètes
    cfg = [(0.088, 0.085, 0.0095, p1, 20), (0.118, 0.1, 0.0125, p2, 110), (0.148, 0.115, 0.0105, p3, 200), (0.172, 0.13, 0.019, p1, 290)]
    for rr, zz, rp, mp, ang in cfg:
        a = math.radians(ang)
        c, s = math.cos(a), math.sin(a)
        cylindre(0.014, 0.006, (0, 0, zz), LA, 28, 0.0008)
        barre((0, 0, zz), (c * (rr - rp - 0.002), s * (rr - rp - 0.002), zz), 0.0028, LA, 12)
        barre((c * (rr - rp - 0.004), s * (rr - rp - 0.004), zz - 0.008), (c * (rr - rp - 0.004), s * (rr - rp - 0.004), zz + 0.0), 0.0028, LA, 10)
        # cuvette puis planète posée sur le bras
        cylindre(rp * 0.55, 0.003, (c * rr, s * rr, zz - 0.0), LA, 16, 0.0004)
        sphere(rp, (c * rr, s * rr, zz + rp * 0.8), mp, 40)
        barre((c * rr, s * rr, zz), (c * rr, s * rr, zz - 0.02), 0.002, LA, 8)
    # anneaux d'orbite fins
    for rr, zz, *_ in cfg:
        tore(rr, 0.0012, (0, 0, 0.03), LA, n=64)


OBJETS = {
    "fusee": fusee,
    "satellite": satellite,
    "planete": planete,
    "lune": lune,
    "telescope": telescope,
    "rover": rover,
    "comete": comete,
    "trou-noir": trou_noir,
    "onde": onde,
    "helice": helice,
    "soleil": soleil,
}

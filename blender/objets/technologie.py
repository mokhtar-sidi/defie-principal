"""Famille technologie : objets réels modélisés en Blender (voir kit.py)."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

from kit import *  # noqa: F401,F403
import kit

PI = math.pi
cylinder = cylindre


# ─────────── aides privées ───────────

def _avant():
    return set(bpy.context.scene.objects)


def _nouveaux(av):
    return [o for o in bpy.context.scene.objects if o not in av and o.type == "MESH"]


def _xf(objs, M):
    for o in objs:
        o.matrix_basis = M @ o.matrix_basis


def _rot_autour(objs, deg, pivot, axe="X"):
    p = Vector(pivot)
    _xf(objs, Matrix.Translation(p) @ Matrix.Rotation(math.radians(deg), 4, axe) @ Matrix.Translation(-p))


def rrect(w, h, r, n=5):
    r = min(r, w / 2 * 0.999, h / 2 * 0.999)
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def anneau(ext, interieur, ep, m=None, pos=(0, 0, 0), rot=(0, 0, 0), chanfrein=0.0007):
    """Plaque percée : contour extérieur et intérieur (même nombre de points), extrudée de ep selon Z."""
    me = bpy.data.meshes.new("anneau")
    bm = bmesh.new()
    vo = [bm.verts.new((x, y, -ep / 2)) for x, y in ext]
    vi = [bm.verts.new((x, y, -ep / 2)) for x, y in interieur]
    eo = [bm.edges.new((vo[i], vo[(i + 1) % len(vo)])) for i in range(len(vo))]
    ei = [bm.edges.new((vi[i], vi[(i + 1) % len(vi)])) for i in range(len(vi))]
    res = bmesh.ops.bridge_loops(bm, edges=eo + ei)
    e = bmesh.ops.extrude_face_region(bm, geom=res["faces"])
    for v in [g for g in e["geom"] if isinstance(g, bmesh.types.BMVert)]:
        v.co.z += ep
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("anneau", me)
    bpy.context.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = rot
    return kit._finir(o, m, chanfrein)


def _courbe(points, r, m=None, res=4, bres=2, profil=None, torsion=0.0):
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions = "3D"
    c.resolution_u = res
    prof_o = None
    if profil:
        pc = bpy.data.curves.new("profil", "CURVE")
        pc.dimensions = "2D"
        sp = pc.splines.new("POLY")
        sp.points.add(len(profil) - 1)
        for p, (x, y) in zip(sp.points, profil):
            p.co = (x, y, 0, 1)
        sp.use_cyclic_u = True
        prof_o = bpy.data.objects.new("profil", pc)
        bpy.context.collection.objects.link(prof_o)
        c.bevel_mode = "OBJECT"
        c.bevel_object = prof_o
        c.use_fill_caps = True
    else:
        c.bevel_depth = r
        c.bevel_resolution = bres
        c.use_fill_caps = True
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for i, (bp, p) in enumerate(zip(s.bezier_points, points)):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
        bp.tilt = i * torsion
    o = bpy.data.objects.new("tube", c)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.active_object
    o.select_set(False)
    if prof_o is not None:
        bpy.data.objects.remove(prof_o)
    return kit._finir(o, m, 0)


def _barre(p0, p1, sec, m, chanfrein=0.001):
    """Barre rectangulaire (sec = (largeur x, épaisseur)) entre deux points."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return boite((sec[0], sec[1], d.length), (a + b) / 2, m, chanfrein, rot=q.to_euler())


def _cale(x, larg, y0, y1, zbas, zh0, zh1, m, chanfrein=0.0008):
    """Coin de support (profil dans le plan YZ, épaisseur larg selon X)."""
    return extrusion([(y0, zbas), (y1, zbas), (y1, zh1), (y0, zh0)], larg, m, pos=(x, 0, 0), rot=(PI / 2, 0, PI / 2), chanfrein=chanfrein)


def _vis(pos, r, m, axe="y", h=0.0012):
    rot = {"y": (PI / 2, 0, 0), "z": (0, 0, 0), "x": (0, PI / 2, 0)}[axe]
    return cylinder(r, h, pos, m, n=16, chanfrein=r * 0.15, rot=rot)


# ─────────── appareils plats (téléphone, tablette) ───────────

def _appareil(w, h, ep, r, bord, alu, dos, dalle, vit=None):
    """Appareil debout dans le plan XZ, centré à l'origine, écran vers -Y."""
    extrusion(rrect(w, h, r), ep, alu, rot=(PI / 2, 0, 0), chanfrein=0.0007)
    # vitre avant noire (déborde légèrement), puis dalle
    extrusion(rrect(w - 0.0010, h - 0.0010, r - 0.0005), 0.0006, ECRAN(), pos=(0, -ep / 2 + 0.0001, 0), rot=(PI / 2, 0, 0), chanfrein=0.0001)
    extrusion(rrect(w - 2 * bord, h - 2 * bord, max(r - bord * 0.7, 0.002)), 0.00025, dalle, pos=(0, -ep / 2 - 0.0002, 0), rot=(PI / 2, 0, 0), chanfrein=0.00005)
    # dos
    extrusion(rrect(w - 0.0010, h - 0.0010, r - 0.0005), 0.0006, dos, pos=(0, ep / 2 - 0.0001, 0), rot=(PI / 2, 0, 0), chanfrein=0.0001)


# ─────────── 1. téléphone ───────────

def telephone():
    w, h, ep, r = 0.0715, 0.147, 0.0078, 0.0105
    alu = ALU()
    dalle = mat("dalle", (0.035, 0.045, 0.08), 0.0, 0.05, vernis=1.0)
    dos = mat("dos-tel", (0.3, 0.33, 0.38), 0.0, 0.25, vernis=0.5)
    stand = PLASTIQUE((0.16, 0.16, 0.17), 0.5, "stand-tel")
    z0 = 0.013
    av = _avant()
    _appareil(w, h, ep, r, 0.0028, alu, dos, dalle)
    # îlot de caméra frontale
    boite((0.0185, 0.0006, 0.0052), (0, -ep / 2 - 0.0004, h / 2 - 0.0085), ECRAN(), 0.0, )
    cylinder(0.0016, 0.0004, (0.0042, -ep / 2 - 0.0008, h / 2 - 0.0085), mat("lentille", (0.01, 0.01, 0.02), 0, 0.05), n=16, chanfrein=0, rot=(PI / 2, 0, 0))
    # bloc caméra arrière
    bx, bz = -w / 2 + 0.0205, h / 2 - 0.0205
    extrusion(rrect(0.0335, 0.0335, 0.0085), 0.0016, alu, pos=(bx, ep / 2 + 0.0007, bz), rot=(PI / 2, 0, 0), chanfrein=0.0004)
    for dx, dz in ((-0.0075, 0.0075), (0.0075, -0.0075)):
        px, pz = bx + dx, bz + dz
        cylinder(0.0074, 0.0016, (px, ep / 2 + 0.0023, pz), alu, n=40, chanfrein=0.0004, rot=(PI / 2, 0, 0))
        cylinder(0.0056, 0.0006, (px, ep / 2 + 0.0030, pz), ECRAN(), n=32, chanfrein=0.0001, rot=(PI / 2, 0, 0))
        cylinder(0.0034, 0.0006, (px, ep / 2 + 0.0034, pz), VERRE(nom="verre"), n=24, chanfrein=0.0001, rot=(PI / 2, 0, 0))
    cylinder(0.0021, 0.0006, (bx + 0.0085, ep / 2 + 0.0023, bz - 0.0105), VERRE(), n=20, chanfrein=0.0001, rot=(PI / 2, 0, 0))
    cylinder(0.0017, 0.0005, (bx - 0.0085, ep / 2 + 0.0023, bz - 0.0105), mat("flash", (0.95, 0.9, 0.7), 0, 0.3), n=16, chanfrein=0.0001, rot=(PI / 2, 0, 0))
    # boutons latéraux
    boite((0.0016, 0.0026, 0.0185), (w / 2 + 0.0002, 0.0, 0.025), alu, 0.0004)
    boite((0.0016, 0.0026, 0.0085), (-w / 2 - 0.0002, 0.0, 0.039), alu, 0.0004)
    boite((0.0016, 0.0026, 0.0125), (-w / 2 - 0.0002, 0.0, 0.019), alu, 0.0004)
    boite((0.0016, 0.0026, 0.0125), (-w / 2 - 0.0002, 0.0, 0.002), alu, 0.0004)
    # USB-C et haut-parleurs en bas
    anneau(rrect(0.0097, 0.0037, 0.0018, 4), rrect(0.0085, 0.0025, 0.0012, 4), 0.0018, alu, pos=(0, 0, -h / 2), chanfrein=0.0001)
    boite((0.0086, 0.0026, 0.0014), (0, 0, -h / 2 + 0.0002), ECRAN(), 0.0)
    for sx in (-1, 1):
        for i in range(5):
            cylinder(0.00055, 0.0014, (sx * (0.0115 + i * 0.0021), 0, -h / 2), ECRAN(), n=10, chanfrein=0)
    # petit appui arrière
    _barre((0, ep / 2 + 0.003, -h / 2 + 0.004), (0, ep / 2 + 0.003, -h / 2 + 0.1), (0.05, 0.005), stand, 0.0015)
    objs = _nouveaux(av)
    _xf(objs, Matrix.Translation((0, 0, z0 + h / 2)))
    _rot_autour(objs, -14, (0, 0, z0), "X")
    # support
    boite((0.1, 0.082, 0.009), (0, 0.022, 0.0045), stand, 0.0025)
    boite((0.08, 0.0035, 0.0075), (0, -0.0075, 0.0125), stand, 0.0012)
    boite((0.035, 0.009, 0.0035), (0, 0.044, 0.0105), stand, 0.001)


# ─────────── 2. puce (CPU) ───────────

def puce():
    substrat = mat("substrat", (0.07, 0.19, 0.12), 0.0, 0.45, vernis=0.3)
    alu = ALU()
    cap = mat("ceramique", (0.62, 0.48, 0.33), 0.0, 0.5)
    silicium = mat("silicium", (0.2, 0.25, 0.4), 0.9, 0.16)
    stand = CAOUTCHOUC()
    or_ = OR()
    av = _avant()
    S = 0.045
    boite((S, S, 0.0012), (0, 0, 0), substrat, 0.0003)
    # liseré de masque de soudure plus clair sur les bords
    anneau(rrect(S - 0.0006, S - 0.0006, 0.0006, 1), rrect(S - 0.0036, S - 0.0036, 0.0006, 1), 0.0001, mat("masque", (0.1, 0.27, 0.17), 0, 0.35), pos=(0, 0, 0.0006), chanfrein=0)
    # couvercle métallique : embase, corps, plateau
    boite((0.0345, 0.0345, 0.0009), (0, 0, 0.0016), alu, 0.0003)
    boite((0.0305, 0.0305, 0.0024), (0, 0, 0.0033), alu, 0.0008)
    boite((0.0235, 0.0235, 0.0004), (0, 0, 0.0047), alu, 0.0003)
    boite((0.008, 0.0006, 0.0002), (0.0, 0.0, 0.0050), mat("gravure", (0.5, 0.5, 0.5), 1.0, 0.55), 0.0)
    # coin doré repère
    extrusion([(0, 0), (0.004, 0), (0, 0.004)], 0.0002, or_, pos=(-S / 2 + 0.0013, -S / 2 + 0.0013, 0.0007), chanfrein=0)
    # condensateurs CMS sur les bords
    rnd = random.Random(7)
    for side in range(4):
        for i in range(5):
            if rnd.random() < 0.3:
                continue
            u = -0.0145 + i * 0.0072
            if side % 2 == 0:
                pos, dx, dy = (u, (-1 if side == 0 else 1) * 0.0201), 0.0016, 0.0008
            else:
                pos, dx, dy = ((-1 if side == 1 else 1) * 0.0201, u), 0.0008, 0.0016
            boite((dx * 0.7, dy * 0.7, 0.0008), (*pos, 0.001), cap, 0.0001)
            for s in (-1, 1):
                ex = (s * dx * 0.42, 0) if dx > dy else (0, s * dy * 0.42)
                boite((dx * 0.3 if dx > dy else dx, dy if dx > dy else dy * 0.3, 0.0009), (pos[0] + ex[0], pos[1] + ex[1], 0.00105), or_, 0.0)
    # plots dorés dessous
    for i in range(8):
        for j in range(8):
            if 2 <= i <= 5 and 2 <= j <= 5:
                continue
            boite((0.0018, 0.0018, 0.0004), (-0.0168 + i * 0.0048, -0.0168 + j * 0.0048, -0.0008), or_, 0.0)
    objs = _nouveaux(av)
    zc = 0.028
    ang = 55
    _xf(objs, Matrix.Translation((-0.026, 0, zc)) @ Matrix.Rotation(math.radians(ang), 4, "X"))
    # cale sous la puce : deux rails
    t = math.tan(math.radians(ang))
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    off = 0.0011
    py, pz = -off * (-sa), zc - off * ca  # point du plan d'appui (normale = (-sa, ca) en (y,z))
    py, pz = off * sa * -1 * -1, zc - off * ca
    py = off * sa
    yf, yb = -0.0215, 0.0165
    for x in (-0.026 - 0.0165, -0.026 + 0.0165):
        _cale(x, 0.0045, yf, yb, 0.0032, pz + (yf - py) * t, pz + (yb - py) * t, stand, 0.0006)
    boite((0.112, 0.062, 0.0032), (0.004, 0.002, 0.0016), stand, 0.001)
    # fragment de puce nue (silicium) sur un bloc
    boite((0.026, 0.02, 0.0045), (0.037, -0.002, 0.0054), stand, 0.0007)
    av = _avant()
    pts = [(-0.0075, -0.005), (0.0004, -0.0072), (0.0072, -0.0055), (0.0078, 0.0015), (0.0035, 0.0072), (-0.0035, 0.0058), (-0.0072, 0.0032)]
    extrusion(pts, 0.0007, silicium, chanfrein=0.00015)
    for k in range(7):  # pistes fines en relief
        x = -0.0056 + k * 0.0019
        boite((0.00028, 0.0095, 0.0002), (x, -0.0003, 0.00045), or_, 0.0)
    for k in range(5):
        y = -0.0035 + k * 0.0022
        boite((0.011, 0.00028, 0.0002), (0.0002, y, 0.00045), or_, 0.0)
    boite((0.004, 0.004, 0.0003), (0.001, 0.0005, 0.0006), mat("coeur", (0.12, 0.15, 0.25), 0.9, 0.1), 0.0)
    objs = _nouveaux(av)
    _rot_autour(objs, 18, (0, 0, 0), "X")
    _rot_autour(objs, 20, (0, 0, 0), "Z")
    _xf(objs, Matrix.Translation((0.037, -0.002, 0.0077 + 0.0016)))


# ─────────── 3. nuage (disque dur ouvert) ───────────

def nuage():
    alu, chrome, acier, noir, or_ = ALU(), CHROME(), ACIER(), CAOUTCHOUC(), OR()
    pcb = mat("pcb-dd", (0.06, 0.22, 0.14), 0.0, 0.4, vernis=0.3)
    L, W, Hh = 0.147, 0.1016, 0.026
    av = _avant()
    cx, cy = -0.0205, 0.0
    # fonderie : fond + parois
    boite((L, W, 0.003), (0, 0, 0.0015), alu, 0.0008)
    for sy in (-1, 1):
        boite((L, 0.0033, Hh), (0, sy * (W / 2 - 0.00165), Hh / 2), alu, 0.0009)
    for sx in (-1, 1):
        boite((0.0033, W, Hh), (sx * (L / 2 - 0.00165), 0, Hh / 2), alu, 0.0009)
    # bossage du moteur
    cylinder(0.021, 0.0025, (cx, cy, 0.00425), alu, n=48, chanfrein=0.0006)
    # plateaux miroir et entretoise
    for z in (0.0072, 0.0148):
        prof = [(0.0125, z), (0.0467, z), (0.0467, z + 0.0006), (0.0125, z + 0.0006), (0.0125, z)]
        revolution(prof, chrome, n=96, pos=(cx, cy, 0))
    cylinder(0.0125, 0.0068, (cx, cy, 0.0113), acier, n=32, chanfrein=0.0002)
    cylinder(0.0165, 0.0018, (cx, cy, 0.0172), acier, n=40, chanfrein=0.0005)
    cylinder(0.0062, 0.0014, (cx, cy, 0.0188), acier, n=24, chanfrein=0.0004)
    for k in range(6):
        a = k / 6 * math.tau
        _vis((cx + 0.0128 * math.cos(a), cy + 0.0128 * math.sin(a), 0.0183), 0.0012, chrome, "z", 0.0009)
    # actionneur
    P = Vector((0.05, 0.033))
    tip = Vector((cx + 0.0235, 0.0))
    d = (tip - P).normalized()
    ang = math.atan2(d.y, d.x)
    cylinder(0.0055, 0.0185, (P.x, P.y, 0.01), acier, n=24, chanfrein=0.0004)
    cylinder(0.0035, 0.0006, (P.x, P.y, 0.0201), alu, n=16, chanfrein=0.0001)
    arm = [(-0.012, -0.0062), (0.0, -0.0068), (0.034, -0.0030), (0.0545, -0.0010), (0.0545, 0.0010), (0.034, 0.0030), (0.0, 0.0068), (-0.012, 0.0062)]
    extrusion(arm, 0.0013, alu, pos=(P.x, P.y, 0.0183), rot=(0, 0, ang), chanfrein=0.0003)
    extrusion(arm, 0.0013, alu, pos=(P.x, P.y, 0.0112), rot=(0, 0, ang), chanfrein=0.0003)
    for dz in (0.0183, 0.0112):  # suspension et tête de lecture
        c = (P.x + d.x * 0.0545, P.y + d.y * 0.0545, dz - 0.0006)
        boite((0.0016, 0.0014, 0.0006), c, acier, 0.0001, rot=(0, 0, ang))
    bobine = [(-0.008, -0.0062), (-0.034, -0.0165), (-0.042, 0.0), (-0.034, 0.0165), (-0.008, 0.0062)]
    extrusion(bobine, 0.0016, or_, pos=(P.x, P.y, 0.0147), rot=(0, 0, ang), chanfrein=0.0003)
    # aimants au-dessus et au-dessous de la bobine
    bob_c = Vector((P.x + d.x * -0.026, P.y + d.y * -0.026))
    aimant = [(-0.015, -0.017), (0.015, -0.0105), (0.015, 0.0105), (-0.015, 0.017)]
    extrusion(aimant, 0.0014, acier, pos=(bob_c.x, bob_c.y, 0.0215), rot=(0, 0, ang), chanfrein=0.0003)
    extrusion(aimant, 0.0020, noir, pos=(bob_c.x, bob_c.y, 0.0197), rot=(0, 0, ang), chanfrein=0.0003)
    # nappe souple vers le connecteur
    _courbe([(P.x + 0.004, P.y + 0.004, 0.0044), (0.062, 0.02, 0.0044), (0.067, 0.0, 0.0044)], 0.0006, or_, res=4, bres=1)
    # vis de fixation du capot
    for sx in (-1, 1):
        for sy in (-1, 1):
            _vis((sx * (L / 2 - 0.0042), sy * (W / 2 - 0.0042), Hh + 0.0003), 0.0021, acier, "z", 0.0008)
    for x in (-0.0, 0.05):
        _vis((x, -(W / 2 - 0.00165), Hh + 0.0002), 0.0014, acier, "z", 0.0008)
    # carte électronique et connecteurs SATA
    boite((L - 0.004, 0.0985, 0.0016), (0.001, 0, -0.0008), pcb, 0.0003)
    boite((0.0075, 0.0225, 0.0058), (L / 2 + 0.0004, 0.028, 0.0029), noir, 0.0004)
    boite((0.0075, 0.0355, 0.0058), (L / 2 + 0.0004, -0.0115, 0.0029), noir, 0.0004)
    for i in range(7):
        boite((0.0003, 0.0004, 0.0035), (L / 2 + 0.0043, 0.0182 + i * 0.0027 - 0.0, 0.0029), or_, 0.0)
    for i in range(15):
        boite((0.0003, 0.0004, 0.0035), (L / 2 + 0.0043, -0.027 + i * 0.0023, 0.0029), or_, 0.0)
    objs = _nouveaux(av)
    th = 14
    pivot = (0, -W / 2, -0.0016)
    _rot_autour(objs, th, pivot, "X")
    t = math.tan(math.radians(th))
    yb = -W / 2 * math.cos(math.radians(th))
    ya, yc = 0.02, 0.058
    _cale(0, 0.12, ya, yc, -0.0016, -0.0016 + (ya - pivot[1] * math.cos(math.radians(th)) - (-W / 2 + W / 2 * 0)) * 0 + (ya - yb) * t, -0.0016 + (yc - yb) * t, noir, 0.001)
    boite((0.16, 0.02, 0.003), (0, -0.0508 * math.cos(math.radians(th)) + 0.0, -0.0016 + 0.0015), noir, 0.001)


# ─────────── 4. pièce ───────────

def _circuit(R, z, m, graine=1):
    """Motif de circuit abstrait en relief (traces, plots, puce centrale), axe Z, à l'altitude z."""
    h = 0.00032
    tore(0.0052, 0.00028, (0, 0, z + h / 2), m, n=24)
    boite((0.0052, 0.0052, h), (0, 0, z + h / 2), m, 0.00008)
    boite((0.0034, 0.0034, h), (0, 0, z + h * 1.4), m, 0.00005)
    for k in range(16):
        a = k / 16 * math.tau
        ca, sa = math.cos(a), math.sin(a)
        r0, r1 = 0.0058, 0.0100 + (k % 3) * 0.0006
        boite((r1 - r0, 0.00060, h), ((r0 + r1) / 2 * ca, (r0 + r1) / 2 * sa, z + h / 2), m, 0.0, rot=(0, 0, a))
        s = 1 if k % 2 == 0 else -1
        a2 = a + s * math.radians(40)
        L2 = 0.0032
        p2 = (r1 * ca + L2 / 2 * math.cos(a2), r1 * sa + L2 / 2 * math.sin(a2))
        boite((L2, 0.00060, h), (p2[0], p2[1], z + h / 2), m, 0.0, rot=(0, 0, a2))
        pe = (r1 * ca + L2 * math.cos(a2), r1 * sa + L2 * math.sin(a2))
        cylinder(0.00095, h, (pe[0], pe[1], z + h / 2), m, n=8, chanfrein=0)


def _monnaie(R, t, m, rim=0.0017):
    p = [(0, 0.0005), (R - rim - 0.0003, 0.0005), (R - rim, 0), (R - 0.0003, 0), (R, 0.0004), (R, t - 0.0004), (R - 0.0003, t), (R - rim, t), (R - rim - 0.0003, t - 0.0005), (0, t - 0.0005)]
    return revolution(p, m, n=48)


def piece():
    or_, alu, cu, noir = OR(), ALU(), CUIVRE(), CAOUTCHOUC()
    rnd = random.Random(3)
    R, t = 0.0155, 0.0028
    metals = [or_, alu, cu, or_, alu, or_, or_]
    sx = -0.027
    av = _avant()
    for i, m in enumerate(metals):
        o = _monnaie(R, t, m)
        o.location = (sx + rnd.uniform(-0.0007, 0.0007), rnd.uniform(-0.0007, 0.0007), i * (t + 0.00008))
        o.rotation_euler = (0, 0, rnd.uniform(0, 6.28))
    ztop = (len(metals) - 1) * (t + 0.00008) + t
    a2 = _avant()
    _circuit(R, 0, or_)
    pat = _nouveaux(a2)
    _xf(pat, Matrix.Translation((sx, 0, ztop - 0.00003 - 0.0005 + 0.0005)))
    # pièce sur la tranche dans son support
    Rb = 0.0175
    a3 = _avant()
    _monnaie(Rb, t, or_)
    _circuit(Rb, t - 0.0005, or_)
    objs = _nouveaux(a3)
    xs = 0.0225
    zc = 0.0045 + 0.0105
    _xf(objs, Matrix.Translation((xs, 0, zc + 0.002)) @ Matrix.Rotation(PI / 2, 4, "X") @ Matrix.Translation((0, 0, -t / 2)))
    _rot_autour(objs, 6, (xs, 0, zc), "X")
    # support
    boite((0.064, 0.03, 0.004), (xs, 0, 0.002), noir, 0.001)
    for sgn in (-1, 1):
        boite((0.054, 0.0065, 0.009), (xs, sgn * (t / 2 + 0.0004 + 0.00325 - 0.0004), 0.0085), noir, 0.0012)
    boite((0.08, 0.04, 0.002), (-0.01, 0, -0.0), noir, 0.0007)


# ─────────── 5. tablette ───────────

def tablette():
    alu = ALU()
    dalle = mat("dalle-tab", (0.03, 0.04, 0.07), 0.0, 0.05, vernis=1.0)
    stand = PLASTIQUE((0.14, 0.15, 0.17), 0.8, "etui-tab")
    w, h, ep, r = 0.178, 0.247, 0.0062, 0.012
    z0 = 0.018
    th = 17
    av = _avant()
    _appareil(w, h, ep, r, 0.0085, alu, alu, dalle)
    cylinder(0.0018, 0.0004, (0, -ep / 2 - 0.0007, h / 2 - 0.0043), VERRE(), n=16, chanfrein=0, rot=(PI / 2, 0, 0))
    cylinder(0.0006, 0.0003, (0.006, -ep / 2 - 0.0007, h / 2 - 0.0043), LUMIERE((0.3, 1.0, 0.4), 2.0), n=8, chanfrein=0, rot=(PI / 2, 0, 0))
    bx, bz = -w / 2 + 0.017, h / 2 - 0.017
    cylinder(0.0085, 0.0012, (bx, ep / 2 + 0.0006, bz), alu, n=40, chanfrein=0.0003, rot=(PI / 2, 0, 0))
    cylinder(0.0052, 0.0008, (bx, ep / 2 + 0.0014, bz), ECRAN(), n=28, chanfrein=0.0002, rot=(PI / 2, 0, 0))
    cylinder(0.0030, 0.0006, (bx, ep / 2 + 0.0019, bz), VERRE(), n=20, chanfrein=0.0001, rot=(PI / 2, 0, 0))
    boite((0.022, 0.0034, 0.0016), (0.04, 0, h / 2 + 0.0002), alu, 0.0004)
    boite((0.0014, 0.0034, 0.016), (w / 2 + 0.0002, 0, 0.06), alu, 0.0004)
    boite((0.0014, 0.0034, 0.016), (w / 2 + 0.0002, 0, 0.04), alu, 0.0004)
    anneau(rrect(0.0097, 0.0037, 0.0018, 4), rrect(0.0085, 0.0025, 0.0012, 4), 0.0018, alu, pos=(0, 0, -h / 2), chanfrein=0.0001)
    boite((0.0086, 0.0026, 0.0014), (0, 0, -h / 2 + 0.0002), ECRAN(), 0.0)
    for sx in (-1, 1):
        for i in range(4):
            boite((0.0045, 0.0009, 0.0014), (sx * (0.02 + i * 0.0068), 0, -h / 2), ECRAN(), 0.0)
    # étui pliant : panneau arrière
    extrusion(rrect(w + 0.004, h + 0.004, r + 0.002), 0.0030, stand, pos=(0, ep / 2 + 0.0017, 0), rot=(PI / 2, 0, 0), chanfrein=0.0007)
    for k in (-0.045, 0.02):  # plis de l'étui
        boite((w + 0.004, 0.0006, 0.0014), (0, ep / 2 + 0.0035, k), stand, 0.0003)
    objs = _nouveaux(av)
    _xf(objs, Matrix.Translation((0, 0, z0 + h / 2)))
    _rot_autour(objs, -th, (0, 0, z0), "X")
    c, s = math.cos(math.radians(th)), math.sin(math.radians(th))
    # béquille pliante : deux segments articulés
    hinge0 = Vector((0, ep / 2 + 0.0035 + 0.13 * s, z0 + 0.13 * c))
    sol = Vector((0, 0.135, 0.0105))
    mid = (hinge0 + sol) / 2 + Vector((0, 0.012, 0.0))
    _barre(hinge0, mid, (w * 0.8, 0.0045), stand, 0.0012)
    _barre(mid, sol, (w * 0.8, 0.0045), stand, 0.0012)
    cylinder(0.003, w * 0.8, (0, mid.y, mid.z), alu, n=16, chanfrein=0.0003, rot=(0, PI / 2, 0))
    cylinder(0.0028, w * 0.8, (0, hinge0.y, hinge0.z), alu, n=16, chanfrein=0.0003, rot=(0, PI / 2, 0))
    boite((0.2, 0.16, 0.0075), (0, 0.06, 0.00375), stand, 0.0022)
    boite((0.19, 0.0045, 0.0075), (0, -0.0075, 0.0105), stand, 0.0015)


# ─────────── 6. lunettes AR ───────────

def lunettes():
    acetate = PEINT((0.045, 0.045, 0.05), 0.3, "acetate")
    teinte = VERRE((0.75, 0.88, 0.92), "verre-teinte")
    ecran, alu = ECRAN(), ALU()
    led = LUMIERE((0.4, 1.0, 0.6), 3.0)
    av = _avant()
    cxl = 0.0365
    ow, oh, bd = 0.0575, 0.0445, 0.0065
    for sx in (-1, 1):
        anneau(rrect(ow, oh, 0.016, 6), rrect(ow - 2 * bd, oh - 2 * bd, 0.010, 6), 0.0105, acetate, pos=(sx * cxl, 0, 0), rot=(PI / 2, 0, 0), chanfrein=0.0012)
        extrusion(rrect(ow - 2 * bd + 0.004, oh - 2 * bd + 0.004, 0.011, 6), 0.0014, teinte, pos=(sx * cxl, 0.0008, 0), rot=(PI / 2, 0, 0), chanfrein=0.0002)
        # module projecteur (guide d'onde) dans le coin externe haut
        boite((0.0095, 0.0045, 0.0065), (sx * (cxl + ow / 2 - bd - 0.0045), -0.0018, oh / 2 - bd - 0.0035), ecran, 0.0009)
        # embout et charnière
        boite((0.0125, 0.026, 0.0195), (sx * 0.0705, 0.0105, 0.0065), acetate, 0.0025)
        boite((0.0026, 0.0035, 0.0165), (sx * 0.0655, 0.0245, 0.0065), alu, 0.0006)
        # branche avec électronique
        arm = [(0.0, 0.0125), (0.05, 0.0120), (0.098, 0.0100), (0.128, 0.0065), (0.152, -0.0020), (0.1545, -0.0150), (0.145, -0.0180), (0.132, -0.0090), (0.100, -0.0060), (0.05, -0.0055), (0.0, -0.0075)]
        extrusion(arm, 0.0095, acetate, pos=(sx * 0.0705, 0.0, 0.0), rot=(PI / 2, 0, PI / 2), chanfrein=0.0012)
        # boîtier électronique en relief sur la branche
        boite((0.0014, 0.060, 0.0100), (sx * (0.0705 + 0.00475 + 0.0003), 0.062, 0.0056), mat("elec", (0.11, 0.12, 0.14), 0.0, 0.2, vernis=0.4), 0.0006)
        boite((0.0010, 0.014, 0.0022), (sx * (0.0705 + 0.00475 + 0.0010), 0.044, 0.0056), alu, 0.0003)
        cylinder(0.00055, 0.0006, (sx * (0.0705 + 0.00475 + 0.0009), 0.083, 0.0056), led, n=8, chanfrein=0, rot=(0, PI / 2, 0))
        # plaquettes nasales
        boite((0.0016, 0.0035, 0.0105), (sx * 0.0095, 0.0050, -0.0120), mat("silicone", (0.88, 0.88, 0.86), 0, 0.5), 0.0006, rot=(0, 0, sx * 0.3))
    boite((0.0165, 0.0105, 0.0085), (0, 0, 0.0075), acetate, 0.0020)
    boite((0.133, 0.0105, 0.0105), (0, 0, oh / 2 - 0.0005), acetate, 0.0035)
    # caméra frontale
    cylinder(0.0030, 0.0012, (0, -0.0060, 0.0145), alu, n=24, chanfrein=0.0003, rot=(PI / 2, 0, 0))
    cylinder(0.0021, 0.0006, (0, -0.0066, 0.0145), ecran, n=20, chanfrein=0.0001, rot=(PI / 2, 0, 0))
    cylinder(0.00075, 0.0006, (0.0075, -0.0060, 0.0145), led, n=10, chanfrein=0, rot=(PI / 2, 0, 0))
    # tige d'appui sous le pont
    boite((0.0075, 0.0230, 0.0040), (0, 0.0115 + 0.0, 0.0008), alu, 0.001)
    z0 = 0.100
    zb = 0.009
    cylinder(0.0055, z0 - 0.0035 - zb, (0, 0.0235, -(z0 - zb) / 2 + (z0 - 0.0035 - zb) / 2 * 0 - 0.0035 / 2 - 0.0), alu, n=24, chanfrein=0.0008)
    objs = _nouveaux(av)
    P = (0, 0.0235, 0)
    _xf(objs, Matrix.Translation((0, 0.0235, z0)) @ Matrix.Rotation(math.radians(24), 4, "Z") @ Matrix.Translation((0, -0.0235, 0)))
    cylinder(0.050, 0.009, (0, 0.0235, 0.0045), alu, n=64, chanfrein=0.0022)
    cylinder(0.012, 0.0025, (0, 0.0235, 0.0105), alu, n=32, chanfrein=0.0006)


# ─────────── 7. antenne 5G ───────────

def antenne():
    radome = PLASTIQUE((0.9, 0.91, 0.9), 0.5, "radome")
    alu, acier, noir, laiton = ALU(), ACIER(), CAOUTCHOUC(), LAITON()
    zc, W, D, Hp = 0.46, 0.2, 0.06, 0.60
    zb, zt = zc - Hp / 2, zc + Hp / 2
    boite((W, D, Hp), (0, 0, zc), radome, 0.014)
    for sx in (-1, 1):  # jonc de joint latéral
        boite((0.003, D + 0.0014, Hp - 0.06), (sx * (W / 2 - 0.0005), 0, zc), mat("joint", (0.7, 0.72, 0.72), 0.0, 0.6), 0.001)
    # bouchons haut et bas
    boite((W - 0.01, D - 0.008, 0.012), (0, 0, zt + 0.005), alu, 0.004)
    boite((W - 0.01, D - 0.008, 0.016), (0, 0, zb - 0.006), alu, 0.004)
    # plaque et ailettes dorsales
    boite((W - 0.03, 0.006, Hp - 0.04), (0, D / 2 + 0.003, zc), alu, 0.002)
    for i in range(13):
        boite((0.0032, 0.014, Hp - 0.07), (-0.072 + i * 0.012, D / 2 + 0.013, zc), alu, 0.0006)
    # mât et colliers de fixation
    my = D / 2 + 0.0275 + 0.014 + 0.012
    cylinder(0.0285, 0.95, (0, my, 0.37), acier, n=40, chanfrein=0.001)
    for z in (zc - 0.19, zc + 0.19):
        boite((0.07, 0.044, 0.04), (0, D / 2 + 0.034, z), acier, 0.002)
        cylinder(0.0355, 0.034, (0, my, z), acier, n=40, chanfrein=0.0015)
        for sx in (-1, 1):
            cylinder(0.0045, 0.03, (sx * 0.0345, my - 0.0295, z), acier, n=6, chanfrein=0.0003, rot=(PI / 2, 0, 0))
            _vis((sx * 0.0345, my - 0.0465, z), 0.0039, acier, "y", 0.0035)
        boite((0.012, 0.005, 0.044), (0, my + 0.036, z), acier, 0.0008)
    # connecteurs RF et câbles
    xs = (-0.066, -0.022, 0.022, 0.066)
    for i, x in enumerate(xs):
        cylinder(0.0105, 0.012, (x, 0.0, zb - 0.014), laiton, n=8, chanfrein=0.0006)
        cylinder(0.0075, 0.018, (x, 0.0, zb - 0.026), laiton, n=24, chanfrein=0.0006)
        cylinder(0.0062, 0.040, (x, 0.0, zb - 0.056), noir, n=20, chanfrein=0.001)
        _courbe([(x, 0, zb - 0.07), (x, 0.0, zb - 0.11), (x + (i - 1.5) * 0.012, 0.03, zb - 0.17), (x + (i - 1.5) * 0.018, 0.05 + 0.01 * i, zb - 0.23)], 0.0058, noir, res=6, bres=3)
    boite((0.05, 0.0012, 0.026), (0, -D / 2 - 0.0002, zc + 0.08), mat("etiquette", (0.65, 0.66, 0.68), 0.0, 0.4), 0.0003)


# ─────────── 8. qubit ───────────

def qubit():
    or_, silicium, alu = OR(), mat("silicium-q", (0.16, 0.2, 0.34), 0.9, 0.14), mat("alu-fin", (0.85, 0.86, 0.9), 1.0, 0.22)
    pcb, ptfe, acier = mat("pcb-q", (0.05, 0.1, 0.14), 0.0, 0.4, vernis=0.3), PLASTIQUE((0.95, 0.95, 0.93), 0.4, "ptfe"), ACIER()
    zc = 0.058
    PW, PH, PT = 0.072, 0.05, 0.010
    boite((0.07, 0.07, 0.006), (0, 0.008, 0.003), acier, 0.001)
    boite((0.02, 0.02, 0.012), (0, 0.0, 0.012), acier, 0.001)
    cylinder(0.011, 0.015, (0, 0.0, 0.0255), acier, n=32, chanfrein=0.001)
    # plaque porte-échantillon en cuivre doré
    boite((PW, PT, PH), (0, 0, zc), or_, 0.0012)
    # cadre / capot avec fenêtre
    anneau(rrect(0.048, 0.034, 0.003, 4), rrect(0.0385, 0.0255, 0.0015, 4), 0.0045, or_, pos=(0, -PT / 2 - 0.0020, zc), rot=(PI / 2, 0, 0), chanfrein=0.0004)
    for sx in (-1, 1):
        for sz in (-1, 1):
            _vis((sx * 0.0262, -PT / 2 - 0.0002, zc + sz * 0.0192), 0.0017, or_, "y", 0.0012)
            _vis((sx * 0.0302, -PT / 2 - 0.0002, zc + sz * 0.0192), 0.0000001, or_, "y", 0.0) if False else None
    # circuit imprimé et puce
    boite((0.0385, 0.0014, 0.0255), (0, -PT / 2 - 0.0007, zc), pcb, 0.0002)
    yp = -PT / 2 - 0.0014 - 0.0004
    boite((0.0125, 0.0008, 0.0125), (0, yp, zc), silicium, 0.0001)
    yf = yp - 0.0004 - 0.00012
    # motifs en aluminium (bandes fines en relief)
    def bande(x0, z0, x1, z1, w=0.00034):
        if abs(x1 - x0) > abs(z1 - z0):
            boite((abs(x1 - x0) + w, 0.00024, w), ((x0 + x1) / 2, yf, zc + (z0 + z1) / 2), alu, 0.0)
        else:
            boite((w, 0.00024, abs(z1 - z0) + w), ((x0 + x1) / 2, yf, zc + (z0 + z1) / 2), alu, 0.0)

    def chemin(pts):
        for a, b in zip(pts, pts[1:]):
            bande(a[0], a[1], b[0], b[1])

    e = 0.0058
    chemin([(-e, -e), (e, -e), (e, e), (-e, e), (-e, -e + 0.0002)])
    for sx in (-1, 1):
        for sz in (-1, 1):
            cx, cz = sx * 0.0021, sz * 0.0021
            bande(cx - 0.0016, cz, cx + 0.0016, cz, 0.0004)
            bande(cx, cz - 0.0016, cx, cz + 0.0016, 0.0004)
            boite((0.0006, 0.00027, 0.0006), (cx, yf, zc + cz), alu, 0.0)
            # résonateur méandre vers le bord de la puce
            ex, ez = sx * 0.0055, sz * 0.0036
            pts = [(cx + sx * 0.0016, cz)]
            x = cx + sx * 0.0016
            for k in range(4):
                x += sx * 0.0008
                pts.append((x, cz if k % 2 == 0 else cz))
            chemin([(cx + sx * 0.0016, cz), (cx + sx * 0.0016, cz + sz * 0.0013), (cx + sx * 0.0030, cz + sz * 0.0013), (cx + sx * 0.0030, cz + sz * 0.0026), (cx + sx * 0.0016, cz + sz * 0.0026), (cx + sx * 0.0016, cz + sz * 0.0036)])
    for k in range(5):
        for sx in (-1, 1):
            boite((0.0010, 0.00024, 0.0010), (sx * 0.0055, yf, zc - 0.0040 + k * 0.0020), alu, 0.0)
    for k in range(5):
        for sz in (-1, 1):
            boite((0.0010, 0.00024, 0.0010), (-0.0040 + k * 0.0020, yf, zc + sz * 0.0055), alu, 0.0)
    # pistes dorées du circuit imprimé et fils de liaison
    for k in range(5):
        for sx in (-1, 1):
            z = zc - 0.0040 + k * 0.0020
            boite((0.0085, 0.0002, 0.0007), (sx * 0.0118, yp - 0.0003, z), or_, 0.0)
            _courbe([(sx * 0.0060, yf, z), (sx * 0.0071, yf - 0.0009, z), (sx * 0.0082, yp - 0.0005, z)], 0.00007, alu, res=3, bres=1)
    for k in range(5):
        for sz in (-1, 1):
            x = -0.0040 + k * 0.0020
            boite((0.0007, 0.0002, 0.0075), (x, yp - 0.0003, zc + sz * 0.0112), or_, 0.0)
            _courbe([(x, yf, zc + sz * 0.0060), (x, yf - 0.0009, zc + sz * 0.0071), (x, yp - 0.0005, zc + sz * 0.0082)], 0.00007, alu, res=3, bres=1)
    # connecteurs SMA
    for sx in (-1, 1):
        for sz in (-1, 1):
            z = zc + sz * 0.0115
            x0 = sx * PW / 2
            cylinder(0.0054, 0.0070, (x0 + sx * 0.0035, 0, z), or_, n=6, chanfrein=0.0004, rot=(0, PI / 2, 0))
            cylinder(0.0036, 0.0075, (x0 + sx * 0.0105, 0, z), or_, n=24, chanfrein=0.0004, rot=(0, PI / 2, 0))
            cylinder(0.0026, 0.0040, (x0 + sx * 0.0145, 0, z), ptfe, n=20, chanfrein=0.0002, rot=(0, PI / 2, 0))
            cylinder(0.0006, 0.0070, (x0 + sx * 0.0150, 0, z), or_, n=8, chanfrein=0, rot=(0, PI / 2, 0))
            # câble coaxial semi-rigide qui redescend
            _courbe([(x0 + sx * 0.0165, 0, z), (x0 + sx * 0.0245, 0.0, z), (x0 + sx * 0.0300, 0.012, z - 0.020), (x0 + sx * 0.0300, 0.032, z - 0.045)], 0.0016, acier, res=6, bres=3)
            _courbe([(x0 + sx * 0.0165, 0, z), (x0 + sx * 0.0215, 0, z)], 0.0020, ptfe, res=2, bres=2)


# ─────────── 9. câble USB-C ───────────

def _usbc(manchon):
    alu, noir, or_ = ALU(), CAOUTCHOUC(), OR()
    av = _avant()
    anneau(rrect(0.0026, 0.0083, 0.0013, 6), rrect(0.0020, 0.0077, 0.0010, 6), 0.0065, alu, pos=(0.00325, 0, 0), rot=(0, PI / 2, 0), chanfrein=0.00015)
    boite((0.0058, 0.0068, 0.0007), (0.0036, 0, 0), noir, 0.0001)
    for i in range(12):
        y = -0.0030 + i * 0.00055
        for s in (-1, 1):
            boite((0.0016, 0.00032, 0.00015), (0.0012, y, s * 0.00042), or_, 0.0)
    extrusion(rrect(0.0064, 0.0120, 0.0022, 4), 0.0012, alu, pos=(0.0071, 0, 0), rot=(0, PI / 2, 0), chanfrein=0.0002)
    extrusion(rrect(0.0074, 0.0132, 0.0030, 5), 0.0190, noir, pos=(0.0075 + 0.0095, 0, 0), rot=(0, PI / 2, 0), chanfrein=0.0008)
    if manchon:
        cylinder(0.0042, 0.0170, (0.0265 + 0.0085, 0, 0), noir, n=24, chanfrein=0.0002, rot=(0, PI / 2, 0), r2=0.0027)
        fin = 0.0435
    else:
        cylinder(0.0030, 0.0070, (0.0265 + 0.0035, 0, 0), noir, n=20, chanfrein=0.0002, rot=(0, PI / 2, 0))
        fin = 0.0335
    return _nouveaux(av), fin


def cable():
    tex = mat("tresse", (0.2, 0.23, 0.28), 0.0, 0.85)
    sangle = PEINT((0.9, 0.42, 0.08), 0.5, "sangle")
    base = PLASTIQUE((0.78, 0.8, 0.82), 0.6, "base-cable")
    R, pitch, turns = 0.034, 0.0058, 3.5
    zb = 0.0098
    zc = zb + R
    yc, x0 = 0.045, -0.012
    # connecteur A (avec manchon) et B
    A, la = _usbc(True)
    yA = -0.004
    _xf(A, Matrix.Translation((x0, yA - la, zb)) @ Matrix.Rotation(PI / 2, 4, "Z"))
    B, lb = _usbc(False)
    xe = x0 + turns * pitch
    yB = -0.026
    _xf(B, Matrix.Translation((xe, yB - lb, zb)) @ Matrix.Rotation(PI / 2, 4, "Z"))
    # chemin du câble
    pts = [(x0, yA, zb), (x0, yA + 0.03, zb)]
    n = int(turns * 26)
    for i in range(n + 1):
        phi = -PI / 2 + i / n * turns * math.tau
        pts.append((x0 + (phi + PI / 2) / math.tau * pitch, yc + R * math.cos(phi), zc + R * math.sin(phi)))
    ztop = zc + R
    pts += [(xe, yc - 0.028, ztop - 0.002), (xe, yc - 0.050, ztop - 0.024), (xe, yB + 0.02, zb + 0.012), (xe, yB, zb)]
    # points réguliers : retirer le doublon éventuel
    prof = [(0.0021 + (0.00035 if k % 3 == 0 else 0.0) * 1.0) * Vector((math.cos(k / 18 * math.tau), math.sin(k / 18 * math.tau))) for k in range(18)]
    _courbe(pts, 0, tex, res=3, bres=2, profil=[(v.x, v.y) for v in prof], torsion=1.3)
    # sangle autour du faisceau
    phi = math.radians(150)
    c = Vector((x0 + turns * pitch / 2 - 0.0, yc + R * math.cos(phi), zc + R * math.sin(phi)))
    tan = Vector((0, -math.sin(phi), math.cos(phi)))
    rad = Vector((0, math.cos(phi), math.sin(phi)))
    av = _avant()
    ax = turns * pitch + 0.004
    boite((ax, 0.012, 0.0008), (0, 0, 0.0036), sangle, 0.0002)
    boite((ax, 0.012, 0.0008), (0, 0, -0.0036), sangle, 0.0002)
    for s in (-1, 1):
        boite((0.0008, 0.012, 0.0080), (s * ax / 2, 0, 0), sangle, 0.0002)
    M3 = Matrix(((1, 0, 0), (0, tan.y, rad.y), (0, tan.z, rad.z)))
    _xf(_nouveaux(av), Matrix.Translation(c) @ M3.to_4x4())
    boite((0.14, 0.2, 0.006), (x0 + 0.01, 0.0, 0.003 - 0.0), base, 0.0015)


# ─────────── 10. serveur 1U ───────────

def serveur():
    bezel = PEINT((0.07, 0.07, 0.075), 0.35, "bezel")
    acier, noir, pcb = ACIER(), CAOUTCHOUC(), mat("pcb-srv", (0.05, 0.2, 0.12), 0.0, 0.4, vernis=0.3)
    vert, ambre = LUMIERE((0.3, 1.0, 0.4), 3.0), LUMIERE((1.0, 0.65, 0.1), 3.0)
    H = 0.0436
    yf = -0.20
    # façade
    boite((0.4350, 0.003, H), (0, yf, H / 2), bezel, 0.0006)
    for sx in (-1, 1):
        x = sx * (0.2175 + 0.01225)
        boite((0.0245, 0.0025, H), (x, yf, H / 2), acier, 0.0006)
        cylinder(0.0048, 0.005, (x, yf - 0.0035, H / 2), acier, n=24, chanfrein=0.0008, rot=(PI / 2, 0, 0))
        boite((0.0012, 0.0010, 0.0075), (x, yf - 0.0063, H / 2), noir, 0.0)
    # baies de disques 2,5"
    for i in range(8):
        x = -0.2045 + i * 0.0237 + 0.01
        boite((0.0215, 0.0030, 0.0405), (x, yf - 0.0021, H / 2), noir, 0.0005)
        boite((0.0155, 0.0028, 0.0062), (x, yf - 0.0043, H / 2 - 0.0125), acier, 0.0006)
        cylinder(0.0009, 0.0006, (x + 0.0065, yf - 0.0037, H / 2 + 0.0100), vert if i != 5 else ambre, n=8, chanfrein=0, rot=(PI / 2, 0, 0))
    # grille d'aération
    for i in range(7):
        for j in range(2):
            boite((0.0075, 0.0006, 0.0050), (0.03 + i * 0.0196, yf - 0.0017, 0.012 + j * 0.0165), noir, 0.0)
    # bouton d'alimentation, voyants, USB
    cylinder(0.0062, 0.0016, (0.188, yf - 0.002, 0.0295), acier, n=32, chanfrein=0.0004, rot=(PI / 2, 0, 0))
    cylinder(0.0042, 0.0012, (0.188, yf - 0.0028, 0.0295), vert, n=24, chanfrein=0.0003, rot=(PI / 2, 0, 0))
    for k, m in enumerate((vert, ambre, vert)):
        cylinder(0.0014, 0.0008, (0.176 + k * 0.0, yf - 0.0018, 0.0125 + k * 0.0048), m, n=10, chanfrein=0, rot=(PI / 2, 0, 0))
    for k in range(2):
        boite((0.0135, 0.0012, 0.0057), (0.2, yf - 0.0015, 0.0095 + k * 0.0), noir, 0.0003) if k == 0 else None
    boite((0.026, 0.0022, 0.0075), (0.0095 - 0.0, yf - 0.0, 0.0), noir, 0.0) if False else None
    boite((0.026, 0.0034, 0.0150), (0.0133 + 0.0, yf - 0.0017, 0.0), noir, 0.0) if False else None
    boite((0.018, 0.0014, 0.0060), (0.2035, yf - 0.0018, 0.0385 - 0.0), acier, 0.0004)
    # languette d'identification extractible
    boite((0.034, 0.0014, 0.0085), (0.0, yf - 0.0075, 0.0095), mat("languette", (0.85, 0.86, 0.88), 0, 0.6), 0.0004)
    boite((0.0005, 0.0075, 0.0030), (0.0, yf - 0.0036, 0.0095), noir, 0.0)
    # châssis (partiellement sorti) : fond, parois, capot arrière
    Ly = 0.38
    yc0 = yf + Ly / 2 + 0.0015
    boite((0.43, Ly, 0.001), (0, yc0, 0.0005), acier, 0.0002)
    for sx in (-1, 1):
        boite((0.001, Ly, H - 0.0015), (sx * 0.2145, yc0, H / 2 - 0.0007), acier, 0.0002)
    boite((0.43, 0.001, H - 0.001), (0, yf + Ly + 0.0015, H / 2), acier, 0.0002)
    boite((0.43, 0.15, 0.001), (0, 0.105, H - 0.0006), acier, 0.0003)
    for k in range(10):
        boite((0.012, 0.0012, 0.0008), (-0.1 + k * 0.022, 0.31 + 0.0, H + 0.0), noir, 0.0) if False else None
    # intérieur : carte mère
    boite((0.404, 0.40, 0.0016), (0, 0.03, 0.0035), pcb, 0.0004)
    for i in range(4):
        x = -0.15 + i * 0.1
        boite((0.0425, 0.0285, 0.0300), (x, yf + 0.052, 0.0195), noir, 0.0006)
        cylinder(0.0170, 0.0285, (x, yf + 0.052, 0.0195), acier, n=24, chanfrein=0.0008, rot=(PI / 2, 0, 0))
        cylinder(0.0070, 0.0300, (x, yf + 0.052, 0.0195), noir, n=16, chanfrein=0.0004, rot=(PI / 2, 0, 0))
        for k in range(7):
            boite((0.0122, 0.0010, 0.0016), (x, yf + 0.0525 - 0.0147, 0.0195), acier, 0.0, rot=(0, k * PI / 7 + 0.2, 0)) if False else None
    for sx in (-1, 1):
        cx = sx * 0.075
        yh = yf + 0.205
        boite((0.074, 0.074, 0.003), (cx, yh, 0.0058), acier, 0.0005)
        for k in range(9):
            boite((0.0020, 0.070, 0.0300), (cx - 0.0368 + k * 0.0092, yh, 0.0215), ALU(), 0.0)
        # barrettes mémoire
        for k in range(3):
            boite((0.0026, 0.1330, 0.0300), (sx * (0.135 + k * 0.0075), yf + 0.2, 0.0198), pcb, 0.0003)
            boite((0.0028, 0.1000, 0.0100), (sx * (0.135 + k * 0.0075), yf + 0.2, 0.0300), noir, 0.0002)
    # glissières
    for sx in (-1, 1):
        boite((0.0045, 0.36, 0.0300), (sx * 0.2175, yf + 0.195, 0.0215), acier, 0.0005)
        boite((0.0045, 0.38, 0.0300), (sx * 0.2227, yf + 0.30, 0.0215), acier, 0.0005)
    # montants du rack et plateau
    for sx in (-1, 1):
        boite((0.0155, 0.0025, 0.11), (sx * 0.2336, 0.0, 0.045), acier, 0.0004)
        for k in range(3):
            boite((0.0075, 0.0028, 0.0075), (sx * 0.2336, 0.0, 0.01 + k * 0.021), noir, 0.0)
    boite((0.49, 0.50, 0.002), (0, 0.12, -0.0015), acier, 0.0004)
    # câble de gestion à l'arrière
    _courbe([(-0.1, 0.17, 0.02), (-0.09, 0.25, 0.04), (-0.05, 0.33, 0.06)], 0.004, noir, res=6, bres=3)


OBJETS = {
    "telephone": telephone,
    "puce": puce,
    "nuage": nuage,
    "piece": piece,
    "tablette": tablette,
    "lunettes": lunettes,
    "antenne": antenne,
    "qubit": qubit,
    "cable": cable,
    "serveur": serveur,
}

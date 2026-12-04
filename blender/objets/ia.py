"""Famille IA : carte graphique, jeu de dames, enceinte vocale, robot, protéine, appareil photo,
lecteur d'empreinte, moustique, radar, globe. Objets réalistes, en mètres, Z en haut, face = -Y."""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from kit import *  # noqa: F401,F403

PI = math.pi


# ─────────── aides privées ───────────

def _seg(o, s):
    for md in o.modifiers:
        if md.type == "BEVEL":
            md.segments = s
    return o


def B(dim, pos, m, ch=0.001, rot=(0, 0, 0), s=1):
    return _seg(boite(dim, pos, m, ch, rot), s)


def C(r, h, pos, m, n=24, ch=0.0008, rot=(0, 0, 0), r2=None, s=1):
    return _seg(cylindre(r, h, pos, m, n, ch, rot, r2), s)


def _lisser(o, ang=35):
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(ang))
    o.select_set(False)


def _vers(d):
    d = Vector(d).normalized()
    return Vector((0, 0, 1)).rotation_difference(d).to_euler()


def axe(p1, p2, r, m=None, n=12, ch=0.0, r2=None):
    """Cylindre (ou cône) entre deux points ; r côté p1, r2 côté p2."""
    a, b = Vector(p1), Vector(p2)
    d = b - a
    return cylindre(r, d.length, tuple((a + b) / 2), m, n=n, chanfrein=ch, rot=tuple(_vers(d)), r2=r2)


def _base(ex, ez):
    ex = Vector(ex).normalized()
    ez = Vector(ez).normalized()
    ey = ez.cross(ex).normalized()
    ez = ex.cross(ey).normalized()
    return ex, ey, ez, Matrix((ex, ey, ez)).transposed().to_euler()


def _tube(points, r, m=None, res=3, bres=2, fermer=False):
    """Tube lissé léger le long de points 3D."""
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = bres
    c.resolution_u = res
    c.use_fill_caps = True
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for bp, p in zip(s.bezier_points, points):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    s.use_cyclic_u = fermer
    o = bpy.data.objects.new("tube", c)
    bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.active_object
    o.select_set(False)
    if m is not None:
        o.data.materials.append(m)
    _lisser(o, 50)
    return o


def _anneau(R, r, pos, m, n=48, minor=6, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=n, minor_segments=minor,
                                     location=pos, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(m)
    _lisser(o, 50)
    return o


def _nervures(n, r, long, centre, m, axe_="y", sec=(0.0012, 0.0016), ch=0.0):
    """n petites nervures radiales (r = rayon de leur centre) le long d'un axe, longueur long."""
    cx, cy, cz = centre
    for i in range(n):
        a = i / n * PI * 2
        if axe_ == "y":
            B((sec[0], long, sec[1]), (cx + r * math.cos(a), cy, cz + r * math.sin(a)), m, ch, (0, -a, 0))
        else:
            B((sec[0], sec[1], long), (cx + r * math.cos(a), cy + r * math.sin(a), cz), m, ch, (0, 0, a))


def _decouper(o, outils, ch=0.0012):
    bpy.context.view_layer.objects.active = o
    for t in outils:
        md = o.modifiers.new("trou", "BOOLEAN")
        md.operation = "DIFFERENCE"
        md.object = t
        md.solver = "EXACT"
        bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.data.objects.remove(t)
    if ch:
        _seg(_bevel(o, ch), 1)
    _lisser(o)
    return o


def _bevel(o, ch):
    md = o.modifiers.new("chanfrein", "BEVEL")
    md.width = ch
    md.segments = 1
    md.limit_method = "ANGLE"
    return o


def _pivoter(deg):
    """Fait tourner tout l'objet autour de Z (pour montrer l'épaisseur de face)."""
    R = Matrix.Rotation(math.radians(deg), 4, "Z")
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.matrix_world = R @ o.matrix_world
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)
    bpy.ops.object.select_all(action="DESELECT")


def _fusionner():
    """Applique les modificateurs et fusionne les objets par matériau (GLB plus léger)."""
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target="MESH")
    groupes = {}
    for o in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        k = o.data.materials[0].name if o.data.materials else ""
        groupes.setdefault(k, []).append(o)
    for lst in groupes.values():
        bpy.ops.object.select_all(action="DESELECT")
        for o in lst:
            o.select_set(True)
        bpy.context.view_layer.objects.active = lst[0]
        bpy.ops.object.join()
        _lisser(bpy.context.active_object)
    bpy.ops.object.select_all(action="DESELECT")


# ─────────── 1. carte graphique ───────────

def reseau():
    graph = PLASTIQUE((0.12, 0.125, 0.135), 0.4, "gpu_graphite")
    noir = PLASTIQUE((0.04, 0.04, 0.045), 0.5, "gpu_noir")
    alu = ALU()
    pcb = mat("gpu_pcb", (0.02, 0.2, 0.13), 0.0, 0.4)
    ors = OR()
    gun = ACIER()

    z0 = 0.014  # bas du PCB
    zt = 0.126  # haut du PCB
    # PCB et doigts dorés
    B((0.272, 0.0016, zt - z0), (0, 0.006, (zt + z0) / 2), pcb, 0.0004)
    for i in range(24):
        x = -0.118 + i * 0.0052
        if -0.046 < x < -0.037:
            continue
        B((0.003, 0.0004, 0.0105), (x, 0.0052, z0 + 0.0055), ors, 0, s=1)
    # plaque de coupure PCB (encoche)
    # ailettes du dissipateur
    for i in range(50):
        x = -0.124 + i * 0.0050
        B((0.0012, 0.020, 0.100), (x, -0.006, 0.076), alu, 0, s=1)
    # caloducs visibles au-dessus des ailettes
    for xx in (-0.07, -0.02, 0.03, 0.08):
        axe((xx, -0.006, 0.07), (xx, -0.006, 0.133), 0.0028, mat("cuivre2", (0.9, 0.5, 0.35), 1.0, 0.3), n=10)
    # carénage avec ouvertures de ventilateurs
    car = boite((0.268, 0.014, 0.090), (0, -0.023, 0.07), graph, 0.0)
    fans = (-0.063, 0.063)
    outils = [cylindre(0.0395, 0.05, (fx, -0.023, 0.075), None, n=48, chanfrein=0, rot=(PI / 2, 0, 0)) for fx in fans]
    _decouper(car, outils, 0.0015)
    # ventilateurs : moyeu + 9 pales
    for fx in fans:
        C(0.0115, 0.006, (fx, -0.0185, 0.075), noir, n=32, ch=0.001, rot=(PI / 2, 0, 0), s=2)
        C(0.0075, 0.0012, (fx, -0.0215, 0.075), gun, n=24, ch=0.0004, rot=(PI / 2, 0, 0))
        _anneau(0.0395, 0.0013, (fx, -0.0235, 0.075), noir, n=48, minor=5, rot=(PI / 2, 0, 0))
        for k in range(9):
            a0 = k / 9 * PI * 2
            ct = []
            lft, rgt = [], []
            for j in range(7):
                s_ = j / 6
                rr = 0.0105 + 0.0275 * s_
                th = a0 + 0.55 * s_
                w = 0.0125 * math.sin(PI * (0.12 + 0.76 * s_)) + 0.0015
                d = w / (2 * rr)
                lft.append((rr * math.cos(th - d), rr * math.sin(th - d)))
                rgt.append((rr * math.cos(th + d), rr * math.sin(th + d)))
            ct = lft + rgt[::-1]
            extrusion(ct, 0.0016, noir, (fx, -0.0195, 0.075), (PI / 2, 0, 0), 0)
    # étiquette, liseré et fixations sur le carénage
    B((0.032, 0.0008, 0.007), (0, -0.0304, 0.036), alu, 0.0003)
    B((0.268, 0.0008, 0.0025), (0, -0.0302, 0.119), noir, 0.0004)
    for sx in (-1, 1):
        for sz in (0.04, 0.108):
            C(0.0022, 0.001, (sx * 0.123, -0.0305, sz), gun, n=8, ch=0, rot=(PI / 2, 0, 0))
    # plaque arrière
    B((0.268, 0.002, 0.108), (0, 0.0125, (zt + z0) / 2 + 0.002), gun, 0.0008)
    B((0.07, 0.0007, 0.02), (0.05, 0.0138, 0.07), graph, 0.0005)
    for sx in (-1, 1):
        for sz in (0.026, 0.11):
            C(0.0022, 0.0012, (sx * 0.12, 0.014, sz), alu, n=8, ch=0, rot=(PI / 2, 0, 0))
    # équerre d'E/S avec ports
    eq = boite((0.0022, 0.044, 0.122), (-0.1385, -0.009, 0.073), alu, 0.0)
    ports = [boite((0.02, 0.0155, 0.0068), (-0.1385, -0.009, 0.034 + 0.0165 * i), None, 0) for i in range(4)]
    _decouper(eq, ports, 0.0004)
    for i in range(4):
        B((0.0014, 0.0145, 0.0058), (-0.1366, -0.009, 0.034 + 0.0165 * i), noir, 0)
    B((0.0022, 0.012, 0.012), (-0.1385, 0.011, 0.0155), alu, 0.0004)  # patte basse
    # alimentation 8 broches en haut
    for cx in (0.093, 0.118):
        B((0.0225, 0.0095, 0.0125), (cx, 0.0, zt + 0.0058), noir, 0.0008)
        B((0.009, 0.006, 0.0022), (cx, 0.0, zt + 0.0126), noir, 0.0004)
        for i in range(4):
            for j in (-1, 1):
                B((0.0016, 0.0018, 0.0004), (cx - 0.0075 + i * 0.005, j * 0.0022, zt + 0.0125), ors, 0)
    # socles de présentation
    for x in (-0.126, 0.09):
        B((0.03, 0.03, 0.012), (x, 0.0, 0.006), noir, 0.0015)
    _fusionner()
    _pivoter(-24)


# ─────────── 2. jeu de dames ───────────

def pion():
    clair = mat("erable", (0.8, 0.62, 0.38), 0.0, 0.45, vernis=0.4)
    sombre = mat("ebene", (0.12, 0.065, 0.04), 0.0, 0.4, vernis=0.4)
    cadre = mat("noyer", (0.3, 0.16, 0.085), 0.0, 0.5, vernis=0.3)
    rouge = PEINT((0.62, 0.07, 0.05), 0.3, "pion_rouge")
    noir = PEINT((0.05, 0.05, 0.06), 0.3, "pion_noir")
    c = 0.031
    B((0.31, 0.31, 0.012), (0, 0, 0.006), cadre, 0.0015, s=2)
    for sg in (-1, 1):  # cadre surélevé jusqu'à 0.020
        B((0.30, 0.0235, 0.009), (0, sg * 0.13825, 0.0165), cadre, 0.002, s=2)
        B((0.0235, 0.253, 0.009), (sg * 0.13825, 0, 0.0165), cadre, 0.002, s=2)
    B((0.2525, 0.2525, 0.0025), (0, 0, 0.01325), sombre, 0.0)
    for i in range(8):
        for j in range(8):
            x, y = (i - 3.5) * c, (j - 3.5) * c
            fonce = (i + j) % 2 == 1
            h = 0.0048 if fonce else 0.0041
            B((c - 0.0006, c - 0.0006, h), (x, y, 0.0115 + h / 2), sombre if fonce else clair, 0)

    z_top = 0.0115 + 0.0048
    prof = [(0, 0), (0.0112, 0), (0.0118, 0.0008), (0.0118, 0.0062), (0.0112, 0.0068), (0.0094, 0.0068),
            (0.0091, 0.006), (0.0074, 0.006), (0.0071, 0.0066), (0, 0.0066)]

    def piece(i, j, m, niv=1):
        x, y = (i - 3.5) * c, (j - 3.5) * c
        for k in range(niv):
            z = z_top + k * 0.0068
            revolution(prof, m, 24, (x, y, z))
            for q in range(16):
                a = q / 16 * PI * 2
                B((0.0011, 0.0013, 0.0046), (x + 0.0119 * math.cos(a), y + 0.0119 * math.sin(a), z + 0.0034), m, 0,
                  (0, 0, a))

    for (i, j) in [(1, 0), (5, 0), (0, 1), (4, 1), (3, 2), (5, 2), (7, 2)]:
        piece(i, j, rouge, 2 if (i, j) == (4, 1) else 1)
    for (i, j) in [(2, 5), (4, 3), (6, 5), (1, 6), (7, 6), (3, 4), (6, 7)]:
        piece(i, j, noir, 2 if (i, j) == (6, 7) else 1)

    _fusionner()


# ─────────── 3. enceinte vocale + micro ───────────

def bulle():
    bois = mat("bulle_noyer", (0.32, 0.18, 0.09), 0.0, 0.5, vernis=0.3)
    tissu = mat("tissu", (0.27, 0.3, 0.34), 0.0, 0.97)
    ecran = ECRAN()
    halo = LUMIERE((0.15, 0.6, 1.0), 6.0)
    chrome = CHROME()
    gom = CAOUTCHOUC()

    B((0.30, 0.15, 0.012), (0, 0, 0.006), bois, 0.002, s=2)
    sx, sy, zb = -0.07, 0.0, 0.012
    C(0.0425, 0.004, (sx, sy, zb + 0.002), gom, n=48, ch=0.0006)
    # corps en tissu : fines gorges annulaires
    pr = [(0, 0), (0.043, 0), (0.0445, 0.002)]
    nb = 34
    for i in range(nb):
        z = 0.005 + 0.105 * i / nb
        pr += [(0.0452, z), (0.0446, z + 0.0016)]
    pr += [(0.0452, 0.111), (0.0445, 0.113), (0, 0.113)]
    revolution(pr, tissu, 48, (sx, sy, zb + 0.004))
    zt = zb + 0.004 + 0.113
    # panneau tactile, anneau lumineux, boutons
    C(0.0442, 0.0105, (sx, sy, zt + 0.0052), ecran, n=48, ch=0.0012, s=2)
    ztop = zt + 0.0105
    revolution([(0.0345, ztop), (0.0392, ztop), (0.0392, ztop + 0.0007), (0.0345, ztop + 0.0007), (0.0345, ztop)],
               halo, 64, (sx, sy, 0.0004))
    for k in range(4):
        a = k * PI / 2 + PI / 4
        C(0.0036, 0.0014, (sx + 0.0215 * math.cos(a), sy + 0.0215 * math.sin(a), ztop + 0.0006), gom, n=16, ch=0.0005)
    C(0.0045, 0.0012, (sx, sy, ztop + 0.0005), gom, n=16, ch=0.0004)
    # câble d'alimentation
    _tube([(sx, 0.0448, zb + 0.012), (sx, 0.062, zb + 0.004), (sx - 0.035, 0.068, zb + 0.0025), (sx - 0.09, 0.066, zb + 0.0025)],
          0.0022, gom)

    # micro sur pied de bureau
    mx = 0.085
    C(0.034, 0.011, (mx, 0.0, zb + 0.0055), gom, n=40, ch=0.0014, s=2)
    C(0.0345, 0.0016, (mx, 0.0, zb + 0.0103), chrome, n=40, ch=0.0004)
    axe((mx, 0, zb + 0.011), (mx, 0, zb + 0.08), 0.0033, chrome, n=14)
    C(0.0075, 0.012, (mx, 0, zb + 0.0125), chrome, n=16, ch=0.001)
    B((0.034, 0.008, 0.004), (mx, 0.0, zb + 0.083), chrome, 0.0008)  # fourche
    for dx in (-0.0165, 0.0165):
        B((0.0035, 0.008, 0.026), (mx + dx, 0.0, zb + 0.096), chrome, 0.0008)
    C(0.0032, 0.040, (mx, 0.0, zb + 0.1), chrome, n=12, ch=0.0004, rot=(0, PI / 2, 0))
    d = Vector((0.0, -0.25, 0.97)).normalized()
    cap = revolution([(0, 0), (0.0148, 0), (0.0148, 0.003)] + sum(
        [[(0.0155, 0.0045 + 0.0014 * 2 * i), (0.0148, 0.0052 + 0.0014 * 2 * i)] for i in range(24)], []) +
        [(0.0148, 0.0535)] + [(0.0148 * math.cos(t * PI / 2 / 8), 0.0535 + 0.0148 * math.sin(t * PI / 2 / 8)) for t in range(1, 9)],
        chrome, 32)
    cap.location = (mx, 0.0, zb + 0.1)
    cap.rotation_euler = _vers(d)
    anneau = C(0.0162, 0.004, (0, 0, 0), gom, n=32, ch=0.0006)
    anneau.location = Vector((mx, 0.0, zb + 0.1)) + d * 0.0035
    anneau.rotation_euler = _vers(d)
    _tube([(mx, 0.0, zb + 0.015), (mx + 0.03, 0.03, zb + 0.004), (mx + 0.06, 0.05, zb + 0.0025)], 0.0018, gom)


# ─────────── 4. robot humanoïde ───────────

def robot():
    blanc = PEINT((0.93, 0.94, 0.95), 0.3, "robot_blanc")
    graph = PLASTIQUE((0.12, 0.125, 0.14), 0.45, "robot_graphite")
    visiere = ECRAN()
    led = LUMIERE((0.2, 0.85, 1.0), 4.0)
    acier = ACIER()

    C(0.095, 0.006, (0, -0.005, -0.003), graph, n=48, ch=0.0012, s=2)
    for sx in (-1, 1):
        x = sx * 0.032
        B((0.046, 0.087, 0.004), (x, -0.008, 0.002), graph, 0.0015)
        B((0.042, 0.082, 0.014), (x, -0.008, 0.011), blanc, 0.005, s=2)
        B((0.040, 0.020, 0.008), (x, -0.046, 0.0075), graph, 0.003)
        B((0.034, 0.03, 0.008), (x, 0.022, 0.0195), graph, 0.003)
        sphere(0.0118, (x, 0, 0.027), graph, 24)
        axe((x, 0, 0.032), (x, 0, 0.1), 0.0135, blanc, 24, 0.002, r2=0.0158)
        B((0.022, 0.014, 0.044), (x, 0.0125, 0.07), graph, 0.004, s=2)
        sphere(0.0166, (x, 0, 0.106), graph, 24)
        C(0.0045, 0.002, (x + sx * 0.0165, 0, 0.106), acier, n=12, ch=0.0003, rot=(0, PI / 2, 0))
        axe((x, 0, 0.108), (x, 0, 0.158), 0.0165, blanc, 24, 0.002, r2=0.0178)
        sphere(0.0188, (x, 0, 0.166), graph, 24)
        C(0.0045, 0.002, (x + sx * 0.0188, 0, 0.166), acier, n=12, ch=0.0003, rot=(0, PI / 2, 0))
        # bras
        S = Vector((sx * 0.074, 0, 0.272))
        E = Vector((sx * 0.089, -0.008, 0.212))
        W = Vector((sx * 0.089, -0.024, 0.158))
        sphere(0.0215, tuple(S), graph, 24)
        B((0.03, 0.04, 0.032), (sx * 0.0785, 0, 0.288), blanc, 0.009, s=2)
        axe(S, E, 0.0128, blanc, 20, 0.0015, r2=0.0112)
        sphere(0.0135, tuple(E), graph, 24)
        C(0.0045, 0.002, tuple(E + Vector((sx * 0.0135, 0, 0))), acier, n=12, ch=0.0003, rot=(0, PI / 2, 0))
        axe(E, W, 0.0122, blanc, 20, 0.0015, r2=0.0102)
        sphere(0.0092, tuple(W), graph, 20)
        B((0.017, 0.015, 0.027), tuple(W + Vector((0, -0.004, -0.017))), graph, 0.005, s=2)
        B((0.006, 0.009, 0.015), tuple(W + Vector((-sx * 0.0105, -0.007, -0.013))), graph, 0.002)
    # bassin, taille, torse
    B((0.095, 0.052, 0.036), (0, 0, 0.18), graph, 0.007, s=2)
    B((0.075, 0.045, 0.014), (0, 0, 0.203), graph, 0.004)
    B((0.104, 0.066, 0.085), (0, 0, 0.2515), blanc, 0.012, s=3)
    B((0.0705, 0.007, 0.046), (0, -0.0355, 0.263), graph, 0.003)
    C(0.0052, 0.0016, (0, -0.0397, 0.263), led, n=16, ch=0.0003, rot=(PI / 2, 0, 0))
    for i in range(4):
        B((0.04, 0.0016, 0.0022), (0, -0.0335, 0.2145 + 0.0042 * i), graph, 0.0003)
    B((0.1048, 0.0672, 0.0012), (0, 0, 0.232), graph, 0)
    B((0.07, 0.026, 0.062), (0, 0.045, 0.255), graph, 0.006, s=2)
    for i in range(3):
        B((0.05, 0.0012, 0.003), (0, 0.0585, 0.238 + 0.0065 * i), blanc, 0.0003)
    # cou et tête
    C(0.012, 0.018, (0, 0, 0.301), graph, n=20, ch=0.001)
    B((0.08, 0.07, 0.062), (0, 0, 0.337), blanc, 0.016, s=3)
    B((0.062, 0.005, 0.032), (0, -0.0355, 0.34), visiere, 0.0018, s=2)
    for sx in (-1, 1):
        B((0.0125, 0.0012, 0.012), (sx * 0.0155, -0.0385, 0.34), led, 0.0004)
        C(0.0145, 0.009, (sx * 0.0445, 0, 0.337), graph, n=28, ch=0.0012, rot=(0, PI / 2, 0))
        C(0.0045, 0.0014, (sx * 0.0495, 0, 0.337), acier, n=12, ch=0.0003, rot=(0, PI / 2, 0))
    B((0.028, 0.0016, 0.003), (0, -0.0352, 0.319), graph, 0.0003)
    axe((0.022, 0.0, 0.367), (0.024, 0.0, 0.386), 0.0017, acier, 10)
    sphere(0.0036, (0.024, 0.0, 0.3875), graph, 16)


# ─────────── 5. protéine sur socle ───────────

def proteine():
    hel = PEINT((0.86, 0.2, 0.18), 0.3, "helice")
    feu = PEINT((0.12, 0.55, 0.85), 0.3, "feuillet")
    boucle = PEINT((0.93, 0.8, 0.45), 0.35, "boucle")
    acrylique = VERRE((0.96, 0.98, 1.0), "acrylique")
    noir = PLASTIQUE((0.05, 0.05, 0.055), 0.4, "socle_noir")
    acier = ACIER()

    # socle
    revolution([(0, 0), (0.07, 0), (0.0715, 0.002), (0.0715, 0.012), (0.066, 0.0155), (0.05, 0.0155), (0.0, 0.0155)],
               noir, 48)
    C(0.016, 0.004, (0, 0, 0.0175), acier, n=32, ch=0.0008)
    # tige acrylique
    axe((0, 0, 0.018), (0, 0, 0.255), 0.0042, acrylique, 20)
    sphere(0.0048, (0, 0, 0.2555), acrylique, 20)

    def helice(P0, P1, tours=3.0, rayon=0.0125, pts=26):
        P0, P1 = Vector(P0), Vector(P1)
        ax = (P1 - P0).normalized()
        e1 = ax.cross(Vector((0.3, 0.2, 1) if abs(ax.z) < 0.9 else (1, 0, 0))).normalized()
        e2 = ax.cross(e1)
        L = []
        for i in range(pts + 1):
            u = i / pts
            th = u * tours * PI * 2
            L.append(tuple(P0 + (P1 - P0) * u + rayon * (math.cos(th) * e1 + math.sin(th) * e2)))
        return L

    def fleche(a, b, normal, larg=0.011):
        a, b = Vector(a), Vector(b)
        L = (b - a).length
        hl, hw = 0.016, larg * 1.9
        ct = [(0, -larg / 2), (L - hl, -larg / 2), (L - hl, -hw / 2), (L, 0), (L - hl, hw / 2), (L - hl, larg / 2), (0, larg / 2)]
        ex, ey, ez, eu = _base(b - a, normal)
        extrusion(ct, 0.0028, feu, tuple(a), tuple(eu), 0.0004)

    def boucle_(pts):
        _tube(pts, 0.0021, boucle, res=4, bres=2)

    # hélice 1 (N-terminal)
    h1a, h1b = (-0.072, 0.0, 0.07), (-0.05, 0.01, 0.175)
    _tube(helice(h1a, h1b), 0.0034, hel, res=3, bres=2)
    boucle_([(-0.095, -0.012, 0.05), (-0.085, -0.004, 0.06), h1a])
    # feuillet à 3 brins antiparallèles
    sy = -0.022
    fleche((0.02, sy, 0.19), (0.02, sy, 0.1), (0, -1, 0))
    fleche((0.046, sy, 0.1), (0.046, sy, 0.19), (0, -1, 0))
    fleche((0.072, sy, 0.19), (0.072, sy, 0.1), (0, -1, 0))
    boucle_([h1b, (-0.03, 0.0, 0.225), (0.002, -0.012, 0.215), (0.02, sy, 0.19)])
    boucle_([(0.02, sy, 0.1), (0.033, sy - 0.012, 0.082), (0.046, sy, 0.1)])
    boucle_([(0.046, sy, 0.19), (0.059, sy - 0.012, 0.208), (0.072, sy, 0.19)])
    # hélice 2
    h2a, h2b = (0.078, 0.032, 0.05), (0.052, 0.046, 0.15)
    _tube(helice(h2a, h2b, 3.2, 0.012), 0.0034, hel, res=3, bres=2)
    boucle_([(0.072, sy, 0.1), (0.098, 0.0, 0.075), (0.092, 0.025, 0.05), h2a])
    # hélice 3, au fond
    h3a, h3b = (-0.02, 0.05, 0.065), (-0.035, 0.044, 0.17)
    _tube(helice(h3a, h3b, 3.0, 0.011), 0.0034, hel, res=3, bres=2)
    boucle_([h2b, (0.02, 0.06, 0.17), (-0.002, 0.056, 0.11), h3a])
    boucle_([h3b, (-0.01, 0.03, 0.215), (0.0, 0.01, 0.235), (0.0, 0.0, 0.24)])
    # entretoises acryliques vers la tige
    for p in ((0.02, sy + 0.0014, 0.15), (-0.05, 0.005, 0.13), (-0.012, 0.047, 0.1), (0.05, 0.03, 0.09)):
        axe((0, 0, p[2]), p, 0.0022, acrylique, 10)


# ─────────── 6. appareil photo hybride ───────────

def image():
    noir = PLASTIQUE((0.045, 0.045, 0.05), 0.45, "cam_noir")
    alu = mat("cam_alu", (0.7, 0.71, 0.72), 1.0, 0.3)
    gom = CAOUTCHOUC()
    verre = VERRE((0.7, 0.8, 0.9), "cam_verre")
    acier = ACIER()
    ecran = ECRAN()
    rouge = LUMIERE((1.0, 0.1, 0.05), 3.0)

    zc = 0.0375
    # boîtier
    B((0.136, 0.045, 0.060), (0, 0, 0.030), noir, 0.004, s=2)
    B((0.136, 0.045, 0.013), (0, 0, 0.0675), alu, 0.003, s=2)
    B((0.1365, 0.0455, 0.0012), (0, 0, 0.0610), gom, 0.0002)
    # poignée + revêtement
    B((0.034, 0.030, 0.073), (-0.0555, -0.0295, 0.0365), noir, 0.005, s=2)
    B((0.0315, 0.0014, 0.060), (-0.0555, -0.0443, 0.033), gom, 0.0008)
    B((0.0014, 0.040, 0.047), (0.0690, 0.0, 0.034), gom, 0.0006)
    # viseur
    B((0.040, 0.034, 0.017), (0.0, 0.006, 0.0835), noir, 0.006, s=2)
    B((0.034, 0.0016, 0.011), (0.0, 0.0232, 0.0835), gom, 0.0006)
    # griffe flash
    B((0.0205, 0.020, 0.0012), (0.0, 0.0, 0.0922), acier, 0.0003)
    for sx in (-1, 1):
        B((0.0022, 0.020, 0.0030), (sx * 0.0100, 0.0, 0.0942), acier, 0.0004)
    for i in range(5):
        B((0.0018, 0.004, 0.0004), (-0.006 + 0.003 * i, 0.003, 0.0925), mat("cam_or", (1, 0.78, 0.34), 1.0, 0.2), 0)
    # molette de modes
    C(0.0155, 0.0075, (0.044, 0.004, 0.0805), noir, n=36, ch=0.0005, s=1)
    _nervures(36, 0.0155, 0.0075, (0.044, 0.004, 0.0805), noir, "z", (0.0011, 0.0016))
    C(0.0105, 0.0016, (0.044, 0.004, 0.0852), alu, n=28, ch=0.0004)
    C(0.0045, 0.002, (0.044, 0.004, 0.0868), noir, n=16, ch=0.0005)
    # déclencheur, molette de commande, bouton d'enregistrement
    C(0.0105, 0.003, (-0.0555, -0.031, 0.0745), alu, n=28, ch=0.0006)
    C(0.0062, 0.004, (-0.0555, -0.031, 0.0775), acier, n=24, ch=0.0008)
    C(0.0105, 0.0055, (-0.026, -0.004, 0.0775), noir, n=28, ch=0.0005)
    _nervures(28, 0.0105, 0.0055, (-0.026, -0.004, 0.0775), noir, "z", (0.0011, 0.0014))
    C(0.0034, 0.0016, (0.02, -0.014, 0.0745), rouge, n=14, ch=0.0004)
    C(0.0034, 0.0016, (0.0235, 0.012, 0.0745), gom, n=14, ch=0.0004)
    # anneaux de sangle
    for sx in (-1, 1):
        C(0.0035, 0.004, (sx * 0.0708, 0.0, 0.058), acier, n=12, ch=0.0004, rot=(0, PI / 2, 0))
    # lampe AF
    C(0.0032, 0.0012, (-0.03, -0.0228, 0.052), ecran, n=14, ch=0.0003, rot=(PI / 2, 0, 0))
    # monture et objectif (axe -Y)
    R = (PI / 2, 0, 0)
    C(0.032, 0.004, (0, -0.0242, zc), acier, n=48, ch=0.0004, rot=R)
    C(0.0338, 0.0085, (0, -0.0305, zc), noir, n=48, ch=0.0008, rot=R)
    C(0.0346, 0.019, (0, -0.0443, zc), noir, n=48, ch=0.0006, rot=R)
    _nervures(48, 0.0352, 0.0185, (0, -0.0443, zc), noir, "y", (0.0016, 0.0017))
    C(0.0332, 0.004, (0, -0.0556, zc), alu, n=48, ch=0.0006, rot=R)
    C(0.0332, 0.012, (0, -0.0646, zc), noir, n=48, ch=0.0006, rot=R, r2=0.0295)
    C(0.0285, 0.003, (0, -0.0722, zc), acier, n=48, ch=0.0005, rot=R)
    C(0.0258, 0.0034, (0, -0.0725, zc), ecran, n=48, ch=0.0003, rot=R)
    C(0.0232, 0.0028, (0, -0.0728, zc), verre, n=48, ch=0.0003, rot=R)
    # repère blanc de la monture
    C(0.0021, 0.0012, (0.0, -0.0235, zc + 0.0332), mat("cam_blanc", (0.95, 0.95, 0.93), 0, 0.4), n=12, ch=0, rot=R)


# ─────────── 7. lecteur d'empreintes ───────────

def empreinte():
    corps = PLASTIQUE((0.84, 0.855, 0.88), 0.4, "scan_corps")
    bas = PLASTIQUE((0.1, 0.105, 0.115), 0.5, "scan_bas")
    alu = ALU()
    capteur = mat("capteur", (0.02, 0.05, 0.1), 0.0, 0.05, vernis=1.0)
    led = LUMIERE((0.2, 1.0, 0.4), 4.0)
    gom = CAOUTCHOUC()

    L = 0.1  # largeur selon x
    # profil latéral extrudé selon x : (y, z)
    prof = [(-0.05, 0.008), (-0.05, 0.018), (0.05, 0.055), (0.05, 0.008)]
    o = extrusion(prof, L, corps, (0, 0, 0), (PI / 2, 0, PI / 2), 0.004)
    _seg(o, 2)
    # plinthe sombre
    B((L + 0.001, 0.101, 0.009), (0, 0, 0.0045), bas, 0.002, s=2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            C(0.006, 0.003, (sx * 0.038, sy * 0.036, 0.0015), gom, n=16, ch=0.0004)
    ang = math.atan2(0.037, 0.1)
    n_ = Vector((0, -math.sin(ang), math.cos(ang)))
    centre = Vector((0, 0.0, 0.0365)) + n_ * 0.0022

    def sur_pente(d, dx=0.0, dy=0.0, dn=0.0):
        p = centre + Vector((dx, 0, 0)) + Vector((0, math.cos(ang), math.sin(ang))) * dy + n_ * dn
        return tuple(p)

    # cadre métal + vitre du capteur + liseré lumineux
    B((0.06, 0.066, 0.0035), sur_pente(0, 0, -0.002, 0.0006), alu, 0.0012, (ang, 0, 0), 2)
    B((0.051, 0.057, 0.003), sur_pente(0, 0, 0, 0.0013), capteur, 0.0006, (ang, 0, 0))
    for sx in (-1, 1):
        B((0.0012, 0.058, 0.0006), sur_pente(0, sx * 0.0262, 0, 0.0030), led, 0.0, (ang, 0, 0))
        B((0.0012, 0.0012 * 0 + 0.0012, 0.0006), sur_pente(0, 0, 0, 0), led, 0.0, (ang, 0, 0)).hide_set(False)
    for sy in (-1, 1):
        B((0.0524, 0.0012, 0.0006), sur_pente(0, 0, sy * 0.0288, 0.0030), led, 0.0, (ang, 0, 0))
    # motif d'empreinte en relief (arcs concentriques fins) sur la vitre
    for k in range(4):
        r = 0.005 + 0.0042 * k
        _anneau(r, 0.00035, sur_pente(0, 0, 0.0, 0.0032), led if k == 99 else alu, n=40, minor=4, rot=(ang, 0, 0))
    # voyant d'état
    C(0.0026, 0.0016, (0.034, -0.0472, 0.0155), led, n=14, ch=0.0003, rot=(PI / 2, 0, 0))
    # cordon USB
    C(0.0065, 0.0125, (0, 0.0545, 0.0105), gom, n=16, ch=0.001, rot=(PI / 2, 0, 0), r2=0.0042)
    _tube([(0, 0.058, 0.0105), (0, 0.085, 0.009), (0.025, 0.11, 0.0035), (0.0, 0.135, 0.0035), (-0.03, 0.15, 0.0035)],
          0.0025, gom, res=5)
    # vis de la plinthe
    for sx in (-1, 1):
        C(0.0017, 0.001, (sx * 0.0495, 0.0, 0.0045), alu, n=10, ch=0, rot=(0, PI / 2, 0))


# ─────────── 8. moustique ───────────

def insecte():
    brun = mat("moust_brun", (0.14, 0.09, 0.06), 0.0, 0.55)
    creme = mat("moust_creme", (0.86, 0.81, 0.68), 0.0, 0.6)
    aile = mat("moust_aile", (0.8, 0.87, 0.92), 0.0, 0.1, alpha=0.3)
    acier = ACIER()
    bois = mat("moust_bois", (0.46, 0.3, 0.17), 0.0, 0.55, vernis=0.2)
    papier = mat("moust_papier", (0.93, 0.92, 0.86), 0.0, 0.7)

    zt = 0.08
    B((0.1, 0.055, 0.018), (0, 0.01, 0.009), bois, 0.002, s=2)
    # thorax, tête, yeux
    sphere(0.0115, (0, 0, zt), brun, 28, (0.9, 1.25, 0.95))
    sphere(0.0065, (0, -0.0182, zt - 0.0005), brun, 20)
    for sx in (-1, 1):
        sphere(0.0036, (sx * 0.0042, -0.0205, zt + 0.002), mat("moust_oeil", (0.03, 0.025, 0.025), 0.0, 0.1), 14)
    axe((0, -0.0235, zt - 0.001), (0, -0.063, zt - 0.011), 0.0013, brun, 10, r2=0.0005)
    for sx in (-1, 1):
        axe((sx * 0.0022, -0.0225, zt - 0.002), (sx * 0.0035, -0.04, zt - 0.007), 0.0007, brun, 8, r2=0.0004)
        axe((sx * 0.003, -0.022, zt + 0.004), (sx * 0.011, -0.037, zt + 0.014), 0.0005, brun, 8, r2=0.0003)
    # abdomen rayé
    y = 0.0115
    for i in range(7):
        rr = 0.0068 - 0.0004 * i
        drop = -0.0005 * i * i * 0.2
        C(rr, 0.0074, (0, y + 0.0037, zt + drop), brun, n=20, ch=0.0012, rot=(PI / 2, 0, 0), s=2)
        y += 0.0074
        C(rr * 0.93, 0.0032, (0, y + 0.0014, zt + drop), creme, n=20, ch=0.0006, rot=(PI / 2, 0, 0))
        y += 0.0028
    C(0.0034, 0.008, (0, y + 0.004, zt - 0.0006), brun, n=16, ch=0.0006, rot=(PI / 2, 0, 0), r2=0.0013)
    # ailes translucides
    for sx in (-1, 1):
        ct = [(0, -0.0005), (0.008, -0.0042), (0.03, -0.0058), (0.043, -0.0035), (0.047, 0.0005),
              (0.041, 0.0033), (0.026, 0.0048), (0.01, 0.0042), (0.0, 0.0018)]
        if sx == -1:
            ct = [(x, -yy) for x, yy in ct]
        ex_dir = Vector((sx * 0.3, 0.94, 0.12))
        ex, ey, ez, eu = _base(ex_dir, Vector((sx * 0.25, 0, 0.97)))
        root = Vector((sx * 0.0055, 0.002, zt + 0.0085))
        extrusion(ct, 0.0004, aile, tuple(root), tuple(eu), 0)
        for yy in (-0.0035, -0.0012, 0.0012):
            p1 = root + ex * 0.003 + ey * yy * sx + ez * 0.0004
            p2 = root + ex * 0.04 + ey * yy * sx * 0.8 + ez * 0.0004
            axe(p1, p2, 0.00022, brun, 5)
    # pattes : fémur, tibia, tarse
    attaches = (-0.006, 0.0, 0.007)
    params = [(-0.024, -0.016, -0.008), (0.002, 0.004, 0.006), (0.024, 0.02, 0.014)]
    for sx in (-1, 1):
        for y0, (a, b, c_) in zip(attaches, params):
            A = Vector((sx * 0.006, y0, zt - 0.006))
            K = A + Vector((sx * 0.032, a, 0.012))
            T = K + Vector((sx * 0.02, b, -0.034))
            F = T + Vector((sx * 0.012, c_, -0.024))
            axe(A, K, 0.0011, brun, 8, r2=0.0009)
            axe(K, T, 0.0008, brun, 8, r2=0.0007)
            axe(T, F, 0.0006, creme, 6, r2=0.0004)
    # épingle entomologique, étiquettes
    axe((0, 0, 0.0155), (0, 0, zt + 0.021), 0.00055, acier, 8)
    sphere(0.0028, (0, 0, zt + 0.0215), acier, 16)
    B((0.034, 0.012, 0.0005), (0, 0, 0.047), papier, 0)
    B((0.026, 0.01, 0.0005), (0, 0, 0.035), papier, 0)


# ─────────── 9. radar à radôme ───────────

def radar():
    beton = mat("beton", (0.5, 0.5, 0.48), 0.0, 0.92)
    galva = mat("galva", (0.68, 0.7, 0.7), 1.0, 0.5)
    blanc = PEINT((0.95, 0.95, 0.93), 0.3, "radome")
    couture = mat("couture", (0.62, 0.64, 0.65), 0.0, 0.5)
    jaune = PEINT((0.95, 0.75, 0.08), 0.4, "jaune")
    rouge = LUMIERE((1.0, 0.1, 0.05), 5.0)

    z0, z1 = 0.026, 0.27
    hb, ht = 0.07, 0.042

    def hw(z):
        return hb + (ht - hb) * (z - z0) / (z1 - z0)

    B((0.23, 0.23, 0.012), (0, 0, 0.006), beton, 0.002, s=2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            B((0.028, 0.028, 0.016), (sx * hb, sy * hb, 0.02), beton, 0.002)
            C(0.0045, 0.003, (sx * hb, sy * hb, z0 + 0.0015), galva, n=8, ch=0)
            axe((sx * hb, sy * hb, z0), (sx * ht, sy * ht, z1), 0.0032, galva, 8)
    niv = [z0 + (z1 - z0) * k / 6 for k in range(7)]
    cs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for z in niv:
        w = hw(z)
        for i in range(4):
            a, b = cs[i], cs[(i + 1) % 4]
            axe((a[0] * w, a[1] * w, z), (b[0] * w, b[1] * w, z), 0.002, galva, 6)
    for k in range(6):
        za, zb = niv[k], niv[k + 1]
        wa, wb = hw(za), hw(zb)
        for i in range(4):
            a, b = cs[i], cs[(i + 1) % 4]
            if (k + i) % 2 == 1:
                a, b = b, a
            axe((a[0] * wa, a[1] * wa, za), (b[0] * wb, b[1] * wb, zb), 0.0016, galva, 6)
    # échelle sur la face avant
    def yl(z):
        return -(hw(z) + 0.008)

    for sx in (-1, 1):
        axe((sx * 0.012, yl(0.035), 0.035), (sx * 0.012, yl(0.292), 0.292), 0.0014, galva, 8)
    z = 0.04
    while z < 0.29:
        axe((-0.012, yl(z), z), (0.012, yl(z), z), 0.001, galva, 6)
        z += 0.011
    for z in (0.08, 0.16, 0.24):
        for sx in (-1, 1):
            axe((sx * 0.012, yl(z), z), (sx * 0.012, -hw(z), z), 0.0011, galva, 6)
    # plate-forme, garde-corps
    C(0.088, 0.005, (0, 0, z1 + 0.0025), galva, n=40, ch=0.0006)
    C(0.062, 0.008, (0, 0, z1 + 0.009), couture, n=48, ch=0.001)
    for i in range(16):
        a = i / 16 * PI * 2
        C(0.0015, 0.03, (0.085 * math.cos(a), 0.085 * math.sin(a), z1 + 0.02), jaune, n=8, ch=0)
    _anneau(0.085, 0.0016, (0, 0, z1 + 0.034), jaune, n=48, minor=6)
    _anneau(0.085, 0.0016, (0, 0, z1 + 0.021), jaune, n=48, minor=6)
    # radôme : sphère tronquée
    R_, zc_ = 0.07, 0.04
    phi0 = -math.asin(zc_ / R_)
    pr = [(0, 0), (R_ * math.cos(phi0), 0)]
    for k in range(1, 25):
        ph = phi0 + (PI / 2 - phi0) * k / 24
        pr.append((R_ * math.cos(ph) if k < 24 else 0.0, zc_ + R_ * math.sin(ph)))
    zb = z1 + 0.013
    revolution(pr, blanc, 56, (0, 0, zb))
    # coutures des panneaux
    for ph in (0.0, 0.62, 1.1):
        _anneau(R_ * math.cos(ph) + 0.0003, 0.0009, (0, 0, zb + zc_ + R_ * math.sin(ph)), couture, n=56, minor=5)
    for k in range(6):
        a = k / 6 * PI * 2
        pts = []
        for j in range(9):
            ph = phi0 + (PI / 2 - 0.05 - phi0) * j / 8
            r = (R_ + 0.0004) * math.cos(ph)
            pts.append((r * math.cos(a), r * math.sin(a), zb + zc_ + (R_ + 0.0004) * math.sin(ph)))
        _tube(pts, 0.0008, couture, res=2, bres=1)
    # balise rouge de sommet
    axe((0, 0, zb + zc_ + R_ - 0.002), (0, 0, zb + zc_ + R_ + 0.01), 0.0016, galva, 8)
    sphere(0.0042, (0, 0, zb + zc_ + R_ + 0.0125), rouge, 16)


# ─────────── 10. globe de bureau ───────────

def _dans(pt, poly):
    x, y = pt
    dedans = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            dedans = not dedans
    return dedans


_CONTINENTS = [
    (1, [(-168, 66), (-140, 70), (-95, 72), (-80, 70), (-62, 60), (-55, 50), (-67, 45), (-76, 35), (-81, 26), (-97, 26),
         (-97, 18), (-88, 16), (-80, 8), (-92, 14), (-105, 20), (-115, 30), (-124, 40), (-125, 50), (-140, 60), (-165, 60)]),
    (2, [(-80, 8), (-62, 10), (-50, 0), (-35, -6), (-40, -22), (-58, -38), (-66, -55), (-74, -50), (-72, -30), (-80, -5)]),
    (1, [(-17, 21), (-6, 35), (10, 37), (32, 31), (43, 12), (51, 12), (40, -15), (33, -27), (20, -35), (12, -18), (9, 4),
         (-8, 4), (-17, 14)]),
    (2, [(-10, 36), (-9, 43), (-5, 48), (5, 52), (10, 58), (20, 70), (40, 68), (70, 73), (110, 77), (150, 70), (180, 68),
         (170, 60), (140, 50), (130, 35), (122, 30), (120, 22), (108, 10), (104, 2), (98, 8), (92, 22), (80, 8), (72, 20),
         (58, 24), (50, 30), (36, 36), (28, 36), (20, 38), (12, 44), (3, 43)]),
    (1, [(114, -22), (130, -12), (142, -11), (153, -27), (146, -39), (135, -35), (115, -34)]),
    (3, [(-55, 60), (-45, 60), (-20, 70), (-20, 82), (-60, 82), (-70, 76)]),
    (2, [(130, 32), (141, 36), (145, 44), (140, 43)]),
    (2, [(-5, 50), (1, 52), (-3, 58)]),
    (1, [(95, 3), (105, -6), (115, -8), (106, -2)]),
]


def globe():
    ocean = mat("ocean", (0.16, 0.38, 0.58), 0.0, 0.3, vernis=0.5)
    terre1 = mat("terre_ocre", (0.78, 0.66, 0.4), 0.0, 0.5, vernis=0.2)
    terre2 = mat("terre_verte", (0.42, 0.6, 0.32), 0.0, 0.5, vernis=0.2)
    glace = mat("terre_glace", (0.93, 0.95, 0.96), 0.0, 0.4, vernis=0.2)
    laiton = LAITON()
    bois = mat("globe_acajou", (0.3, 0.14, 0.07), 0.0, 0.42, vernis=0.5)

    Rg = 0.1
    c = Vector((0, 0, 0.205))
    t = math.radians(23.5)
    a = Vector((math.sin(t), 0, math.cos(t)))
    p = Vector((math.cos(t), 0, -math.sin(t)))

    # globe : sphère + terres légèrement surélevées
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=Rg)
    sel = []
    for f in bm.faces:
        q = f.calc_center_median()
        lon = (math.degrees(math.atan2(q.y, q.x)) + 110 + 180) % 360 - 180
        lat = math.degrees(math.asin(max(-1, min(1, q.z / q.length))))
        idx = 0
        if lat < -72:
            idx = 3
        else:
            for mi, poly in _CONTINENTS:
                if _dans((lon, lat), poly):
                    idx = mi
                    break
        f.material_index = idx
        if idx:
            sel.append(f)
    res = bmesh.ops.extrude_face_region(bm, geom=sel)
    for v in [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co *= 1.012
    bmesh.ops.delete(bm, geom=sel, context="FACES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("globe")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("globe", me)
    bpy.context.collection.objects.link(o)
    for m in (ocean, terre1, terre2, glace):
        me.materials.append(m)
    o.location = c
    o.rotation_euler = (0, t, 0)
    _lisser(o, 40)

    # demi-méridien en laiton et axe
    Rr = 0.109
    pts = []
    for i in range(19):
        ph = PI * i / 18
        pts.append(tuple(c + Rr * (math.cos(ph) * a - math.sin(ph) * p)))
    _tube(pts, 0.0032, laiton, res=3, bres=3)
    axe(tuple(c - (Rr + 0.004) * a), tuple(c + (Rr + 0.012) * a), 0.0022, laiton, 10)
    for s in (1, -1):
        sphere(0.0058, tuple(c + s * Rr * a), laiton, 16)
    C(0.0068, 0.004, tuple(c + (Rr + 0.012) * a), laiton, n=16, ch=0.0006, rot=tuple(_vers(a)))
    # bras et pied tourné
    sp = c - Rr * a
    _tube([tuple(sp), (sp.x + 0.006, 0, 0.082), (-0.008, 0, 0.07), (0, 0, 0.062)], 0.0032, laiton, res=4, bres=3)
    revolution([(0, 0), (0.088, 0), (0.09, 0.003), (0.09, 0.011), (0.084, 0.0145), (0.07, 0.0165), (0.066, 0.02),
                (0.04, 0.0245), (0.034, 0.031), (0.032, 0.045), (0.024, 0.052), (0.019, 0.06), (0, 0.06)], bois, 56)
    C(0.0215, 0.0016, (0, 0, 0.0612), laiton, n=24, ch=0.0004)
    C(0.0345, 0.0012, (0, 0, 0.0306), laiton, n=24, ch=0.0003)


OBJETS = {
    "reseau": reseau,
    "pion": pion,
    "bulle": bulle,
    "robot": robot,
    "proteine": proteine,
    "image": image,
    "empreinte": empreinte,
    "insecte": insecte,
    "radar": radar,
    "globe": globe,
}

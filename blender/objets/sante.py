"""Famille santé : modèles pédagogiques, instruments et objets médicaux (12 objets)."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import kit
from kit import *

PI = math.pi


# ─────────── aides privées ───────────

def _eul(a, b):
    return (Vector(b) - Vector(a)).to_track_quat("Z", "Y").to_euler()


def barre(a, b, r, m=None, n=16, chanfrein=0.0):
    """Cylindre plein entre deux points."""
    a, b = Vector(a), Vector(b)
    return cylindre(r, (b - a).length, tuple((a + b) / 2), m, n=n, chanfrein=chanfrein, rot=tuple(_eul(a, b)))


def cone_entre(a, b, r1, r2, m=None, n=24, chanfrein=0.0):
    a, b = Vector(a), Vector(b)
    return cylindre(r1, (b - a).length, tuple((a + b) / 2), m, n=n, chanfrein=chanfrein, rot=tuple(_eul(a, b)), r2=r2)


def cx(r, L, pos, m, n=32, chanfrein=0.0, r2=None):
    """Cylindre d'axe X (r2 côté +X)."""
    return cylindre(r, L, pos, m, n=n, chanfrein=chanfrein, rot=(0, PI / 2, 0), r2=r2)


def cy(r, L, pos, m, n=32, chanfrein=0.0, r2=None):
    """Cylindre d'axe Y (r2 côté -Y)."""
    return cylindre(r, L, pos, m, n=n, chanfrein=chanfrein, rot=(PI / 2, 0, 0), r2=r2)


def ell(pos, rad, m, n=32):
    """Ellipsoïde de demi-axes rad."""
    return sphere(1.0, pos, m, n=n, echelle=rad)


def _lisser(o, m):
    if m is not None:
        o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.shade_smooth()
    o.select_set(False)
    return o


def tube2(points, r, m=None, n=10, radii=None, capuchon=True):
    """Tube économe en triangles le long d'une polyligne (rayons variables possibles)."""
    pts = [Vector(p) for p in points]
    bm = bmesh.new()
    prev = None
    anneaux = []
    for i, p in enumerate(pts):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == len(pts) - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        t.normalize()
        if prev is None:
            a = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
            u = t.cross(a).normalized()
        else:
            u = (prev - prev.dot(t) * t).normalized()
        w = t.cross(u)
        prev = u
        rr = radii[i] if radii else r
        anneaux.append([bm.verts.new(p + rr * (math.cos(k * math.tau / n) * u + math.sin(k * math.tau / n) * w)) for k in range(n)])
    for a, b in zip(anneaux, anneaux[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    if capuchon:
        bm.faces.new(anneaux[0][::-1])
        bm.faces.new(anneaux[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("tube2")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("tube2", me)
    bpy.context.collection.objects.link(o)
    return _lisser(o, m)


def lisse_total(o):
    for md in list(o.modifiers):
        o.modifiers.remove(md)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.shade_smooth()
    o.select_set(False)
    return o


def joindre(objs):
    """Joint des objets de même matériau en un seul (moins de nœuds, GLB plus léger)."""
    objs = [o for o in objs if o.name in bpy.data.objects]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    r = bpy.context.active_object
    r.select_set(False)
    return r


def deformer(o, f):
    """Applique f(Vector) -> Vector à chaque sommet."""
    for v in o.data.vertices:
        v.co = f(v.co.copy())
    o.data.update()
    return o


def booleen(o, coupe, op="DIFFERENCE"):
    """Applique une opération booléenne exacte et supprime l'outil de coupe."""
    md = o.modifiers.new("bool", "BOOLEAN")
    md.operation = op
    md.object = coupe
    md.solver = "EXACT"
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(coupe)
    return o


def fusionner(objs, voxel, lisse=2):
    """Joint les objets et refond le tout en une surface organique continue (remaillage voxel)."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    for md in list(o.modifiers):
        o.modifiers.remove(md)
    md = o.modifiers.new("remesh", "REMESH")
    md.mode = "VOXEL"
    md.voxel_size = voxel
    md.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=md.name)
    md = o.modifiers.new("lisse", "SMOOTH")
    md.factor = 0.6
    md.iterations = lisse
    bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.ops.object.shade_smooth()
    o.select_set(False)
    return o


def rrect(w, h, r, n=5):
    """Contour de rectangle à coins arrondis."""
    pts = []
    for cx_, cy_, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx_ + r * math.cos(a), cy_ + r * math.sin(a)))
    return pts


def rev_s(profil, m, s=1.0, pos=(0, 0, 0), n=48, ferme=False):
    pr = [(r * s, z * s) for r, z in profil]
    if ferme:
        pr.append(pr[0])
    return revolution(pr, m, n=n, pos=pos)


def BOIS():
    return mat("bois", (0.40, 0.25, 0.12), 0.0, 0.45, vernis=0.35)


def NOIR():
    return PLASTIQUE((0.05, 0.05, 0.055), 0.4, "noir")


def PLATRE():
    return mat("platre", (0.93, 0.92, 0.89), 0.0, 0.55)


# ─────────── ADN ───────────

def adn():
    bois, lai = BOIS(), LAITON()
    cylindre(0.080, 0.012, (0, 0, 0.006), bois, n=72, chanfrein=0.0025)
    cylindre(0.070, 0.012, (0, 0, 0.018), bois, n=72, chanfrein=0.0025)
    tore(0.0702, 0.0014, (0, 0, 0.012), lai, n=60)
    cylindre(0.055, 0.003, (0, 0, 0.0255), lai, n=64, chanfrein=0.0008)
    H, R, tours, z0 = 0.27, 0.036, 2.6, 0.042
    N = 48

    def pt(t, ph):
        a = tours * math.tau * t + ph
        return (R * math.cos(a), R * math.sin(a), z0 + H * t)

    for ph in (0.0, PI):
        tube2([pt(i / N, ph) for i in range(N + 1)], 0.0042, lai, n=8)
        for t in (0.0, 1.0):
            p = pt(t, ph)
            sphere(0.0046, p, lai, n=16)
    for ph in (0.0, PI):
        p = pt(0, ph)
        barre((p[0], p[1], 0.027), (p[0], p[1], z0), 0.0028, lai, n=12)
    couleurs = [PEINT((0.85, 0.15, 0.12), 0.3, "rA"), PEINT((0.95, 0.75, 0.1), 0.3, "rT"),
                PEINT((0.15, 0.4, 0.8), 0.3, "rG"), PEINT((0.2, 0.65, 0.3), 0.3, "rC")]
    paires = [(0, 1), (1, 0), (2, 3), (3, 2)]
    rnd = random.Random(7)
    paire = 0
    for i in range(1, 26):
        t = i / 26
        a, b = Vector(pt(t, 0.0)), Vector(pt(t, PI))
        pa = paires[rnd.randrange(4)]
        mid = (a + b) / 2
        barre(a, mid, 0.0022, couleurs[pa[0]], n=6)
        barre(mid, b, 0.0022, couleurs[pa[1]], n=6)
        sphere(0.0034, tuple(a), lai, n=8)
        sphere(0.0034, tuple(b), lai, n=8)


# ─────────── Seringue ───────────

def seringue():
    acier, verre, blanc, cao, orange = ACIER(), mat("verre_s", (0.9, 0.95, 1.0), 0.0, 0.04, alpha=0.22), PLASTIQUE((0.95, 0.95, 0.93), 0.4, "blanc"), CAOUTCHOUC(), PEINT((0.95, 0.45, 0.08), 0.4, "orange")
    # plateau
    boite((0.215, 0.125, 0.004), (0, 0, 0.002), acier, chanfrein=0.0012)
    for sx in (-1, 1):
        boite((0.003, 0.125, 0.010), (sx * 0.1055, 0, 0.007), acier, chanfrein=0.001)
    for sy in (-1, 1):
        boite((0.215, 0.003, 0.010), (0, sy * 0.061, 0.007), acier, chanfrein=0.001)
    z = 0.004 + 0.0105
    y = 0.022
    # corps gradué
    cx(0.0095, 0.09, (0, y, z), verre, n=48)
    cx(0.0098, 0.003, (-0.0435, y, z), verre, n=48)
    for i in range(-3, 4):
        cx(0.00962, 0.00022 if i else 0.0004, (i * 0.0116, y, z), cao, n=40)
    cone_entre((0.045, y, z), (0.0525, y, z), 0.0095, 0.0048, verre, n=48)
    cx(0.0045, 0.012, (0.0575, y, z), blanc, n=24, r2=0.0034)
    cx(0.0068, 0.0085, (0.0555, y, z), verre, n=24)
    # collerette
    ell((-0.0445, y, z), (0.0016, 0.0185, 0.0105), blanc, n=40)
    # piston : joint caoutchouc et tige en croix
    cx(0.0088, 0.004, (-0.0120, y, z), cao, n=32, chanfrein=0.0008)
    cx(0.0086, 0.0035, (-0.0045, y, z), cao, n=32, chanfrein=0.0008)
    cx(0.0070, 0.0100, (-0.0083, y, z), cao, n=32)
    boite((0.100, 0.0012, 0.0140), (-0.0675, y, z), blanc, chanfrein=0.0003)
    boite((0.100, 0.0140, 0.0012), (-0.0675, y, z), blanc, chanfrein=0.0003)
    cx(0.0103, 0.0028, (-0.1180, y, z), blanc, n=40, chanfrein=0.0008)
    # aiguille et capuchon posés à côté
    u = Vector((1, 0.12, 0)).normalized()
    A0 = Vector((-0.032, -0.024, 0.004 + 0.0055))
    cone_entre(A0, A0 + u * 0.012, 0.0055, 0.0030, blanc, n=24)
    cone_entre(A0 + u * 0.011, A0 + u * 0.013, 0.0042, 0.0042, blanc, n=24)
    barre(A0 + u * 0.012, A0 + u * 0.052, 0.0007, acier, n=10)
    cone_entre(A0 + u * 0.052, A0 + u * 0.0555, 0.0007, 0.00012, acier, n=10)
    v = Vector((1, -0.04, 0)).normalized()
    C0 = Vector((-0.022, -0.049, 0.004 + 0.0058))
    cone_entre(C0, C0 + v * 0.052, 0.0053, 0.0036, orange, n=32, chanfrein=0.0004)
    cone_entre(C0 + v * 0.0, C0 + v * 0.004, 0.0066, 0.0066, orange, n=32, chanfrein=0.0006)
    cone_entre(C0 - v * 0.0001, C0 + v * 0.0004, 0.0043, 0.0043, cao, n=24)
    cone_entre(C0 + v * 0.052, C0 + v * 0.0535, 0.0030, 0.0030, orange, n=16)


# ─────────── Flacon ───────────

def _flacon(pos, s, cap):
    verre = VERRE(nom="verre")
    liquide = mat("liquide", (0.97, 0.95, 0.82), 0.0, 0.05, transmission=0.85)
    gris = PLASTIQUE((0.42, 0.43, 0.44), 0.7, "gris")
    alu, papier = ALU(), PLASTIQUE((0.95, 0.94, 0.9), 0.7, "papier")
    x, y = pos
    p = (x, y, 0)
    ext = [(0, 0), (0.0105, 0), (0.0122, 0.0014), (0.0125, 0.003), (0.0125, 0.034), (0.0119, 0.0385), (0.0088, 0.0425),
           (0.0088, 0.0458), (0.0098, 0.0458), (0.0098, 0.0488), (0.0086, 0.0488), (0.0076, 0.0485), (0.0076, 0.0425),
           (0.0113, 0.0382), (0.0113, 0.0035), (0.0105, 0.0022), (0, 0.0022)]
    rev_s(ext, verre, s, p, n=56)
    liq = [(0, 0.0024), (0.0108, 0.0024), (0.0111, 0.0036), (0.0111, 0.0300), (0.0102, 0.0314), (0, 0.0314)]
    rev_s(liq, liquide, s, p, n=48)
    bouchon = [(0, 0.0420), (0.0074, 0.0420), (0.0074, 0.0488), (0.0094, 0.0490), (0.0094, 0.0500), (0, 0.0500)]
    rev_s(bouchon, gris, s, p, n=40)
    sertie = [(0.0101, 0.0436), (0.0105, 0.0440), (0.0105, 0.0505), (0.0100, 0.0514), (0.0061, 0.0514), (0.0061, 0.0507), (0.0097, 0.0507), (0.0097, 0.0436)]
    rev_s(sertie, alu, s, p, n=56, ferme=True)
    flip = [(0, 0.0506), (0.0060, 0.0506), (0.0060, 0.0514), (0.0096, 0.0514), (0.0097, 0.0518), (0.0097, 0.0530), (0.0091, 0.0535), (0, 0.0535)]
    rev_s(flip, cap, s, p, n=56)
    ruban = [(0.01258, 0.0100), (0.01276, 0.0102), (0.01276, 0.0298), (0.01258, 0.0300)]
    rev_s(ruban, papier, s, p, n=56, ferme=True)
    rev_s([(0.01270, 0.0170), (0.01286, 0.0172), (0.01286, 0.0225), (0.01270, 0.0227)], cap, s, p, n=56, ferme=True)


def flacon():
    cap = PEINT((0.1, 0.62, 0.62), 0.3, "capsule")
    _flacon((-0.019, 0.004), 1.0, cap)
    _flacon((0.022, -0.012), 0.74, cap)


# ─────────── Plaquette de gélules ───────────

def _capsule(pos, L, r, yaw, m1, m2, tilt=0.0):
    r2 = r * 0.965
    Lc = L / 2 - r

    def moitie(rr, m, sens):
        pr = [(0, 0), (rr, 0), (rr, Lc)]
        for k in range(1, 7):
            a = k / 6 * PI / 2
            pr.append((rr * math.cos(a), Lc + rr * math.sin(a)))
        o = revolution(pr, m, n=24)
        o.location = pos
        o.rotation_euler = (Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(tilt, 4, "Y") @ Matrix.Rotation(sens * PI / 2, 4, "Y")).to_euler()
        return o

    moitie(r, m1, 1)
    moitie(r2, m2, -1)


def pilule():
    alu = ALU()
    verre = mat("dome", (0.9, 0.95, 1.0), 0.0, 0.05, alpha=0.28)
    rouge = PEINT((0.8, 0.12, 0.1), 0.25, "caps_rouge")
    creme = PEINT((0.95, 0.9, 0.75), 0.3, "caps_creme")
    bleu = PEINT((0.15, 0.35, 0.78), 0.25, "caps_bleu")
    blanc = PLASTIQUE((0.96, 0.96, 0.94), 0.55, "comprime")
    yb = 0.012
    extrusion(rrect(0.128, 0.078, 0.007), 0.0008, alu, pos=(0, yb, 0.0004), chanfrein=0.0002)
    extrusion(rrect(0.122, 0.072, 0.006), 0.0006, verre, pos=(0, yb, 0.0011), chanfrein=0.0001)
    boite((0.12, 0.0045, 0.0003), (0, yb, 0.00085), rouge, chanfrein=0.00005)
    for cxp in (-0.043, -0.0145, 0.0145, 0.043):
        for k, cyp in enumerate((-0.0185, 0.0185)):
            d = ell((cxp, yb + cyp, 0.0014), (0.0128, 0.0070, 0.0090), verre, n=28)
            deformer(d, lambda v: Vector((v.x, v.y, max(v.z - 0.0014, 0.0) + 0.0014)))
            _capsule((cxp, yb + cyp, 0.0052), 0.0185, 0.0034, 0.0, rouge if k else bleu, creme)
    _capsule((-0.032, -0.052, 0.0036), 0.020, 0.0036, 0.35, rouge, creme)
    _capsule((0.008, -0.050, 0.0036), 0.020, 0.0036, -0.5, bleu, creme)
    t = cylindre(0.0058, 0.0034, (0.052, -0.045, 0.0017), blanc, n=40, chanfrein=0.0012)
    coupe = boite((0.0016, 0.016, 0.0016), (0.052, -0.045, 0.0034), None, chanfrein=0, rot=(0, PI / 4, 0))
    booleen(t, coupe)



# ─────────── Cœur ───────────

def _vent(d):
    x, y, z = d
    a, b, c = 0.043, 0.037, 0.058
    t = max(0.0, -z)
    k = 1 - 0.62 * t ** 1.3
    gauche = 1 + 0.12 * x
    px = x * a * k * gauche + 0.014 * t ** 1.2
    py = y * b * k - 0.010 * t
    pz = z * c
    py *= 1 + 0.04 * math.sin(6 * x + 2 * z)
    return Vector((px, py, pz))


def _surf(dirs, off=0.0018):
    pts = []
    for d in dirs:
        d = Vector(d).normalized()
        p = _vent(d)
        pts.append(p + p.normalized() * off)
    return pts


def _chemin(cles, n=12):
    out = []
    for a, b in zip(cles, cles[1:]):
        a, b = Vector(a), Vector(b)
        for i in range(n):
            out.append(a.lerp(b, i / n))
    out.append(Vector(cles[-1]))
    return out


def coeur():
    muscle = mat("myocarde", (0.72, 0.2, 0.18), 0.0, 0.42, vernis=0.5)
    art = mat("artere", (0.85, 0.1, 0.1), 0.0, 0.4, vernis=0.4)
    veine = mat("veine", (0.2, 0.32, 0.78), 0.0, 0.4, vernis=0.4)
    graisse = mat("graisse", (0.9, 0.72, 0.35), 0.0, 0.6)
    noir, chrome = NOIR(), CHROME()
    Z = 0.115
    off = Vector((0, 0, Z))
    v = sphere(1.0, (0, 0, 0), muscle, n=64)
    deformer(v, lambda p: _vent(p.normalized()) * (1 + 0.012 * math.sin(40 * p.x + 17 * p.z) * math.cos(30 * p.y)))
    v.location = (0, 0, Z)
    # oreillettes
    ell(off + Vector((-0.034, -0.002, 0.043)), (0.026, 0.024, 0.026), muscle, n=40)
    ell(off + Vector((0.010, 0.026, 0.048)), (0.030, 0.020, 0.020), muscle, n=40)
    o = ell(off + Vector((-0.020, -0.030, 0.056)), (0.017, 0.012, 0.016), muscle, n=28)
    o.rotation_euler = (0, 0.5, 0.5)
    o = ell(off + Vector((0.034, -0.018, 0.052)), (0.018, 0.011, 0.014), muscle, n=28)
    o.rotation_euler = (0, -0.6, -0.5)

    def tub(pts, r, m, rr=None, n=14):
        return tube2([off + Vector(p) for p in pts], r, m, n=n, radii=rr)

    # aorte et ses trois branches
    arc = [(0.004, -0.004, 0.040), (0.002, -0.002, 0.070), (0.006, 0.002, 0.092), (0.020, 0.010, 0.106), (0.038, 0.024, 0.098),
           (0.047, 0.034, 0.075), (0.048, 0.038, 0.040), (0.046, 0.040, 0.005)]
    tub(arc, 0.0105, art, n=20)
    for p, q, r in (((0.004, 0.003, 0.099), (-0.005, 0.004, 0.132), 0.0042), ((0.016, 0.011, 0.105), (0.014, 0.012, 0.140), 0.0033),
                    ((0.029, 0.019, 0.103), (0.036, 0.018, 0.134), 0.0038)):
        tub([p, q], r, art, n=12)
    # tronc pulmonaire et branches
    tub([(-0.004, -0.028, 0.045), (-0.002, -0.026, 0.065), (0.006, -0.016, 0.084), (0.010, -0.008, 0.090)], 0.0095, veine, n=20)
    tub([(0.010, -0.008, 0.090), (0.034, 0.004, 0.096), (0.060, 0.020, 0.091)], 0.0065, veine, n=14)
    tub([(0.010, -0.008, 0.090), (-0.015, 0.008, 0.096), (-0.046, 0.020, 0.092)], 0.0065, veine, n=14)
    # veines caves, veines pulmonaires
    tub([(-0.034, -0.004, 0.058), (-0.036, -0.002, 0.095), (-0.036, 0.000, 0.128)], 0.0088, veine, n=18)
    tub([(-0.036, 0.006, 0.020), (-0.038, 0.010, -0.010), (-0.038, 0.012, -0.045)], 0.0092, veine, n=18)
    tub([(0.040, 0.026, 0.056), (0.058, 0.034, 0.062), (0.074, 0.040, 0.066)], 0.0055, art, n=12)
    tub([(0.036, 0.030, 0.042), (0.056, 0.038, 0.038), (0.072, 0.044, 0.036)], 0.0055, art, n=12)
    tub([(-0.004, 0.032, 0.058), (-0.030, 0.042, 0.068), (-0.050, 0.048, 0.070)], 0.0055, art, n=12)
    # coronaires sur la surface
    lad = _chemin([(0.05, -0.85, 0.55), (0.12, -0.8, 0.2), (0.2, -0.65, -0.3), (0.3, -0.45, -0.8)], 6)
    tub(_surf(lad, 0.0012), 0.0036, graisse, n=8)
    tub(_surf(lad, 0.0024), 0.0017, art, n=8)
    rca = _chemin([(-0.55, -0.75, 0.3), (-0.82, -0.2, 0.18), (-0.86, 0.35, 0.05), (-0.5, 0.8, -0.2)], 6)
    tub(_surf(rca, 0.0012), 0.0033, graisse, n=8)
    tub(_surf(rca, 0.0023), 0.0016, art, n=8)
    cir = _chemin([(0.5, -0.78, 0.35), (0.88, -0.2, 0.2), (0.8, 0.45, 0.15), (0.5, 0.78, 0.1)], 6)
    tub(_surf(cir, 0.0020), 0.0015, art, n=8)
    vcar = _chemin([(0.08, -0.84, 0.5), (0.3, -0.5, -0.2), (0.4, -0.3, -0.75)], 6)
    tub(_surf(vcar, 0.0022), 0.0014, veine, n=8)
    for i in (2, 4, 6):
        a = Vector(lad[i])
        b = Vector(lad[i]) + Vector((0.28, 0.0, -0.12))
        tub(_surf(_chemin([a, b], 4), 0.0018), 0.0011, art, n=8)
        b2 = Vector(lad[i]) + Vector((-0.25, -0.02, -0.1))
        tub(_surf(_chemin([a, b2], 4), 0.0018), 0.0011, art, n=8)
    # support
    cylindre(0.065, 0.012, (0, 0, 0.006), noir, n=64, chanfrein=0.003)
    tore(0.0655, 0.0011, (0, 0, 0.0095), chrome, n=64)
    barre((0, 0.05, 0.010), (0, 0.05, 0.092), 0.0042, chrome, n=16)
    barre((0, 0.05, 0.092), (0, 0.030, 0.111), 0.0042, chrome, n=16)
    sphere(0.0055, (0, 0.05, 0.092), chrome, n=16)
    cylindre(0.0075, 0.004, (0, 0.0296, 0.1115), chrome, n=20, rot=(PI / 2.2, 0, 0))


# ─────────── Cerveau ───────────

def _gyri(p):
    s = (math.sin(190 * p.y + 2.2 * math.sin(100 * p.x + 80 * p.z))
         + 0.8 * math.sin(160 * p.z + 2.2 * math.sin(110 * p.y + 70 * p.x))
         + 0.6 * math.sin(170 * p.x + 2.2 * math.sin(90 * p.z + 80 * p.y)))
    return s / 2.4


def _hemi(side, m):
    o = sphere(1.0, (0, 0, 0), m, n=92)
    cxx = side * 0.0385

    def f(v):
        d = v.normalized()
        p = Vector((d.x * 0.037, d.y * 0.085 * (1 + 0.05 * d.y), d.z * 0.052))
        if p.z < -0.005:
            p.z = -0.005 + (p.z + 0.005) * 0.6
        if p.z < 0.0:
            p.x *= 1 + 0.12 * (-p.z / 0.03) * (1 if d.y < 0.2 else 0.4)
        # fissures et sillons
        lat = abs(p.x)
        sylv = 0.006 * math.exp(-((p.z + 0.004 - 0.08 * (p.y + 0.01)) / 0.005) ** 2) * min(1.0, lat / 0.03) * (1 if -0.05 < p.y < 0.05 else 0.0)
        cent = 0.005 * math.exp(-((p.y - 0.004 + 0.25 * (p.z - 0.02)) / 0.0035) ** 2) * (1 if p.z > 0.012 else 0.0)
        g = _gyri(p + Vector((cxx, 0, 0)))
        sillon = 0.0042 / (1 + (g / 0.35) ** 2)
        k = max(0.75, 1 - (sillon + sylv + cent) / 0.05)
        p = p * k
        p.x += cxx
        if side > 0:
            p.x = max(p.x, 0.0025)
        else:
            p.x = min(p.x, -0.0025)
        return p + Vector((0, 0, 0.0))

    deformer(o, f)
    return lisse_total(o)


def cerveau():
    cortex = mat("cortex", (0.88, 0.62, 0.6), 0.0, 0.5, vernis=0.35)
    cervelet = mat("cervelet", (0.78, 0.5, 0.48), 0.0, 0.55)
    tronc = mat("tronc", (0.92, 0.78, 0.68), 0.0, 0.5)
    noir, chrome = NOIR(), CHROME()
    Zc = 0.095
    for side in (-1, 1):
        o = _hemi(side, cortex)
        o.location = (0, 0, Zc)
    c = lisse_total(ell((0, 0.072, Zc - 0.024), (0.048, 0.032, 0.025), cervelet, n=56))
    deformer(c, lambda p: Vector((p.x, p.y, p.z)) * (1 + 0.03 * math.cos(math.tau * p.z / 0.0055)))
    ell((0, 0.030, Zc - 0.036), (0.016, 0.018, 0.016), tronc, n=24)
    tube2([(0, 0.034, Zc - 0.040), (0, 0.040, Zc - 0.065), (0, 0.047, Zc - 0.084)], 0.0095, tronc, n=16, radii=[0.0105, 0.009, 0.0075])
    cylindre(0.017, 0.010, (0, 0.047, 0.016), noir, n=32, chanfrein=0.002)
    cylindre(0.065, 0.012, (0, 0.02, 0.006), noir, n=64, chanfrein=0.003)
    tore(0.0655, 0.0011, (0, 0.02, 0.0095), chrome, n=64)
    cylindre(0.0120, 0.010, (0, 0.047, 0.0125), chrome, n=32, chanfrein=0.001)


# ─────────── Œil ───────────

def oeil():
    scl = mat("sclere", (0.95, 0.93, 0.88), 0.0, 0.4, vernis=0.2)
    chor = mat("choroide", (0.35, 0.1, 0.08), 0.0, 0.5)
    ret = mat("retine", (0.9, 0.45, 0.35), 0.0, 0.5)
    iris = mat("iris", (0.2, 0.48, 0.68), 0.0, 0.4)
    verre = mat("cornee", (0.9, 0.95, 1.0), 0.0, 0.04, alpha=0.3)
    noir = NOIR()
    R = 0.04
    E = Vector((0, 0, 0.078))

    def coupe_quart():
        return boite((0.08, 0.1, 0.08), tuple(E + Vector((0.04, -0.0335 + 0.05, 0.04))), None, chanfrein=0)

    def trou_avant(r):
        return cy(r, 0.03, tuple(E + Vector((0, -0.04, 0))), None, n=40)

    def coque(Re, t, m, trou):
        a = sphere(Re, tuple(E), m, n=60)
        b = sphere(Re - t, tuple(E), None, n=60)
        booleen(a, b)
        booleen(a, trou_avant(trou))
        booleen(a, coupe_quart())
        return a

    coque(R, 0.0024, scl, 0.0155)
    coque(R - 0.0024, 0.0011, chor, 0.0135)
    coque(R - 0.0035, 0.0007, ret, 0.0130)
    # cornée : calotte sphérique
    rc, yc = 0.0195, -0.027
    th = math.radians(58)
    ext = [(rc * math.sin(th * k / 14), rc * math.cos(th * k / 14)) for k in range(15)]
    inn = [((rc - 0.0012) * math.sin(th * k / 14), (rc - 0.0012) * math.cos(th * k / 14)) for k in range(14, -1, -1)]
    cor = revolution(ext + inn + [ext[0]], verre, n=48)
    cor.location = tuple(E + Vector((0, yc, 0)))
    cor.rotation_euler = (PI / 2, 0, 0)
    # iris et pupille
    pr = [(0.0048, 0.0004), (0.0100, 0.0), (0.0152, 0.0006), (0.0152, 0.0014), (0.0100, 0.0010), (0.0048, 0.0012), (0.0048, 0.0004)]
    ir = revolution(pr, iris, n=48)
    ir.location = tuple(E + Vector((0, -0.0346, 0)))
    ir.rotation_euler = (PI / 2, 0, 0)
    cy(0.0056, 0.0006, tuple(E + Vector((0, -0.0328, 0))), noir, n=24)
    # cristallin coupé
    c = ell(tuple(E + Vector((0, -0.0300, 0))), (0.0075, 0.0050, 0.0075), verre, n=36)
    booleen(c, coupe_quart())
    # nerf optique
    tube2([E + Vector(p) for p in ((-0.007, 0.0345, -0.002), (-0.011, 0.058, -0.004), (-0.012, 0.085, -0.010))], 0.0045, scl, n=16, radii=[0.0052, 0.0046, 0.0040])
    # muscles
    for az in (135, 225, 315):
        a = math.radians(az)
        pts = []
        rad = []
        for k in range(10):
            ph = math.radians(38 + 76 * k / 9)
            pts.append(E + Vector((math.sin(ph) * math.cos(a), -math.cos(ph), math.sin(ph) * math.sin(a))) * (R + 0.0008))
            rad.append(0.0014 + 0.0016 * math.sin(math.pi * k / 9))
        tube2(pts, 0.002, ret, n=10, radii=rad)
    # support
    cylindre(0.05, 0.012, (0, 0, 0.006), noir, n=64, chanfrein=0.003)
    barre((0, 0.004, 0.012), (0, 0.004, 0.0405), 0.0055, noir, n=20)
    tore(0.0075, 0.002, (0, 0.004, 0.0385), noir, n=24)



# ─────────── Main myoélectrique ───────────

def _chaine(M0, segs, shell, gun, noir):
    """Doigt articulé : segs = [(L, largeur, profondeur, angle_flexion)]."""
    M = M0.copy()
    for L, w, d, ang in segs:
        M = M @ Matrix.Rotation(math.radians(ang), 4, "X")
        pivot = M.translation.copy()
        ax = M.to_3x3() @ Vector((1, 0, 0))
        cx(0.0072 if w > 0.017 else 0.0066, w + 0.003, tuple(pivot), gun, n=20)
        c = M @ Vector((0, 0, L / 2))
        boite((w, d, L - 0.001), tuple(c), shell, chanfrein=0.0035, rot=tuple(M.to_euler()))
        # patin de caoutchouc côté paume
        pad = M @ Vector((0, -d / 2 - 0.0004, L * 0.5))
        boite((w - 0.005, 0.0035, L * 0.72), tuple(pad), noir, chanfrein=0.001, rot=tuple(M.to_euler()))
        M = M @ Matrix.Translation((0, 0, L))


def main():
    shell = PEINT((0.93, 0.93, 0.92), 0.35, "coque")
    noir = PLASTIQUE((0.05, 0.05, 0.055), 0.6, "gomme")
    carbone = PLASTIQUE((0.09, 0.095, 0.1), 0.45, "carbone")
    alu, gun = ALU(), mat("gunmetal", (0.28, 0.29, 0.31), 1.0, 0.35)
    led = LUMIERE((0.2, 0.6, 1.0), 3.0)
    # socle et emboîture
    cylindre(0.062, 0.012, (0, 0, 0.006), carbone, n=64, chanfrein=0.003)
    tore(0.0625, 0.0011, (0, 0, 0.0095), alu, n=64)
    revolution([(0.0, 0.012), (0.044, 0.012), (0.045, 0.016), (0.040, 0.040), (0.032, 0.066), (0.030, 0.072), (0.0, 0.072)], carbone, n=56)
    tore(0.0385, 0.0012, (0, 0, 0.038), alu, n=56)
    tore(0.0315, 0.0010, (0, 0, 0.060), alu, n=56)
    for a in (-40, 40):
        r = math.radians(a)
        barre((0.0385 * math.sin(r), -0.0385 * math.cos(r), 0.050), (0.0422 * math.sin(r), -0.0422 * math.cos(r), 0.050), 0.0058, alu, n=24)
    cylindre(0.0345, 0.008, (0, 0, 0.076), alu, n=56, chanfrein=0.0012)
    sphere(0.0022, (0, -0.0345, 0.076), led, n=12)
    # paume
    boite((0.060, 0.026, 0.024), (0, 0, 0.088), shell, chanfrein=0.006)
    boite((0.086, 0.026, 0.070), (0, 0, 0.125), shell, chanfrein=0.007)
    boite((0.072, 0.0038, 0.058), (0, -0.0140, 0.118), noir, chanfrein=0.0012)
    boite((0.020, 0.0038, 0.030), (0.034, -0.0135, 0.092), noir, chanfrein=0.0012, rot=(0, 0.5, 0))
    for sx in (-1, 1):
        for z in (0.100, 0.150):
            cy(0.0020, 0.0014, (sx * 0.034, 0.0133, z), gun, n=12, chanfrein=0.0004)
    boite((0.050, 0.0012, 0.030), (0, 0.0132, 0.128), carbone, chanfrein=0.0004)
    # barre de jointures
    cx(0.0085, 0.092, (0, 0, 0.1555), gun, n=24)
    doigts = [("index", 0.0285, [(0.042, 0.0185, 0.0165, 8), (0.027, 0.0185, 0.0160, 22), (0.023, 0.0175, 0.0155, 16)]),
              ("majeur", 0.0095, [(0.047, 0.019, 0.0165, 10), (0.030, 0.019, 0.0160, 26), (0.023, 0.0180, 0.0155, 18)]),
              ("annulaire", -0.0095, [(0.043, 0.0185, 0.0165, 14), (0.028, 0.0185, 0.0160, 28), (0.022, 0.0175, 0.0155, 20)]),
              ("auriculaire", -0.0285, [(0.033, 0.0165, 0.0155, 18), (0.022, 0.0165, 0.0150, 32), (0.019, 0.0155, 0.0145, 22)])]
    for nom, x, segs in doigts:
        _chaine(Matrix.Translation((x, 0, 0.1555)), segs, shell, gun, noir)
    Mt = Matrix.Translation((0.039, -0.008, 0.106)) @ Matrix.Rotation(math.radians(38), 4, "Y")
    ell((0.040, -0.006, 0.098), (0.015, 0.013, 0.026), shell, n=28)
    _chaine(Mt, [(0.028, 0.021, 0.018, 14), (0.032, 0.019, 0.017, 20), (0.026, 0.017, 0.016, 26)], shell, gun, noir)


# ─────────── Virus ───────────

def virus():
    memb = mat("membrane", (0.38, 0.72, 0.62), 0.0, 0.45, vernis=0.3)
    tige = mat("tige", (0.85, 0.9, 0.8), 0.0, 0.5)
    tete = PEINT((0.88, 0.2, 0.15), 0.3, "tete")
    noir, chrome = NOIR(), CHROME()
    Rc = 0.05
    Zc = 0.165
    c = sphere(1.0, (0, 0, 0), memb, n=48)
    deformer(c, lambda p: p.normalized() * Rc * (1 + 0.028 * (math.cos(520 * p.x * 0.05 * 20) + math.cos(520 * p.y * 0.05 * 20) + math.cos(520 * p.z * 0.05 * 20)) / 3))
    c.location = (0, 0, Zc)
    N = 44
    avant = set(bpy.context.scene.objects)
    for i in range(N):
        zz = 1 - 2 * (i + 0.5) / N
        rr = math.sqrt(1 - zz * zz)
        a = i * PI * (3 - math.sqrt(5))
        d = Vector((rr * math.cos(a), rr * math.sin(a), zz))
        if d.z < -0.78:
            continue
        base = Vector((0, 0, Zc)) + d * (Rc - 0.002)
        mid = Vector((0, 0, Zc)) + d * (Rc + 0.014)
        fin = Vector((0, 0, Zc)) + d * (Rc + 0.021)
        cone_entre(base, mid, 0.0028, 0.0017, tige, n=10)
        cone_entre(mid, fin, 0.0028, 0.0070, tete, n=8)
        sphere(0.0070, tuple(fin), tete, n=8)
    nouveaux = [o for o in bpy.context.scene.objects if o not in avant]
    l1 = [o for o in nouveaux if o.data.materials[0] == tige]
    l2 = [o for o in nouveaux if o.data.materials[0] == tete]
    joindre(l1)
    joindre(l2)
    cylindre(0.042, 0.010, (0, 0, 0.005), noir, n=56, chanfrein=0.002)
    barre((0, 0, 0.010), (0, 0, Zc - Rc + 0.004), 0.0024, chrome, n=14)
    cylindre(0.0065, 0.006, (0, 0, 0.013), chrome, n=20, chanfrein=0.0008)


# ─────────── Cellule ───────────

def cellule():
    memb = mat("membrane_c", (0.96, 0.72, 0.68), 0.0, 0.2, transmission=0.55)
    nuc = mat("noyau", (0.35, 0.4, 0.85), 0.0, 0.35, transmission=0.2)
    nucleole = PEINT((0.35, 0.12, 0.45), 0.4, "nucleole")
    mito = PEINT((0.95, 0.5, 0.15), 0.35, "mito")
    reti = PEINT((0.2, 0.72, 0.68), 0.35, "reticulum")
    noir, chrome = NOIR(), CHROME()
    C = Vector((0, 0, 0.088))
    zs = -0.004  # dessus du cytoplasme (relatif)

    def coupe_coque():
        return boite((0.2, 0.1 + 0.012, 0.2), tuple(C + Vector((0, -0.05 + 0.012 / 2 * 0 + 0.006 - 0.0, 0.1 + zs))), None, chanfrein=0)

    # membrane : coque évidée, ouverte devant et au-dessus
    a = sphere(0.075, tuple(C), memb, n=48)
    booleen(a, sphere(0.0725, tuple(C), None, n=48))
    booleen(a, coupe_coque())
    # plancher de cytoplasme
    s = sphere(0.0725, tuple(C), memb, n=48)
    booleen(s, boite((0.2, 0.2, 0.1), tuple(C + Vector((0, 0, zs - 0.05 + 0.0))), None, chanfrein=0), "INTERSECT")
    # noyau et nucléole
    N = C + Vector((0.0, 0.012, 0.020))
    n1 = sphere(0.024, tuple(N), nuc, n=48)
    booleen(n1, sphere(0.0225, tuple(N), None, n=48))
    booleen(n1, boite((0.05, 0.05, 0.05), tuple(N + Vector((0.025, -0.025 + 0.0, 0.025))), None, chanfrein=0))
    sphere(0.0085, tuple(N + Vector((-0.002, 0.003, 0.002))), nucleole, n=28)
    rnd = random.Random(3)
    for i in range(34):
        zz = 1 - 2 * (i + 0.5) / 34
        rr = math.sqrt(1 - zz * zz)
        ang = i * PI * (3 - math.sqrt(5))
        d = Vector((rr * math.cos(ang), rr * math.sin(ang), zz))
        if d.x > 0 and d.y < 0 and d.z > 0:
            continue
        sphere(0.0017, tuple(N + d * 0.0242), nuc, n=8)
    # mitochondries
    def mt(pos, yaw):
        o = ell((0, 0, 0), (0.0155, 0.0068, 0.0068), mito, n=28)
        deformer(o, lambda p: Vector((p.x, p.y * (1 + 0.1 * math.sin(math.tau * p.x / 0.0042)), p.z * (1 + 0.1 * math.sin(math.tau * p.x / 0.0042)))))
        o.location = pos
        o.rotation_euler = (0, 0, yaw)
    base_z = C.z + zs + 0.0062
    for (x, y, yaw) in ((-0.032, -0.025, 0.6), (0.040, -0.020, -0.4), (0.028, 0.030, 1.9), (-0.012, -0.040, 0.1), (0.012, -0.044, -0.2)):
        mt((x, y, base_z), yaw)
    # réticulum : feuillets ondulés empilés
    for i in range(5):
        o = ell((0, 0, 0), (0.0022, 0.021, 0.0135), reti, n=28)
        deformer(o, lambda p: Vector((p.x + 0.0028 * math.sin(p.y * 300), p.y, p.z)))
        o.location = (-0.053 + i * 0.0052 + 0.0, 0.016, C.z + zs + 0.0132)
    # Golgi : plaques arquées empilées
    for i in range(4):
        o = ell((0, 0, 0), (0.0165, 0.0085, 0.0027), reti, n=24)
        deformer(o, lambda p: Vector((p.x, p.y + 25 * p.x * p.x - 0.002, p.z)))
        o.location = (0.040, 0.032, C.z + zs + 0.0027 + i * 0.0052)
    for (x, y) in ((-0.025, -0.044), (0.060, 0.0), (0.020, 0.050)):
        sphere(0.0048, (x, y, C.z + zs + 0.0048), nucleole, n=16)
    # socle
    cylindre(0.062, 0.012, (0, 0, 0.006), noir, n=64, chanfrein=0.003)
    tore(0.030, 0.0065, (0, 0, 0.0175), noir, n=48)
    tore(0.0625, 0.0011, (0, 0, 0.0095), chrome, n=64)



# ─────────── Visage ───────────

def _creux(o, c, rad, prof, d=(0, 1, 0)):
    c, d = Vector(c), Vector(d).normalized()
    for v in o.data.vertices:
        q = v.co - c
        t = math.sqrt((q.x / rad[0]) ** 2 + (q.y / rad[1]) ** 2 + (q.z / rad[2]) ** 2)
        if t < 1:
            v.co += d * prof * (1 - t * t) ** 2
    o.data.update()


def visage():
    pl = PLATRE()
    pierre = mat("pierre", (0.13, 0.13, 0.14), 0.0, 0.35, vernis=0.3)
    lai = LAITON()
    Z0 = 0.40
    P = lambda x, y, z: (x, y, Z0 + z)
    parts = [
        ell(P(0, 0.012, 0.025), (0.076, 0.098, 0.088), None, n=40),
        ell(P(0, -0.030, -0.055), (0.058, 0.056, 0.070), None, n=40),
        ell(P(0, -0.065, -0.105), (0.026, 0.022, 0.020), None, n=24),
        ell(P(0, -0.083, 0.018), (0.062, 0.013, 0.010), None, n=28),
        ell(P(0, -0.088, -0.012), (0.011, 0.014, 0.032), None, n=24),
        ell(P(0, -0.103, -0.043), (0.014, 0.016, 0.013), None, n=24),
        ell(P(0.013, -0.094, -0.046), (0.0085, 0.010, 0.010), None, n=20),
        ell(P(-0.013, -0.094, -0.046), (0.0085, 0.010, 0.010), None, n=20),
        ell(P(0.046, -0.062, -0.015), (0.022, 0.020, 0.016), None, n=24),
        ell(P(-0.046, -0.062, -0.015), (0.022, 0.020, 0.016), None, n=24),
        ell(P(0.047, 0.0, -0.075), (0.014, 0.040, 0.030), None, n=24),
        ell(P(-0.047, 0.0, -0.075), (0.014, 0.040, 0.030), None, n=24),
        ell(P(0, -0.083, -0.066), (0.022, 0.011, 0.0068), None, n=28),
        ell(P(0, -0.081, -0.080), (0.019, 0.011, 0.0078), None, n=28),
        ell(P(0.080, 0.010, -0.012), (0.0075, 0.016, 0.027), None, n=24),
        ell(P(-0.080, 0.010, -0.012), (0.0075, 0.016, 0.027), None, n=24),
        cylindre(0.050, 0.130, P(0, 0.020, -0.175), None, n=36, chanfrein=0),
    ]
    tete = fusionner(parts, 0.0056, 2)
    tete.data.materials.append(pl)
    for sx in (-1, 1):
        _creux(tete, P(sx * 0.031, -0.084, 0.003), (0.020, 0.014, 0.017), 0.0055)
        _creux(tete, P(sx * 0.007, -0.101, -0.051), (0.0045, 0.008, 0.0045), 0.0045, (0, 0.3, 0.9))
        _creux(tete, P(sx * 0.080, 0.004, -0.010), (0.004, 0.009, 0.012), -0.0 + 0.0030, (-sx, 0, 0))
    _creux(tete, P(0, -0.092, -0.0735), (0.020, 0.008, 0.0035), 0.0030)
    for sx in (-1, 1):
        ell(P(sx * 0.031, -0.077, 0.003), (0.0125, 0.0085, 0.0115), pl, n=24)
        ell(P(sx * 0.031, -0.0790, 0.0105), (0.0150, 0.0100, 0.0055), pl, n=24)
        ell(P(sx * 0.031, -0.0785, -0.0068), (0.0135, 0.0090, 0.0036), pl, n=24)
    # buste et plinthe
    ch = ell((0, 0.015, 0.165), (0.165, 0.085, 0.078), pl, n=36)
    booleen(ch, boite((0.5, 0.5, 0.1), (0, 0, 0.09), None, chanfrein=0))
    cylindre(0.052, 0.050, (0, 0.019, 0.235), pl, n=32, chanfrein=0)
    boite((0.20, 0.15, 0.115), (0, 0, 0.0575), pierre, chanfrein=0.004)
    boite((0.25, 0.19, 0.024), (0, 0, 0.127), pierre, chanfrein=0.004)
    boite((0.075, 0.003, 0.020), (0, -0.0765, 0.058), lai, chanfrein=0.0006)


# ─────────── Microscope ───────────

def microscope():
    corps = PEINT((0.92, 0.93, 0.92), 0.35, "corps")
    noir = NOIR()
    alu, verre = ALU(), VERRE()
    led = LUMIERE((1.0, 0.92, 0.75), 2.0)
    orange = PEINT((0.95, 0.5, 0.1), 0.35, "bague")
    ya = -0.005  # axe optique
    # pied
    extrusion(rrect(0.20, 0.23, 0.03), 0.030, corps, pos=(0, 0, 0.015), chanfrein=0.006)
    extrusion(rrect(0.15, 0.19, 0.025), 0.012, corps, pos=(0, 0.0, 0.036), chanfrein=0.003)
    cylindre(0.016, 0.001, (0, ya, 0.0425), led, n=40, chanfrein=0)
    tore(0.0165, 0.0013, (0, ya, 0.0425), alu, n=40)
    cy(0.006, 0.004, (0.07, -0.113, 0.02), noir, n=24, chanfrein=0.001)
    sphere(0.0022, (0.05, -0.1125, 0.022), led, n=10)
    # bras
    bras = tube2([(0, 0.082, 0.03), (0, 0.084, 0.09), (0, 0.078, 0.15), (0, 0.064, 0.20), (0, 0.040, 0.236)], 0.02, corps, n=20,
                 radii=[0.024, 0.024, 0.021, 0.019, 0.019])
    bras.scale = (1.25, 1, 1)
    bpy.context.view_layer.objects.active = bras
    bras.select_set(True)
    bpy.ops.object.transform_apply(scale=True)
    bras.select_set(False)
    boite((0.092, 0.058, 0.074), (0, 0.078, 0.085), corps, chanfrein=0.010)
    # molettes de mise au point
    for sx in (-1, 1):
        cx(0.026, 0.022, (sx * 0.056, 0.078, 0.085), noir, n=48, chanfrein=0.002)
        cx(0.0155, 0.014, (sx * 0.0735, 0.078, 0.085), noir, n=40, chanfrein=0.0015)
        cx(0.010, 0.002, (sx * 0.0815, 0.078, 0.085), alu, n=24, chanfrein=0.0005)
        cx(0.020, 0.003, (sx * 0.0675, 0.078, 0.085), alu, n=40, chanfrein=0.0006)
    # platine
    boite((0.075, 0.060, 0.014), (0, 0.025, 0.094), noir, chanfrein=0.003)
    p = extrusion(rrect(0.125, 0.115, 0.012), 0.008, noir, pos=(0, 0.0, 0.105), chanfrein=0.0015)
    booleen(p, cylindre(0.011, 0.03, (0, ya, 0.105), None, n=32, chanfrein=0))
    tore(0.0115, 0.0010, (0, ya, 0.1090), alu, n=32)
    boite((0.075, 0.026, 0.0012), (0.0, -0.008, 0.1096), verre, chanfrein=0.0002)
    boite((0.018, 0.024, 0.0004), (-0.027, -0.008, 0.1104), corps, chanfrein=0.0001)
    cylindre(0.0038, 0.0003, (0.004, -0.008, 0.1103), noir, n=16, chanfrein=0)
    for sy in (0.0042, -0.0222):
        boite((0.028, 0.0035, 0.0016), (-0.030, -0.008 + (0.0042 + 0.008 if sy > 0 else -0.0222 + 0.008), 0.1118), alu, chanfrein=0.0004)
    cylindre(0.0035, 0.004, (-0.050, 0.0, 0.111), alu, n=16, chanfrein=0.0006)
    cylindre(0.009, 0.040, (0.055, -0.032, 0.080), noir, n=24, chanfrein=0.0015)
    cylindre(0.0065, 0.014, (0.055, -0.032, 0.058), noir, n=24, chanfrein=0.001)
    # condenseur
    cylindre(0.017, 0.022, (0, ya, 0.083), alu, n=40, chanfrein=0.002)
    cylindre(0.0215, 0.006, (0, ya, 0.0705), noir, n=40, chanfrein=0.001)
    barre((0, ya, 0.060), (0, ya, 0.0705), 0.011, alu, n=24)
    # tête
    boite((0.074, 0.092, 0.050), (0, 0.010, 0.225), corps, chanfrein=0.008)
    # revolver et objectifs
    NC = Vector((0, ya + 0.026, 0.186))
    cylindre(0.034, 0.016, tuple(NC), noir, n=48, chanfrein=0.002)
    tore(0.0345, 0.0012, tuple(NC), alu, n=48)
    cylindre(0.025, 0.008, tuple(NC + Vector((0, 0, 0.012))), corps, n=40, chanfrein=0.001)
    objs = [(-90, 0.0, 0.056, orange), (30, 0.38, 0.046, alu), (150, 0.38, 0.040, alu)]
    for az, tilt, L, bague in objs:
        a = math.radians(az)
        base = NC + Vector((0.026 * math.cos(a), 0.026 * math.sin(a), -0.008))
        d = Vector((math.cos(a) * math.sin(tilt), math.sin(a) * math.sin(tilt), -math.cos(tilt)))
        tip = base + d * L
        cone_entre(base, tip, 0.0105, 0.0062, noir, n=28, chanfrein=0.0005)
        cone_entre(base + d * 0.004, base + d * 0.010, 0.0108, 0.0108, bague if az == -90 else orange, n=28, chanfrein=0.0004)
        cone_entre(base + d * 0.013, base + d * 0.017, 0.0104, 0.0104, alu, n=28, chanfrein=0.0004)
        cone_entre(tip, tip + d * 0.002, 0.0048, 0.0048, alu, n=20)
    # tubes binoculaires
    for sx in (-1, 1):
        d = Vector((sx * 0.14, -0.55, 0.83)).normalized()
        a0 = Vector((sx * 0.030, 0.0, 0.245))
        b0 = a0 + d * 0.060
        cone_entre(a0, b0, 0.0135, 0.0125, noir, n=28, chanfrein=0.001)
        cone_entre(b0, b0 + d * 0.030, 0.0120, 0.0140, noir, n=28, chanfrein=0.0008)
        cone_entre(b0 + d * 0.030, b0 + d * 0.040, 0.0160, 0.0160, noir, n=32, chanfrein=0.002)
        cone_entre(b0 + d * 0.0395, b0 + d * 0.0402, 0.0095, 0.0095, verre, n=24)
        cone_entre(a0 + d * 0.058, a0 + d * 0.063, 0.0145, 0.0145, alu, n=28, chanfrein=0.0006)


OBJETS = {"adn": adn, "seringue": seringue, "flacon": flacon, "pilule": pilule, "coeur": coeur, "cerveau": cerveau,
          "oeil": oeil, "main": main, "virus": virus, "cellule": cellule, "visage": visage, "microscope": microscope}

"""
Kit de modélisation Blender des objets du musée (un objet par emblème, exporté en GLB).

Contrat d'un objet : une fonction sans argument qui construit l'objet dans la scène vide, en mètres, Z en haut,
origine au centre de la base (z = 0 = le dessus du socle), taille réelle ou maquette de 0,2 à 0,5 m.
La galerie recadre de toute façon chaque objet dans sa vitrine d'après sa boîte englobante.

Réalisme : matériaux PBR de valeurs réelles (métal = 1, diélectrique = 0), chanfreins sur toutes les arêtes vives
(un objet réel n'a jamais d'arête parfaitement vive : c'est ce qui accroche la lumière), lissage des normales,
détails à l'échelle (vis, joints, étiquettes en relief sans texte ni marque). Aucune texture externe.
Budget : 30 000 triangles au plus par objet, 6 matériaux au plus.
"""
import math
import os

import bmesh
import bpy
from mathutils import Vector


def vider():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for collection in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for b in list(collection):
            collection.remove(b)


# ─────────── matériaux ───────────

_mats = {}


def mat(nom, couleur=(0.8, 0.8, 0.8), metal=0.0, rugosite=0.5, transmission=0.0, vernis=0.0, emission=None, force=0.0, alpha=1.0):
    """Matériau Principled. couleur en sRGB 0-1 (convertie en linéaire). emission : couleur émise (écran, voyant)."""
    if nom in _mats:
        return _mats[nom]
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    lin = tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in couleur)
    b.inputs["Base Color"].default_value = (*lin, 1.0)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rugosite
    if transmission:
        b.inputs["Transmission Weight"].default_value = transmission
    if vernis:
        b.inputs["Coat Weight"].default_value = vernis
    if emission:
        lin_e = tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in emission)
        b.inputs["Emission Color"].default_value = (*lin_e, 1.0)
        b.inputs["Emission Strength"].default_value = force or 2.0
    if alpha < 1.0:
        b.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
    _mats[nom] = m
    return m


# Bibliothèque de matériaux réels
def ALU():
    return mat("alu", (0.78, 0.79, 0.8), 1.0, 0.32)


def ACIER():
    return mat("acier", (0.62, 0.63, 0.64), 1.0, 0.38)


def CHROME():
    return mat("chrome", (0.9, 0.9, 0.9), 1.0, 0.08)


def LAITON():
    return mat("laiton", (0.88, 0.7, 0.38), 1.0, 0.25)


def OR():
    return mat("or", (1.0, 0.78, 0.34), 1.0, 0.18)


def CUIVRE():
    return mat("cuivre", (0.95, 0.6, 0.45), 1.0, 0.28)


def PLASTIQUE(couleur=(0.92, 0.92, 0.9), rugosite=0.45, nom=None):
    return mat(nom or f"plastique{couleur}{rugosite}", couleur, 0.0, rugosite)


def CAOUTCHOUC():
    return mat("caoutchouc", (0.06, 0.06, 0.065), 0.0, 0.85)


def VERRE(teinte=(0.95, 0.97, 1.0), nom="verre"):
    return mat(nom, teinte, 0.0, 0.03, transmission=1.0)


def ECRAN():
    return mat("ecran", (0.02, 0.025, 0.035), 0.0, 0.06, vernis=1.0)


def LUMIERE(couleur, force=3.0):
    return mat(f"lumiere{couleur}", couleur, 0.0, 0.4, emission=couleur, force=force)


def PEINT(couleur, rugosite=0.35, nom=None):
    """Peinture laquée (carrosserie, boîtier peint)."""
    return mat(nom or f"peint{couleur}{rugosite}", couleur, 0.0, rugosite, vernis=0.6)


# ─────────── formes ───────────

def _finir(o, m, chanfrein=0.0, lisse=True, segments=3):
    if m is not None:
        o.data.materials.append(m)
    if chanfrein > 0:
        mod = o.modifiers.new("chanfrein", "BEVEL")
        mod.width = chanfrein
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.harden_normals = True
    if lisse:
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
        o.select_set(False)
    return o


def boite(dim, pos=(0, 0, 0), m=None, chanfrein=0.002, rot=(0, 0, 0)):
    """Boîte de dimensions (x, y, z) centrée en pos."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    o = bpy.context.active_object
    o.scale = dim
    bpy.ops.object.transform_apply(scale=True)
    return _finir(o, m, chanfrein)


def cylindre(r, h, pos=(0, 0, 0), m=None, n=48, chanfrein=0.0015, rot=(0, 0, 0), r2=None):
    """Cylindre (ou cône tronqué si r2) d'axe Z, centré en pos."""
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=n, location=pos, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=n, location=pos, rotation=rot)
    return _finir(bpy.context.active_object, m, chanfrein)


def sphere(r, pos=(0, 0, 0), m=None, n=48, echelle=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=n, ring_count=max(12, n // 2), location=pos)
    o = bpy.context.active_object
    o.scale = echelle
    bpy.ops.object.transform_apply(scale=True)
    return _finir(o, m, 0)


def tore(R, r, pos=(0, 0, 0), m=None, rot=(0, 0, 0), n=64):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=n, minor_segments=16, location=pos, rotation=rot)
    return _finir(bpy.context.active_object, m, 0)


def revolution(profil, m=None, n=64, pos=(0, 0, 0)):
    """Solide de révolution autour de Z ; profil = [(rayon, z), ...] du bas vers le haut."""
    me = bpy.data.meshes.new("rev")
    bm = bmesh.new()
    verts = [bm.verts.new((r, 0, z)) for r, z in profil]
    for a, b in zip(verts, verts[1:]):
        bm.edges.new((a, b))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], angle=math.tau, steps=n, axis=(0, 0, 1), cent=(0, 0, 0))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("rev", me)
    bpy.context.collection.objects.link(o)
    o.location = pos
    return _finir(o, m, 0)


def tube(points, r, m=None, n=12):
    """Tube (câble, fil, tuyau) le long d'une courbe passant par des points 3D."""
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = 4
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for bp, p in zip(s.bezier_points, points):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new("tube", c)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.active_object
    o.select_set(False)
    return _finir(o, m, 0)


def extrusion(contour, ep, m=None, pos=(0, 0, 0), rot=(0, 0, 0), chanfrein=0.001):
    """Plaque plate : contour 2D [(x, y)] dans le plan XY, extrudé de ep selon Z (centré)."""
    me = bpy.data.meshes.new("plaque")
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, -ep / 2)) for x, y in contour]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z += ep
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("plaque", me)
    bpy.context.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = rot
    return _finir(o, m, chanfrein)


def repeter(fabrique, n, rayon=0.0, pas=(0, 0, 0), centre=(0, 0, 0)):
    """Appelle fabrique(i, position) n fois : sur un cercle si rayon > 0, sinon en ligne avec un pas."""
    for i in range(n):
        if rayon:
            a = i / n * math.tau
            p = (centre[0] + rayon * math.cos(a), centre[1] + rayon * math.sin(a), centre[2])
        else:
            p = (centre[0] + pas[0] * i, centre[1] + pas[1] * i, centre[2] + pas[2] * i)
        fabrique(i, p)


# ─────────── export et contrôle ───────────

def _tous():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def poser_sur_origine():
    """Recentre l'ensemble : centre de la base en (0, 0, 0)."""
    objs = _tous()
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    d = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    for o in objs:
        if o.parent is None:
            o.location -= d
    return mx - mn


def triangles():
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in _tous():
        e = o.evaluated_get(dg)
        me = e.to_mesh()
        me.calc_loop_triangles()
        n += len(me.loop_triangles)
        e.to_mesh_clear()
    return n


def exporter(chemin):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=chemin,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_lights=False,
        export_cameras=False,
    )


def apercu(chemin_png, taille=512):
    """Photo de contrôle : studio clair, trois quarts avant, EEVEE (repli Workbench)."""
    dim = poser_sur_origine()
    sc = bpy.context.scene
    h = max(dim.x, dim.y, dim.z)
    cam_d = bpy.data.cameras.new("cam")
    cam_d.lens = 70
    cam = bpy.data.objects.new("cam", cam_d)
    sc.collection.objects.link(cam)
    cam.location = (h * 1.9, -h * 2.6, dim.z * 0.55 + h * 1.1)
    direction = Vector((0, 0, dim.z * 0.45)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    for nom, loc, force in (("cle", (2, -2, 3), 4.0), ("contre", (-2, 2, 2), 1.5)):
        ld = bpy.data.lights.new(nom, "SUN")
        ld.energy = force
        lo = bpy.data.objects.new(nom, ld)
        lo.location = loc
        lo.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(lo)
    if sc.world is None:
        sc.world = bpy.data.worlds.new("monde")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.78, 0.74, 1)
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    sc.render.resolution_x = sc.render.resolution_y = taille
    sc.render.filepath = chemin_png
    sc.view_settings.view_transform = "AgX"
    try:
        sc.render.engine = "BLENDER_EEVEE"
        bpy.ops.render.render(write_still=True)
    except Exception:
        sc.render.engine = "BLENDER_WORKBENCH"
        sc.display.shading.light = "STUDIO"
        sc.display.shading.color_type = "MATERIAL"
        bpy.ops.render.render(write_still=True)
    for o in (cam,):
        bpy.data.objects.remove(o)

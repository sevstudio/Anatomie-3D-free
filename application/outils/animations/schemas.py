"""Schémas mécaniques animés des six types d'articulations synoviales.

blender -b --factory-startup -P schemas.py -- <schemas.blend> <schemas.json> [aperçu.png]
Pièce fixe (os), pièce mobile (accent). Le contact est décrit par une surface z = f(x, y) commune aux deux pièces.
"""
import json
import math
import sys

import bpy
from mathutils import Matrix, Vector

SORTIE_BLEND, SORTIE_JSON, *APERCU = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
COULEURS = {"fixe": (0.90, 0.86, 0.77, 1), "mobile": (0.06, 0.46, 0.43, 1), "axe": (0.75, 0.22, 0.17, 1)}
for n, c in COULEURS.items():
    bpy.data.materials.new(n).diffuse_color = c


def objet(nom, sommets, faces, piece):
    me = bpy.data.meshes.new(nom)
    me.from_pydata(sommets, [], faces)
    me.materials.append(bpy.data.materials[piece])
    me.validate()
    o = bpy.data.objects.new(nom, me)
    scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    o.select_set(False)
    return o


def bloc(nom, f, plat, piece, rayon=1.0, na=64, nr=20):
    """Cylindre dont une face suit f et l'autre est plane."""
    v, fa = [(0, 0, f(0, 0))], []
    for i in range(1, nr + 1):
        for a in range(na):
            t = 2 * math.pi * a / na
            x, y = rayon * i / nr * math.cos(t), rayon * i / nr * math.sin(t)
            v.append((x, y, f(x, y)))
    for a in range(na):
        t = 2 * math.pi * a / na
        v.append((rayon * math.cos(t), rayon * math.sin(t), plat))
    v.append((0, 0, plat))
    k = lambda i, a: 1 + (i - 1) * na + a % na  # noqa: E731
    for a in range(na):
        fa.append((0, k(1, a), k(1, a + 1)))
        for i in range(1, nr + 1):
            fa.append((k(i, a), k(i + 1, a), k(i + 1, a + 1), k(i, a + 1)))
        fa.append((k(nr + 1, a), len(v) - 1, k(nr + 1, a + 1)))
    return objet(nom, v, fa, piece)


def solide(nom, piece, op, matrice=Matrix(), **k):
    op(**k)
    o = bpy.context.active_object
    o.name = nom
    o.data.transform(matrice)
    o.location = (0, 0, 0)
    o.data.materials.append(bpy.data.materials[piece])
    return o


def fusion(nom, *objets):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objets:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objets[0]
    bpy.ops.object.join()
    objets[0].name = nom
    return objets[0]


cyl, uv = bpy.ops.mesh.primitive_cylinder_add, bpy.ops.mesh.primitive_uv_sphere_add
T, R, E = Matrix.Translation, Matrix.Rotation, lambda *s: Matrix.Diagonal((*s, 1))
tige = lambda n, bas=0.5, haut=2.0: solide(n, "mobile", cyl, T((0, 0, (bas + haut) / 2)), radius=0.26, depth=haut - bas, vertices=40)  # noqa: E731
axe = lambda n, m, l=3.0: solide(n, "axe", cyl, m, radius=0.025, depth=l, vertices=12)  # noqa: E731
X, Y = R(math.pi / 2, 4, "Y"), R(math.pi / 2, 4, "X")
creux = lambda r, x, y=0: r - math.sqrt(max(r * r - x * x - y * y, 0))  # noqa: E731


def schema(id):
    if id == "plane":
        a, b = bloc("a", lambda x, y: 0, -0.45, "fixe"), bloc("b", lambda x, y: 0.03, 0.45, "mobile", 0.8)
        return a, fusion("b", b, tige("t", 0.4, 1.5)), [], "glisse", [(0, (0, 0, 0), (-0.2, 0, 0)), (0.5, (0, 0, 0), (0.2, 0.1, 0)), (1, (0, 0, 0), (-0.2, 0, 0))]
    if id == "ginglyme":
        r = 0.7
        a = bloc("a", lambda x, y: min(creux(r, y), 0.42) - r, -1.35, "fixe")
        b = fusion("b", solide("c", "mobile", cyl, X, radius=r - 0.03, depth=1.5, vertices=64), tige("t"))
        return a, b, [axe("x", X)], "tourne", [(0, (-70, 0, 0), None), (0.5, (70, 0, 0), None), (1, (-70, 0, 0), None)]
    if id == "trochoide":
        an = solide("a", "fixe", bpy.ops.mesh.primitive_torus_add, E(1, 1, 1.5), major_radius=0.85, minor_radius=0.3, major_segments=72, minor_segments=28)
        b = fusion("b", solide("p", "mobile", cyl, radius=0.5, depth=2.4, vertices=64), solide("r", "mobile", cyl, T((0, -0.75, 1.0)) @ Y, radius=0.17, depth=1.1, vertices=32))
        return an, b, [axe("x", Matrix(), 3.6)], "tourne", [(0, (0, 0, -80), None), (0.5, (0, 0, 80), None), (1, (0, 0, -80), None)]
    if id == "ellipsoide":
        ax, ay, az = 0.95, 0.6, 0.6
        a = bloc("a", lambda x, y: -az * math.sqrt(max(1 - (x / ax) ** 2 - (y / ay) ** 2, 0.42)), -1.2, "fixe")
        b = fusion("b", solide("e", "mobile", uv, E(ax - 0.03, ay - 0.03, az - 0.03), segments=64, ring_count=32, radius=1), tige("t", 0.4))
        return a, b, [axe("x", X), axe("y", Y)], "tourne", [(0, (-40, 0, 0), None), (0.25, (40, 0, 0), None), (0.375, (0, 0, 0), None), (0.55, (0, 18, 0), None), (0.8, (0, -18, 0), None), (1, (-40, 0, 0), None)]
    if id == "selle":
        f = lambda x, y: 0.42 * (y * y - x * x)  # noqa: E731
        a = bloc("a", f, -1.0, "fixe")
        b = fusion("b", bloc("s", lambda x, y: f(x, y) + 0.05, 0.75, "mobile", 0.72), tige("t", 0.7))
        return a, b, [axe("x", X @ T((-0.75, 0, 0))), axe("y", Y @ T((0, -0.75, 0)))], "selle", [(0, (0, 0, 0), None), (0.2, (22, 0, 0), None), (0.4, (-22, 0, 0), None), (0.5, (0, 0, 0), None), (0.7, (0, 22, 0), None), (0.9, (0, -22, 0), None), (1, (0, 0, 0), None)]
    r = 0.75
    a = bloc("a", lambda x, y: -math.sqrt(max(r * r - x * x - y * y, 0.16)), -1.3, "fixe")
    b = fusion("b", solide("s", "mobile", uv, radius=r - 0.03, segments=64, ring_count=32), tige("t"), solide("r", "mobile", cyl, T((0, -0.35, 1.7)) @ Y, radius=0.12, depth=0.5, vertices=24))
    return a, b, [axe("x", X), axe("y", Y), axe("z", Matrix(), 4)], "tourne", [(0, (45, 0, 0), None), (0.17, (-45, 0, 0), None), (0.25, (0, 0, 0), None), (0.42, (0, 45, 0), None), (0.58, (0, -45, 0), None), (0.67, (0, 0, 0), None), (0.79, (0, 0, 60), None), (0.92, (0, 0, -60), None), (1, (45, 0, 0), None)]


C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
sortie = {}
for n, id in enumerate(["plane", "ginglyme", "trochoide", "ellipsoide", "selle", "spheroide"]):
    a, b, axes, genre, cles = schema(id)
    a.name, b.name = f"{id} - pièce fixe", f"{id} - pièce mobile"
    # Selle : chaque rotation se fait autour du centre de courbure de la surface.
    for t, ang, tr in cles:
        im = 1 + t * 120
        q = [math.radians(v) for v in ang]
        b.rotation_euler = q
        b.location = tr or (0, 0, 0)
        if genre == "selle":
            pivot = Vector((0, 0, 1.19 if ang[0] else -1.19))
            m = Matrix.Rotation(q[0], 3, "X") @ Matrix.Rotation(q[1], 3, "Y")
            b.location = pivot - m @ pivot
        b.keyframe_insert("rotation_euler", frame=im)
        b.keyframe_insert("location", frame=im)
    b.animation_data.action.name = f"Articulation {id}"
    pieces = []
    for o in (a, b, *axes):
        me = o.data
        me.calc_loop_triangles()
        pieces.append({"piece": me.materials[0].name, "p": [round(c, 3) for v in me.vertices for c in (v.co.x, v.co.z, -v.co.y)], "t": [i for t in me.loop_triangles for i in t.vertices]})
    images = []
    for i in range(1, 122, 3):
        scene.frame_set(i)
        d = C @ b.matrix_world @ C.inverted()
        q = d.to_quaternion()
        images.append([round(v, 4) for v in (q.x, q.y, q.z, q.w, *d.to_translation())])
    sortie[id] = {"pieces": pieces, "piste": images}
    dec = Vector(((n % 3) * 4, 0, -(n // 3) * 5))
    for o in (a, *axes):
        o.location = dec
    b.delta_location = dec
    print("SCHEMA", id)

json.dump(sortie, open(SORTIE_JSON, "w"), separators=(",", ":"))
scene.frame_end = 121
if APERCU:
    cam = bpy.data.objects.new("Caméra", bpy.data.cameras.new("Caméra"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.location = (0, -26, 7)
    cam.location.x = -4
    cam.rotation_euler = (Vector((4, 0, -2.2)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.color_type = "MATERIAL"
    scene.render.resolution_x, scene.render.resolution_y = 1200, 800
    scene.frame_set(25)
    scene.render.filepath = APERCU[0]
    bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=SORTIE_BLEND, compress=True)

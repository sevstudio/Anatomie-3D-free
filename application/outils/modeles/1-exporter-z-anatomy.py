"""Extrait la géométrie et les repères du modèle Z-Anatomy.

blender -b --factory-startup -Y Startup.blend -P 1-exporter-z-anatomy.py -- <dossier de sortie>
(-Y bloque les scripts contenus dans le fichier .blend)
"""
import json
import os
import re
import sys

import bpy
import numpy as np

SORTIE = sys.argv[-1]
os.makedirs(SORTIE, exist_ok=True)

# Dérivés, certains ou probables, de deux sources « usage non commercial » citées par Z-Anatomy : « Kidney » et
# « Anatomy of the Inner Ear », qui comprend aussi le tympan et les osselets. BodyParts3D n'a aucune de ces pièces.
NON_COMMERCIAL = re.compile(
    r"^(Kidney\b|Cochlea\b(?!r)|Vestibule\b|Semicircular|(Anterior|Posterior|Lateral) semicircular|"
    r"(Bony|Membranous|Cochlear|Vestibular) labyrinth|Cochlear duct|Utricle|Saccule|Endolymphatic|"
    r"Renal pelvis|Intrarenal|Tympanic membrane|(Malleus|Incus|Stapes)\b|Cochlear nerve$)",
    re.I,
)
SYSTEMES = {
    "1: Skeletal system": "os",
    "2: Muscular insertions": "insertions",
    "3: Joints": "articulations",
    "4: Muscular system": "muscles",
    "5: Cardiovascular system": "vaisseaux",
    "6: Lymphoid organs": "lymphe",
    "7: Nervous system & Sense organs": "nerfs",
    "8: Visceral systems": "visceres",
    "9: Regions of human body": "regions",
}

for courbe in bpy.data.curves:
    courbe.resolution_u = min(courbe.resolution_u, 4)
    courbe.bevel_resolution = min(courbe.bevel_resolution, 2)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()


def vers_y_haut(p):
    return np.stack([p[:, 0], p[:, 2], -p[:, 1]], axis=1)


def parents(o):
    chaine = []
    while o.parent:
        o = o.parent
        chaine.append(re.sub(r"\.[a-z0-9]+$", "", o.name))
    return chaine


bin_ = open(os.path.join(SORTIE, "z.bin"), "wb")
structures, reperes, exclus = [], [], []

for o in bpy.data.objects:
    if o.type not in ("MESH", "CURVE"):
        continue
    systeme = next((SYSTEMES[c.name] for c in o.users_collection if c.name in SYSTEMES), None)
    if not systeme or (o.type == "MESH" and not o.data.polygons):
        continue
    if NON_COMMERCIAL.match(o.name):
        exclus.append(o.name)
        continue
    e = o.evaluated_get(dg)
    try:
        me = e.to_mesh()
    except RuntimeError:
        continue
    if me is None or not me.polygons:
        continue
    me.calc_loop_triangles()
    pos = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", pos)
    m = np.array(o.matrix_world, np.float64)
    pos = pos.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("vertices", tri)
    mat = np.empty(len(me.loop_triangles), np.int32)
    me.loop_triangles.foreach_get("material_index", mat)
    if np.linalg.det(m[:3, :3]) < 0:
        tri = tri.reshape(-1, 3)[:, ::-1].ravel()
    pos = vers_y_haut(pos).astype(np.float32)
    debut = bin_.tell()
    bin_.write(pos.tobytes() + tri.astype(np.uint32).tobytes() + mat.astype(np.uint32).tobytes())
    structures.append(dict(
        nom=o.name, systeme=systeme, debut=debut, sommets=len(pos), triangles=len(mat),
        materiaux=[s.material.name if s.material else "" for s in o.material_slots],
        collections=[c.name for c in o.users_collection], parents=parents(o),
    ))
    e.to_mesh_clear()

# Repères : un texte « X.t » relié à la structure par un segment « X.j » dont le 2e point touche l'os.
for o in bpy.data.objects:
    m = re.match(r"(.+)\.(t|s)$", o.name)
    if o.type != "FONT" or not m or not o.parent:
        continue
    j = bpy.data.objects.get(m.group(1) + ".j")
    if not j or j.type != "MESH" or len(j.data.vertices) != 2:
        continue
    if any(r["nom"] == m.group(1) for r in reperes):
        continue
    texte = bpy.data.objects.get(m.group(1) + ".t")
    hote = (texte or o).parent
    p = j.matrix_world @ j.evaluated_get(dg).to_mesh().vertices[1].co
    reperes.append(dict(nom=m.group(1), hote=hote.name, p=[p.x, p.z, -p.y]))

json.dump(dict(structures=structures, reperes=reperes, exclus=exclus),
          open(os.path.join(SORTIE, "z.json"), "w", encoding="utf8"), ensure_ascii=False)
print("STRUCTURES", len(structures), "REPERES", len(reperes), "EXCLUS", exclus)

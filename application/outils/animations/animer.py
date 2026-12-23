"""Construit le squelette articulé et ses animations dans Blender, puis les exporte pour l'application.

blender -b --factory-startup -Y Startup.blend -P animer.py -- <squelette-anime.blend> <animations.json> [dossier d'aperçus]
Une armature « Squelette », une action par mouvement (images 1 à 61). Repère Blender : +X gauche du corps, −Y avant, +Z haut.
"""
import json
import math
import os
import re
import sys
import unicodedata

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(__file__))
from mouvements import MOUVEMENTS  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:]
SORTIE_BLEND, SORTIE_JSON = args[0], args[1]
APERCUS = args[2] if len(args) > 2 else None
DEBUT, FIN, PAS = 1, 61, 2

AVANT, ARRIERE, HAUT, BAS = Vector((0, -1, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((0, 0, -1))
DOIGTS = ["first", "second", "third", "fourth", "fifth"]
COTES = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth"]
VERTEBRES = ["L5", "L4", "L3", "L2", "L1"] + [f"T{i}" for i in range(12, 0, -1)] + ["C7", "C6", "C5", "C4", "C3", "C2", "C1"]


# Le tympan et les osselets de Z-Anatomy viennent sans doute d'un modèle « usage non commercial » : voir CREDITS.md.
# --- 1. Ne garder que le squelette et les disques -------------------------------
def garder(o):
    noms = {c.name for c in o.users_collection}
    return o.type == "MESH" and o.data.polygons and not re.search(r"\.[gtj]$|^(Malleus|Incus|Stapes)\b", o.name) and (
        "1: Skeletal system" in noms or "Intervertebral disc" in noms)


os_ = [o for o in bpy.data.objects if garder(o)]
scene = bpy.data.scenes.new("Animations")
for o in os_:
    m = o.matrix_world.copy()
    o.parent = None
    o.data = o.data.copy()
    o.data.transform(m)
    if m.determinant() < 0:
        o.data.flip_normals()
    o.matrix_world = Matrix.Identity(4)
    o.modifiers.clear()
    scene.collection.objects.link(o)
bpy.context.window.scene = scene
for s in [s for s in bpy.data.scenes if s != scene]:
    bpy.data.scenes.remove(s)
conserves = set(os_)
for o in [o for o in bpy.data.objects if o not in conserves]:
    bpy.data.objects.remove(o)
for c in list(bpy.data.collections):
    bpy.data.collections.remove(c)
for t in list(bpy.data.texts):
    bpy.data.texts.remove(t)

par_nom = {o.name: o for o in os_}
PTS = {}


def pts(nom):
    if nom not in PTS:
        me = par_nom[nom].data
        a = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("co", a)
        PTS[nom] = a.reshape(-1, 3)
    return PTS[nom]


def centre(p):
    return Vector((p.min(0) + p.max(0)) / 2)


def sphere(p):
    """Centre de la sphère ajustée aux moindres carrés."""
    a = np.c_[2 * p, np.ones(len(p))]
    return Vector(np.linalg.lstsq(a, (p**2).sum(1), rcond=None)[0][:3])


def contact(a, b):
    """Milieu de la zone où deux os sont le plus proches."""
    pa, pb = pts(a), pts(b)
    pa, pb = pa[:: max(1, len(pa) // 1500)], pb[:: max(1, len(pb) // 1500)]
    d = np.linalg.norm(pa[:, None] - pb[None], axis=2)
    ia, ib = np.where(d <= d.min() + 0.003)
    return Vector((pa[ia].mean(0) + pb[ib].mean(0)) / 2)


# --- 2. Pivots et hiérarchie -------------------------------------------------------
PIVOT, PARENT, DIRECTION = {}, {}, {}
APPARTENANCE = {}  # objet -> os de l'armature


def os_arm(nom, parent, pivot, objets, direction=None):
    PIVOT[nom], PARENT[nom], DIRECTION[nom] = Vector(pivot), parent, direction
    for o in objets:
        if o in par_nom:
            APPARTENANCE[o] = nom


os_arm("bassin", None, centre(pts("Sacrum")), ["Hip bone.l", "Hip bone.r", "Sacrum", "Coccyx"], HAUT)


def objet_vertebre(v):
    return {"C1": "Atlas (C1)", "C2": "Axis (C2)"}.get(v, f"Vertebra {v}")


disques = [o.name for o in os_ if re.match(r"(Intervertebral disc|Nucleus pulposus|An+ulus)", o.name)]
prec, prec_obj = "bassin", "Sacrum"
for v in VERTEBRES:
    o = objet_vertebre(v)
    p, q = pts(o), pts(prec_obj)
    piv = contact(o, prec_obj)
    # Centre de rotation dans l'espace discal : en avant du canal vertébral.
    avant = p[p[:, 1] < np.percentile(p[:, 1], 35)]
    piv = Vector((0, float(avant[:, 1].mean()), float((p[:, 2].min() + np.median(p[:, 2])) / 2))) if v not in ("C1",) else Vector((0, piv.y, piv.z))
    os_arm(v, prec, piv, [o] + [d for d in disques if re.search(rf"\b{v}-", d)], HAUT)
    prec, prec_obj = v, o
os_arm("crane", "C1", contact("Occipital bone", "Atlas (C1)"), [], HAUT)
PIVOT["crane"].x = 0
condyles = [pts("Mandible")[(pts("Mandible")[:, 2] > pts("Mandible")[:, 2].max() - 0.012) & (pts("Mandible")[:, 1] > np.median(pts("Mandible")[:, 1])) & (np.sign(pts("Mandible")[:, 0]) == s)] for s in (1, -1)]
atm = Vector(sum(c.mean(0) for c in condyles) / 2)
os_arm("mandibule", "crane", (0, atm.y, atm.z), ["Mandible"] + [n for n in par_nom if re.match(r"\(?Lower .*(canine|incisor|molar)", n)], AVANT)
os_arm("larynx", "C5", centre(pts("Hyoid bone")), ["Hyoid bone"] + [n for n in par_nom if re.search(r"(Thyroid|Cricoid|Arytenoid|Corniculate|Epiglottic).*cartilage", n)], BAS)
os_arm("sternum", "T6", centre(pts("Body of sternum")), ["Manubrium of sternum", "Body of sternum", "Xiphoid process"], BAS)
for i, c in enumerate(COTES, 1):
    for s in "lr":
        p = pts(f"{c} rib.{s}")
        arriere = p[np.abs(p[:, 0]) < np.abs(p[:, 0]).min() + 0.012]
        arriere = arriere[arriere[:, 1] > p[:, 1].mean()]
        os_arm(f"cote{i}.{s}", f"T{i}", arriere.mean(0), [f"{c} rib.{s}", f"Costal cartilage of {c.lower()} rib.{s}"], AVANT)

for s, lat in (("l", Vector((1, 0, 0))), ("r", Vector((-1, 0, 0)))):
    n = lambda x: f"{x}.{s}"  # noqa: E731
    med = -lat
    h = pts(n("Humerus"))
    haut = h[h[:, 2] > h[:, 2].max() - 0.045]
    tete_h = sphere(haut[(haut @ np.array(med)) > np.percentile(haut @ np.array(med), 45)])
    bas = h[h[:, 2] < h[:, 2].min() + 0.03]
    epi_l, epi_m = Vector(bas[(bas @ np.array(lat)).argmax()]), Vector(bas[(bas @ np.array(med)).argmax()])
    coude = (epi_l + epi_m) / 2 + Vector((0, -0.004, -0.006))
    r, u = pts(n("Radius")), pts(n("Ulna"))
    tete_r = Vector(r[r[:, 2] > r[:, 2].max() - 0.012].mean(0))
    tete_u = Vector(u[u[:, 2] < u[:, 2].min() + 0.012].mean(0))
    poignet = contact(n("Radius"), n("Lunate bone")).lerp(contact(n("Scaphoid bone"), n("Radius")), 0.5)
    os_arm(n("clavicule"), "T3", contact(n("Clavicle"), "Manubrium of sternum"), [n("Clavicle")], lat)
    os_arm(n("scapula"), n("clavicule"), contact(n("Clavicle"), n("Scapula")), [n("Scapula")], BAS)
    os_arm(n("humerus"), n("scapula"), tete_h, [n("Humerus")], (coude - tete_h).normalized())
    os_arm(n("ulna"), n("humerus"), coude, [n("Ulna")], (tete_u - coude).normalized())
    os_arm(n("radius"), n("ulna"), tete_r, [n("Radius")], (tete_u - tete_r).normalized())
    main = (centre(pts(n("Third metacarpal bone"))) - poignet).normalized()
    os_arm(n("carpe"), n("radius"), poignet, [n(x + " bone") for x in ("Scaphoid", "Lunate", "Triquetrum", "Pisiform", "Trapezium", "Trapezoid", "Capitate", "Hamate")], main)
    os_arm(n("femur"), "bassin", (0, 0, 0), [n("Femur")])
    f = pts(n("Femur"))
    haut = f[f[:, 2] > f[:, 2].max() - 0.07]
    m = haut @ np.array(med)
    tete_f = sphere(haut[m > np.percentile(m, 65)])
    bas = f[f[:, 2] < f[:, 2].min() + 0.035]
    genou = Vector(bas[bas[:, 1] > np.percentile(bas[:, 1], 50)].mean(0)) + Vector((0, -0.006, 0.004))
    genou.x = float((bas[:, 0].min() + bas[:, 0].max()) / 2)
    ta = pts(n("Talus"))
    dome = ta[ta[:, 2] > ta[:, 2].max() - 0.012]
    cheville = Vector(dome.mean(0)) + Vector((0, 0, -0.008))
    PIVOT[n("femur")], DIRECTION[n("femur")] = tete_f, (genou - tete_f).normalized()
    os_arm(n("patella"), n("femur"), genou, [n("Patella")], BAS)
    os_arm(n("tibia"), n("femur"), genou, [n("Tibia"), n("Fibula")], (cheville - genou).normalized())
    os_arm(n("talus"), n("tibia"), cheville, [n("Talus")], AVANT)
    os_arm(n("pied"), n("talus"), contact(n("Talus"), n("Calcaneus")), [n(x) for x in ("Calcaneus", "Navicular bone", "Cuboid bone", "Medial cuneiform bone", "Intermediate cuneiform bone", "Lateral cuneiform bone", "Sesamoid bones of foot")]
           + [n(f"{d.capitalize()} metatarsal bone") for d in DOIGTS], AVANT)
    for i, d in enumerate(DOIGTS, 1):
        for membre, base, mc in (("hand", "carpe", f"{d.capitalize()} metacarpal bone"), ("foot", "pied", f"{d.capitalize()} metatarsal bone")):
            pr = "main" if membre == "hand" else "orteil"
            chaine = [n(mc)] + [n(f"{x} phalanx of {d} finger of {membre}") for x in ("Proximal", "Middle", "Distal")]
            chaine = [c for c in chaine if c in par_nom]
            parent = n(base)
            for k, c in enumerate(chaine):
                p = pts(c)
                axe = centre(p) - (PIVOT[parent] if k else PIVOT[n(base)])
                if k == 0 and membre == "foot":
                    precedent = c
                    continue
                if k == 0:
                    proche = p[p[:, 2] > p[:, 2].max() - 0.008]
                    piv = Vector(proche.mean(0))
                else:
                    piv = contact(c, precedent)
                direction = (centre(p) - piv).normalized()
                nom = n(f"{pr}{i}-{k}")
                os_arm(nom, parent, piv, [c], direction)
                parent, precedent = nom, c

for o in os_:  # Le reste du crâne, les osselets, les cartilages du nez…
    if o.name not in APPARTENANCE:
        z = centre(pts(o.name)).z
        APPARTENANCE[o.name] = "crane" if z > 1.45 else "sternum"
print("RIG", len(PIVOT), "os d'armature,", len(APPARTENANCE), "objets")

# --- 3. Armature ------------------------------------------------------------------------
arm = bpy.data.objects.new("Squelette", bpy.data.armatures.new("Squelette"))
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
for nom, p in PIVOT.items():
    b = arm.data.edit_bones.new(nom)
    b.head = p
    b.tail = p + (DIRECTION[nom] or BAS) * 0.03
    if PARENT[nom]:
        b.parent = arm.data.edit_bones[PARENT[nom]]
bpy.ops.object.mode_set(mode="OBJECT")
for o in os_:
    g = o.vertex_groups.new(name=APPARTENANCE[o.name])
    g.add(range(len(o.data.vertices)), 1.0, "REPLACE")
    o.parent = arm
    mod = o.modifiers.new("Squelette", "ARMATURE")
    mod.object, mod.show_viewport = arm, False  # réactivé à la fin : inutile pendant le calcul des pistes
for pb in arm.pose.bones:
    pb.rotation_mode = "QUATERNION"
arm["angle"] = 0.0
bpy.context.view_layer.update()

# --- 4. Actions -------------------------------------------------------------------------
REPOS = {b.name: b.matrix_local.copy() for b in arm.data.bones}


def vecteur(nom, cote):
    lat = Vector((1, 0, 0)) if cote == "l" else Vector((-1, 0, 0))
    return {"avant": AVANT, "arriere": ARRIERE, "haut": HAUT, "bas": BAS, "lateral": lat, "medial": -lat, "gauche": Vector((1, 0, 0)), "droite": Vector((-1, 0, 0))}[nom]


def rotation(nom, sens, angle, cote):
    """Rotation qui amène l'axe long de l'os vers une direction, ou tourne autour de lui (« axial »)."""
    d = DIRECTION[nom]
    if sens == "haut-lat":  # anse de seau : l'arc de la côte monte sur le côté
        return Quaternion(vecteur("lateral", nom[-1]).cross(HAUT), math.radians(angle))
    if sens in ("axial-supination", "axial-pronation"):  # la plante (vers le bas) regarde en dedans ou en dehors
        return Quaternion(BAS.cross(vecteur("medial" if sens.endswith("supination") else "lateral", cote)), math.radians(angle))
    if sens.startswith("axial"):  # axial-medial : la face avant part vers le dedans
        cible = vecteur(sens.split("-")[1], cote)
        axe = d.copy()
        if (Quaternion(axe, 0.1) @ AVANT - AVANT).dot(cible) < 0:
            axe.negate()
        return Quaternion(axe, math.radians(angle))
    return Quaternion(d.cross(vecteur(sens, cote)).normalized(), math.radians(angle))


def appliquer(pose, cote):
    """pose : {os: [(sens, angle)…]} ; « + » pour une translation en mm."""
    quats, trans = {}, {}
    for cle, consignes in pose.items():
        nom = cle if cle in PIVOT else f"{cle}.{cote}"
        q = Quaternion()
        absolu = any(sens.startswith("=") for sens, _ in consignes)  # orientation donnée par rapport au corps, pas au parent
        for sens, val in consignes:
            sens = sens.lstrip("=")
            if sens.startswith("+"):
                trans[nom] = trans.get(nom, Vector()) + vecteur(sens[1:], cote) * val / 1000
            else:
                q = q @ rotation(nom, sens, val, cote)
        parent = PARENT[nom]
        while absolu and parent:
            q = quats.get(parent, Quaternion()).inverted() @ q
            parent = PARENT[parent]
        quats[nom] = q
    return quats, trans


def cle_image(noms, image, quats, trans):
    for nom in noms:
        pb, r = arm.pose.bones[nom], REPOS[nom].to_quaternion()
        q = r.inverted() @ quats.get(nom, Quaternion()) @ r
        if q.dot(pb.rotation_quaternion) < 0:
            q.negate()
        pb.rotation_quaternion = q
        pb.location = r.inverted() @ trans.get(nom, Vector())
        pb.keyframe_insert("rotation_quaternion", frame=image)
        pb.keyframe_insert("location", frame=image)


def remettre_a_zero():
    for pb in arm.pose.bones:
        pb.rotation_quaternion, pb.location = Quaternion(), Vector()
    arm["angle"] = 0.0


C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))  # Z haut -> Y haut
arm.animation_data_create()
export = []
for mv in MOUVEMENTS:
    remettre_a_zero()
    action = bpy.data.actions.new(mv["nom"])
    action.use_fake_user = True
    arm.animation_data.action = action
    etapes = [(t, appliquer(p, mv.get("cote", "r"))) for t, p in mv["etapes"]]
    noms = sorted({n for _, (q, t) in etapes for n in q} | {n for _, (q, t) in etapes for n in t})
    for t, (q, tr) in etapes:
        cle_image(noms, DEBUT + t * (FIN - DEBUT), q, tr)
    for t, a in mv.get("angles", [(0, 0), (1, mv["amplitude"])]):
        arm["angle"] = float(a)
        arm.keyframe_insert('["angle"]', frame=DEBUT + t * (FIN - DEBUT))
    # Lecture image par image
    images, bouge = [], set()
    for i in range(DEBUT, FIN + 1, PAS):
        scene.frame_set(i)
        im = {}
        for pb in arm.pose.bones:
            d = C @ (pb.matrix @ REPOS[pb.name].inverted()) @ C.inverted()
            q, t = d.to_quaternion(), d.to_translation()
            im[pb.name] = [q.x, q.y, q.z, q.w, *t]
            if q.angle > 1e-4 and abs(q.angle - 2 * math.pi) > 1e-4 or t.length > 1e-5:
                bouge.add(pb.name)
        images.append((round(arm["angle"], 1), im))
    pistes = {n: [[round(v, 5) for v in im[n]] for _, im in images] for n in sorted(bouge)}
    for p in pistes.values():
        for a, b in zip(p, p[1:]):
            if sum(x * y for x, y in zip(a[:4], b[:4])) < 0:
                b[:4] = [-x for x in b[:4]]
    # Cadre : boîte des os qui bougent aux images extrêmes.
    boites = []
    for im in (images[0][1], images[len(images) // 2][1], images[-1][1]):
        for o in os_:
            b = APPARTENANCE[o.name]
            if b in (mv.get("cadre") or bouge) or (b in bouge and not mv.get("cadre")):
                q = im[b]
                m = Matrix.Translation(q[4:]) @ Quaternion((q[3], *q[:3])).to_matrix().to_4x4()
                p = pts(o.name)
                for coin in (p.min(0), p.max(0)):
                    boites.append(m @ Vector((coin[0], coin[2], -coin[1])))
    mn = [min(b[k] for b in boites) for k in range(3)]
    mx = [max(b[k] for b in boites) for k in range(3)]
    export.append({k: mv[k] for k in ("id", "nom", "articulation", "groupe", "amplitude", "plan", "axe", "muscles", "description", "vue") if k in mv}
                  | {"cycle": mv.get("cycle", False), "angles": [a for a, _ in images], "pistes": pistes, "boite": [[round(v, 3) for v in mn], [round(v, 3) for v in mx]]})
    print("ACTION", mv["id"], len(pistes), "pistes")
remettre_a_zero()


def slug(nom):
    nom = re.sub(r"\.[a-z]\d*[a-z]?$", "", nom, flags=re.I).strip()
    nom = re.sub(r"^\((.*)\)$", r"\1", nom)
    nom = "".join(c for c in unicodedata.normalize("NFD", nom) if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", "-", nom).strip("-")


rattachement = {}
for o, b in APPARTENANCE.items():
    cote = {"l": "g", "r": "d"}.get(o[-1], "") if re.search(r"\.[lr]$", o) else ""
    rattachement[f"{slug(o)}|{cote}"] = b
# Les osselets d'OpenEar ne sont pas dans la scène Blender : ils suivent le crâne.
rattachement |= {f"{n}|{c}": "crane" for n in ("malleus", "incus", "stapes") for c in "gd"}
os.makedirs(os.path.dirname(SORTIE_JSON), exist_ok=True)
json.dump({"os": rattachement, "mouvements": export}, open(SORTIE_JSON, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print("JSON", os.path.getsize(SORTIE_JSON) // 1024, "Ko")

for o in os_:
    o.modifiers["Squelette"].show_viewport = True

# --- 5. Aperçus de contrôle puis enregistrement ------------------------------------------
mat = bpy.data.materials.new("Os")
mat.diffuse_color = (0.80, 0.74, 0.62, 1)
for o in os_:
    o.data.materials.clear()
    o.data.materials.append(mat)
scene.frame_start, scene.frame_end, scene.render.fps = DEBUT, FIN, 30
cam = bpy.data.objects.new("Caméra", bpy.data.cameras.new("Caméra"))
scene.collection.objects.link(cam)
scene.camera = cam
scene.render.engine = "BLENDER_WORKBENCH"
scene.render.resolution_x = scene.render.resolution_y = 300
VUES = {"face": (0, -1, 0.05), "profil": (-1, -0.15, 0.05), "trois-quarts": (-0.7, -0.8, 0.15), "dos": (0, 1, 0.1), "dessus": (-0.1, -0.6, 1)}


def cadrer(e):
    mn, mx = (Vector((b[0], -b[2], b[1])) for b in e["boite"])
    c, r = (mn + mx) / 2, max((mx - mn).length / 2, 0.05)
    d = Vector(VUES[e["vue"]]).normalized()
    cam.location = c + d * r * 3.4
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()


if APERCUS:
    os.makedirs(APERCUS, exist_ok=True)
    for e, mv in zip(export, MOUVEMENTS):
        if len(args) > 3 and not re.search(args[3], mv["id"]):
            continue
        remettre_a_zero()
        arm.animation_data.action = bpy.data.actions[mv["nom"]]
        cadrer(e)
        for suffixe, im in (("a", DEBUT), ("b", FIN if not e["cycle"] else 20)):
            scene.frame_set(im)
            scene.render.filepath = os.path.join(APERCUS, f"{e['id']}-{suffixe}.png")
            bpy.ops.render.render(write_still=True)
cadrer(export[0])
arm.animation_data.action = bpy.data.actions[MOUVEMENTS[0]["nom"]]
scene.frame_set(1)
bpy.ops.outliner.orphans_purge(do_recursive=True)
os.makedirs(os.path.dirname(SORTIE_BLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=SORTIE_BLEND, compress=True)
print("BLEND", os.path.getsize(SORTIE_BLEND) // 1024, "Ko")

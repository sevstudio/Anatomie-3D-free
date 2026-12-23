"""Définition des mouvements animés : côté droit, position anatomique au départ.

etapes : [(temps 0..1, {os: [(sens, degrés)…]})]. « sens » est la direction vers laquelle part l'axe long de l'os,
un sens précédé de « = » se mesure par rapport au corps et non à l'os parent ; « axial-medial » / « axial-lateral » une rotation autour de cet axe, « +avant » une translation en millimètres.
"""


def mvt(id, nom, groupe, articulation, amplitude, plan, axe, muscles, description, vue, pose, depart=None, **k):
    return dict(id=id, nom=nom, groupe=groupe, articulation=articulation, amplitude=amplitude, plan=plan, axe=axe, muscles=muscles,
                description=description, vue=vue, etapes=k.pop("etapes", [(0, depart or {o: [] for o in pose}), (1, pose)]), **k)


def rang(noms, sens, total, poids=None):
    poids = poids or [1] * len(noms)
    s = sum(poids)
    return {n: [(sens, total * p / s)] for n, p in zip(noms, poids)}


CERV = ["C7", "C6", "C5", "C4", "C3", "C2", "C1", "crane"]
LOMB = ["L5", "L4", "L3", "L2", "L1"]
THOR = [f"T{i}" for i in range(12, 0, -1)]
F, S, T = "frontal", "sagittal", "transversal"
AX = {F: "sagittal (antéro-postérieur)", S: "transversal", T: "vertical"}
COUDE90 = {"ulna": [("avant", 90)]}
GENOU90 = {"tibia": [("arriere", 90)], "patella": [("arriere", 55)]}


def poing(f):
    return {f"main{i}-{k}": [("avant", a * f)] for i in (2, 3, 4, 5) for k, a in ((1, 80), (2, 95), (3, 60))}


def cote_inspiration():
    p = {}
    for i in range(1, 13):
        for s in "lr":
            pompe, anse = (5, 2) if i <= 6 else (3, 6) if i <= 10 else (1, 3)
            p[f"cote{i}.{s}"] = [("haut", pompe), ("haut-lat", anse)]
    return p


EPAULE = "Complexe de l’épaule"
MOUVEMENTS = [
    mvt("epaule-abduction", "Abduction de l’épaule", "Épaule", EPAULE, 180, F, AX[F], ["Supra-épineux", "Deltoïde", "Dentelé antérieur", "Trapèze"],
        "Le bras s’écarte du tronc. L’articulation gléno-humérale fournit environ deux tiers de l’amplitude, la rotation latérale de la scapula le tiers restant : c’est le rythme scapulo-huméral.", "face",
        {"clavicule": [("haut", 25)], "scapula": [("lateral", 33)], "humerus": [("lateral", 108), ("axial-lateral", 60)]}),
    mvt("epaule-adduction", "Adduction de l’épaule", "Épaule", EPAULE, 40, F, AX[F], ["Grand pectoral", "Grand dorsal", "Grand rond"],
        "Le bras se rapproche du tronc puis passe devant lui.", "face", {"humerus": [("avant", 22), ("medial", 38)]}),
    mvt("epaule-flexion", "Flexion de l’épaule", "Épaule", EPAULE, 180, S, AX[S], ["Deltoïde (partie claviculaire)", "Coraco-brachial", "Biceps brachial", "Grand pectoral"],
        "Le bras se porte en avant puis en haut (antépulsion). La scapula accompagne le mouvement au-delà d’environ 60°.", "profil",
        {"clavicule": [("haut", 18)], "scapula": [("lateral", 35)], "humerus": [("=avant", 172)]}),
    mvt("epaule-extension", "Extension de l’épaule", "Épaule", EPAULE, 50, S, AX[S], ["Deltoïde (partie spinale)", "Grand dorsal", "Grand rond"],
        "Le bras se porte en arrière (rétropulsion).", "profil", {"scapula": [("arriere", 8)], "humerus": [("arriere", 42)]}),
    mvt("epaule-rotation-laterale", "Rotation latérale de l’épaule", "Épaule", "Articulation gléno-humérale", 80, T, AX[T], ["Infra-épineux", "Petit rond", "Deltoïde (partie spinale)"],
        "Coude fléchi à 90°, l’avant-bras se porte en dehors.", "trois-quarts", COUDE90 | {"humerus": [("axial-lateral", 75)]}, COUDE90 | {"humerus": []}),
    mvt("epaule-rotation-mediale", "Rotation médiale de l’épaule", "Épaule", "Articulation gléno-humérale", 90, T, AX[T], ["Subscapulaire", "Grand pectoral", "Grand dorsal", "Grand rond"],
        "Coude fléchi à 90°, l’avant-bras se porte devant l’abdomen.", "trois-quarts", COUDE90 | {"humerus": [("axial-medial", 62)]}, COUDE90 | {"humerus": []}),
    mvt("epaule-flexion-horizontale", "Flexion horizontale de l’épaule", "Épaule", EPAULE, 130, T, AX[T], ["Grand pectoral", "Deltoïde (partie claviculaire)", "Coraco-brachial"],
        "Bras à l’horizontale, il passe du côté vers l’avant.", "dessus",
        {"humerus": [("avant", 80)], "scapula": [("lateral", 10)]}, {"humerus": [("lateral", 68)], "scapula": [("lateral", 10)]}),
    mvt("epaule-circumduction", "Circumduction de l’épaule", "Épaule", EPAULE, 360, "plusieurs plans", "multiple", ["Ensemble des muscles de l’épaule"],
        "Le bras décrit un cône dont le sommet est l’articulation : flexion, abduction, extension et adduction s’enchaînent.", "trois-quarts", {}, cycle=True,
        etapes=[(0, {"humerus": [("avant", 45)]}), (0.25, {"humerus": [("lateral", 55)]}), (0.5, {"humerus": [("arriere", 32)]}), (0.75, {"humerus": [("medial", 8)]}), (1, {"humerus": [("avant", 45)]})],
        angles=[(0, 0), (1, 360)]),
    mvt("scapula-elevation", "Élévation de la scapula", "Épaule", "Ceinture scapulaire", 10, F, "translation (≈ 10 cm au total)", ["Trapèze (partie descendante)", "Élévateur de la scapula", "Rhomboïdes"],
        "La scapula glisse vers le haut sur le thorax : c’est le haussement d’épaules.", "dos", {"clavicule": [("haut", 22)], "scapula": [("medial", 22)], "humerus": []}),
    mvt("scapula-protraction", "Protraction de la scapula", "Épaule", "Ceinture scapulaire", 20, T, AX[T], ["Dentelé antérieur", "Petit pectoral"],
        "La scapula s’éloigne du rachis et glisse vers l’avant.", "dessus", {"clavicule": [("avant", 18)], "scapula": [("axial-medial", 8)], "humerus": []}),
    mvt("coude-flexion", "Flexion du coude", "Coude et avant-bras", "Articulation du coude", 145, S, AX[S], ["Biceps brachial", "Brachial", "Brachio-radial"],
        "L’avant-bras se rapproche du bras. L’extension fait le trajet inverse, par le triceps brachial.", "profil", {"ulna": [("avant", 140)]}, cadre=["humerus.r", "ulna.r", "radius.r", "carpe.r"]),
    mvt("avant-bras-pronation", "Pronation de l’avant-bras", "Coude et avant-bras", "Articulations radio-ulnaires", 170, T, "longitudinal, de la tête du radius à celle de l’ulna", ["Rond pronateur", "Carré pronateur"],
        "Le radius tourne et croise l’ulna par l’avant ; la paume regarde en arrière. La supination ramène à la position anatomique (supinateur, biceps brachial).", "face",
        {"radius": [("axial-medial", 160)]}, etapes=[(0, {"radius": []}), (0.5, {"radius": [("axial-medial", 80)]}), (1, {"radius": [("axial-medial", 160)]})]),
    mvt("poignet-flexion", "Flexion du poignet", "Poignet et main", "Articulation radio-carpienne", 80, S, AX[S], ["Fléchisseur radial du carpe", "Fléchisseur ulnaire du carpe", "Long palmaire"],
        "La paume se rapproche de la face antérieure de l’avant-bras.", "profil", {"carpe": [("avant", 78)]}, cadre=["radius.r", "carpe.r", "main3-1.r", "main3-3.r"]),
    mvt("poignet-extension", "Extension du poignet", "Poignet et main", "Articulation radio-carpienne", 70, S, AX[S], ["Long et court extenseurs radiaux du carpe", "Extenseur ulnaire du carpe"],
        "Le dos de la main se rapproche de la face postérieure de l’avant-bras.", "profil", {"carpe": [("arriere", 68)]}, cadre=["radius.r", "carpe.r", "main3-1.r", "main3-3.r"]),
    mvt("poignet-abduction", "Abduction du poignet (inclinaison radiale)", "Poignet et main", "Articulation radio-carpienne", 20, F, AX[F], ["Fléchisseur radial du carpe", "Longs extenseurs radiaux du carpe", "Long abducteur du pouce"],
        "La main s’incline du côté du pouce. L’amplitude est limitée par le processus styloïde du radius.", "face", {"carpe": [("lateral", 20)]}),
    mvt("poignet-adduction", "Adduction du poignet (inclinaison ulnaire)", "Poignet et main", "Articulation radio-carpienne", 35, F, AX[F], ["Fléchisseur ulnaire du carpe", "Extenseur ulnaire du carpe"],
        "La main s’incline du côté du petit doigt.", "face", {"carpe": [("medial", 34)]}),
    mvt("doigts-flexion", "Flexion des doigts", "Poignet et main", "Articulations métacarpo-phalangiennes et interphalangiennes", 90, S, AX[S], ["Fléchisseur superficiel des doigts", "Fléchisseur profond des doigts", "Lombricaux"],
        "Les trois phalanges des doigts longs s’enroulent vers la paume.", "trois-quarts", poing(1)),
    mvt("doigts-abduction", "Abduction des doigts", "Poignet et main", "Articulations métacarpo-phalangiennes", 20, F, "sagittal, par rapport au 3e doigt", ["Interosseux dorsaux", "Abducteur du petit doigt"],
        "Les doigts s’écartent de l’axe de la main, qui passe par le troisième doigt.", "face", {"main2-1": [("lateral", 16)], "main4-1": [("medial", 12)], "main5-1": [("medial", 22)]}),
    mvt("pouce-opposition", "Opposition du pouce", "Poignet et main", "Articulation carpo-métacarpienne du pouce", 60, "plusieurs plans", "multiple", ["Opposant du pouce", "Court abducteur du pouce", "Court fléchisseur du pouce"],
        "Articulation en selle : le premier métacarpien avance, se rapproche de la paume et tourne sur lui-même pour présenter la pulpe du pouce aux autres doigts.", "face",
        {"main1-1": [("medial", 25)], "main1-0": [("avant", 38), ("medial", 30), ("axial-medial", 30)], "main1-2": [("medial", 30)], "main5-1": [("avant", 50)], "main5-2": [("avant", 45)], "main5-3": [("avant", 25)]}),
    mvt("hanche-flexion", "Flexion de la hanche", "Hanche", "Articulation coxo-fémorale", 120, S, AX[S], ["Ilio-psoas", "Droit fémoral", "Sartorius", "Tenseur du fascia lata"],
        "La cuisse se rapproche de l’abdomen. Genou fléchi, les ischio-jambiers se détendent et l’amplitude augmente.", "profil", {"femur": [("avant", 112)], "tibia": [("arriere", 105)], "patella": [("arriere", 65)]}),
    mvt("hanche-extension", "Extension de la hanche", "Hanche", "Articulation coxo-fémorale", 20, S, AX[S], ["Grand glutéal", "Ischio-jambiers"],
        "La cuisse se porte en arrière. Le ligament ilio-fémoral limite le mouvement.", "profil", {"femur": [("arriere", 20)]}),
    mvt("hanche-abduction", "Abduction de la hanche", "Hanche", "Articulation coxo-fémorale", 45, F, AX[F], ["Moyen glutéal", "Petit glutéal", "Tenseur du fascia lata"],
        "Le membre inférieur s’écarte de la ligne médiane.", "face", {"femur": [("lateral", 43)]}),
    mvt("hanche-adduction", "Adduction de la hanche", "Hanche", "Articulation coxo-fémorale", 30, F, AX[F], ["Grand, long et court adducteurs", "Pectiné", "Gracile"],
        "Le membre inférieur passe devant l’autre.", "face", {"femur": [("avant", 14), ("medial", 24)]}),
    mvt("hanche-rotation-laterale", "Rotation latérale de la hanche", "Hanche", "Articulation coxo-fémorale", 45, T, AX[T], ["Piriforme", "Obturateurs", "Jumeaux", "Carré fémoral", "Grand glutéal"],
        "Genou fléchi, le pied se porte en dedans lorsque la cuisse tourne en dehors.", "face", GENOU90 | {"femur": [("avant", 85), ("axial-lateral", 40)]}, GENOU90 | {"femur": [("avant", 85)]}),
    mvt("hanche-rotation-mediale", "Rotation médiale de la hanche", "Hanche", "Articulation coxo-fémorale", 35, T, AX[T], ["Petit glutéal", "Moyen glutéal (partie antérieure)", "Tenseur du fascia lata"],
        "Genou fléchi, le pied se porte en dehors lorsque la cuisse tourne en dedans.", "face", GENOU90 | {"femur": [("avant", 85), ("axial-medial", 34)]}, GENOU90 | {"femur": [("avant", 85)]}),
    mvt("hanche-circumduction", "Circumduction de la hanche", "Hanche", "Articulation coxo-fémorale", 360, "plusieurs plans", "multiple", ["Ensemble des muscles de la hanche"],
        "Le membre inférieur décrit un cône à sommet coxo-fémoral.", "trois-quarts", {}, cycle=True,
        etapes=[(0, {"femur": [("avant", 40)]}), (0.25, {"femur": [("lateral", 35)]}), (0.5, {"femur": [("arriere", 16)]}), (0.75, {"femur": [("avant", 12), ("medial", 14)]}), (1, {"femur": [("avant", 40)]})],
        angles=[(0, 0), (1, 360)]),
    mvt("genou-flexion", "Flexion du genou", "Genou", "Articulation du genou", 135, S, AX[S], ["Ischio-jambiers", "Gastrocnémien", "Poplité"],
        "Le talon se rapproche de la fesse ; la patella glisse sur la trochlée du fémur. L’extension est assurée par le quadriceps fémoral.", "profil", {"tibia": [("arriere", 132)], "patella": [("arriere", 80)]}, cadre=["femur.r", "tibia.r", "pied.r"]),
    mvt("genou-rotation", "Rotation du genou fléchi", "Genou", "Articulation du genou", 40, T, AX[T], ["Biceps fémoral (latérale)", "Semi-tendineux, semi-membraneux, poplité (médiale)"],
        "Possible seulement genou fléchi, quand les ligaments collatéraux sont détendus.", "trois-quarts",
        {"femur": [("avant", 85)], "tibia": [("arriere", 90), ("axial-lateral", 28)], "patella": [("arriere", 55)]}, {"femur": [("avant", 85)], "tibia": [("arriere", 90), ("axial-medial", 12)], "patella": [("arriere", 55)]}),
    mvt("cheville-flexion-dorsale", "Flexion dorsale de la cheville", "Cheville et pied", "Articulation talo-crurale", 20, S, AX[S], ["Tibial antérieur", "Long extenseur des orteils", "Long extenseur de l’hallux"],
        "Le dos du pied se rapproche de la jambe.", "profil", {"talus": [("haut", 20)]}, cadre=["pied.r", "talus.r", "orteil1-2.r"]),
    mvt("cheville-flexion-plantaire", "Flexion plantaire de la cheville", "Cheville et pied", "Articulation talo-crurale", 45, S, AX[S], ["Gastrocnémien", "Soléaire", "Tibial postérieur"],
        "La pointe du pied s’abaisse. Le tendon calcanéen transmet la force du triceps sural.", "profil", {"talus": [("bas", 43)]}, cadre=["pied.r", "talus.r", "orteil1-2.r"]),
    mvt("pied-inversion", "Inversion du pied", "Cheville et pied", "Articulations subtalaire et transverse du tarse", 35, F, "oblique", ["Tibial antérieur", "Tibial postérieur"],
        "La plante du pied regarde en dedans.", "face", {"pied": [("axial-supination", 30), ("medial", 8)]}),
    mvt("pied-eversion", "Éversion du pied", "Cheville et pied", "Articulations subtalaire et transverse du tarse", 15, F, "oblique", ["Long fibulaire", "Court fibulaire"],
        "La plante du pied regarde en dehors.", "face", {"pied": [("axial-pronation", 16), ("lateral", 5)]}),
    mvt("orteils-extension", "Extension des orteils", "Cheville et pied", "Articulations métatarso-phalangiennes", 60, S, AX[S], ["Long et court extenseurs des orteils", "Long extenseur de l’hallux"],
        "Les orteils se relèvent, comme au moment où le talon quitte le sol.", "profil", {f"orteil{i}-1": [("haut", 55)] for i in range(1, 6)}, cadre=["pied.r"]),
    mvt("cou-flexion", "Flexion du cou", "Tête et cou", "Rachis cervical", 50, S, AX[S], ["Longs du cou et de la tête", "Sterno-cléido-mastoïdiens", "Scalènes"],
        "Le menton se rapproche du sternum.", "profil", rang(CERV, "avant", 50, [1, 1, 1.2, 1.2, 1, 0.8, 0.6, 1.2])),
    mvt("cou-extension", "Extension du cou", "Tête et cou", "Rachis cervical", 60, S, AX[S], ["Splénius", "Semi-épineux de la tête", "Trapèze"],
        "Le regard monte vers le plafond.", "profil", rang(CERV, "arriere", 55, [1, 1, 1, 1, 1, 0.8, 0.8, 1.8])),
    mvt("cou-rotation", "Rotation de la tête", "Tête et cou", "Articulation atlanto-axoïdienne et rachis cervical", 75, T, AX[T], ["Sterno-cléido-mastoïdien opposé", "Splénius du même côté", "Obliques de la tête"],
        "La tête tourne d’un côté. Près de la moitié de la rotation se fait entre l’atlas et l’axis, autour de la dent de l’axis.", "face", rang(CERV, "axial-droite", 72, [0.6, 0.8, 1, 1, 1, 0.4, 5, 0.3])),
    mvt("cou-inclinaison", "Inclinaison latérale du cou", "Tête et cou", "Rachis cervical", 40, F, AX[F], ["Scalènes", "Sterno-cléido-mastoïdien", "Élévateur de la scapula"],
        "L’oreille se rapproche de l’épaule.", "face", rang(CERV, "droite", 40)),
    mvt("mandibule-abaissement", "Ouverture de la bouche", "Tête et cou", "Articulation temporo-mandibulaire", 30, S, AX[S], ["Ptérygoïdien latéral", "Digastrique", "Mylo-hyoïdien"],
        "Le condyle tourne d’abord dans la fosse mandibulaire, puis glisse vers l’avant sous le tubercule articulaire.", "profil", {},
        etapes=[(0, {"mandibule": []}), (0.45, {"mandibule": [("bas", 13)]}), (1, {"mandibule": [("bas", 28), ("+avant", 10), ("+bas", 5)]})], cadre=["mandibule", "crane"]),
    mvt("mandibule-protrusion", "Protrusion de la mandibule", "Tête et cou", "Articulation temporo-mandibulaire", 8, T, "translation (≈ 8 mm)", ["Ptérygoïdiens latéraux", "Ptérygoïdiens médiaux"],
        "La mandibule avance ; les deux condyles glissent ensemble.", "profil", {}, etapes=[(0, {"mandibule": []}), (0.3, {"mandibule": [("bas", 4), ("+avant", 1)]}), (1, {"mandibule": [("bas", 3), ("+avant", 8), ("+bas", 2)]})], cadre=["mandibule", "crane"]),
    mvt("tronc-flexion", "Flexion du tronc", "Rachis", "Rachis thoraco-lombaire", 90, S, AX[S], ["Droit de l’abdomen", "Obliques de l’abdomen", "Grand psoas"],
        "Le tronc s’incline vers l’avant ; la région lombaire fournit la plus grande part.", "profil", rang(LOMB, "avant", 52) | rang(THOR, "avant", 32)),
    mvt("tronc-extension", "Extension du tronc", "Rachis", "Rachis thoraco-lombaire", 30, S, AX[S], ["Érecteurs du rachis", "Multifides"],
        "Le tronc s’incline vers l’arrière ; les processus épineux thoraciques limitent vite le mouvement.", "profil", rang(LOMB, "arriere", 25) | rang(THOR, "arriere", 9)),
    mvt("tronc-inclinaison", "Inclinaison latérale du tronc", "Rachis", "Rachis thoraco-lombaire", 40, F, AX[F], ["Carré des lombes", "Obliques de l’abdomen", "Érecteurs du rachis"],
        "Le tronc s’incline d’un côté.", "face", rang(LOMB, "droite", 20) | rang(THOR, "droite", 18)),
    mvt("tronc-rotation", "Rotation du tronc", "Rachis", "Rachis thoraco-lombaire", 40, T, AX[T], ["Oblique externe opposé", "Oblique interne du même côté", "Rotateurs et multifides"],
        "Le tronc tourne. La rotation est surtout thoracique : les facettes lombaires, sagittales, la bloquent.", "face", rang(LOMB, "axial-droite", 6) | rang(THOR, "axial-droite", 34)),
    mvt("respiration", "Inspiration : mouvement des côtes", "Rachis", "Cage thoracique", 8, "sagittal et frontal", "cols des côtes", ["Diaphragme", "Intercostaux externes", "Scalènes"],
        "Les côtes supérieures avancent et montent le sternum (bras de pompe) ; les côtes inférieures s’écartent (anse de seau). Le mouvement est légèrement amplifié pour être visible.", "trois-quarts",
        cote_inspiration() | {"sternum": [("+haut", 14), ("+avant", 9)]}),
]

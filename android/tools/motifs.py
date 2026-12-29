"""Motifs de peinture pour avions légers, posés sur les vraies formes par pinceau.py. Chaque motif rend une Peinture.
  from motifs import * ; virgule(Avion(dossier,'RV7'),'#fff','#c00','#222').ecrit('peintures/RV7_rouge.svg')
c0 couleur de fond, c1 principale, c2 filet ou accent"""

from pinceau import Avion, Peinture


def queue(p, c):
    """plan horizontal d'une seule couleur, centre compris"""
    p.rect_h(p._tx() - 0.02, 1, 0, 0.8, c)
    p.raccord(c)
    return p


def virgule(a, c0, c1, c2, **k):
    p = Peinture(a, c0)
    p.entre(
        [(0, 0.62), (0.25, 0.60), (0.55, 0.50), (0.80, 0.18), (1, -0.75)],
        [(0, 1.2), (0.25, 1.12), (0.55, 0.92), (0.82, 0.75), (1, 0.35)],
        c1,
    )
    p.filet([(0, 0.52), (0.25, 0.51), (0.55, 0.42), (0.78, 0.12), (0.98, -0.80)], 0.055, c2, 0.5)
    p.derive(c1, 0.30, 1).derive(c2, 0.24, 0.30)
    p.aile([(-0.2, 0.72), (1.2, 0.60), (1.2, 0.65), (-0.2, 0.77)], c2).bout(0.80, c1, -0.12)
    return queue(p, c1)


def bicolore(a, c0, c1, c2, **k):
    p = Peinture(a, c0, aile=c0)
    L = [(0, 0.42), (0.2, 0.48), (0.5, 0.60), (0.8, 0.42), (1, 0.05)]
    p.sous(L, c1).filet(L, 0.05, c2)
    p.derive(c1).derive(c2, 0.52, 0.60).derive(c0, 0.60, 0.70)
    p.bord(c1, 0.14).bout(0.90, c1)
    return queue(p, c1)


def retro(a, c0, c1, c2, **k):
    p = Peinture(a, c0)
    p.entre([(0, 0.30), (0.18, 0.36), (0.6, 0.44), (1, 0.40)], [(0, 0.78), (0.18, 0.66), (0.6, 0.56), (1, 0.46)], c1)
    p.filet([(0.02, 0.92), (0.2, 0.76), (0.6, 0.64), (1, 0.55)], 0.045, c2)
    p.entre([(0, -0.3), (0.12, -0.2), (0.26, 0.02)], [(0, 0.32), (0.12, 0.3), (0.26, 0.06)], c1)
    p.derive(c1, 0.66, 1).derive(c2, 0.56, 0.62).derive(c1, 0.46, 0.50)
    p.bout(0.86, c1).aile([(-0.2, 0.78), (1.2, 0.78), (1.2, 0.82), (-0.2, 0.82)], c2)
    return queue(p, c1)


def plein(a, c0, c1, c2, **k):
    p = Peinture(a, c0)
    p.entre(
        [(0, 0.40), (0.3, 0.46), (0.6, 0.40), (0.85, 0.16), (1, -0.02)],
        [(0, 0.52), (0.3, 0.62), (0.6, 0.62), (0.85, 0.62), (1, 0.6)],
        c1,
    ).filet([(0, 0.60), (0.3, 0.70), (0.6, 0.70), (0.85, 0.72), (1, 0.75)], 0.04, c2)
    p.derive(c1, 0.42, 0.60).derive(c2, 0.64, 0.68)
    p.aile([(-0.2, 0.50), (1.2, 0.44), (1.2, 0.60), (-0.2, 0.66)], c1).aile(
        [(-0.2, 0.70), (1.2, 0.64), (1.2, 0.67), (-0.2, 0.73)], c2
    )
    return queue(p, c0)


def rayons(a, c0, c1, c2, **k):
    """ailes en rayons de soleil, comme les avions de voltige"""
    p = Peinture(a, c0)
    for i in range(6):
        v = 0.06 + i * 0.16
        p.aile([(-0.1, v), (-0.1, v + 0.055), (1.15, v + 0.15), (1.15, v + 0.05)], c1)
    p.poly([(-0.05, -0.5), (0.17, -0.5), (0.30, 0.55), (0.16, 1.6), (-0.05, 1.6)], c1)
    p.poly([(0.18, -0.5), (0.20, -0.5), (0.33, 0.55), (0.19, 1.6), (0.17, 1.6), (0.31, 0.55)], c2)
    for i in range(3):
        t = 0.60 + i * 0.10
        p.poly([(t + 0.05, -0.4), (t + 0.10, -0.4), (t + 0.02, 1.5), (t - 0.03, 1.5)], c1)
    p.derive(c1, 0, 1, 0.0, 0.38).derive(c2, 0, 1, 0.38, 0.46)
    return queue(p, c1)


def metal(a, c0, c1, c2, **k):
    p = Peinture(a, c0)
    p.poly([(-0.05, -0.6), (0.13, -0.6), (0.13, 1.7), (-0.05, 1.7)], c1)
    p._an(0.13, 0.145, c2, 0)
    p.filet([(0.14, 0.46), (0.6, 0.46), (1, 0.42)], 0.11, c1).filet([(0.14, 0.62), (0.6, 0.60), (1, 0.52)], 0.035, c2)
    for i in range(5):
        p.derive(c1 if i % 2 == 0 else c2, i * 0.2, (i + 1) * 0.2, 0.58, 1.3)
    p.bout(0.88, c1).aile([(-0.2, 0.82), (1.2, 0.82), (1.2, 0.86), (-0.2, 0.86)], c2)
    return queue(p, c0)


def course(a, c0, c1, c2, **k):
    p = Peinture(a, c0)
    p.poly(
        [
            (0, 0.30),
            (0.30, 0.38),
            (0.27, 0.56),
            (0.62, 0.40),
            (0.59, 0.58),
            (1, 0.18),
            (0.63, 0.80),
            (0.655, 0.62),
            (0.30, 0.82),
            (0.33, 0.62),
            (0, 0.66),
        ],
        c1,
    )
    p.damier([(0.80, -0.55), (1.0, -0.62)], 0.34, 7, c1, c2, 3) if a.fin else p
    p.bout(0.90, c1)
    for i in range(6):
        for j in range(2):
            p.aile(
                [
                    (i / 6, 0.74 + j * 0.06),
                    ((i + 1) / 6, 0.74 + j * 0.06),
                    ((i + 1) / 6, 0.80 + j * 0.06),
                    (i / 6, 0.80 + j * 0.06),
                ],
                c1 if (i + j) % 2 else c2,
            )
    return queue(p, c1)


def vagues(a, c0, c1, c2, **k):
    p = Peinture(a, c0)
    for i, (c, e) in enumerate(((c1, 0.16), (c2, 0.10), (c1, 0.06))):
        d = i * 0.17
        p.filet([(0, 0.48 + d), (0.22, 0.62 + d), (0.5, 0.46 + d), (0.78, 0.30 + d), (1, 0.02 + d * 1.6)], e, c, 0.35)
    p.derive(c1, 0.55, 1).derive(c2, 0.42, 0.50)
    p.aile([(-0.2, 0.60), (1.2, 0.72), (1.2, 0.80), (-0.2, 0.68)], c2).bout(0.80, c1, 0.10)
    return queue(p, c1)


def coupe(a, c0, c1, c2, **k):
    """avant clair, arrière coloré, séparés par une diagonale"""
    p = Peinture(a, c0)
    p.poly([(0.50, -1.6), (1.1, -1.6), (1.1, 1.8), (0.30, 1.8), (0.40, 0.7)], c1)
    p.poly([(0.47, -1.6), (0.50, -1.6), (0.40, 0.7), (0.30, 1.8), (0.26, 1.8), (0.37, 0.7)], c2)
    p.derive(c1).derive(c0, 0.70, 0.80)
    p.aile([(0.62, 0), (1.3, 0), (1.3, 1), (0.30, 1)], c1).aile([(0.58, 0), (0.62, 0), (0.30, 1), (0.24, 1)], c2)
    return queue(p, c1)


def chasse(a, c0, c1, c2, **k):
    """camouflage deux tons, ventre clair (c2)"""
    p = Peinture(a, c0)
    p.camo([c1], k.get("g", 4), 1.0)
    p.sous([(0, 0.80), (0.3, 0.86), (0.7, 0.78), (1, 0.62)], c2)
    p.derive(k.get("n", "#d9c33a"), 0.86, 1)
    p._an(0.70, 0.735, k.get("n", "#d9c33a"), 0)
    return p


def brousse(a, c0, c1, c2, **k):
    """haut coloré, bas clair, larges bandes de visibilité sur l'aile"""
    p = Peinture(a, c0, aile=c0)
    L = [(0, 0.70), (0.14, 0.62), (0.30, 0.52), (0.60, 0.50), (1, 0.36)]
    p.sur(L, c1).filet(L, 0.07, c2)
    p.derive(c1).derive(c2, 0.72, 0.86)
    p.aile([(-0.2, 0.62), (1.2, 0.62), (1.2, 0.80), (-0.2, 0.80)], c1).bout(0.92, c2)
    return queue(p, c1)


def militaire(a, c0, c1, c2, **k):
    """camouflage à grandes taches, ventre c2, sans bande ni marque"""
    p = Peinture(a, c0)
    p.camo([c1] + k.get("cs", []), k.get("g", 4), k.get("t", max(1.1, a.L / 7)))
    p.sous([(0, k.get("f", 0.72)), (0.3, k.get("f", 0.72) + 0.06), (0.7, 0.74), (1, 0.62)], c2)
    return p


def deuxgris(a, c0, c1, c2, **k):
    """dessus c0, flancs bas et ventre c1, nez et haut de dérive c2"""
    p = Peinture(a, c0)
    p.sous([(0, 0.45), (0.3, 0.55), (0.7, 0.55), (1, 0.45)], c1)
    p.poly([(-0.05, -0.8), (0.05, -0.8), (0.065, 1.8), (-0.05, 1.8)], c2)
    p.derive(c2, 0.90, 1)
    return p


def escadre(a, c0, c1, c2, **k):
    """métal ou gris uni, dérive, nez et bouts d'aile colorés"""
    p = Peinture(a, c0)
    p.poly([(-0.05, -0.8), (0.07, -0.8), (0.09, 1.8), (-0.05, 1.8)], c1)
    p.derive(c1, 0.30, 1).derive(c2, 0.22, 0.30).derive(c2, 0.60, 0.68)
    p.bout(0.88, c1).aile([(-0.2, 0.82), (1.2, 0.82), (1.2, 0.86), (-0.2, 0.86)], c2)
    return p


# ── deuxième série ──
def eclair(a, c0, c1, c2, **k):
    """ligne brisée des années 60, dérive à deux traits"""
    p = Peinture(a, c0)
    p.poly(
        [
            (-0.05, 0.42),
            (0.34, 0.40),
            (0.31, 0.60),
            (0.66, 0.46),
            (0.63, 0.62),
            (1.05, 0.30),
            (1.05, 0.52),
            (0.60, 0.86),
            (0.63, 0.68),
            (0.27, 0.86),
            (0.30, 0.66),
            (-0.05, 0.68),
        ],
        c1,
    )
    p.poly(
        [
            (-0.05, 0.72),
            (0.285, 0.71),
            (0.255, 0.93),
            (0.60, 0.75),
            (0.57, 0.90),
            (1.05, 0.56),
            (1.05, 0.62),
            (0.55, 0.98),
            (0.58, 0.82),
            (0.235, 1.0),
            (0.265, 0.77),
            (-0.05, 0.77),
        ],
        c2,
    )
    p.derive(c1, 0.10, 0.46).derive(c2, 0.52, 0.60).derive(c1, 0.80, 1)
    p.bout(0.84, c1, 0.05).aile([(-0.2, 0.76), (1.2, 0.81), (1.2, 0.84), (-0.2, 0.79)], c2)
    return queue(p, c0)


def degrade(a, c0, c1, c2, **k):
    """arrière et dérive en dégradé, filet clair"""
    p = Peinture(a, c0)
    g = p.degrade((0, c0), (0.34, c0), (0.72, c1), (1, c1))
    p.g.append(f'<rect width="1024" height="512" fill="{g}"/>')
    p.filet([(0.18, 0.70), (0.45, 0.60), (0.75, 0.38), (1, 0.02)], 0.05, c2, 0.3)
    p.derive(c2, 0.30, 0.36)
    p.bord(c1, 0.13).bout(0.86, c1)
    return queue(p, c1)


def fleche(a, c0, c1, c2, **k):
    """grande pointe qui part du nez et s'ouvre vers la dérive"""
    p = Peinture(a, c0)
    p.entre(
        [(0.02, 0.56), (0.35, 0.44), (0.70, 0.10), (1, -1.1)], [(0.02, 0.58), (0.35, 0.72), (0.70, 0.74), (1, 0.66)], c1
    )
    p.entre(
        [(0.10, 0.60), (0.40, 0.64), (0.72, 0.50), (1, 0.10)], [(0.10, 0.62), (0.40, 0.78), (0.72, 0.70), (1, 0.42)], c2
    )
    p.derive(c1, 0.22, 1).derive(c2, 0.12, 0.20)
    p.aile([(-0.3, 0.55), (0.45, 0.50), (1.2, 0.98), (1.2, 1.1), (-0.3, 1.1)], c1).aile(
        [(0.45, 0.44), (0.52, 0.44), (1.2, 0.90), (1.2, 0.96)], c2
    ).bout(0.985, c1)
    return queue(p, c1)


def nez(a, c0, c1, c2, **k):
    """nez et ventre colorés, trois barres sur la dérive"""
    p = Peinture(a, c0)
    p.entre(
        [(-0.05, -1), (0.10, -0.6), (0.22, 0.30), (0.45, 0.74), (0.80, 0.86), (1.05, 0.90)],
        [(-0.05, 2), (0.10, 2), (0.22, 2), (0.45, 2), (0.80, 2), (1.05, 2)],
        c1,
    )
    p.filet([(0.10, -0.42), (0.225, 0.22), (0.45, 0.66), (0.80, 0.78), (1, 0.82)], 0.07, c2)
    for i in range(3):
        p.derive(c1 if i != 1 else c2, 0.28 + i * 0.22, 0.42 + i * 0.22)
    p.bout(0.80, c1, -0.06).aile([(-0.2, 0.75), (1.2, 0.69), (1.2, 0.72), (-0.2, 0.78)], c2)
    return queue(p, c0)


def double(a, c0, c1, c2, **k):
    """trois filets parallèles qui montent dans la dérive"""
    p = Peinture(a, c0)
    for d, e, c in ((0, 0.13, c1), (0.16, 0.05, c2), (0.26, 0.05, c1)):
        p.filet(
            [(0.02, 0.52 + d), (0.30, 0.54 + d), (0.62, 0.48 + d), (0.84, 0.22 + d * 0.8), (1, -0.55 + d * 0.8)],
            e * a.L / 8,
            c,
            0.55,
        )
    p.derive(c1, 0.56, 1).derive(c2, 0.46, 0.51)
    p.aile([(-0.2, 0.80), (1.2, 0.80), (1.2, 0.92), (-0.2, 0.92)], c1).aile(
        [(-0.2, 0.74), (1.2, 0.74), (1.2, 0.77), (-0.2, 0.77)], c2
    ).bout(0.965, c1)
    return queue(p, c0)


def soleil(a, c0, c1, c2, **k):
    """rayons qui partent de la queue"""
    p = Peinture(a, c0)
    p.derive(c1)
    for i in range(5):
        s = -0.35 + i * 0.42
        p.poly(
            [(1.06, 0.25 + i * 0.05), (0.30 + 0.05 * i, s - 0.05), (0.30 + 0.05 * i, s + 0.17)],
            c1 if i % 2 == 0 else c2,
        )
    p.derive(c2, 0.36, 0.46).derive(c0, 0.60, 0.68)
    for i in range(4):
        p.aile([(1.25, 0.10 + i * 0.24), (-0.2, 0.02 + i * 0.26), (-0.2, 0.12 + i * 0.26)], c1 if i % 2 == 0 else c2)
    p.bout(0.95, c1)
    return queue(p, c1)


# ── hélicoptères : pales, mât et patins gardent leur couleur ──
def _h(a, c0, q=None):
    return Peinture(a, c0, heli=True, empennage=q)


def hvirgule(a, c0, c1, c2, **k):
    """virgule qui part du ventre et couvre la poutre et la dérive"""
    p = _h(a, c0, c1)
    p.entre(
        [(-0.05, 0.80), (0.18, 0.72), (0.38, 0.40), (0.56, -0.02), (0.70, -0.4), (1.1, -3), (1.6, -3)],
        [(-0.05, 0.95), (0.18, 0.98), (0.38, 1.02), (0.56, 1.2), (0.70, 3), (1.1, 5), (1.6, 5)],
        c1,
    )
    p.filet([(-0.02, 0.72), (0.18, 0.63), (0.37, 0.30), (0.55, -0.12)], 0.022 * a.L, c2, 0.4)
    p.derive(c1, -1, 2, -1, 2).derive(c2, 0.58, 0.72, -1, 2)
    return p


def hbande(a, c0, c1, c2, **k):
    """larges bandes obliques derrière la cabine, dérive colorée"""
    p = _h(a, c0, c0)
    t = k.get("t", 0.40)
    p.poly([(t + 0.10, -1.2), (t + 0.24, -1.2), (t + 0.10, 2), (t - 0.04, 2)], c1)
    p.poly([(t + 0.26, -1.2), (t + 0.30, -1.2), (t + 0.16, 2), (t + 0.12, 2)], c2)
    p.poly([(t + 0.05, -1.2), (t + 0.08, -1.2), (t - 0.06, 2), (t - 0.09, 2)], c2)
    p.poly([(0.86, -4), (1.6, -4), (1.6, 5), (0.80, 5)], c1)
    p.poly([(0.83, -4), (0.86, -4), (0.80, 5), (0.77, 5)], c2)
    return p


def hbicolore(a, c0, c1, c2, **k):
    """bas coloré, filet, poutre couverte"""
    p = _h(a, c0, c1)
    L = [(-0.05, 0.60), (0.20, 0.60), (0.40, 0.52), (0.56, 0.10), (0.66, -0.3), (1.1, -4), (1.6, -4)]
    p.sous(L, c1).filet(L, 0.030 * a.L, c2)
    p.derive(c1, -1, 2, -1, 2).derive(c0, 0.30, 0.44, -1, 2)
    return p


def hnez(a, c0, c1, c2, **k):
    """avant et toit colorés, filets fins jusqu'à la queue"""
    p = _h(a, c0, c0)
    p.sur([(-0.05, 1.2), (0.06, 1.05), (0.16, 0.86), (0.30, 0.52), (0.46, 0.22), (0.62, -0.2), (1.1, -3)], c1)
    p.filet(
        [(0.02, 1.12), (0.10, 0.99), (0.19, 0.86), (0.33, 0.60), (0.52, 0.32), (0.70, 0.35), (1, 0.35)], 0.024 * a.L, c2
    )
    p.poly([(0.88, -4), (1.6, -4), (1.6, 5), (0.84, 5)], c1)
    return p


def hmilitaire(a, c0, c1, c2=None, **k):
    """camouflage à grandes taches ; c2 : ventre"""
    p = _h(a, c0, c1)
    p.camo([c1] + k.get("cs", []), k.get("g", 3), k.get("t", a.L / 7), h=False)
    if c2:
        p.sous([(-0.05, 0.82), (0.5, 0.84), (0.7, 1.1), (1.1, 1.1)], c2)
    if k.get("flancs"):
        p.rect_h(0, 1, 0, 1, k["flancs"])  # carénages de train qui dépassent du fuselage
    return p


def huni(a, c0, c1, c2, **k):
    """une couleur, nez c1, bande c2 sur la poutre"""
    p = _h(a, c0, c0)
    p.poly([(-0.05, -1), (0.08, -1), (0.05, 2), (-0.05, 2)], c1)
    p.poly([(0.72, -4), (0.78, -4), (0.78, 5), (0.72, 5)], c2)
    p.derive(c1, 0.55, 2, -1, 2)
    if k.get("flancs"):
        p.rect_h(0, 1, 0, 1, k["flancs"])
    return p


# ── avions de ligne et cargos : peintures inventées, sans compagnie ──
def _l(a, c0, k):
    p = Peinture(a, c0, aile=k.get("aile", "#d9dde0"))
    p.empennage(k.get("emp", "#e6e8ea"))
    return p


def _fin(p, c, k):
    """bouts d'aile, moteurs et milieu du plan horizontal"""
    if k.get("mot", 1):
        p.nacelles(c, k.get("mn", 0.012))
        p.moteurs(c, k.get("m0", 0), k.get("m1", 0.55)) if k.get("mot", 1) == 1 else None
    if k.get("bout", 0.955) < 1:
        p.bout(k.get("bout", 0.955), c)
    else:
        p.rect_h(0.45, 0.80, k["bout"] - 1, 1, c)
    if k.get("T"):
        p.empennage(c)
    p.raccord(c if k.get("T") else k.get("emp", "#e6e8ea"))
    return p


def lvague(a, c0, c1, c2, **k):
    """arrière coloré qui descend en vague vers le ventre"""
    p = _l(a, c0, k)
    p.entre(
        [(0.40, 1.02), (0.55, 0.86), (0.72, 0.40), (0.84, -0.05), (1, -0.9)],
        [(0.40, 1.04), (0.55, 1.3), (0.72, 1.6), (0.84, 2), (1, 2.4)],
        c1,
    )
    p.filet([(0.34, 1.0), (0.53, 0.80), (0.70, 0.32), (0.82, -0.14), (0.96, -1.0)], 0.035 * a.Ht, c2, 0.3)
    p.derive(c1, -0.05, 1)
    return _fin(p, c1, k)


def lbande(a, c0, c1, c2, **k):
    """large bande de hublots des années 70, reprise sur la dérive"""
    f = k.get("f", 0.42)
    p = _l(a, c0, k)
    p.entre(
        [(0, f + 0.06), (0.10, f - 0.09), (0.80, f - 0.09), (1, f - 0.30)],
        [(0, f + 0.16), (0.10, f + 0.12), (0.80, f + 0.12), (1, f + 0.10)],
        c1,
    )
    p.filet([(0.02, f + 0.24), (0.12, f + 0.19), (0.80, f + 0.19), (1, f + 0.16)], 0.022 * a.Ht, c2)
    p.derive(c1, 0.20, 0.62, pente=0.0).derive(c2, 0.66, 0.72).derive(c1, 0.76, 1)
    return _fin(p, c1, k)


def lruban(a, c0, c1, c2, **k):
    """deux rubans croisés sur l'arrière, ventre clair"""
    p = _l(a, c0, k)
    p.entre(
        [(0.02, 0.92), (0.35, 0.90), (0.62, 0.62), (0.84, -0.10), (1, -1.3)],
        [(0.02, 0.94), (0.35, 1.02), (0.62, 0.92), (0.84, 0.40), (1, -0.45)],
        c1,
    )
    p.entre(
        [(0.30, 1.06), (0.62, 0.98), (0.86, 0.46), (1, -0.30)],
        [(0.30, 1.08), (0.62, 1.12), (0.86, 0.72), (1, 0.15)],
        c2,
    )
    p.derive(c1, 0.26, 1, -0.3, 1.3).derive(c2, 0.12, 0.22)
    return _fin(p, c1, k)


def ldegrade(a, c0, c1, c2, **k):
    p = _l(a, c0, k)
    g = p.degrade((0, c0), (0.50, c0), (0.86, c1), (1, c1))
    p.g.append(f'<rect width="1024" height="512" fill="{g}"/>')
    p.derive(c1).poly([(0.80, -6), (0.86, -6), (1.02, 0.4), (0.96, 0.4)], c2)
    return _fin(p, c1, k)


def lchevrons(a, c0, c1, c2, **k):
    """chevrons derrière le poste et sur la dérive"""
    p = _l(a, c0, k)
    p.derive(c1)
    for i, c in enumerate((c1, c2, c1)):
        x = 0.11 + i * 0.045
        p.poly([(x, -0.6), (x + 0.024, -0.6), (x + 0.055, 0.5), (x + 0.024, 1.6), (x, 1.6), (x + 0.031, 0.5)], c)
    p.derive(c2, 0.34, 0.46, pente=0.10).derive(c0, 0.50, 0.55, pente=0.10)
    p.sous([(0.0, 0.90), (0.5, 0.92), (0.8, 0.86), (1, 0.80)], k.get("ventre", "#cfd4d8"))
    return _fin(p, c1, k)


def lventre(a, c0, c1, c2, **k):
    """ventre et moteurs colorés, dérive en deux tons obliques"""
    p = _l(a, c0, k)
    L = [(0, 0.66), (0.10, 0.72), (0.60, 0.72), (0.82, 0.44), (1, -0.2)]
    p.sous(L, c1).filet(L, 0.028 * a.Ht, c2)
    p.derive(c1, 0, 1, -0.3, 0.62).derive(c2, 0, 1, 0.62, 1.3)
    return _fin(p, c1, k)


def lcargo(a, c0, c1, c2, **k):
    """cargo : tout l'avant blanc, arrière uni coupé droit, larges filets"""
    p = _l(a, c0, k)
    p.poly([(0.66, -9), (1.3, -9), (1.3, 9), (0.58, 9)], c1)
    p.poly([(0.63, -9), (0.645, -9), (0.565, 9), (0.55, 9)], c2)
    p.poly([(0.605, -9), (0.612, -9), (0.532, 9), (0.525, 9)], c1)
    p.derive(c1).derive(c2, 0.72, 0.80)
    return _fin(p, c1, k)


def llivree(a, c0, c1, c2, **k):
    """toit coloré, bas blanc, à l'ancienne"""
    f = k.get("f", 0.50)
    p = _l(a, c0, k)
    L = [(0, f + 0.12), (0.10, f - 0.02), (0.80, f - 0.02), (1, f - 0.18)]
    p.sur(L, c1).filet(L, 0.026 * a.Ht, c2)
    p.derive(c1).derive(c2, 0.40, 0.46).derive(c0, 0.52, 0.80)
    return _fin(p, c1, k)


# ── militaires et anciens : ruban, dérives jumelles, radôme, hublots en rang, roues ──
def ruban(a, c0, c1, c2, **k):
    p = Peinture(a, c0, aile=k.get("aile", "#d3d8db"))
    L = [(0, 0.62), (0.2, 0.60), (0.6, 0.58), (0.85, 0.36), (1, -0.2)]
    p.sous(L, c1).filet(L, 0.022 * a.Ht, c2)
    p.derive(c1, 0.0, 1).derive(c2, 0.70, 0.76).derive(c0, 0.76, 0.88)
    p.bout(0.94, c1)
    p.empennage(k.get("emp", c0))
    p.raccord(k.get("emp", c0))
    if k.get("nac"):
        p.nacelles(k["nac"], 0)
    if k.get("fins"):
        p.rect_h(*k["fins"], c1)
    return p


def bimet(a, c0, c1, c2, f=None, n=1, **k):
    """metal, derives jumelles colorees"""
    p = Peinture(a, c0)
    if n:
        p.poly([(-0.05, -0.8), (0.07, -0.8), (0.09, 1.8), (-0.05, 1.8)], c1)
    p.empennage(c1).raccord(c1)
    if k.get("dv", 1):
        p.derive(c1, -0.2, 1)
    if f:
        p.rect_h(f[0], 1, f[1], f[2], c1)
    p.bout(0.88, c1).aile([(-0.2, 0.82), (1.2, 0.82), (1.2, 0.86), (-0.2, 0.86)], c2)
    return p


def rang(*R, c="#14181d"):
    """hublots en rang : (x0,x1,y,pas m,largeur m,hauteur m)"""

    def f(p):
        a = p.a
        for x0, x1, y, pas, w, h in R:
            n = int((x1 - x0) * a.L / pas)
            for i in range(n):
                X = (x0 + (x1 - x0) * i / n) * 1024
                Y = y * 512
                ww = w / a.L * 1024
                hh = h / a.Ht * 512
                p.g.append(
                    f'<rect x="{X:.1f}" y="{Y:.1f}" width="{ww:.1f}" height="{hh:.1f}" rx="{ww*.3:.1f}" fill="{c}"/>'
                )

    return f


def gris4(a, c0, c1, c2, **k):
    """deux gris sans toucher aux derives (radome au-dessus du fuselage)"""
    p = Peinture(a, c0)
    p.sous([(0, 0.45), (0.3, 0.55), (0.7, 0.55), (1, 0.45)], c1)
    p.poly([(-0.05, -0.8), (0.05, -0.8), (0.065, 1.8), (-0.05, 1.8)], c2)
    p.rect_h(0.86, 1, 0, 1, c1)
    return p


def pneus(*R, c=None):
    """roues : (x,y,rx,ry) en fractions ; pneu sombre, moyeu c"""

    def f(p):
        for x, y, a, b in R:
            p.g.append(
                f'<ellipse cx="{x*1024:.1f}" cy="{y*512:.1f}" rx="{a*1024+2:.1f}" ry="{b*512+2:.1f}" fill="#1c1f22"/><ellipse cx="{x*1024:.1f}" cy="{y*512:.1f}" rx="{a*640:.1f}" ry="{b*320:.1f}" fill="{c}"/>'
            )

    return f

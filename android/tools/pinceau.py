"""Dessine les peintures en SVG d'après les vraies formes de l'appareil : les lignes suivent le fuselage, la dérive et les ailes.
  node tools/formes.js <dossier> <TYPE>...      d'abord, les formes
  puis en Python :  from pinceau import Avion, Peinture ; a=Avion(dossier,'GLF6') ; p=Peinture(a,'#fff') ; ... ; p.ecrit('peintures/GLF6_azur.svg')
Repère du fuselage : t = 0 au nez, 1 à la queue ; f = 0 sur le dos, 1 sous le ventre (f < 0 monte dans la dérive).
Une courbe est une liste de points [(t,f), ...], lissée. Voilure : u = 0 au bord d'attaque, 1 au bord de fuite ; v = 0 à l'emplanture, 1 au bout.
"""

import json, math, random
import numpy as np

W, H = 1024, 512


def lisse(a, n):
    k = np.hanning(n + 2)[1:-1]
    k /= k.sum()
    return np.convolve(np.pad(a, (n // 2, n - 1 - n // 2), "edge"), k, "valid")


def courbe(P, n=80):
    """interpolation monotone (PCHIP) : passe par les points, sans dépassement"""
    x = np.array([p[0] for p in P], float)
    y = np.array([p[1] for p in P], float)
    if len(P) < 3:
        t = np.linspace(x[0], x[-1], n)
        return t, np.interp(t, x, y)
    h = np.diff(x)
    d = np.diff(y) / h
    m = np.zeros_like(x)
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    t = np.linspace(x[0], x[-1], n)
    i = np.clip(np.searchsorted(x, t, "right") - 1, 0, len(h) - 1)
    s = (t - x[i]) / h[i]
    return (
        t,
        (1 + 2 * s) * (1 - s) ** 2 * y[i]
        + s * (1 - s) ** 2 * h[i] * m[i]
        + s * s * (3 - 2 * s) * y[i + 1]
        + s * s * (s - 1) * h[i] * m[i + 1],
    )


class Avion:
    def __init__(s, dos, t, l=None, **fix):
        j = json.load(open(f"{dos}/{t}.json"))
        s.t = t
        s.L, s.Ht, s.B = j["dim"]
        s.dl = l
        T = np.fromfile(f"{dos}/{t}.f32", "<f4").reshape(-1, 3, 3).astype(float)
        rng = np.random.default_rng(1)
        ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1)
        n = 600000
        i = rng.choice(len(T), n, p=ar / ar.sum())
        a, b = rng.random((2, n))
        m = a + b > 1
        a[m] = 1 - a[m]
        b[m] = 1 - b[m]
        P = np.concatenate(
            [T[i, 0] + a[:, None] * (T[i, 1] - T[i, 0]) + b[:, None] * (T[i, 2] - T[i, 0]), T.reshape(-1, 3)]
        )
        s.P = P
        X, Y, Z = P[:, 0] / s.L, P[:, 1] / s.Ht, np.abs(P[:, 2])
        nx, ny = 256, 160
        # demi-largeur du fuselage : depuis l'axe, vue de dessus sans trou, hors aile et empennage
        dz = 0.03 * s.L / 12
        V = np.zeros((nx, 400), bool)
        V[np.clip((X * nx).astype(int), 0, nx - 1), np.clip((Z / dz).astype(int), 0, 399)] = 1
        w = (
            np.array(
                [
                    np.argmin(np.append(V[x] | np.append(V[x, 1:], False) | np.append(V[x, 2:], [False] * 2), False))
                    for x in range(nx)
                ]
            )
            * dz
        )
        q = w[(w > j["l"] * 0.45) & (w < j["l"] * 2.2) & (np.arange(nx) > 0.08 * nx) & (np.arange(nx) < 0.62 * nx)]
        s.w = w
        L = j["l"]
        if len(q):
            n, e = np.histogram(q, 24)
            i = int(n.argmax())
            L = (e[i + 1] if n[i] + (n[i - 1] if i else 0) > 0.3 * len(q) else float(np.percentile(q, 88))) * 1.05
        s.l = l or round(L, 2)
        s.dl = s.l
        c = Z <= s.l
        ix = np.clip((X * nx).astype(int), 0, nx - 1)
        iy = np.clip((Y * ny).astype(int), 0, ny - 1)
        G = np.zeros((nx, ny))
        np.maximum.at(G, (ix[c], iy[c]), Z[c])
        top = np.full(nx, np.nan)
        bot = top.copy()
        for x in range(nx):
            g = G[x]
            mx = g.max()
            if mx < 0.03 * s.l:
                continue
            k = g > max(0.3 * mx, 0.13 * s.l)
            best = (0, 0)
            d = None
            trou = 0
            R0 = []
            for y in range(ny + 1):
                on = y < ny and k[y]
                if on:
                    if d is None:
                        d = y
                    fin = y
                    trou = 0
                elif d is not None:
                    trou += 1
                    if trou > 2 or y == ny:
                        sc = (g[d : fin + 1]).sum()
                        if sc > best[0]:
                            best = (sc, (d, fin + 1))
                        if fix.get("entier") and fin + 1 - d > 0.02 * ny:
                            R0.append((d, fin + 1))
                        d = None
            if R0:
                best = (
                    1,
                    (min(q[0] for q in R0), max(q[1] for q in R0)),
                )  # entier : verrière et ventre comptés d'un seul tenant
            if best[0] and best[1][1] - best[1][0] > 0.05 * ny:
                top[x], bot[x] = best[1][0] / ny, best[1][1] / ny
        s.rotor = fix.get(
            "rotor"
        )  # ligne (x,y) sous laquelle on peint, ou bande (y0,y1) à éviter : pales et moyeu gardent leur couleur
        ok = np.where(~np.isnan(top))[0]
        xs = (np.arange(nx) + 0.5) / nx
        s.t0, s.t1 = fix.get("nez", xs[ok[0]]), fix.get("queue", xs[ok[-1]])
        top = np.interp(xs, xs[ok], top[ok])
        bot = np.interp(xs, xs[ok], bot[ok])
        med = lambda a, r: np.array([np.median(a[max(0, i - r) : i + r + 1]) for i in range(len(a))])
        top, bot = lisse(med(top, 5), 9), lisse(med(bot, 9), 15)

        def ferme(a, r):
            q = np.pad(a, r, "edge")
            m = np.array([q[i : i + 2 * r + 1].max() for i in range(len(a))])
            q = np.pad(m, r, "edge")
            return np.array([q[i : i + 2 * r + 1].min() for i in range(len(a))])

        bot = lisse(ferme(bot, 24), 9)
        top = lisse(-ferme(-top, 9), 5)  # creux dus à l'aile et aux vitres
        if "pont" in fix:
            x0, x1 = fix["pont"]
            k = (xs > x0) & (xs < x1)
            top[k] = np.interp(
                xs[k], [x0, x1], [np.interp(x0, xs, top), np.interp(x1, xs, top)]
            )  # creux dû à une verrière
        if "plat" in fix:
            top = np.where(
                xs > 0.55, np.maximum(top, np.interp(0.55, xs, top)), top
            )  # troisième réacteur sur le dos : il ne compte pas
        if "haut" in fix:
            h = np.array(fix["haut"])
            top = (
                courbe([tuple(q) for q in h], nx)[1]
                if h[0, 0] == 0 and h[-1, 0] == 1
                else np.interp(xs, h[:, 0], h[:, 1])
            )
        if "bas" in fix:
            h = np.array(fix["bas"])
            bot = np.interp(xs, h[:, 0], h[:, 1])
        s.xs, s.top, s.bot = xs, top, bot
        # dérive : ce qui est mince et au-dessus du dos, à l'arrière
        c = (Z < s.l * 0.6) & (X > 0.62)
        yy = Y[c]
        xx = X[c]
        up = yy < np.interp(xx, xs, top) - 0.01
        s.fin = []
        for y in np.arange(0, 0.9, 0.01):
            q = xx[up & (abs(yy - y) < 0.008)]
            if len(q) > 5:
                s.fin.append((y, q.min(), q.max()))
        # voilure vue de dessus
        nz = 128
        c = Z > s.l
        O = np.zeros((nx, nz), bool)
        O[ix[c], np.clip((Z[c] / (s.B / 2) * nz).astype(int), 0, nz - 1)] = 1

        def segs(col):
            r = []
            d = None
            e = 0
            for x in range(nx + 1):
                on = x < nx and col[x]
                if on:
                    if d is None:
                        d = x
                    e = x
                elif d is not None and (x - e > 3 or x == nx):
                    r.append((d, e + 1))
                    d = None
            return r

        z0 = int(s.l / (s.B / 2) * nz) + 2
        S = [segs(O[:, z]) for z in range(nz)]
        s.aile = []
        s.autres = []
        mid = z0 + (nz - z0) // 2
        if mid < nz and S[mid]:
            cur = max(S[mid], key=lambda q: q[1] - q[0])
            W_ = {mid: cur}
            for rg in (range(mid + 1, nz), range(mid - 1, z0 - 1, -1)):
                c0 = cur
                for z in rg:
                    o = [q for q in S[z] if q[0] < c0[1] + 4 and q[1] > c0[0] - 4]
                    if not o:
                        continue
                    c0 = max(o, key=lambda q: min(q[1], c0[1]) - max(q[0], c0[0]))
                    W_[z] = c0
            s.aile = [((z + 0.5) / nz, W_[z][0] / nx, W_[z][1] / nx) for z in sorted(W_)]
            for z in range(z0, nz):
                for q in S[z]:
                    if z in W_ and q == W_[z]:
                        continue
                    if q[1] - q[0] > 3:
                        s.autres.append(((z + 0.5) / nz, q[0] / nx, q[1] / nx))

    def x(s, t):
        return s.t0 + np.asarray(t) * (s.t1 - s.t0)

    def y(s, t, f):
        X = s.x(t)
        a, b = np.interp(X, s.xs, s.top), np.interp(X, s.xs, s.bot)
        return a + np.asarray(f) * (b - a)

    def y_ref(s, t, f):
        """comme y, mais au-dessus du dos l'échelle est la hauteur moyenne du fuselage (pour monter dans la dérive)"""
        X = s.x(t)
        a, b = np.interp(X, s.xs, s.top), np.interp(X, s.xs, s.bot)
        f = np.asarray(f, float)
        h = np.max(s.bot - s.top)
        return np.where(f < 0, a + f * h, a + f * (b - a))


class Peinture:
    def __init__(p, a, base, aile=None, empennage=None, heli=False):
        """heli : pales, mât et patins gardent leur couleur ; empennage = plan horizontal de queue"""
        p.a = a
        p.heli = heli
        p.tete = ""
        p.tr = 0
        p.g = []
        p.d = []
        p.h = []
        p.defs = ""
        p.n = 0
        p.tg = []
        p.td = []
        p.g.append(f'<rect width="{W}" height="{H}" fill="{base}"/>')
        if not heli:
            p.h.append(f'<rect width="{W}" height="{H}" fill="{aile or base}"/>')
        elif not empennage:
            p.empennage(base)
        if empennage:
            p.empennage(empennage)

    pt = staticmethod(lambda X, Y: " ".join(f"{x:.1f} {y:.1f}" for x, y in zip(X, Y)))

    def _c(p, P):
        t, f = courbe(P)
        return p.a.x(t) * W, p.a.y_ref(t, f) * H

    def degrade(p, *cs, x=(0, 1), y=(0, 0)):
        """dégradé entre deux points de la bande (fractions) ; rend la couleur à utiliser : cs = couleurs ou (position, couleur)"""
        p.n += 1
        n = len(cs)
        p.defs += (
            f'<linearGradient id="q{p.n}" gradientUnits="userSpaceOnUse" x1="{x[0]*W:.0f}" x2="{x[1]*W:.0f}" y1="{y[0]*H:.0f}" y2="{y[1]*H:.0f}">'
            + "".join(
                '<stop offset="%.2f" stop-color="%s"/>' % (c if isinstance(c, tuple) else (i / (n - 1), c))
                for i, c in enumerate(cs)
            )
            + "</linearGradient>"
        )
        return f"url(#q{p.n})"

    # --- flancs
    def entre(p, A, B, c):
        X, Y = p._c(A)
        U, V = p._c(B)
        p.g.append(f'<path d="M{p.pt(X,Y)} {p.pt(U[::-1],V[::-1])}Z" fill="{c}"/>')
        return p

    def sous(p, A, c):
        X, Y = p._c(A)
        p.g.append(f'<path d="M{p.pt(X,Y)} {X[-1]:.1f} {H} {X[0]:.1f} {H}Z" fill="{c}"/>')
        return p

    def sur(p, A, c):
        X, Y = p._c(A)
        p.g.append(f'<path d="M{p.pt(X,Y)} {X[-1]:.1f} 0 {X[0]:.1f} 0Z" fill="{c}"/>')
        return p

    def filet(p, A, e, c, fin=1):
        """trait d'épaisseur e (m), effilé vers l'avant et l'arrière si fin < 1"""
        X, Y = p._c(A)
        n = len(X)
        k = np.ones(n) if fin == 1 else fin + (1 - fin) * np.sin(np.pi * np.linspace(0, 1, n))
        d = e / 2 / p.a.Ht * H * k
        p.g.append(f'<path d="M{p.pt(X,Y-d)} {p.pt(X[::-1],(Y+d)[::-1])}Z" fill="{c}"/>')
        return p

    def poly(p, Q, c):
        """polygone en (t,f), f < 0 dans la dérive"""
        X = p.a.x([q[0] for q in Q]) * W
        Y = p.a.y_ref([q[0] for q in Q], [q[1] for q in Q]) * H
        p.g.append(f'<path d="M{p.pt(X,Y)}Z" fill="{c}"/>')
        return p

    def brut(p, Q, c):
        """polygone en fractions de la bande (x,y)"""
        p.g.append('<path d="M' + " ".join(f"{x*W:.1f} {y*H:.1f}" for x, y in Q) + f'Z" fill="{c}"/>')
        return p

    def derive(p, c, v0=0, v1=1, u0=-0.3, u1=1.3, pente=0):
        """dérive : v de l'emplanture au sommet, u du bord d'attaque au bord de fuite"""
        F = p.a.fin
        if not F:
            return p
        Y = np.array([q[0] for q in F])
        A = np.array([q[1] for q in F])
        B = np.array([q[2] for q in F])
        yb, yh = Y[-1] + 0.012, Y[0] - 0.012

        def pt(u, v):
            y = yb + (yh - yb) * v
            a, b = np.interp(y, Y, A), np.interp(y, Y, B)
            return a + u * (b - a), y

        R = [pt(u0, v) for v in np.linspace(v0, v1, 24)] + [pt(u1, v + pente) for v in np.linspace(v1, v0, 24)]
        X = [r[0] for r in R]
        p.g.append('<path d="M' + " ".join(f"{x*W:.1f} {y*H:.1f}" for x, y in R) + f'Z" fill="{c}"/>')
        return p

    def anneau(p, t0, t1, c, pente=0, f0=-3, f1=4):
        return p.poly([(t0 + pente, f0), (t1 + pente, f0), (t1, f1), (t0, f1)], c) if False else p._an(t0, t1, c, pente)

    def _an(p, t0, t1, c, pente):
        a, b = p.a.x(t0) * W, p.a.x(t1) * W
        q = pente * W
        p.g.append(f'<path d="M{a+q:.1f} 0H{b+q:.1f}L{b-q:.1f} {H}H{a-q:.1f}Z" fill="{c}"/>')
        return p

    def texte(p, s, t, f, h, c, police="DejaVu Sans Condensed", gras=700, ital=0, larg=None, dy=0, td=None):
        """texte officiel, lisible des deux côtés ; h en mètres, t = milieu (td : autre milieu à droite)"""
        for L, x in ((p.tg, p.a.x(t) * W), (p.td, W - p.a.x(t if td is None else td) * W)):
            y = float(p.a.y(t if L is p.tg or td is None else td, f)) * H + dy * H
            sx, sy = W / p.a.L, H / p.a.Ht
            tl = f' textLength="{larg}" lengthAdjust="spacingAndGlyphs"' if larg else ""
            L.append(
                f'<text transform="translate({x:.1f} {y:.1f}) scale({sx:.3f} {sy:.3f})" font-family="{police}" font-weight="{gras}"{" font-style=\"italic\"" if ital else ""} font-size="{h*1.37:.3f}" text-anchor="middle" dy="{h*.5:.3f}" fill="{c}"{tl}>{s}</text>'
            )
        return p

    def rond(p, t, f, r, cs, dessus=None):
        """cocarde : couleurs de l'extérieur vers le centre [(rayon relatif, couleur)]"""
        X, Y = p.a.x(t) * W, float(p.a.y_ref(t, f)) * H
        for k, c in cs:
            p.g.append(
                f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="{r*k/p.a.L*W:.2f}" ry="{r*k/p.a.Ht*H:.2f}" fill="{c}"/>'
            )
        return p

    def damier(p, A, e, n, c1, c2, rangs=2):
        X, Y = p._c(A)
        xs = np.linspace(X[0], X[-1], n + 1)
        h = e / p.a.Ht * H / rangs
        for r in range(rangs):
            for i in range(n):
                y0 = np.interp(xs[i], X, Y) + (r - rangs / 2) * h
                y1 = np.interp(xs[i + 1], X, Y) + (r - rangs / 2) * h
                p.g.append(
                    f'<path d="M{xs[i]:.1f} {y0:.1f}L{xs[i+1]+.3:.1f} {y1:.1f}V{y1+h+.3:.1f}L{xs[i]:.1f} {y0+h+.3:.1f}Z" fill="{c1 if (i+r)%2 else c2}"/>'
                )
        return p

    # --- voilure
    def _w(p, u, v):
        A = np.array(p.a.aile)
        z0, z1 = A[0, 0], A[-1, 0]
        z = z0 + (z1 - z0) * np.asarray(v)
        a, b = np.interp(z, A[:, 0], lisse(A[:, 1], 5)), np.interp(z, A[:, 0], lisse(A[:, 2], 5))
        return (a + np.asarray(u) * (b - a)) * W, z * H

    def aile(p, Q, c):
        """polygone en (u,v) sur l'aile"""
        if not p.a.aile:
            return p
        U = []
        V = []
        for (a, b), (d, e) in zip(Q, Q[1:] + Q[:1]):
            U += list(np.linspace(a, d, 16))
            V += list(np.linspace(b, e, 16))
        X, Y = p._w(U, V)
        p.h.append(f'<path d="M{p.pt(X,Y)}Z" fill="{c}"/>')
        return p

    def bout(p, v, c, pente=0):
        """bout d'aile, winglet compris"""
        A = p.a.aile
        if not A:
            return p
        p.aile([(-0.2, v), (1.2, v + pente), (1.2, 1.0), (-0.2, 1.0)], c)
        x0 = min(q[1] for q in A[-6:]) * W - 26
        x1 = max(q[2] for q in A[-6:]) * W + 40
        p.h.append(f'<rect x="{x0:.1f}" y="{A[-1][0]*H-3:.1f}" width="{x1-x0:.1f}" height="{H}" fill="{c}"/>')
        return p

    def bord(p, c, u=0.12, v0=-0.1, v1=1.05):
        return p.aile([(-0.3, max(0, v0)), (u, max(0, v0)), (u, min(1, v1)), (-0.3, min(1, v1))], c)

    def rond_aile(p, u, v, r, cs):
        X, Y = p._w(u, v)
        for k, c in cs:
            p.h.append(
                f'<ellipse cx="{float(X):.1f}" cy="{float(Y):.1f}" rx="{r*k/p.a.L*W:.2f}" ry="{r*k/(p.a.B/2)*H:.2f}" fill="{c}"/>'
            )
        return p

    def _tx(p):
        """début de l'empennage vu de dessus"""
        if p.heli:
            P = p.a.P
            z = np.abs(P[:, 2])
            c = (z > p.a.l * 1.02) & (z < p.a.l * 2.6) & (P[:, 0] > 0.72 * p.a.L) & (P[:, 1] > 0.2 * p.a.Ht)
            return float(np.percentile(P[c, 0], 2)) / p.a.L - 0.01 if c.sum() > 40 else 0.8
        fin = max(q[2] for q in p.a.aile) if p.a.aile else 0.5
        R = [q for q in p.a.autres if q[2] > 0.86 and q[1] > 0.7]
        return min(q[1] for q in R) if R else 0.85

    def empennage(p, c, v=0):
        x = p._tx() * W - 4
        p.h.append(f'<rect x="{x:.1f}" y="{v*H:.1f}" width="{W-x:.1f}" height="{H*.75:.1f}" fill="{c}"/>')
        P = p.a.P
        q = P[(np.abs(P[:, 2]) > p.a.l * 1.1) & (P[:, 0] > (x + 4) / W * p.a.L)]
        if (
            not p.heli and len(q) > 50 and np.median(q[:, 1]) < 0.14 * p.a.Ht
        ):  # empennage en T : son milieu est dans la bande du flanc
            y = np.percentile(q[:, 1], 97) / p.a.Ht + 0.012
            p.tete = f'<rect x="{x:.1f}" width="{W-x:.1f}" height="{y*H:.1f}" fill="{c}"/>'
        return p

    def rect_h(p, x0, x1, y0, y1, c):
        p.h.append(f'<path d="M{x0*W:.1f} {y0*H:.1f}H{x1*W:.1f}V{y1*H:.1f}H{x0*W:.1f}Z" fill="{c}"/>')
        return p

    def moteurs(p, c, x0=0, x1=1):
        """fuseaux moteurs à l'arrière, entre x0 et x1 de leur longueur"""
        R = [q for q in p.a.autres if q[1] < p._tx() - 0.02 and q[2] - q[1] > 0.05 and q[0] < 0.42]
        if not R:
            return p
        a, b, z = min(q[1] for q in R), max(q[2] for q in R), max(q[0] for q in R)
        return p.rect_h(a + (b - a) * x0 - 0.005, a + (b - a) * x1 + 0.005, 0, z + 0.02, c)

    def nacelles(p, c, m=0.0):
        """fuseaux sous l'aile : ce qui dépasse devant le bord d'attaque"""
        a = p.a
        P = a.P
        Z = np.abs(P[:, 2]) / (a.B / 2)
        X = P[:, 0] / a.L
        ok = (Z * a.B / 2 > a.l * 1.05) & (X > 0.12) & (X < 0.80)
        h = np.arange(a.l / (a.B / 2) * 1.08, 0.93, 1 / 128)
        z = []
        x = []
        for v in h:
            q = X[ok & (np.abs(Z - v) < 0.005)]
            if len(q) > 8:
                z.append(v)
                x.append(np.percentile(q, 0.5))
        z, x = np.array(z), np.array(x)
        if len(z) < 12:
            return p
        k = np.ones(len(z), bool)
        for _ in range(6):
            q = np.polyfit(z[k], x[k], 2 if k.sum() > 20 else 1)
            r = x - np.polyval(q, z)
            k = r > -0.012
            if k.sum() < 8:
                break
        b = np.where(r < -0.022)[0]
        if not len(b):
            return p
        for g in np.split(b, np.where(np.diff(b) > 2)[0] + 1):
            if len(g) < 2:
                continue
            z0, z1 = z[g[0]] - 0.012, z[g[-1]] + 0.012
            x0 = x[g].min() - 0.006
            p.h.append(
                f'<path d="M{x0*W:.1f} {z0*H:.1f}L{(np.polyval(q,z0)+m)*W:.1f} {z0*H:.1f}L{(np.polyval(q,z1)+m)*W:.1f} {z1*H:.1f}L{x0*W:.1f} {z1*H:.1f}Z" fill="{c}"/>'
            )
        return p

    def patins(p, c="#2a2d31", x0=0.12, x1=0.55, z=0.32):
        """jambes et patins hors du fuselage"""
        p.h.insert(0, f'<rect x="{x0*W:.0f}" y="0" width="{(x1-x0)*W:.0f}" height="{z*H:.0f}" fill="{c}"/>')
        return p

    def train(p, *T, m=0.02, t=(0, 1)):
        """train fixe : les roues gardent leur couleur. Rien sous le ventre, entre t[0] et t[1] ; T = rectangles (x0,x1,z0,z1) de la bande 3, en fractions"""
        a = p.a
        Q = [(0, 1), (0, 0), (1, 0), (1, 1)]
        x0, x1 = t
        R = [(x1, 1.01)] + [(x, y + m) for x, y in zip(a.xs[::-1], a.bot[::-1]) if x0 < x < x1] + [(x0, 1.01)]
        d = lambda P: "M" + " ".join(f"{x*W:.1f} {y*H:.1f}" for x, y in P) + "Z"
        p.defs += f'<clipPath id="tr"><path clip-rule="evenodd" d="{d([(-.1,1.1),(-.1,-.1),(1.1,-.1),(1.1,1.1)])}{d(R)}"/></clipPath><clipPath id="t3"><path clip-rule="evenodd" d="{d([(0,1),(0,0),(1,0),(1,1)])}{"".join(d([(u,z0),(v,z0),(v,z1),(u,z1)]) for u,v,z0,z1 in T)}"/></clipPath>'
        p.tr = 1
        return p

    def camo(p, cs, graine=1, taille=2.2, seuils=None, h=True):
        """camouflage à grandes taches : bruit lissé, découpé en polygones, continu du flanc vers l'aile"""
        r = random.Random(graine)
        a = p.a
        for L, ht in ((p.g, a.Ht), (p.h, a.B / 2)) if h else ((p.g, a.Ht),):
            for c in cs:
                n = max(3, int(a.L * ht / (taille * taille) / len(cs) * 0.45))
                for k in range(n):
                    x, y = (k + r.random()) / n * a.L, r.random() * ht
                    R = taille * (0.55 + 0.6 * r.random())
                    an = r.random() * 3.14
                    q = []
                    for i in range(14):
                        w = i / 14 * 2 * math.pi
                        d = R * (1 + 0.38 * math.sin(2 * w + an) + 0.2 * r.random())
                        q.append((x + d * 1.35 * math.cos(w) * 1.0, y + d * 0.75 * math.sin(w + an * 0.2)))
                    m = [((q[i][0] + q[(i + 1) % 14][0]) / 2, (q[i][1] + q[(i + 1) % 14][1]) / 2) for i in range(14)]
                    f = lambda u: f"{u[0]/a.L*W:.0f} {u[1]/ht*H:.0f}"
                    L.append(
                        f'<path d="M{f(m[-1])}'
                        + "".join(f"Q{f(q[i])} {f(m[i])}" for i in range(14))
                        + f'Z" fill="{c}"/>'
                    )
        return p

    def raccord(p, c):
        """plan horizontal de queue : même couleur au centre (bande des flancs) que sur les côtés ; à appeler en dernier"""
        a = p.a
        x = p._tx()
        Q = a.P
        q = Q[(np.abs(Q[:, 2]) > a.l * 1.15) & (np.abs(Q[:, 2]) < a.l * 2) & (Q[:, 0] > x * a.L)]
        if len(q) < 50:
            return p
        y0, y1 = np.percentile(q[:, 1], [2, 98]) / a.Ht
        if y1 - y0 < 0.075:
            p.g.append(
                f'<rect x="{x*W-3:.1f}" y="{(y0-.004)*H:.1f}" width="{(1-x)*W+3:.1f}" height="{(y1-y0+.008)*H:.1f}" fill="{c}"/>'
            )
        return p

    def helice(p, x0, x1, y0, y1, c="#2b2e32"):
        """hélice de nez, entre x0 et x1 : pales sombres au-dessus de y0 et sous y1 (la casserole est entre les deux). Hélices d'aile : rect_h"""
        return p.brut([(x0, 0), (x1, 0), (x1, y0), (x0, y0)], c).brut([(x0, y1), (x1, y1), (x1, 1), (x0, 1)], c)

    def hublots(p, L, c="#0c0f13"):
        """hublots dessinés dans l'image d'origine et recouverts : [(x,y,rx,ry)] en points de la bande, lus sur le gabarit"""
        for x, y, a, b in L:
            p.g.append(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{c}"/>')
        return p

    def ecrit(p, f):
        g = "".join(p.g) + p.tete
        if p.heli:
            a = p.a
            i = a.xs < 0.99
            fx = min((q[1] for q in a.fin if q[1] > 0.7), default=0.85) - 0.03
            m = 0.035
            Q = (
                [(0, 1), (0, a.top[0] - m)]
                + [(x, max(0, y - m)) for x, y in zip(a.xs, a.top) if x < fx]
                + [(fx, 0), (1, 0), (1, 1)]
            )
            if a.rotor:
                Q = (
                    [(0, 1)] + list(a.rotor) + [(a.rotor[-1][0], 0), (1, 0), (1, 1)]
                    if isinstance(a.rotor, list)
                    else [
                        (0, 1),
                        (0, a.rotor[1]),
                        (0.7, a.rotor[1]),
                        (0.7, a.rotor[0]),
                        (0, a.rotor[0]),
                        (0, 0),
                        (1, 0),
                        (1, 1),
                    ]
                )
            p.defs += '<clipPath id="c"><path d="M' + " ".join(f"{x*W:.1f} {y*H:.1f}" for x, y in Q) + 'Z"/></clipPath>'
            g = f'<g clip-path="url(#c)">{g}</g>'
        h = "".join(p.h)
        if p.tr:
            g = f'<g clip-path="url(#tr)">{g}</g>'
            h = f'<g clip-path="url(#t3)">{h}</g>'
        open(f, "w").write(
            f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {3*H}" width="{W}" height="{3*H}"><defs>{p.defs}<g id="f">{g}</g></defs><svg width="{W}" height="{H}"><use href="#f"/>{"".join(p.tg)}</svg><svg y="{H}" width="{W}" height="{H}"><use href="#f" transform="translate({W} 0) scale(-1 1)"/>{"".join(p.td)}</svg><svg y="{2*H}" width="{W}" height="{H}">{h}</svg></svg>\n'
        )


def apercu(dos, types, sortie, **kw):
    """formes trouvées : dos et ventre en rouge, dérive en vert, aile en bleu, reste en orange"""
    from PIL import Image, ImageDraw

    n = len(types)
    I = Image.new("RGB", (3 * 512, ((n + 2) // 3) * 400), "white")
    D = ImageDraw.Draw(I)
    for i, t in enumerate(types):
        a = Avion(dos, t, **kw.get(t, {}))
        ox, oy = (i % 3) * 512, (i // 3) * 400
        Z = np.abs(a.P[:, 2])
        c = Z <= a.l
        q = a.P[c][::12]
        D.point([(ox + x / a.L * 500, oy + y / a.Ht * 190) for x, y, _ in q], "#999")
        q = a.P[~c][::20]
        D.point([(ox + x / a.L * 500, oy + 200 + abs(z) / a.B * 2 * 190) for x, _, z in q], "#999")
        for L in (a.top, a.bot):
            D.line([(ox + x * 500, oy + y * 190) for x, y in zip(a.xs, L)], "red", 2)
        for y, u, v in a.fin:
            D.point(
                [(ox + u * 500, oy + y * 190), (ox + u * 500 + 1, oy + y * 190), (ox + v * 500, oy + y * 190)], "green"
            )
        for k, L in (("blue", a.aile), ("orange", a.autres)):
            for z, u, v in L:
                D.line([(ox + u * 500, oy + 200 + z * 190), (ox + v * 500, oy + 200 + z * 190)], k)
        D.text((ox + 4, oy + 2), t + f" l {a.l} nez {a.t0:.2f} queue {a.t1:.2f}", "black")
    I.save(sortie)

"""Draws the paints in SVG from the true shapes of the aircraft: the lines follow the fuselage, the fin and the wings.
  node tools/shapes.js <folder> <TYPE>...      first, the shapes
  then in Python:  from brush import Aircraft, Paint ; a=Aircraft(folder,'GLF6') ; p=Paint(a,'#fff') ; ... ; p.write_out('paints/GLF6_azure.svg')
Frame of the fuselage: t = 0 at the nose, 1 at the tail; f = 0 on the back, 1 under the belly (f < 0 climbs into the fin).
A curve is a list of points [(t,f), ...], smoothed. Wing: u = 0 at the leading edge, 1 at the trailing edge; v = 0 at the root, 1 at the tip.
"""

import json, math, random
import numpy as np

W, H = 1024, 512


def smooth(a, n):
    k = np.hanning(n + 2)[1:-1]
    k /= k.sum()
    return np.convolve(np.pad(a, (n // 2, n - 1 - n // 2), "edge"), k, "valid")


def curve(P, n=80):
    """monotone interpolation (PCHIP): goes through the points, without overshoot"""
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


class Aircraft:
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
        # half width of the fuselage: from the axis, top view without a hole, wing and tail excluded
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
        belly_y = top.copy()
        for x in range(nx):
            g = G[x]
            mx = g.max()
            if mx < 0.03 * s.l:
                continue
            k = g > max(0.3 * mx, 0.13 * s.l)
            best = (0, 0)
            d = None
            hole = 0
            R0 = []
            for y in range(ny + 1):
                on = y < ny and k[y]
                if on:
                    if d is None:
                        d = y
                    fin = y
                    hole = 0
                elif d is not None:
                    hole += 1
                    if hole > 2 or y == ny:
                        sc = (g[d : fin + 1]).sum()
                        if sc > best[0]:
                            best = (sc, (d, fin + 1))
                        if fix.get("whole") and fin + 1 - d > 0.02 * ny:
                            R0.append((d, fin + 1))
                        d = None
            if R0:
                best = (
                    1,
                    (min(q[0] for q in R0), max(q[1] for q in R0)),
                )  # whole: canopy and belly counted in one piece
            if best[0] and best[1][1] - best[1][0] > 0.05 * ny:
                top[x], belly_y[x] = best[1][0] / ny, best[1][1] / ny
        s.rotor = fix.get(
            "rotor"
        )  # line (x,y) below which to paint, or strip (y0,y1) to avoid: blades and hub keep their colour
        ok = np.where(~np.isnan(top))[0]
        xs = (np.arange(nx) + 0.5) / nx
        s.t0, s.t1 = fix.get("nose", xs[ok[0]]), fix.get("tail", xs[ok[-1]])
        top = np.interp(xs, xs[ok], top[ok])
        belly_y = np.interp(xs, xs[ok], belly_y[ok])
        med = lambda a, r: np.array([np.median(a[max(0, i - r) : i + r + 1]) for i in range(len(a))])
        top, belly_y = smooth(med(top, 5), 9), smooth(med(belly_y, 9), 15)

        def close_up(a, r):
            q = np.pad(a, r, "edge")
            m = np.array([q[i : i + 2 * r + 1].max() for i in range(len(a))])
            q = np.pad(m, r, "edge")
            return np.array([q[i : i + 2 * r + 1].min() for i in range(len(a))])

        belly_y = smooth(close_up(belly_y, 24), 9)
        top = smooth(-close_up(-top, 9), 5)  # hollows due to the wing and the windows
        if "deck" in fix:
            x0, x1 = fix["deck"]
            k = (xs > x0) & (xs < x1)
            top[k] = np.interp(
                xs[k], [x0, x1], [np.interp(x0, xs, top), np.interp(x1, xs, top)]
            )  # hollow due to a canopy
        if "flat" in fix:
            top = np.where(
                xs > 0.55, np.maximum(top, np.interp(0.55, xs, top)), top
            )  # third engine on the back: it does not count
        if "top" in fix:
            h = np.array(fix["top"])
            top = (
                curve([tuple(q) for q in h], nx)[1]
                if h[0, 0] == 0 and h[-1, 0] == 1
                else np.interp(xs, h[:, 0], h[:, 1])
            )
        if "bottom" in fix:
            h = np.array(fix["bottom"])
            belly_y = np.interp(xs, h[:, 0], h[:, 1])
        s.xs, s.top, s.belly_y = xs, top, belly_y
        # fin: what is thin and above the back, at the rear
        c = (Z < s.l * 0.6) & (X > 0.62)
        yy = Y[c]
        xx = X[c]
        up = yy < np.interp(xx, xs, top) - 0.01
        s.fin = []
        for y in np.arange(0, 0.9, 0.01):
            q = xx[up & (abs(yy - y) < 0.008)]
            if len(q) > 5:
                s.fin.append((y, q.min(), q.max()))
        # wing seen from above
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
        s.wing = []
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
            s.wing = [((z + 0.5) / nz, W_[z][0] / nx, W_[z][1] / nx) for z in sorted(W_)]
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
        a, b = np.interp(X, s.xs, s.top), np.interp(X, s.xs, s.belly_y)
        return a + np.asarray(f) * (b - a)

    def y_ref(s, t, f):
        """as y, but above the back the scale is the mean height of the fuselage (to climb into the fin)"""
        X = s.x(t)
        a, b = np.interp(X, s.xs, s.top), np.interp(X, s.xs, s.belly_y)
        f = np.asarray(f, float)
        h = np.max(s.belly_y - s.top)
        return np.where(f < 0, a + f * h, a + f * (b - a))


class Paint:
    def __init__(p, a, base, wing=None, tailplane=None, heli=False):
        """heli: blades, mast and skids keep their colour; tailplane = horizontal stabiliser"""
        p.a = a
        p.heli = heli
        p.head = ""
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
            p.h.append(f'<rect width="{W}" height="{H}" fill="{wing or base}"/>')
        elif not tailplane:
            p.tailplane(base)
        if tailplane:
            p.tailplane(tailplane)

    pt = staticmethod(lambda X, Y: " ".join(f"{x:.1f} {y:.1f}" for x, y in zip(X, Y)))

    def _c(p, P):
        t, f = curve(P)
        return p.a.x(t) * W, p.a.y_ref(t, f) * H

    def shade_band(p, *cs, x=(0, 1), y=(0, 0)):
        """gradient between two points of the strip (fractions); returns the colour to use: cs = colours or (position, colour)"""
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
    def between(p, A, B, c):
        X, Y = p._c(A)
        U, V = p._c(B)
        p.g.append(f'<path d="M{p.pt(X,Y)} {p.pt(U[::-1],V[::-1])}Z" fill="{c}"/>')
        return p

    def below(p, A, c):
        X, Y = p._c(A)
        p.g.append(f'<path d="M{p.pt(X,Y)} {X[-1]:.1f} {H} {X[0]:.1f} {H}Z" fill="{c}"/>')
        return p

    def on(p, A, c):
        X, Y = p._c(A)
        p.g.append(f'<path d="M{p.pt(X,Y)} {X[-1]:.1f} 0 {X[0]:.1f} 0Z" fill="{c}"/>')
        return p

    def stripe(p, A, e, c, fin=1):
        """line of thickness e (m), tapered towards the front and the rear if fin < 1"""
        X, Y = p._c(A)
        n = len(X)
        k = np.ones(n) if fin == 1 else fin + (1 - fin) * np.sin(np.pi * np.linspace(0, 1, n))
        d = e / 2 / p.a.Ht * H * k
        p.g.append(f'<path d="M{p.pt(X,Y-d)} {p.pt(X[::-1],(Y+d)[::-1])}Z" fill="{c}"/>')
        return p

    def poly(p, Q, c):
        """polygon in (t,f), f < 0 inside the fin"""
        X = p.a.x([q[0] for q in Q]) * W
        Y = p.a.y_ref([q[0] for q in Q], [q[1] for q in Q]) * H
        p.g.append(f'<path d="M{p.pt(X,Y)}Z" fill="{c}"/>')
        return p

    def raw(p, Q, c):
        """polygon in fractions of the strip (x,y)"""
        p.g.append('<path d="M' + " ".join(f"{x*W:.1f} {y*H:.1f}" for x, y in Q) + f'Z" fill="{c}"/>')
        return p

    def tailfin(p, c, v0=0, v1=1, u0=-0.3, u1=1.3, slope=0):
        """fin: v from root to top, u from leading to trailing edge"""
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

        R = [pt(u0, v) for v in np.linspace(v0, v1, 24)] + [pt(u1, v + slope) for v in np.linspace(v1, v0, 24)]
        X = [r[0] for r in R]
        p.g.append('<path d="M' + " ".join(f"{x*W:.1f} {y*H:.1f}" for x, y in R) + f'Z" fill="{c}"/>')
        return p

    def ring(p, t0, t1, c, slope=0, f0=-3, f1=4):
        return p.poly([(t0 + slope, f0), (t1 + slope, f0), (t1, f1), (t0, f1)], c) if False else p._an(t0, t1, c, slope)

    def _an(p, t0, t1, c, slope):
        a, b = p.a.x(t0) * W, p.a.x(t1) * W
        q = slope * W
        p.g.append(f'<path d="M{a+q:.1f} 0H{b+q:.1f}L{b-q:.1f} {H}H{a-q:.1f}Z" fill="{c}"/>')
        return p

    def text_mark(p, s, t, f, h, c, police="DejaVu Sans Condensed", bold=700, ital=0, width1=None, dy=0, td=None):
        """official text, readable on both sides; h in metres, t = middle (td: other middle on the right)"""
        for L, x in ((p.tg, p.a.x(t) * W), (p.td, W - p.a.x(t if td is None else td) * W)):
            y = float(p.a.y(t if L is p.tg or td is None else td, f)) * H + dy * H
            sx, sy = W / p.a.L, H / p.a.Ht
            tl = f' textLength="{width1}" lengthAdjust="spacingAndGlyphs"' if width1 else ""
            L.append(
                f'<text transform="translate({x:.1f} {y:.1f}) scale({sx:.3f} {sy:.3f})" font-family="{police}" font-weight="{bold}"{" font-style=\"italic\"" if ital else ""} font-size="{h*1.37:.3f}" text-anchor="middle" dy="{h*.5:.3f}" fill="{c}"{tl}>{s}</text>'
            )
        return p

    def round_shape(p, t, f, r, cs, topside=None):
        """roundel: colours from the outside to the centre [(relative radius, colour)]"""
        X, Y = p.a.x(t) * W, float(p.a.y_ref(t, f)) * H
        for k, c in cs:
            p.g.append(
                f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="{r*k/p.a.L*W:.2f}" ry="{r*k/p.a.Ht*H:.2f}" fill="{c}"/>'
            )
        return p

    def checker(p, A, e, n, c1, c2, rows=2):
        X, Y = p._c(A)
        xs = np.linspace(X[0], X[-1], n + 1)
        h = e / p.a.Ht * H / rows
        for r in range(rows):
            for i in range(n):
                y0 = np.interp(xs[i], X, Y) + (r - rows / 2) * h
                y1 = np.interp(xs[i + 1], X, Y) + (r - rows / 2) * h
                p.g.append(
                    f'<path d="M{xs[i]:.1f} {y0:.1f}L{xs[i+1]+.3:.1f} {y1:.1f}V{y1+h+.3:.1f}L{xs[i]:.1f} {y0+h+.3:.1f}Z" fill="{c1 if (i+r)%2 else c2}"/>'
                )
        return p

    # --- voilure
    def _w(p, u, v):
        A = np.array(p.a.wing)
        z0, z1 = A[0, 0], A[-1, 0]
        z = z0 + (z1 - z0) * np.asarray(v)
        a, b = np.interp(z, A[:, 0], smooth(A[:, 1], 5)), np.interp(z, A[:, 0], smooth(A[:, 2], 5))
        return (a + np.asarray(u) * (b - a)) * W, z * H

    def wing(p, Q, c):
        """polygon in (u,v) on the wing"""
        if not p.a.wing:
            return p
        U = []
        V = []
        for (a, b), (d, e) in zip(Q, Q[1:] + Q[:1]):
            U += list(np.linspace(a, d, 16))
            V += list(np.linspace(b, e, 16))
        X, Y = p._w(U, V)
        p.h.append(f'<path d="M{p.pt(X,Y)}Z" fill="{c}"/>')
        return p

    def tip(p, v, c, slope=0):
        """wing tip, winglet included"""
        A = p.a.wing
        if not A:
            return p
        p.wing([(-0.2, v), (1.2, v + slope), (1.2, 1.0), (-0.2, 1.0)], c)
        x0 = min(q[1] for q in A[-6:]) * W - 26
        x1 = max(q[2] for q in A[-6:]) * W + 40
        p.h.append(f'<rect x="{x0:.1f}" y="{A[-1][0]*H-3:.1f}" width="{x1-x0:.1f}" height="{H}" fill="{c}"/>')
        return p

    def edge(p, c, u=0.12, v0=-0.1, v1=1.05):
        return p.wing([(-0.3, max(0, v0)), (u, max(0, v0)), (u, min(1, v1)), (-0.3, min(1, v1))], c)

    def round_wing(p, u, v, r, cs):
        X, Y = p._w(u, v)
        for k, c in cs:
            p.h.append(
                f'<ellipse cx="{float(X):.1f}" cy="{float(Y):.1f}" rx="{r*k/p.a.L*W:.2f}" ry="{r*k/(p.a.B/2)*H:.2f}" fill="{c}"/>'
            )
        return p

    def _tx(p):
        """start of the tailplane seen from above"""
        if p.heli:
            P = p.a.P
            z = np.abs(P[:, 2])
            c = (z > p.a.l * 1.02) & (z < p.a.l * 2.6) & (P[:, 0] > 0.72 * p.a.L) & (P[:, 1] > 0.2 * p.a.Ht)
            return float(np.percentile(P[c, 0], 2)) / p.a.L - 0.01 if c.sum() > 40 else 0.8
        fin = max(q[2] for q in p.a.wing) if p.a.wing else 0.5
        R = [q for q in p.a.autres if q[2] > 0.86 and q[1] > 0.7]
        return min(q[1] for q in R) if R else 0.85

    def tailplane(p, c, v=0):
        x = p._tx() * W - 4
        p.h.append(f'<rect x="{x:.1f}" y="{v*H:.1f}" width="{W-x:.1f}" height="{H*.75:.1f}" fill="{c}"/>')
        P = p.a.P
        q = P[(np.abs(P[:, 2]) > p.a.l * 1.1) & (P[:, 0] > (x + 4) / W * p.a.L)]
        if (
            not p.heli and len(q) > 50 and np.median(q[:, 1]) < 0.14 * p.a.Ht
        ):  # T-tail: its middle is in the strip of the side
            y = np.percentile(q[:, 1], 97) / p.a.Ht + 0.012
            p.head = f'<rect x="{x:.1f}" width="{W-x:.1f}" height="{y*H:.1f}" fill="{c}"/>'
        return p

    def rect_h(p, x0, x1, y0, y1, c):
        p.h.append(f'<path d="M{x0*W:.1f} {y0*H:.1f}H{x1*W:.1f}V{y1*H:.1f}H{x0*W:.1f}Z" fill="{c}"/>')
        return p

    def engines(p, c, x0=0, x1=1):
        """engine pods at the rear, between x0 and x1 of their length"""
        R = [q for q in p.a.autres if q[1] < p._tx() - 0.02 and q[2] - q[1] > 0.05 and q[0] < 0.42]
        if not R:
            return p
        a, b, z = min(q[1] for q in R), max(q[2] for q in R), max(q[0] for q in R)
        return p.rect_h(a + (b - a) * x0 - 0.005, a + (b - a) * x1 + 0.005, 0, z + 0.02, c)

    def nacelles(p, c, m=0.0):
        """pods under the wing: what sticks out ahead of the leading edge"""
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

    def skids(p, c="#2a2d31", x0=0.12, x1=0.55, z=0.32):
        """legs and skids outside the fuselage"""
        p.h.insert(0, f'<rect x="{x0*W:.0f}" y="0" width="{(x1-x0)*W:.0f}" height="{z*H:.0f}" fill="{c}"/>')
        return p

    def gear(p, *T, m=0.02, t=(0, 1)):
        """fixed gear: the wheels keep their colour. Nothing under the belly, between t[0] and t[1]; T = rectangles (x0,x1,z0,z1) of strip 3, in fractions"""
        a = p.a
        Q = [(0, 1), (0, 0), (1, 0), (1, 1)]
        x0, x1 = t
        R = [(x1, 1.01)] + [(x, y + m) for x, y in zip(a.xs[::-1], a.belly_y[::-1]) if x0 < x < x1] + [(x0, 1.01)]
        d = lambda P: "M" + " ".join(f"{x*W:.1f} {y*H:.1f}" for x, y in P) + "Z"
        p.defs += f'<clipPath id="tr"><path clip-rule="evenodd" d="{d([(-.1,1.1),(-.1,-.1),(1.1,-.1),(1.1,1.1)])}{d(R)}"/></clipPath><clipPath id="t3"><path clip-rule="evenodd" d="{d([(0,1),(0,0),(1,0),(1,1)])}{"".join(d([(u,z0),(v,z0),(v,z1),(u,z1)]) for u,v,z0,z1 in T)}"/></clipPath>'
        p.tr = 1
        return p

    def camo(p, cs, seed=1, extent=2.2, thresholds=None, h=True):
        """camouflage with large patches: smoothed noise cut into polygons, continuous from the side to the wing"""
        r = random.Random(seed)
        a = p.a
        for L, ht in ((p.g, a.Ht), (p.h, a.B / 2)) if h else ((p.g, a.Ht),):
            for c in cs:
                n = max(3, int(a.L * ht / (extent * extent) / len(cs) * 0.45))
                for k in range(n):
                    x, y = (k + r.random()) / n * a.L, r.random() * ht
                    R = extent * (0.55 + 0.6 * r.random())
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

    def blend(p, c):
        """horizontal stabiliser: same colour in the centre (strip of the sides) as on the sides; to be called last"""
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

    def propeller(p, x0, x1, y0, y1, c="#2b2e32"):
        """nose propeller, between x0 and x1: dark blades above y0 and below y1 (the spinner is in between). Wing propellers: rect_h"""
        return p.raw([(x0, 0), (x1, 0), (x1, y0), (x0, y0)], c).raw([(x0, y1), (x1, y1), (x1, 1), (x0, 1)], c)

    def windows(p, L, c="#0c0f13"):
        """windows drawn in the original image and covered: [(x,y,rx,ry)] in points of the strip, read on the template"""
        for x, y, a, b in L:
            p.g.append(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{c}"/>')
        return p

    def write_out(p, f):
        g = "".join(p.g) + p.head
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


def preview(dos, types, output, **kw):
    """shapes found: back and belly in red, fin in green, wing in blue, rest in orange"""
    from PIL import Image, ImageDraw

    n = len(types)
    I = Image.new("RGB", (3 * 512, ((n + 2) // 3) * 400), "white")
    D = ImageDraw.Draw(I)
    for i, t in enumerate(types):
        a = Aircraft(dos, t, **kw.get(t, {}))
        ox, oy = (i % 3) * 512, (i // 3) * 400
        Z = np.abs(a.P[:, 2])
        c = Z <= a.l
        q = a.P[c][::12]
        D.point([(ox + x / a.L * 500, oy + y / a.Ht * 190) for x, y, _ in q], "#999")
        q = a.P[~c][::20]
        D.point([(ox + x / a.L * 500, oy + 200 + abs(z) / a.B * 2 * 190) for x, _, z in q], "#999")
        for L in (a.top, a.belly_y):
            D.line([(ox + x * 500, oy + y * 190) for x, y in zip(a.xs, L)], "red", 2)
        for y, u, v in a.fin:
            D.point(
                [(ox + u * 500, oy + y * 190), (ox + u * 500 + 1, oy + y * 190), (ox + v * 500, oy + y * 190)], "green"
            )
        for k, L in (("blue", a.wing), ("orange", a.autres)):
            for z, u, v in L:
                D.line([(ox + u * 500, oy + 200 + z * 190), (ox + v * 500, oy + 200 + z * 190)], k)
        D.text((ox + 4, oy + 2), t + f" l {a.l} nez {a.t0:.2f} queue {a.t1:.2f}", "black")
    I.save(output)

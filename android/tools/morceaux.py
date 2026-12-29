#!/usr/bin/env python3
"""Morceaux séparés d'un objet .ac (train moulé dans la coque, antenne en trop...) : liste ou suppression.
python3 -I tools/morceaux.py <modele.ac> <objet>                       liste les morceaux : numéro, faces, boîte (x arrière, y haut, z côté)
python3 -I tools/morceaux.py <modele.ac> <objet> <sortie.ac> 3,7,12     écrit une copie sans ces morceaux"""

import sys, re

f, nom, *r = sys.argv[1:]
L = open(f, encoding="latin-1").read().split("\n")
i = 0
N = 0
while i < len(L):
    if L[i].strip() == 'name "%s"' % nom:
        break
    i += 1
assert i < len(L), "objet introuvable"
while not L[i].startswith("numvert"):
    i += 1
n = int(L[i].split()[1])
V = [tuple(map(float, l.split()[:3])) for l in L[i + 1 : i + 1 + n]]
i += 1 + n
while not L[i].startswith("numsurf"):
    i += 1
si = i
ns = int(L[i].split()[1])
i += 1
F = []
P = {}
A = list(range(n))


def g(a):
    while A[a] != a:
        A[a] = A[A[a]]
        a = A[a]
    return a


for k, v in enumerate(V):
    q = tuple(round(c, 3) for c in v)
    A[g(k)] = g(P.setdefault(q, k))
for _ in range(ns):
    d = i
    while not L[i].startswith("refs"):
        i += 1
    m = int(L[i].split()[1])
    ix = [int(l.split()[0]) for l in L[i + 1 : i + 1 + m]]
    i += 1 + m
    F.append((d, i, ix))
    for a in ix[1:]:
        A[g(a)] = g(ix[0])
C = {}
for q in F:
    C.setdefault(g(q[2][0]), []).append(q)
C = list(C.values())
if not r:
    for k, c in enumerate(C):
        p = [V[a] for q in c for a in q[2]]
        print(
            k, len(c), *("%s %.2f..%.2f" % (n, min(v[j] for v in p), max(v[j] for v in p)) for j, n in enumerate("xyz"))
        )
else:
    x = set(map(int, r[1].split(",")))
    K = [q for k, c in enumerate(C) if k not in x for q in c]
    K.sort()
    out = L[:si] + ["numsurf %d" % len(K)] + [l for a, b, _ in K for l in L[a:b]] + L[i:]
    open(r[0], "w", encoding="latin-1").write("\n".join(out))
    print(ns, "->", len(K), "faces")

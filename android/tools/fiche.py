#!/usr/bin/env python3
"""Fiche SKYbrary de chaque type : git clone --depth 1 https://github.com/kiseloMlyako/SKYbrary_txt d_SKYbrary_txt, puis python3 tools/fiche.py CRJX GLEX ... (depuis le dossier du clone)
L longueur, E envergure, C croisière en kt, M Mach, R autonomie en NM, dates citées dans la notice."""

import re, sys, os

for t in sys.argv[1:]:
    p = "d_SKYbrary_txt/scraped_pages/aircraft-%s.txt" % t.lower()
    if not os.path.exists(p):
        print(t, "-")
        continue
    s = re.sub(r"\s*\n\s*", "|", open(p).read())
    b = s.find("Technical Data")
    L = s[b:]
    a = s.find("Manufactured as")
    d = max(s[a:b].split("|"), key=len) if a >= 0 else ""
    g = lambda k: (re.search(k + r"\|+([^|]*)", L) or [0, "?"])[1]
    c = re.search(r"\|Cruise\|TAS\|([^|]*)\|MACH\|([^|]*)\|Ceiling\|([^|]*)\|Range\|([^|]*)", L)
    y = re.findall(
        r"[^.|]*(?:first fl|maiden|first flew|since|In service|introduced|service)[^.|]*\d{4}[^.|]*", d, re.I
    )
    print(
        t,
        "L",
        g(r"Length \(metric\)"),
        "E",
        g(r"Wing span \(metric\)"),
        "C",
        c and c[1],
        "M",
        c and c[2],
        "R",
        c and c[4],
        "|",
        " ; ".join(y)[:230],
    )
